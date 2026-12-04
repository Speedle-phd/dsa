import type { Request, Response } from 'express'
import { Companion } from '@/models/companion.model'
import { bestLaboratory, laboratoryModifier } from '@/utils/alchemy'
import { BadRequestError, UnauthorizedError } from '@/utils/appError'
import { calcBaseAttributes, calcBurden } from '@/utils/baseAttributes'
import { bookContext } from '@/utils/bookContext'
import { adjustHealth } from '@/utils/combatRules'
import { carriedEquipmentWeight } from '@/utils/equipmentPurchase'
import { creationCost, homunculusFromCreator, homunculusRecipe, homunculusSpecies, weeksWithoutBath } from '@/utils/herbs/homunculus'
import { adjustPurse } from '@/utils/purseAdjustment'
import { findStatsForUser, saveStats } from '@/utils/statsPersistence'
import { buildStatResponse } from '@/views/statsView'
import type { z } from 'zod'
import type { createHomunculusSchema, homunculusBathSchema, homunculusDecaySchema } from '@/validations/homunculusValidation'
import { companionList } from './companionController'

// Der Alraunige Homunculus (AdK S. 241–247; docs/dsa5/rules/herbs/plant-creatures.md). User decisions (Nov 2026): creation
// and upkeep are built; the blood and AsP cost is rolled and applied to the creator.

async function owner(req: Request) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   return { stat, userId: req.user._id }
}

function loseHealth(stat: Awaited<ReturnType<typeof owner>>['stat'], amount: number, reason: string) {
   if (stat.health.current - amount <= 0) throw new BadRequestError(reason)
   const result = adjustHealth(stat.health.current, stat.health.max, 'damage', amount)
   if (!result.ok) throw new BadRequestError('The LeP values of this hero are invalid.')
   stat.health.current = result.current
   stat.pain = result.pain
}

// The creation brew (S. 244–245): Berufsgeheimnis and Homunculusbindung (without it the brew fails), Alchimie −4 with an
// archaic lab or better, 500 S per ingredient level, an Alraune, blood (own 2W6+6 LeP per level, a caster's blood or own
// again) and alchimica worth 2W6 AsP per level (a caster pays them; otherwise they are part of the bought ingredients, app
// choice). The client rolls the check; a botch still creates it, but it refuses obedience and flees.
export async function createHomunculus(req: Request, res: Response) {
   const { stat, userId } = await owner(req)
   const body = req.body as z.infer<typeof createHomunculusSchema>
   const context = await bookContext(stat)
   if (!context.rules.adk) throw new BadRequestError('The Alrauniger Homunculus is from Archiv der Kräuter, which is not switched on for this hero.')
   if (!stat.generalSpecialAbilities.includes(homunculusRecipe.secret)) throw new BadRequestError(`The recipe is a Berufsgeheimnis (${homunculusRecipe.secret}, AdK S. 244).`)
   if (!stat.generalSpecialAbilities.includes(homunculusRecipe.binding)) throw new BadRequestError('Without Homunculusbindung the brew fails (AdK S. 246).')
   if (await Companion.exists({ statsId: stat._id, userId, familiar: true })) throw new BadRequestError('A familiar and a homunculus cannot be bound at the same time (AdK S. 246).')
   if (await Companion.exists({ statsId: stat._id, userId, species: homunculusSpecies })) throw new BadRequestError('To bind another homunculus, the old one must be destroyed first (AdK S. 245).')
   const owned = stat.equipment.filter((item) => item.amount > 0).map((item) => item.item)
   if (laboratoryModifier(bestLaboratory(owned), homunculusRecipe.laboratory) === null) throw new BadRequestError('The creation needs at least an Archaisches Labor (AdK S. 244).')
   const cost = creationCost(body.level, body.ownCasterBlood, body.bloodRolls, body.powerRolls)
   if (!cost) throw new BadRequestError('Roll the blood and power dice of every ingredient level (2W6 each).')

   // Ingredients: the Alraune, the silver, the blood and the power are spent, also on a failure (S. 271)
   let equipment = stat.toObject().equipment
   const alraune = equipment.findIndex((item) => item.item === 'Alraune' && item.amount > 0)
   if (alraune < 0) throw new BadRequestError('The creation needs a fresh Alraune resembling the creator (AdK S. 244).')
   equipment = equipment.flatMap((item, index) => index !== alraune ? [item] : item.amount > 1 ? [{ ...item, amount: item.amount - 1 }] : [])
   const paid = adjustPurse(stat.purse, { direction: 'lose', coins: { dukaten: 0, silbertaler: body.level * homunculusRecipe.costPerLevel, heller: 0, kreuzer: 0 } })
   if (!paid.ok) throw new BadRequestError('Not enough money for the ingredients.')
   loseHealth(stat, cost.health, 'The blood would cost the creator too many LeP (AdK S. 244).')
   const caster = stat.mana.max > 0
   if (caster) {
      if (stat.mana.current < cost.power) throw new BadRequestError('Not enough AsP for the alchimica of this level (AdK S. 244).')
      stat.mana.current -= cost.power
   }
   stat.purse = paid.purse
   stat.equipment = equipment
   stat.burden = calcBurden(stat.carryingCapacity, carriedEquipmentWeight(equipment))

   let quality: number | null = null
   if (body.success || body.botch) {
      // The ingredient level caps the QS (RW S. 271); a botch counts as created with QS 1 (app choice)
      quality = body.botch ? 1 : Math.max(1, Math.min(body.quality, body.level))
      const soulPowerBase = calcBaseAttributes.soulPower(stat.soulPower.value, stat.courage, stat.wisdom, stat.intuition, 0)
      const homunculus = homunculusFromCreator({ talents: stat.talents, wisdom: stat.wisdom, healthMax: stat.health.max, soulPowerBase },
         quality, body.name, context.calendarDay, body.botch)
      await Companion.create({ ...homunculus, statsId: stat._id, userId })
   }
   await saveStats(stat)
   res.json({ ...buildStatResponse(stat), ...(await companionList(stat._id, userId)),
      outcome: { quality, rebellious: body.botch, health: cost.health, power: caster ? cost.power : null } })
}

async function ownedHomunculus(stat: { _id: unknown }, userId: string, companionId: string) {
   const companion = await Companion.findOne({ _id: companionId, statsId: stat._id, userId, species: homunculusSpecies })
   if (!companion || !companion.homunculus) throw new BadRequestError('This homunculus is not recorded.')
   return companion
}

// A blood bath (S. 245): 6 LeP of the creator, the homunculus regains 1W6 LeP in 6 hours and does not decay this week
export async function homunculusBath(req: Request, res: Response) {
   const { stat, userId } = await owner(req)
   const body = req.body as z.infer<typeof homunculusBathSchema>
   const companion = await ownedHomunculus(stat, userId, body.companionId)
   loseHealth(stat, 6, 'The bath would cost the creator too many LeP (6 LeP, AdK S. 245).')
   companion.health.current = Math.min(companion.health.max, companion.health.current + body.roll)
   const today = (await bookContext(stat)).calendarDay
   companion.set('homunculus.lastBathDay', today)
   await companion.save()
   await saveStats(stat)
   res.json({ ...buildStatResponse(stat), ...(await companionList(stat._id, userId)) })
}

// The weekly decay (S. 246): 1W3 LeP per full week without a bath; the weeks counted are then settled
export async function homunculusDecay(req: Request, res: Response) {
   const { stat, userId } = await owner(req)
   const body = req.body as z.infer<typeof homunculusDecaySchema>
   const companion = await ownedHomunculus(stat, userId, body.companionId)
   const today = (await bookContext(stat)).calendarDay
   const weeks = weeksWithoutBath(companion.homunculus!, today)
   if (!weeks || body.rolls.length !== weeks) throw new BadRequestError('Roll 1W3 for each full week without a blood bath.')
   const loss = body.rolls.reduce((sum, roll) => sum + roll, 0)
   companion.health.current = Math.max(0, companion.health.current - loss)
   companion.set('homunculus.lastBathDay', (companion.homunculus!.lastBathDay ?? 0) + weeks * 7)
   await companion.save()
   res.json({ ...(await companionList(stat._id, userId)), loss })
}
