import type { Request, Response } from 'express'
import { isValidObjectId } from 'mongoose'
import { Disease, type IDiseaseDocument } from '@/models/disease.model'
import { Stats, type IStatsDocument } from '@/models/stats.model'
import { BadRequestError, NotFoundError, UnauthorizedError } from '@/utils/appError'
import { bookContext } from '@/utils/bookContext'
import type { BookRules } from '@/utils/bookRules'
import { adjustHealth } from '@/utils/combatRules'
import { diseaseByKey, diseases, type Disease as DiseaseEntry } from '@/utils/diseases/diseaseCatalog'
import { baseRecipes, riskTables } from '@/utils/herbs/everydayRemedies'
import {
   belmartDosesThisWeek, belmartFeverByRoll, conditionsOnDay, courseOf, damageOnDay, damageTotal, diseaseCheck, diseaseResistance, endDay,
   halved, infectedByRoll, initialLength, isOver, openDays, outbreakDue, purpurAddicted, recheckAllowed, recheckBonus, shortened, stepped,
   type Course,
} from '@/utils/diseases/diseaseRules'
import { conditionalResistances } from '@/utils/entryDerivedValues'
import { applyDrugConditions, type AddictionRecord, type ConditionLevels } from '@/utils/herbs/drugs'
import { normalizeStatuses } from '@/utils/statusRules'
import { findStatsForActor, findStatsForUser, saveStats } from '@/utils/statsPersistence'
import { buildStatResponse } from '@/views/statsView'
import type { z } from 'zod'
import type { diseaseActionSchema, infectSchema } from '@/validations/diseaseValidation'

// Diseases of a hero (DSA5 Regelwerk, S. 343–344; Archiv der Kräuter, S. 302–304; docs/dsa5/rules/herbs/diseases.md).
// User decisions (Nov 2026): tracked per hero with a daily button; the player and the party GM infect; mechanical
// causes (Belmart, Purpurmohn, addictions) start diseases.

const rollDie = (sides: number) => 1 + Math.floor(Math.random() * sides)
// Guruk-Phaor turns its victim into a tree (AdK S. 303–304); the app marks it with these statuses (app choice)
const treeStatuses = ['Bewegungsunfähig', 'Handlungsunfähig']

// Which diseases a hero may catch with its book rules: core diseases always, the AdK ones with `adk`, the Sucht ones with `addiction`
export const diseaseAllowed = (disease: DiseaseEntry, rules: BookRules) =>
   disease.group === 'core' || (disease.group === 'adk' ? rules.adk : rules.addiction)

const ownerOf = (stat: IStatsDocument) => stat.userId

export async function diseaseRecords(stat: IStatsDocument) {
   return Disease.find({ statsId: stat._id, userId: ownerOf(stat) }).sort({ createdAt: 1 })
}

function view(record: IDiseaseDocument, today: number | null) {
   const disease = diseaseByKey(record.disease)
   const course = disease && record.course ? courseOf(disease, record.course) : null
   const nextDice = course && record.pausedDays === 0 ? damageOnDay(course, record.day + 1, record.dayDice) : null
   return {
      _id: String(record._id), disease: record.disease, course: record.course, source: record.source,
      infectedDay: record.infectedDay, outbreakDay: record.outbreakDay, brokeOut: record.brokeOut, transformed: record.transformed,
      day: record.day, length: record.length, pausedDays: record.pausedDays, lessDamage: record.lessDamage,
      dayDice: record.dayDice.map((entry) => ({ day: entry.day, dice: entry.dice })), appliedConditions: { ...(record.appliedConditions ?? {}) },
      rechecks: record.rechecks, endDay: endDay(record),
      // What the next "day" click does, and whether it is open yet (one per in-game day with a calendar)
      openDays: openDays(record, today), nextDice: record.pausedDays > 0 ? null : nextDice, nextPaused: record.pausedDays > 0,
      outbreakDue: outbreakDue(record, today), recheckAllowed: recheckAllowed(record, today),
   }
}

export async function diseaseList(stat: IStatsDocument, today: number | null) {
   return (await diseaseRecords(stat)).map((record) => view(record, today))
}

// The hero's ZK/SK against a disease (RW S. 343) with Krankheitsresistenz / Krankheitsanfällig (RW S. 167, 172)
function resistanceOf(stat: IStatsDocument, disease: DiseaseEntry, bonus = 0) {
   const response = buildStatResponse(stat).stats
   const diseaseBonus = conditionalResistances(stat).filter((entry) => entry.against === 'disease').reduce((sum, entry) => sum + entry.value, 0)
   return diseaseResistance(disease, { toughness: response.toughness.max, soulPower: response.soulPower.max, diseaseBonus }) + bonus
}

function addConditions(stat: IStatsDocument, record: IDiseaseDocument, levels: ConditionLevels) {
   if (!Object.keys(levels).length) return
   stat.combatConditions = applyDrugConditions(stat.combatConditions ?? {}, levels)
   stat.markModified('combatConditions')
   record.appliedConditions = applyDrugConditions(record.appliedConditions ?? {}, levels)
   record.markModified('appliedConditions')
}

function removeConditions(stat: IStatsDocument, record: IDiseaseDocument) {
   const applied = record.appliedConditions ?? {}
   if (!Object.values(applied).some((value) => (value ?? 0) > 0)) return
   stat.combatConditions = applyDrugConditions(stat.combatConditions ?? {}, {}, applied)
   stat.markModified('combatConditions')
   record.appliedConditions = {}
   record.markModified('appliedConditions')
}

const setStatuses = (stat: IStatsDocument, statuses: string[]) => { stat.statuses = normalizeStatuses(statuses) }

// The disease breaks out (RW S. 343): the hero gets the status Krank, except for Guruk-Phaor (AdK S. 304)
function breakOut(stat: IStatsDocument, record: IDiseaseDocument, disease: DiseaseEntry) {
   record.brokeOut = true
   if (!disease.magical && !(stat.statuses ?? []).includes('Krank')) setStatuses(stat, [...(stat.statuses ?? []), 'Krank'])
}

// The course is known (check, GM decision): its length, and the outbreak when the incubation is over
function resolveCourse(stat: IStatsDocument, record: IDiseaseDocument, disease: DiseaseEntry, course: Course, today: number | null) {
   record.course = course
   const days = courseOf(disease, course).days
   const transform = days !== null && typeof days === 'object' ? (days.transform === '1W6' ? rollDie(6) : rollDie(6) + rollDie(6)) : undefined
   record.length = initialLength(disease, course, transform)
   if (disease.incubationDays === 0 || outbreakDue(record, today)) breakOut(stat, record, disease)
}

const isActive = (record: IDiseaseDocument) => record.brokeOut && !record.transformed

// The disease is over or cured: its conditions go, Krank goes when no other disease is active.
// Guruk-Phaor at the end of its course: Baumartig instead (AdK S. 304).
async function finish(stat: IStatsDocument, record: IDiseaseDocument, disease: DiseaseEntry, cured: boolean) {
   removeConditions(stat, record)
   if (disease.key === 'gurukPhaor' && !cured && !record.transformed) {
      record.transformed = true
      setStatuses(stat, [...(stat.statuses ?? []), ...treeStatuses])
      await record.save()
      return { transformed: true, onceInLife: false }
   }
   if (record.transformed) setStatuses(stat, (stat.statuses ?? []).filter((status) => !treeStatuses.includes(status)))
   await record.deleteOne()
   const others = (await diseaseRecords(stat)).filter((entry) => String(entry._id) !== String(record._id))
   const sick = others.filter((entry) => isActive(entry) && !diseaseByKey(entry.disease)?.magical)
   if (!sick.length) setStatuses(stat, (stat.statuses ?? []).filter((status) => status !== 'Krank'))
   return { transformed: false, onceInLife: Boolean(disease.onceInLife) }
}

// Immunität gegen Krankheit (RW S. 167) and the once-in-a-life diseases (Sumpffieber, Zorganpocken, RW S. 344)
const immune = (stat: IStatsDocument, disease: DiseaseEntry) =>
   (stat.advantages ?? []).some((entry) => /^Immunität gegen Krankheit/.test(entry) && entry.includes(disease.name))

// A new record; the course is known (check or decision) or the check is left to the player (course null)
export async function startDisease(stat: IStatsDocument, disease: DiseaseEntry, today: number | null, source: IDiseaseDocument['source'], course: Course | null) {
   if (immune(stat, disease)) throw new BadRequestError('The hero is immune to this disease (Immunität).')
   if (await Disease.exists({ statsId: stat._id, userId: ownerOf(stat), disease: disease.key })) throw new BadRequestError('The hero already has this disease.')
   const record = new Disease({
      statsId: stat._id, userId: ownerOf(stat), disease: disease.key, source, infectedDay: today,
      outbreakDay: today === null ? null : today + disease.incubationDays, appliedConditions: {}, dayDice: [],
   })
   if (course) resolveCourse(stat, record, disease, course, today)
   await record.save()
   return record
}

// Belmartfieber lasts until every other disease is healed, then 3 more days (AdK S. 303)
async function settleFever(stat: IStatsDocument) {
   const records = await diseaseRecords(stat)
   const fever = records.find((entry) => entry.disease === 'belmartfieber' && entry.length === null && entry.course !== null && entry.brokeOut)
   if (!fever || records.some((entry) => entry !== fever && entry.disease !== 'belmartfieber' && entry.course !== null && !entry.transformed)) return
   fever.length = fever.day + 3
   await fever.save()
}

async function respond(res: Response, stat: IStatsDocument, today: number | null, outcome: Record<string, unknown> = {}) {
   await settleFever(stat)
   await saveStats(stat)
   res.json({ ...buildStatResponse(stat), diseases: await diseaseList(stat, today), outcome })
}

// Static reference: the disease catalog and the Alltagsarzneien (AdK S. 291–294); the client filters by the book rules
export function getDiseaseReference(_req: Request, res: Response) {
   res.json({ diseases, baseRecipes, riskTables })
}

export async function getDiseases(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   const context = await bookContext(stat)
   res.json({ diseases: await diseaseList(stat, context.calendarDay) })
}

// Infecting a hero: the owner or the GM of its party (user decision, Nov 2026)
export async function infect(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const { stat, actor } = await findStatsForActor(req.params.id, req.user._id)
   const context = await bookContext(stat)
   const body = req.body as z.infer<typeof infectSchema>
   const disease = diseaseByKey(body.disease)
   if (!disease || !diseaseAllowed(disease, context.rules)) throw new BadRequestError('This disease is not available with the book rules of this hero.')
   const today = context.calendarDay
   if (body.mode === 'cause') {
      // A W20 cause chance ("1–16 auf W20", RW S. 343): on a hit the hero is infected and the check follows
      const cause = disease.causes[body.cause]
      if (!cause || cause.from === undefined) throw new BadRequestError('This cause has no W20 chance.')
      if (!infectedByRoll(cause, body.roll)) return respond(res, stat, today, { infected: false, roll: body.roll })
      await startDisease(stat, disease, today, actor === 'gm' ? 'gm' : 'player', null)
      return respond(res, stat, today, { infected: true, roll: body.roll })
   }
   let course: Course | null = null
   let check: { success: boolean; target: number; resistance: number } | null = null
   if (body.mode === 'course') course = body.course
   if (body.mode === 'check') {
      const resistance = resistanceOf(stat, disease)
      const result = diseaseCheck(disease.level, resistance, body.rolls)
      if (!result) throw new BadRequestError('Roll three W20 for the disease check.')
      course = result.course
      check = { success: result.success, target: result.target, resistance }
   }
   await startDisease(stat, disease, today, actor === 'gm' ? 'gm' : 'player', course)
   await respond(res, stat, today, { infected: true, course, check })
}

async function ownedRecord(stat: IStatsDocument, diseaseId: unknown) {
   if (typeof diseaseId !== 'string' || !isValidObjectId(diseaseId)) throw new NotFoundError('Disease not found')
   const record = await Disease.findOne({ _id: diseaseId, statsId: stat._id, userId: ownerOf(stat) })
   if (!record) throw new NotFoundError('Disease not found')
   const disease = diseaseByKey(record.disease)
   if (!disease) throw new NotFoundError('Disease not found')
   return { record, disease }
}

function damage(stat: IStatsDocument, amount: number) {
   if (amount <= 0) return 0
   const result = adjustHealth(stat.health.current, stat.health.max, 'damage', amount)
   if (!result.ok) throw new BadRequestError('The LeP values of this hero are invalid.')
   stat.health.current = result.current
   stat.pain = result.pain
   return amount
}

// The actions of the hero's owner on one disease
export async function diseaseAction(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   const context = await bookContext(stat)
   const today = context.calendarDay
   const { record, disease } = await ownedRecord(stat, req.params.diseaseId)
   const body = req.body as z.infer<typeof diseaseActionSchema>
   const outcome: Record<string, unknown> = {}

   if (body.action === 'check' || body.action === 'course') {
      if (record.course !== null) throw new BadRequestError('The disease check of this disease is done.')
      let course: Course
      if (body.action === 'check') {
         const resistance = resistanceOf(stat, disease)
         const result = diseaseCheck(disease.level, resistance, body.rolls)
         if (!result) throw new BadRequestError('Roll three W20 for the disease check.')
         course = result.course
         outcome.check = { success: result.success, target: result.target, resistance }
      } else course = body.course
      resolveCourse(stat, record, disease, course, today)
      outcome.course = course
   } else if (body.action === 'outbreak') {
      // Without a calendar the player says when the incubation is over; with one the date decides
      if (record.course === null || record.brokeOut) throw new BadRequestError('This disease cannot break out now.')
      if (today !== null && !outbreakDue(record, today)) throw new BadRequestError('The incubation is not over yet.')
      breakOut(stat, record, disease)
   } else if (body.action === 'day') {
      if (!record.course || !isActive(record) || isOver(record)) throw new BadRequestError('This disease has no day to apply.')
      if (openDays(record, today) === 0) throw new BadRequestError('This day of the disease is already applied; advance the in-game date first.')
      record.processed += 1
      if (record.pausedDays > 0) {
         // Belmart (AdK S. 19): a day without symptoms that does not count towards the duration
         record.pausedDays -= 1
         outcome.paused = true
      } else {
         const course = courseOf(disease, record.course)
         const day = record.day + 1
         const dice = damageOnDay(course, day, record.dayDice)
         if (dice !== null) {
            const total = damageTotal(dice, body.rolls, record.lessDamage)
            if (total === null) throw new BadRequestError('Roll the damage dice of this day first.')
            outcome.damage = damage(stat, total)
         }
         addConditions(stat, record, conditionsOnDay(course, day))
         record.day = day
         outcome.day = day
      }
      if (isOver(record)) outcome.ended = await finish(stat, record, disease, false)
   } else if (body.action === 'hour') {
      // Damage per hour (Mordpilzbefall, AdK S. 304)
      const dice = record.course ? courseOf(disease, record.course).damage : null
      if (!dice || dice.per !== 'hour' || dice.dice === null || !isActive(record)) throw new BadRequestError('This disease has no damage per hour.')
      const total = damageTotal(dice.dice, body.rolls)
      if (total === null) throw new BadRequestError('Roll the damage dice first.')
      outcome.damage = damage(stat, total)
   } else {
      const cure = disease.cures.find((entry) => entry.key === body.cure)
      if (!cure || cure.action.kind === 'info') throw new BadRequestError('This treatment has no effect the app can apply.')
      if (!record.course || record.transformed) throw new BadRequestError('This disease cannot be treated now.')
      const action = cure.action
      let cured = false
      if (action.kind === 'shorten') record.length = shortened(record.length, record.day, action.days)
      if (action.kind === 'halve') record.length = halved(record.length, record.day)
      if (action.kind === 'lessDamage') record.lessDamage = Math.max(record.lessDamage, action.amount)
      if (action.kind === 'dayDice' && !record.dayDice.some((entry) => entry.day === action.day)) record.dayDice.push({ day: action.day, dice: action.dice })
      if (action.kind === 'cure') cured = true
      if (action.kind === 'step' || action.kind === 'recheck') {
         let weaker = true
         if (action.kind === 'recheck') {
            // Lungenpilz with Gulmond tea (AdK S. 304): ZK +1 for each repeat after the first
            if (!recheckAllowed(record, today)) throw new BadRequestError('The next repeat of the disease check is due 3 days after the last one.')
            if (!body.rolls) throw new BadRequestError('Roll three W20 for the disease check.')
            const resistance = resistanceOf(stat, disease, recheckBonus(record.rechecks))
            const result = diseaseCheck(disease.level, resistance, body.rolls)
            if (!result) throw new BadRequestError('Roll three W20 for the disease check.')
            outcome.check = { success: result.success, target: result.target, resistance }
            record.rechecks += 1
            record.lastRecheckDay = today
            weaker = !result.success
         }
         if (weaker) {
            const next = action.kind === 'recheck' ? { course: 'weak' as const, length: record.day + 7 } : stepped(disease, record)
            if (next === 'cured') cured = true
            else {
               // The weaker course: its conditions instead of the full course's (app choice)
               removeConditions(stat, record)
               record.course = next.course
               record.length = next.length
               const weak = courseOf(disease, 'weak')
               if (record.brokeOut && record.day >= (weak.conditionsFrom ?? 1)) addConditions(stat, record, weak.conditions)
               outcome.course = next.course
            }
         }
      }
      record.markModified('dayDice')
      if (cured) outcome.ended = await finish(stat, record, disease, true)
      else if (isOver(record)) outcome.ended = await finish(stat, record, disease, false)
   }
   if (!outcome.ended) await record.save()
   await respond(res, stat, today, outcome)
}

// Ending a disease by GM decision (prayers, conversion, magic): the owner or the party GM
export async function removeDisease(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const { stat } = await findStatsForActor(req.params.id, req.user._id)
   const context = await bookContext(stat)
   const { record, disease } = await ownedRecord(stat, req.params.diseaseId)
   const ended = await finish(stat, record, disease, true)
   await respond(res, stat, context.calendarDay, { ended })
}

// A new in-game day (party or solo calendar): diseases whose incubation is over break out (RW S. 343)
export async function diseasesOnNewDay(statIds: unknown[], today: number) {
   const records = await Disease.find({ statsId: { $in: statIds }, brokeOut: false, course: { $ne: null }, outbreakDay: { $lte: today } })
   const byHero = new Map<string, IDiseaseDocument[]>()
   for (const record of records) byHero.set(String(record.statsId), [...(byHero.get(String(record.statsId)) ?? []), record])
   for (const [statsId, list] of byHero) {
      const stat = await Stats.findById(statsId)
      if (!stat) continue
      for (const record of list) {
         const disease = diseaseByKey(record.disease)
         if (!disease) continue
         breakOut(stat, record, disease)
         await record.save()
      }
      await saveStats(stat)
   }
}

// ---- Causes with a mechanical trigger (user decision, Nov 2026); the server rolls them (the GM's roll in the book, app choice)

// Belmart eaten (AdK S. 19, 303): pauses every non-supernatural disease for a day, unless Belmartfieber stopped it from
// working; from the 2nd dose in a week a 1W20 lower than the doses of this week brings Belmartfieber
export async function belmartTaken(stat: IStatsDocument, rules: BookRules, today: number | null) {
   const records = await diseaseRecords(stat)
   const blocked = records.some((record) => record.disease === 'belmartfieber')
   let paused = 0
   if (!blocked) for (const record of records) {
      if (!isActive(record) || diseaseByKey(record.disease)?.magical) continue
      record.pausedDays += 1
      await record.save()
      paused += 1
   }
   if (today === null) return { paused, blocked, dosesThisWeek: null, roll: null, fever: false }
   stat.belmartDoses = [...(stat.belmartDoses ?? []), today].slice(-30)
   const dosesThisWeek = belmartDosesThisWeek(stat.belmartDoses, today)
   if (dosesThisWeek < 2 || blocked || !rules.adk) return { paused, blocked, dosesThisWeek, roll: null, fever: false }
   const roll = rollDie(20)
   const fever = belmartFeverByRoll(dosesThisWeek, roll)
   const disease = diseaseByKey('belmartfieber')
   if (fever && disease && !immune(stat, disease)) await startDisease(stat, disease, today, 'cause', null)
   return { paused, blocked, dosesThisWeek, roll, fever }
}

// Purpurmohn taken with the Sucht rules on (AdK S. 302): (earlier doses) × W6, any 6 means addiction and Purpursucht;
// an addict needs 1 dose every 2 days
export async function purpurmohnTaken(stat: IStatsDocument, today: number | null) {
   const records = stat.addictions as unknown as AddictionRecord[] & { push: (entry: AddictionRecord) => number }
   let record = records.find((entry) => entry.drug === 'Purpurmohn')
   if (!record) {
      records.push({ drug: 'Purpurmohn', doses: [], addicted: false, nextDoseBy: null })
      record = records[records.length - 1]
   }
   const earlier = record.doses.length
   record.doses = [...record.doses, today].slice(-30)
   let rolls: number[] = []
   if (!record.addicted && earlier > 0) {
      rolls = Array.from({ length: earlier }, () => rollDie(6))
      if (purpurAddicted(rolls)) {
         record.addicted = true
         const disease = diseaseByKey('purpursucht')
         if (disease && !immune(stat, disease) && !(await Disease.exists({ statsId: stat._id, userId: ownerOf(stat), disease: 'purpursucht' }))) {
            await startDisease(stat, disease, today, 'cause', null)
         }
      }
   }
   if (record.addicted) record.nextDoseBy = today === null ? null : today + 2
   stat.markModified('addictions')
   return { rolls, addicted: record.addicted }
}

// An addiction became active (AdK S. 302): Feuerschlick → Ilaris-Sucht, Mibel-Absud → Mibelsucht (check left to the player)
const addictionDiseases: Record<string, string> = { 'Feuerschlick-Essenz': 'ilarisSucht', 'Feuerschlick-Pulver': 'ilarisSucht', 'Mibel-Absud': 'mibelsucht' }
export async function addictionStarted(stat: IStatsDocument, drug: string, today: number | null) {
   const disease = diseaseByKey(addictionDiseases[drug] ?? '')
   if (!disease || immune(stat, disease)) return null
   if (await Disease.exists({ statsId: stat._id, userId: ownerOf(stat), disease: disease.key })) return null
   await startDisease(stat, disease, today, 'cause', null)
   return disease.key
}

// A dose of Mibel-Absud ends the Paralyse of Mibelsucht (AdK S. 302: "bauen sich … ab, sobald der Absud eingenommen wurde")
export async function mibelDoseTaken(stat: IStatsDocument) {
   const record = await Disease.findOne({ statsId: stat._id, userId: ownerOf(stat), disease: 'mibelsucht' })
   if (!record) return
   removeConditions(stat, record)
   await record.save()
}
