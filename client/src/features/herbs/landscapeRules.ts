import { toAventurianDate } from '@/features/books/aventurianCalendar'
import type { FoodRegion } from '@/features/books/bookApi'
import type { MonthKey, PoisonMushroom, WildFood } from './herbApi'

// Client helpers for the GM material of Archiv der Kräuter (AdK S. 213–234, 282–283)

// Month events in calendar order: Praios … Rahja, Namenlose Tage, then full and new moon
export const monthOrder: MonthKey[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'fullMoon', 'newMoon']

// The month key of an in-game day (no date → no current month). The calendar has no moon phases, so full and new moon are
// never "current" (app choice).
export function currentMonthKey(calendarDay: number | null): MonthKey | null {
   if (calendarDay === null) return null
   return String(toAventurianDate(calendarDay).month) as MonthKey
}

// source: Archiv der Kräuter, S. 214 (2W6 → effect of an everyday poisonous mushroom)
export function mushroomForRoll(mushrooms: readonly PoisonMushroom[], total: number) {
   return mushrooms.find((mushroom) => total >= mushroom.roll[0] && total <= mushroom.roll[1]) ?? null
}

// source: Archiv der Kräuter, S. 282–283 (the wild food plants of a region)
export const wildFoodIn = (food: readonly WildFood[], region: FoodRegion | null) => region ? food.filter((entry) => entry.regions.includes(region)) : [...food]
