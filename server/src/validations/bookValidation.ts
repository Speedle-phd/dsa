import { z } from 'zod'
import { bookRuleKeys, maxCalendarDay, type BookRuleKey } from '@/utils/bookRules'
import { searchLandscapes } from '@/utils/herbs/herbTypes'
import { foodRegions } from '@/utils/herbs/landscapeCatalog'
import { settingKeys } from '@/utils/herbs/location'

// Any subset of the book rule switches (bookRules.ts); unknown keys are rejected
export const bookRulesSchema = z.object(
   Object.fromEntries(bookRuleKeys.map((key) => [key, z.boolean().optional()])) as Record<BookRuleKey, z.ZodOptional<z.ZodBoolean>>,
).strict()

// In-game date: set a day number, move it by days (a year at most per step), or clear it
export const calendarActionSchema = z.discriminatedUnion('action', [
   z.object({ action: z.literal('set'), day: z.number().int().min(0).max(maxCalendarDay) }),
   z.object({ action: z.literal('advance'), days: z.number().int().min(-365).max(365).refine((days) => days !== 0, 'Nothing to change.') }),
   z.object({ action: z.literal('clear') }),
])

export const partyRulesSchema = z.object({ rules: bookRulesSchema })

// The current location (AdK S. 213–283): any part may be set or cleared
export const locationSchema = z.object({
   landscape: z.enum(searchLandscapes).nullable().optional(),
   region: z.enum(foodRegions).nullable().optional(),
   setting: z.string().refine((key) => settingKeys.includes(key), 'Unknown setting.').nullable().optional(),
   // Fokusregel II: checked against the landscape when stored (location.ts normalizeLocation)
   searchRegion: z.string().trim().min(1).max(160).nullable().optional(),
   searchSubregion: z.string().trim().min(1).max(160).nullable().optional(),
}).strict()

// A hero without a party: its own switches and date
export const bookSettingsSchema = z.object({
   rules: bookRulesSchema.optional(),
   calendar: calendarActionSchema.optional(),
   location: locationSchema.optional(),
}).refine((value) => value.rules !== undefined || value.calendar !== undefined || value.location !== undefined, { message: 'Nothing to change.' })
