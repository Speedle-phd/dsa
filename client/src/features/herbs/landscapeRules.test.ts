import { describe, expect, it } from 'vitest'
import { fromAventurianDate } from '@/features/books/aventurianCalendar'
import type { PoisonMushroom, WildFood } from './herbApi'
import { currentMonthKey, monthOrder, mushroomForRoll, wildFoodIn } from './landscapeRules'

const mushroom = (name: string, roll: [number, number]): PoisonMushroom => ({ name, level: 1, roll, effect: { de: '', en: '' } })
// Rows of AdK S. 214 (2W6 ranges)
const mushrooms = [mushroom('Bleiche Alara', [2, 3]), mushroom('Ekelschwämmling', [4, 5]), mushroom('Falscher Pfeiferling', [6, 6]),
   mushroom('Fliegenpilz', [7, 8]), mushroom('Hexenpilz', [9, 9]), mushroom('Marbotäubling', [10, 10]), mushroom('Mishkarasch', [11, 11]),
   mushroom('Pockenpilz', [12, 12])]

describe('Belebte Landschaften im Lauf des Jahres (AdK S. 216–234)', () => {
   it('orders the twelve months, the Namenlose Tage and the moon phases', () => {
      expect(monthOrder).toHaveLength(15)
      expect(monthOrder.slice(-3)).toEqual(['12', 'fullMoon', 'newMoon'])
   })
   it('takes the month from the in-game date; no date, no month', () => {
      expect(currentMonthKey(fromAventurianDate({ year: 1040, month: 0, day: 1 }))).toBe('0')
      expect(currentMonthKey(fromAventurianDate({ year: 1040, month: 9, day: 30 }))).toBe('9')
      expect(currentMonthKey(fromAventurianDate({ year: 1040, month: 12, day: 5 }))).toBe('12')
      expect(currentMonthKey(null)).toBeNull()
   })
})

describe('Wirkung von alltäglichen Giftpilzen (AdK S. 214)', () => {
   it('2W6: 2–3 Bleiche Alara, 6 Falscher Pfeiferling, 8 Fliegenpilz, 12 Pockenpilz', () => {
      expect(mushroomForRoll(mushrooms, 2)?.name).toBe('Bleiche Alara')
      expect(mushroomForRoll(mushrooms, 3)?.name).toBe('Bleiche Alara')
      expect(mushroomForRoll(mushrooms, 6)?.name).toBe('Falscher Pfeiferling')
      expect(mushroomForRoll(mushrooms, 8)?.name).toBe('Fliegenpilz')
      expect(mushroomForRoll(mushrooms, 12)?.name).toBe('Pockenpilz')
      expect(mushroomForRoll(mushrooms, 13)).toBeNull()
   })
})

describe('Nahrung aus der Wildnis (AdK S. 282–283)', () => {
   const food: WildFood[] = [
      { name: 'Apfelbaum', aliases: '', group: 'Obst', pages: '201f', regions: ['north', 'middle', 'south'] },
      { name: 'Kokospalmen', aliases: '', group: 'Obst', pages: '196, 204', regions: ['deepSouth'] },
   ]
   it('filters by region; without a region the whole table', () => {
      expect(wildFoodIn(food, 'north').map((entry) => entry.name)).toEqual(['Apfelbaum'])
      expect(wildFoodIn(food, 'deepSouth').map((entry) => entry.name)).toEqual(['Kokospalmen'])
      expect(wildFoodIn(food, null)).toHaveLength(2)
   })
})
