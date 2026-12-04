import type { Request, Response } from 'express'
import { BadRequestError, ForbiddenError, UnauthorizedError } from '@/utils/appError'
import { bestLaboratory, brewedQuality, brewPlan, brewRecipe, ingredientValue, isTypicalIngredient } from '@/utils/alchemy'
import { calcBurden } from '@/utils/baseAttributes'
import { bookContext } from '@/utils/bookContext'
import { basePlacements, isContainer } from '@/utils/containers'
import { carriedEquipmentWeight, purchaseEquipment } from '@/utils/equipmentPurchase'
import { adjustPurse } from '@/utils/purseAdjustment'
import { isSpoiled } from '@/utils/herbs/shelfLife'
import { findStatsForActor, findStatsForUser, saveStats } from '@/utils/statsPersistence'
import { brewElixirSchema, freeBrewingSchema } from '@/validations/alchemyValidation'
import { buildStatResponse } from '@/views/statsView'

// source: DSA5 Regelwerk, S. 270–272. The client rolls the Alchimie check; the server checks recipe, lab, ingredients and AsP,
// charges the ingredients (lost on a failure) and adds a successful elixir with its QS (capped by the ingredient level).
export async function brewElixir(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   const { elixir, level, asp, success, quality, placement, substitution, ingredientItems } = brewElixirSchema.parse(req.body)
   if (!stat.generalSpecialAbilities.includes(`Berufsgeheimnis (${elixir})`)) throw new BadRequestError(`The recipe ${elixir} is a Berufsgeheimnis (S. 215, 270).`)
   const owned = stat.equipment.filter((item) => item.amount > 0).map((item) => item.item)
   // Archiv der Kräuter adds its alchemical recipes (AdK S. 158–178) for heroes with the book switched on
   const { rules, calendarDay } = await bookContext(stat)
   if (substitution && !(rules.adk && stat.generalSpecialAbilities.includes('Alchimistische Äquivalenzlehre'))) {
      throw new BadRequestError('Substituting ingredients needs the special ability Alchimistische Äquivalenzlehre (AdK S. 297).')
   }
   // Free brewing (REMINDER #3, user decision Nov 2026): the GM waives the ingredient cost, so nothing is paid or used up
   const free = stat.freeBrewing ?? false
   if (free && ingredientItems.length) throw new BadRequestError('Free brewing: no ingredients are paid or used up.')
   let equipment = stat.toObject().equipment
   // Owned typical ingredients (user decision, Nov 2026): used up (also on a failure, S. 271) and their store value is taken
   // off the level cost
   const used = new Map<number, number>()
   let ownedValue = 0
   if (ingredientItems.length) {
      const typical = brewRecipe(elixir, rules.adk)?.ingredients ?? []
      for (const { index, item, amount } of ingredientItems) {
         const entry = equipment[index]
         if (used.has(index) || !entry || entry.item !== item || entry.amount < amount) throw new BadRequestError('This item is no longer in the equipment.')
         if (!isTypicalIngredient(typical, entry.item)) throw new BadRequestError(`${entry.item} is not a typical ingredient of ${elixir}.`)
         if (entry.herb && isSpoiled(entry.herb, rules, calendarDay)) throw new BadRequestError(`${entry.item} is spoiled (AdK S. 284).`)
         const value = ingredientValue(entry.item, entry.herb?.form)
         if (value === null) throw new BadRequestError(`${entry.item} has no price in the books, so it cannot pay for ingredients.`)
         ownedValue += value * amount
         used.set(index, amount)
      }
      equipment = equipment.flatMap((item, slot) => {
         const amount = used.get(slot)
         return amount === undefined ? [item] : item.amount > amount ? [{ ...item, amount: item.amount - amount }] : []
      })
   }
   const planned = brewPlan({ elixir, level, asp, laboratory: bestLaboratory(owned), adk: rules.adk, substitution, ownedValue })
   const plan = free ? { ...planned, ingredientCost: 0 } : planned
   if (!(basePlacements as readonly string[]).includes(placement) && !(isContainer(placement) && owned.includes(placement))) {
      throw new BadRequestError('Choose a valid placement for the elixir.')
   }
   if (asp) {
      // source: DSA5 Regelwerk, S. 271 (charging with AsP needs a crushed Alraune)
      if (!stat.isSorcerer || asp > stat.mana.current) throw new BadRequestError('Not enough AsP to charge the brew.')
      const index = equipment.findIndex((item) => item.item === 'Alraune' && item.amount > 0)
      if (index < 0) throw new BadRequestError('Charging with AsP uses up an Alraune (S. 271).')
      equipment = equipment.flatMap((item, slot) => slot !== index ? [item] : item.amount > 1 ? [{ ...item, amount: item.amount - 1 }] : [])
      stat.mana.current -= asp
   }
   if (success) {
      const qs = brewedQuality(quality, level)
      const bought = purchaseEquipment(stat.purse, equipment, {
         item: `${elixir} (QS ${qs})`, category: 'Alchimica', unitWeight: 0, amount: 1, carriedOn: placement,
         unitPriceSilbertaler: plan.ingredientCost, quality: qs,
      })
      if (!bought.ok) throw new BadRequestError('Not enough money for the ingredients.')
      stat.purse = bought.purse
      equipment = bought.equipment
   } else if (plan.ingredientCost > 0) {
      // in Heller: a saving can leave tenths of a Silbertaler (AdK S. 297)
      const paid = adjustPurse(stat.purse, { direction: 'lose', coins: { dukaten: 0, silbertaler: 0, heller: Math.round(plan.ingredientCost * 10), kreuzer: 0 } })
      if (!paid.ok) throw new BadRequestError('Not enough money for the ingredients.')
      stat.purse = paid.purse
   }
   stat.equipment = equipment
   stat.burden = calcBurden(stat.carryingCapacity, carriedEquipmentWeight(equipment))
   await saveStats(stat)
   res.json({ ...buildStatResponse(stat), brewed: success ? brewedQuality(quality, level) : null })
}

// Free brewing (REMINDER #3, user decision Nov 2026: per hero). The party GM switches it for a member; a hero without a
// party switches it itself. A party member cannot grant it to itself.
export async function setFreeBrewing(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const { stat, actor } = await findStatsForActor(req.params.id, req.user._id)
   const { freeBrewing } = freeBrewingSchema.parse(req.body)
   if (actor === 'owner' && (await bookContext(stat)).source === 'party') throw new ForbiddenError('In a party, the GM decides about free brewing.')
   stat.freeBrewing = freeBrewing
   await saveStats(stat)
   res.json(buildStatResponse(stat))
}
