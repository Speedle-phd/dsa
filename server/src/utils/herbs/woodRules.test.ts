import { describe, expect, it } from 'vitest'
import { staffCapacity, staffVolumes } from '@/utils/characterEntryCatalog'
import { artefactObjects, woodCatalog, woodKeys } from './woodCatalog'
import { commissionPrice, findWood, flyingValues, materialPrice, staffCapacityFor, staffVolumeWithWood, woodCasting, woodEffect } from './woodRules'

const wood = (key: string) => {
   const found = findWood(key)
   if (!found) throw new Error(key)
   return found
}

describe('Magische und magieaffine Hölzer (AdK S. 307–308)', () => {
   it('lists the 15 woods of the table once, with Herstellung-Probe and price per Stein', () => {
      expect(woodCatalog.map((entry) => entry.key)).toEqual([...woodKeys])
      expect(wood('Ahorn')).toMatchObject({ craftModifier: 1, pricePerStone: 1 })
      expect(wood('Baum der Reisenden')).toMatchObject({ craftModifier: -2, pricePerStone: 8 })
      expect(wood('Bosparanie')).toMatchObject({ craftModifier: 0, pricePerStone: 1.5 })
      expect(wood('Dryadenholz')).toMatchObject({ craftModifier: 0, pricePerStone: 50 })
      expect(wood('Eisenbaum')).toMatchObject({ craftModifier: -2, pricePerStone: 12 })
      expect(wood('Zyklopenzeder')).toMatchObject({ craftModifier: 1, pricePerStone: 5 })
   })
   it('types table (S. 307): 7-attempt intervals, complexity; staff and flying devices are primitive', () => {
      expect(artefactObjects.find((object) => object.key === 'Fidel')).toMatchObject({ intervalHours: 10, complexity: 'komplex', secretAp: 1 })
      expect(artefactObjects.find((object) => object.key === 'Sippenchronik')).toMatchObject({ complexity: 'komplex', secretAp: 2 })
      expect(artefactObjects.filter((object) => object.role).every((object) => object.complexity === 'primitiv' && object.intervalHours === 6)).toBe(true)
      expect(artefactObjects.filter((object) => object.role).map((object) => object.key))
         .toEqual(['Hexenbesen', 'Wanderstab (2H)', 'Magierstab, kurz', 'Magierstab, mittel', 'Magierstab, lang (2H)'])
   })
})

describe('Wood and the Magierstab (AdK S. 309–310, Regelwerk S. 276)', () => {
   it('capacity 18: Blutulme +3, Dryadenholz +4, Walnussbaum −2, no wood unchanged', () => {
      expect(staffCapacityFor(staffCapacity, 'Blutulme')).toBe(21)
      expect(staffCapacityFor(staffCapacity, 'Dryadenholz')).toBe(22)
      expect(staffCapacityFor(staffCapacity, 'Walnussbaum')).toBe(16)
      expect(staffCapacityFor(staffCapacity, null)).toBe(18)
   })
   it('volume: Steineiche Flammenschwert 6 instead of 7; Bosparanie +1 per SF except binding and Merkmalsfokus (Antimagie); Mammutbaum +1 each', () => {
      const owned = ['Bindung des Stabes', 'Flammenschwert', 'Merkmalsfokus (Antimagie)', 'Kraftfokus']
      expect(staffVolumeWithWood(owned, staffVolumes, null)).toBe(0 + 7 + 8 + 6)
      expect(staffVolumeWithWood(owned, staffVolumes, 'Steineiche')).toBe(0 + 6 + 8 + 6)
      expect(staffVolumeWithWood(owned, staffVolumes, 'Bosparanie')).toBe(0 + 8 + 8 + 7)
      expect(staffVolumeWithWood(owned, staffVolumes, 'Mammutbaum')).toBe(1 + 8 + 9 + 7)
      expect(staffVolumeWithWood(['Tradition (Gildenmagier)'], staffVolumes, 'Mammutbaum')).toBe(0)
   })
   it('AsP per Merkmal: Bosparanie Antimagie −2 and others +1; Geisterbuche Dämonisch −1, others +1; Walnussbaum Einfluss −2 only', () => {
      const bosparanie = woodEffect('Bosparanie', 'staff')
      expect(woodCasting(bosparanie, 'Antimagie').asp).toBe(-2)
      expect(woodCasting(bosparanie, 'Heilung').asp).toBe(1)
      expect(woodCasting(woodEffect('Geisterbuche', 'staff'), 'Dämonisch').asp).toBe(-1)
      expect(woodCasting(woodEffect('Geisterbuche', 'staff'), 'Objekt').asp).toBe(1)
      expect(woodCasting(woodEffect('Walnussbaum', 'staff'), 'Einfluss').asp).toBe(-2)
      expect(woodCasting(woodEffect('Walnussbaum', 'staff'), 'Objekt').asp).toBe(0)
   })
   it('Mammutbaum: Elementar (Humus) −1, Elementar (Eis) +3, another element ±0', () => {
      const mammoth = woodEffect('Mammutbaum', 'staff')
      expect(woodCasting(mammoth, 'Elementar', 'Humus').asp).toBe(-1)
      expect(woodCasting(mammoth, 'Elementar', 'Eis').asp).toBe(3)
      expect(woodCasting(mammoth, 'Elementar', 'Feuer').asp).toBe(0)
      expect(woodCasting(mammoth, 'Elementar').asp).toBe(0)
   })
   it('checks and botches: Eisenbaum Verwandlung +2 and botch from 18; Baum der Reisenden Sphären +1 and botch from 19; Zyklopenzeder Elementar −3', () => {
      expect(woodCasting(woodEffect('Eisenbaum', 'staff'), 'Verwandlung')).toEqual({ asp: 0, check: 2, botchFrom: 18 })
      expect(woodCasting(woodEffect('Eisenbaum', 'staff'), 'Objekt')).toEqual({ asp: 0, check: 0, botchFrom: 20 })
      expect(woodCasting(woodEffect('Baum der Reisenden', 'staff'), 'Sphären')).toEqual({ asp: 0, check: 1, botchFrom: 19 })
      expect(woodCasting(woodEffect('Zyklopenzeder', 'staff'), 'Elementar').check).toBe(-3)
      expect(woodCasting(woodEffect('Zyklopenzeder', 'staff'), 'Illusion').check).toBe(1)
   })
   it('Dryadenholz blocks Ewige Flamme and Flammenschwert; Steineiche Flammenschwert costs 2 AsP', () => {
      expect(woodEffect('Dryadenholz', 'staff').blockedSpells).toEqual(['Ewige Flamme', 'Flammenschwert'])
      expect(woodEffect('Steineiche', 'staff').staffSpellCost).toEqual({ Flammenschwert: 2 })
   })
})

describe('Wood and the flying device (AdK S. 309–310, Regelwerk S. 281)', () => {
   it('base 50 Meilen/h, 25 Stein, 1 AsP; Baum der Reisenden 55 / 30 / 2; Geisterbuche 62.5; Blutulme Fliegen +1', () => {
      expect(flyingValues(null)).toEqual({ speed: 50, load: 25, takeOffAsp: 1, flyingCheck: 0 })
      expect(flyingValues('Baum der Reisenden')).toEqual({ speed: 55, load: 30, takeOffAsp: 2, flyingCheck: 0 })
      expect(flyingValues('Geisterbuche').speed).toBe(62.5)
      expect(flyingValues('Blutulme').flyingCheck).toBe(1)
   })
   it('Mistel: Einfluss and Heilung −1 AsP, every other Merkmal +2', () => {
      const mistletoe = woodEffect('Mistel', 'flying')
      expect(woodCasting(mistletoe, 'Einfluss').asp).toBe(-1)
      expect(woodCasting(mistletoe, 'Heilung').asp).toBe(-1)
      expect(woodCasting(mistletoe, 'Verwandlung').asp).toBe(2)
      expect(woodCasting(woodEffect('Mistel', 'staff'), 'Verwandlung').asp).toBe(0)
   })
})

describe('Kosten von Traditionsartefakten (AdK S. 308)', () => {
   it('material = price per Stein × weight; commission = 375 S + material', () => {
      expect(materialPrice(wood('Blutulme'), 0.75)).toBe(6.75)
      expect(materialPrice(wood('Bosparanie'), 0.75)).toBe(1.13)
      expect(commissionPrice(wood('Dryadenholz'), 0.75)).toBe(412.5)
   })
})
