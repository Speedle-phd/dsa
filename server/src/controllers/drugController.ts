import type { Request, Response } from 'express'
import { ActiveEffect } from '@/models/activeEffect.model'
import { Stats, type IStatsDocument } from '@/models/stats.model'
import { BadRequestError, UnauthorizedError } from '@/utils/appError'
import { calcBurden } from '@/utils/baseAttributes'
import { bookContext } from '@/utils/bookContext'
import { carriedEquipmentWeight } from '@/utils/equipmentPurchase'
import {
   addictedByRoll, addictionCheckDue, applyDrugConditions, drugRuleFor, overused, poisonCheck, zechenResistanceBonus,
   type AddictionRecord, type DoseNeed,
} from '@/utils/herbs/drugs'
import { recipeByName } from '@/utils/herbs/recipeCatalog'
import { findStatsForUser, saveStats } from '@/utils/statsPersistence'
import { buildStatResponse } from '@/views/statsView'
import { createEffect, listEffects } from './activeEffectController'
import { addictionStarted, mibelDoseTaken } from './diseaseController'

type TakeDrugBody = { index: number; item: string; mode: 'checks' | 'full'; zechen?: { success: boolean; quality: number }; poisonRolls?: number[] }

const keptDoses = 30
const effectKey = (drug: string) => `drug:${drug}`

// The interval an addict has until the next dose (S. 302: "1 Anwendung alle 1W3 Tage"); dice rolled by the server (app choice)
function nextDoseBy(need: DoseNeed, today: number | null) {
   if (today === null) return null
   const days = need.days === '1W3' ? 1 + Math.floor(Math.random() * 3) : need.days === '1W6' ? 1 + Math.floor(Math.random() * 6) : need.days
   return today + days
}

function recordOf(stat: IStatsDocument, drug: string) {
   const records = stat.addictions as unknown as AddictionRecord[] & { push: (entry: AddictionRecord) => number }
   let record = records.find((entry) => entry.drug === drug)
   if (!record) {
      records.push({ drug, doses: [], addicted: false, nextDoseBy: null })
      record = records[records.length - 1]
   }
   return record
}

// Taking one dose of a drug (AdK S. 301): Zechen and the poison check rolled by the player (or skipped for the full
// effect), the conditions applied (Berauscht IV → Betäubung), a running effect started, the dose counted. A dose while
// the drug still works is an overdose (no checks). Addicts only get the weaker effect. The addiction check, when due,
// follows as a second request (it may need a Selbstbeherrschung check).
export async function takeDrug(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const userId = req.user._id
   const stat = await findStatsForUser(req.params.id, userId)
   const context = await bookContext(stat)
   if (!context.rules.addiction) throw new BadRequestError('Drugs and addiction (Archiv der Kräuter) are not switched on for this hero.')
   const body = req.body as TakeDrugBody
   const equipment = stat.toObject().equipment
   const entry = equipment[body.index]
   if (!entry || entry.item !== body.item || entry.amount < 1) throw new BadRequestError('This item is no longer in the equipment.')
   const match = /^(.*) \(QS ([1-6])\)$/.exec(entry.item)
   const name = match ? match[1] : entry.item
   const recipe = recipeByName(name)
   const rule = drugRuleFor(name)
   if (!recipe || !rule || !recipe.poison) throw new BadRequestError('This item is not a drug of Archiv der Kräuter.')
   // Alchemical drugs have the brew's QS as their level (S. 158)
   const level = recipe.poison.level === 'QS' ? entry.quality ?? (match ? Number(match[2]) : null) : recipe.poison.level
   if (level === null || level === undefined) throw new BadRequestError('The level of this drug is unknown (it needs a QS).')

   const record = recordOf(stat, name)
   const overdose = Boolean(await ActiveEffect.exists({ statsId: stat._id, userId, key: effectKey(name) }))
   let effect: 'full' | 'weak' | 'overdose'
   let check: { success: boolean; target: number; resistance: number } | null = null
   if (overdose) effect = 'overdose'
   else if (record.addicted) effect = 'weak'
   else if (body.mode === 'full') effect = 'full'
   else {
      if (!body.zechen || !body.poisonRolls) throw new BadRequestError('Roll Zechen and the poison check first, or take the full effect.')
      // Resistance: ZK or SK as the drug says; Zechen modifies it (user decision, Nov 2026)
      const view = buildStatResponse(stat).stats
      const base = /seelenkraft/i.test(recipe.poison.resistance ?? '') ? view.soulPower.max : view.toughness.max
      const resistance = base + zechenResistanceBonus(body.zechen)
      const result = poisonCheck(level, resistance, body.poisonRolls)
      if (!result) throw new BadRequestError('Roll three W20 for the poison check.')
      check = { ...result, resistance }
      effect = result.success ? 'full' : 'weak'
   }

   // Conditions (user decision: applied with a running effect); an overdose adds none (its effects are in the summary)
   if (effect !== 'overdose') {
      const relief = effect === 'full' || rule.single ? rule.relief : undefined
      stat.combatConditions = applyDrugConditions(stat.combatConditions ?? {}, effect === 'full' ? rule.full : rule.weak, relief)
      stat.markModified('combatConditions')
      const summary = recipe.summary?.effect
      const label = { de: effect === 'full' ? 'Volle Wirkung' : 'Abgeschwächte Wirkung', en: effect === 'full' ? 'Full effect' : 'Weaker effect' }
      await createEffect(stat._id, userId, {
         key: effectKey(name), label: name, page: recipe.page, ...(entry.quality ? { quality: entry.quality } : {}),
         duration: { de: recipe.poison.duration ?? '', en: recipe.poison.duration ?? '' }, values: {},
         note: { de: `${label.de} (AdK S. ${recipe.page}): ${summary?.de ?? ''}`, en: `${label.en} (AdK p. ${recipe.page}): ${summary?.en ?? ''}` },
      })
   }

   // The dose counts for the addiction (also an overdose); Einbeerentrank: an overdose or overuse makes one addicted
   const today = context.calendarDay
   record.doses = [...record.doses, today].slice(-keptDoses)
   let addictionCheck: { kind: 'roll'; from: number; to: number } | { kind: 'selfControl'; modifier: number } | null = null
   const wasAddicted = record.addicted
   if (!record.addicted) {
      if (rule.addiction.kind === 'overuse') {
         if (overdose || overused(record.doses, today)) record.addicted = true
      } else if (addictionCheckDue(rule.addiction, record.doses, today)) {
         addictionCheck = rule.addiction.kind === 'roll' ? { kind: 'roll', from: rule.addiction.from, to: rule.addiction.to }
            : { kind: 'selfControl', modifier: -(record.doses.length - 1) }
      }
   }
   record.checkPending = addictionCheck !== null
   if (record.addicted) record.nextDoseBy = nextDoseBy(rule.need, today)
   // Special addictions are diseases (AdK S. 302): an active addiction starts Ilaris- or Mibelsucht; a dose of Mibel-Absud
   // ends the Paralyse of Mibelsucht
   const disease = record.addicted && !wasAddicted ? await addictionStarted(stat, name, today) : null
   if (name === 'Mibel-Absud') await mibelDoseTaken(stat)
   stat.markModified('addictions')

   const next = equipment.flatMap((item, index) => index !== body.index ? [item] : item.amount > 1 ? [{ ...item, amount: item.amount - 1 }] : [])
   stat.equipment = next as typeof stat.equipment
   stat.burden = calcBurden(stat.carryingCapacity, carriedEquipmentWeight(next))
   await saveStats(stat)
   res.json({ ...buildStatResponse(stat), effects: await listEffects(stat._id, userId),
      outcome: { effect, check, level, addicted: record.addicted, addictionCheck, disease } })
}

// The addiction check of a dose (S. 301): a W20 against the drug's range, or a Selbstbeherrschung check (Schwarzer Wein).
// Only one check per dose: the dose marks it as pending.
export async function addictionCheck(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   const context = await bookContext(stat)
   const body = req.body as { drug: string; roll?: number; selfControl?: boolean }
   const rule = drugRuleFor(body.drug)
   const record = (stat.addictions as unknown as AddictionRecord[]).find((entry) => entry.drug === body.drug)
   if (!rule || !record || !record.checkPending) throw new BadRequestError('No addiction check is due for this drug.')
   if (rule.addiction.kind === 'roll') {
      if (!body.roll || body.roll < 1 || body.roll > 20) throw new BadRequestError('Roll a W20 for the addiction check.')
      record.addicted = addictedByRoll(rule.addiction, body.roll)
   } else if (rule.addiction.kind === 'selfControl') {
      if (body.selfControl === undefined) throw new BadRequestError('Roll Selbstbeherrschung for the addiction check.')
      record.addicted = !body.selfControl
   }
   record.checkPending = false
   if (record.addicted) record.nextDoseBy = nextDoseBy(rule.need, context.calendarDay)
   stat.markModified('addictions')
   const disease = record.addicted ? await addictionStarted(stat, body.drug, context.calendarDay) : null
   await saveStats(stat)
   res.json({ ...buildStatResponse(stat), addicted: record.addicted, disease })
}

// Berauscht wears off 1 level per 2 hours (S. 301); the app has days only, so a new in-game day ends it (user decision)
export async function soberOnNewDay(statIds: unknown[]) {
   const stats = await Stats.find({ _id: { $in: statIds }, 'combatConditions.Berauscht': { $gt: 0 } })
   for (const stat of stats) {
      stat.combatConditions = { ...(stat.combatConditions ?? {}), Berauscht: 0 }
      stat.markModified('combatConditions')
      await saveStats(stat)
   }
}
