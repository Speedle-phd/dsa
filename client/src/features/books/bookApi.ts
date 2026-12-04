import { useQuery } from '@tanstack/react-query'
import { axiosInstance } from '@/axios/axios'
import type { Party } from '@/features/parties/partyApi'
import { noOptionalRules, type BookRules } from './bookRules'

// Mirrors server/src/utils/herbItem.ts: plant items are raw, preserved or a product; days are in-game day numbers
// lasting: keeps for many years (AdK S. 285–286), never spoils
export type HerbItemState = { form: 'raw' | 'preserved' | 'product'; obtainedDay: number | null; keepsUntilDay: number | null; lasting?: boolean }

export type CalendarAction = { action: 'set'; day: number } | { action: 'advance'; days: number } | { action: 'clear' }

// Mirrors server/src/utils/herbs/location.ts: the current landscape type (herb search), wild-food region and Belebte
// Landschaft (AdK S. 213–283); for party members the setting is always null (GM material)
export type FoodRegion = 'north' | 'middle' | 'south' | 'deepSouth'
// searchRegion / searchSubregion: Fokusregel II (AdK S. 278–281), a region (and subregion) of the landscape type
export type HeroLocation = {
   landscape: string | null; region: FoodRegion | null; setting: string | null
   searchRegion: string | null; searchSubregion: string | null
}

// Mirrors server/src/controllers/bookController.ts: the party's rules and date while the hero plays in one
export type BookContext = {
   source: 'party' | 'hero'
   party: { _id: string; name: string } | null
   rules: BookRules
   calendarDay: number | null
   location: HeroLocation
}

export const bookContextKey = (statsId: string) => ['book-context', statsId] as const

export async function getBookContext(statsId: string) {
   return (await axiosInstance.get<BookContext>(`/api/stats/book-context/${statsId}`)).data
}
export async function updateBookSettings(statsId: string, change: { rules?: Partial<BookRules>; calendar?: CalendarAction; location?: Partial<HeroLocation> }) {
   return (await axiosInstance.put<BookContext>(`/api/stats/book-settings/${statsId}`, change)).data
}
export async function updatePartyRules(partyId: string, rules: Partial<BookRules>) {
   return (await axiosInstance.put<{ party: Party }>(`/api/parties/${partyId}/rules`, { rules })).data.party
}
export async function updatePartyCalendar(partyId: string, change: CalendarAction) {
   return (await axiosInstance.post<{ party: Party }>(`/api/parties/${partyId}/calendar`, change)).data.party
}

export async function updatePartyLocation(partyId: string, change: Partial<HeroLocation>) {
   return (await axiosInstance.put<{ party: Party }>(`/api/parties/${partyId}/location`, change)).data.party
}

// The optional rules in effect for a hero (all off while loading or without a hero)
export function useOptionalRules(statsId: string | undefined): BookRules {
   return useBookContext(statsId).data?.rules ?? noOptionalRules
}

export function useBookContext(statsId: string | undefined) {
   return useQuery({ queryKey: bookContextKey(statsId ?? ''), queryFn: () => getBookContext(statsId ?? ''), enabled: Boolean(statsId) })
}
