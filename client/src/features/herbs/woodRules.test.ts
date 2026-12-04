import { describe, expect, it } from 'vitest'
import type { Wood } from './herbApi'
import { commissionPrice, flyingValues, materialPrice, staffCapacityFor, staffVolumeWithWood, woodCasting, woodElements, woodEffect } from './woodRules'

// Rows of AdK S. 307–310 (values from the book, not from the server catalog)
const row = (key: string, pricePerStone: number, effects: Wood['effects']): Wood =>
   ({ key, page: 307, properties: { de: '', en: '' }, affinities: [], craftModifier: 0, pricePerStone, effects, reference: {} })
const woods = [
   row('Blutulme', 9, { staff: { volume: 3 }, flying: { flyingCheck: 1 } }),
   row('Walnussbaum', 2, { staff: { asp: { Einfluss: -2 }, volume: -2 } }),
   row('Steineiche', 5, { staff: { damage: 1, staffSpellCost: { Flammenschwert: 2 }, staffSpellVolume: { Flammenschwert: 6 } } }),
   row('Mammutbaum', 4, { staff: { asp: { 'Elementar (Humus)': -1, 'Elementar (Eis)': 3 }, abilityVolume: { extra: 1, except: [] } } }),
   row('Eisenbaum', 12, { staff: { check: { Verwandlung: 2 }, botchFrom: { Verwandlung: 18 } } }),
   row('Baum der Reisenden', 8, { flying: { speedPercent: 10, extraLoad: 5, takeOffAsp: 1 } }),
]
const volumes = { 'Bindung des Stabes': 0, Flammenschwert: 7, Kraftfokus: 6, Merkmalsfokus: 8 }

describe('Wooden staff (AdK S. 309–310, Regelwerk S. 276)', () => {
   it('capacity 18 → Blutulme 21, Walnussbaum 16, unknown wood 18', () => {
      expect(staffCapacityFor(18, woodEffect(woods, 'Blutulme', 'staff'))).toBe(21)
      expect(staffCapacityFor(18, woodEffect(woods, 'Walnussbaum', 'staff'))).toBe(16)
      expect(staffCapacityFor(18, woodEffect(woods, null, 'staff'))).toBe(18)
   })
   it('without a wood: the owned staff SF count with their volume, each Merkmalsfokus (S. 276–277)', () => {
      expect(staffVolumeWithWood(['Bindung des Stabes', 'Kraftfokus', 'Merkmalsfokus (Elementar)', 'Merkmalsfokus (Antimagie)', 'Fallen entschärfen'],
         volumes, {})).toBe(22)
   })
   it('volume: Steineiche Flammenschwert 6; Mammutbaum +1 per SF including the binding', () => {
      const owned = ['Bindung des Stabes', 'Flammenschwert', 'Kraftfokus', 'Tradition (Gildenmagier)']
      expect(staffVolumeWithWood(owned, volumes, {})).toBe(13)
      expect(staffVolumeWithWood(owned, volumes, woodEffect(woods, 'Steineiche', 'staff'))).toBe(12)
      expect(staffVolumeWithWood(owned, volumes, woodEffect(woods, 'Mammutbaum', 'staff'))).toBe(16)
   })
   it('casting: Walnussbaum Einfluss −2 AsP, Eisenbaum Verwandlung +2 with botch from 18, Mammutbaum Humus −1 / Eis +3', () => {
      expect(woodCasting(woodEffect(woods, 'Walnussbaum', 'staff'), 'Einfluss').asp).toBe(-2)
      expect(woodCasting(woodEffect(woods, 'Eisenbaum', 'staff'), 'Verwandlung')).toEqual({ asp: 0, check: 2, botchFrom: 18 })
      const mammoth = woodEffect(woods, 'Mammutbaum', 'staff')
      expect(woodElements(mammoth)).toEqual(['Humus', 'Eis'])
      expect(woodCasting(mammoth, 'Elementar', 'Eis').asp).toBe(3)
      expect(woodCasting(mammoth, 'Elementar', null).asp).toBe(0)
   })
})

describe('Wooden flying device (AdK S. 309, Regelwerk S. 281)', () => {
   it('50 Meilen/h, 25 Stein, 1 AsP; Baum der Reisenden 55 / 30 / 2; Blutulme Fliegen +1', () => {
      expect(flyingValues({})).toEqual({ speed: 50, load: 25, takeOffAsp: 1, flyingCheck: 0 })
      expect(flyingValues(woodEffect(woods, 'Baum der Reisenden', 'flying'))).toEqual({ speed: 55, load: 30, takeOffAsp: 2, flyingCheck: 0 })
      expect(flyingValues(woodEffect(woods, 'Blutulme', 'flying')).flyingCheck).toBe(1)
   })
})

describe('Kosten von Traditionsartefakten (AdK S. 308)', () => {
   it('a Blutulme staff of 0.75 Stein: material 6.75 S, commissioned 381.75 S', () => {
      expect(materialPrice(woods[0], 0.75)).toBe(6.75)
      expect(commissionPrice(woods[0], 0.75, 375)).toBe(381.75)
   })
})
