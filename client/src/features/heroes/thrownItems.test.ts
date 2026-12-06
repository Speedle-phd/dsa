import { describe, expect, it } from 'vitest'
import type { EquipmentEntry, Stats } from './statsApi'
import { improvisedThrowItems, improvisedThrowOption, isThrow, steinValues, validThrowRange } from './thrownItems'

const entry = (item: string, carriedOn = 'Equipped', amount = 1): EquipmentEntry => ({ item, carriedOn, amount, weight: 1, category: 'Waffen' })

describe('Improvised throw (user decisions, Dec 2026)', () => {
   it('offers equipped items that are not Wurfwaffen, containers or armor', () => {
      const gear = [entry('Dolch'), entry('Wurfdolch', 'Equipped', 3), entry('Lederrucksack'), entry('Lederrüstung'), entry('Seil', 'Other'), entry('Flasche')]
      expect(improvisedThrowItems(gear)).toEqual([{ index: 0, item: 'Dolch' }, { index: 5, item: 'Flasche' }])
   })
   it('suggests the Stein of the weapon table (S. 372)', () => {
      expect(steinValues()).toEqual({ damage: '1W6', range: '2/10/15' })
   })
   it('rolls on the Wurfwaffen FK with the GM values and counts as a throw', () => {
      const stats = { combatValues: [{ key: 'Wurfwaffen', attack: 11, parry: null }] } as unknown as Stats
      const option = improvisedThrowOption(stats, { index: 0, item: 'Dolch', damage: '1W6+1', range: ' 2/10/15', modifier: -2 })
      expect(option).toMatchObject({ technique: 'Wurfwaffen', kind: 'ranged', base: 11, range: '2/10/15', improvised: { modifier: -2 },
         damage: { count: 1, sides: 6, bonus: 1 }, slot: { index: 0, item: 'Dolch' } })
      expect(option && isThrow(option)).toBe(true)
      expect(improvisedThrowOption(stats, { index: 0, item: 'Dolch', damage: 'viel', range: '2-10', modifier: 0 })).toMatchObject({ damage: null, range: undefined })
   })
   it('needs a Wurfwaffen value', () => {
      expect(improvisedThrowOption({ combatValues: [] } as unknown as Stats, { index: 0, item: 'Dolch', damage: '1W6', range: '2/10/15', modifier: 0 })).toBeNull()
   })
   it('accepts ranges as three numbers', () => {
      expect(validThrowRange('5/25/40')).toBe(true)
      expect(validThrowRange('5/25')).toBe(false)
   })
})
