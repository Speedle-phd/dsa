import { foodRegionNames, foodRegions, wildFood } from '@/utils/herbs/landscapeCatalog'
import { searchRegions } from '@/utils/herbs/searchRegions'
import { artefactCraftAttempts, artefactCraftTalent, artefactObjects, commissionSurcharge, woodCatalog } from '@/utils/herbs/woodCatalog'
import type { Request, Response } from 'express'
import { livingLandscapes, poisonMushrooms, sacredPlants } from '@/utils/herbs/landscapeCatalog'
import { normalizeLocation, type HeroLocation } from '@/utils/herbs/location'
import { BadRequestError, UnauthorizedError } from '@/utils/appError'
import { applyCalendarAction, storedBookRules, type BookRules, type CalendarAction } from '@/utils/bookRules'
import { bookContext } from '@/utils/bookContext'
import { findStatsForUser, saveStats } from '@/utils/statsPersistence'
import { diseasesOnNewDay } from './diseaseController'
import { herbs } from '@/utils/herbs/herbCatalog'
import { herbEffectTypes, herbLandscapes, searchLandscapes } from '@/utils/herbs/herbTypes'
import { baseHours, generalSearchModifier, landscapeModifiers, weatherModifiers } from '@/utils/herbs/herbSearch'
import { coreShelfDays, plantParts, preserveCostKreuzer, rawShelfDays } from '@/utils/herbs/shelfLife'
import { craftModifier } from '@/utils/herbs/crafting'
import { recipes } from '@/utils/herbs/recipeCatalog'
import { isPlantRecipeKind } from '@/utils/herbs/recipeTypes'

export async function getBookContext(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   res.json(await bookContext(stat))
}

// Only for a hero without a party: in a party the GM sets rules and date
export async function updateBookSettings(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   if ((await bookContext(stat)).source === 'party') throw new BadRequestError('This hero plays in a party: its GM sets the rules and the date.')
   const { rules, calendar, location } = req.body as { rules?: Partial<BookRules>; calendar?: CalendarAction; location?: Partial<HeroLocation> }
   if (rules) stat.bookRules = { ...storedBookRules(stat.bookRules), ...rules }
   if (location) stat.location = normalizeLocation({ ...normalizeLocation(stat.location), ...location })
   if (calendar) {
      const next = applyCalendarAction(stat.calendarDay, calendar)
      if ('error' in next) throw new BadRequestError(next.error)
      // A new in-game day ends Berauscht (AdK S. 301: −1 level per 2 hours; user decision, Nov 2026)
      if (next.day !== null && stat.calendarDay !== null && stat.calendarDay !== undefined && next.day > stat.calendarDay && (stat.combatConditions?.Berauscht ?? 0) > 0) {
         stat.combatConditions = { ...stat.combatConditions, Berauscht: 0 }
         stat.markModified('combatConditions')
      }
      stat.calendarDay = next.day
   }
   await saveStats(stat)
   // Diseases whose incubation is over break out on the date (RW S. 343)
   if (calendar && stat.calendarDay !== null && stat.calendarDay !== undefined) await diseasesOnNewDay([stat._id], stat.calendarDay)
   res.json(await bookContext(stat))
}

// The plants of Archiv der Kräuter (Herbarium, store, Pflanzenkunde); static reference data
export function getHerbReference(_req: Request, res: Response) {
   res.json({ herbs, effectTypes: herbEffectTypes, landscapes: herbLandscapes,
      // Kräutersuche tables (AdK S. 277) for the search dialog; the server applies the same ones
      search: { landscapes: searchLandscapes, landscapeModifiers, weatherModifiers, generalSearchModifier, baseHours, regions: searchRegions },
      // Haltbarkeit (AdK S. 284–286): plant parts and methods, and the day counts the app uses
      shelfLife: { plantParts, coreShelfDays, rawShelfDays, preserveCostKreuzer },
      // Recipes (AdK S. 144–178) with the Pflanzenkunde modifier of plant recipes; the server applies the same one
      recipes: recipes.map((recipe) => ({ ...recipe, craftModifier: isPlantRecipeKind(recipe.kind) ? craftModifier(recipe) : null })),
      // Magic woods and wooden tradition artefacts (AdK S. 305–312)
      // Nahrung aus der Wildnis (AdK S. 282–283)
      wildFood, foodRegions, foodRegionNames,
      woods: woodCatalog, artefactObjects, artefactCraft: { attempts: artefactCraftAttempts, talent: artefactCraftTalent, commissionSurcharge } })
}

// GM material of Archiv der Kräuter (AdK S. 213–234): the Belebte Landschaften, poisonous mushrooms, sacred plants.
// The client shows it to the party's GM and to solo heroes (user decision, Nov 2026).
export function getLandscapeReference(_req: Request, res: Response) {
   res.json({ settings: livingLandscapes, mushrooms: poisonMushrooms, sacredPlants })
}
