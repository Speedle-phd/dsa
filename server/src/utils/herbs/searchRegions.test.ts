import { describe, expect, it } from 'vitest'
import { landscapeModifiers } from './herbSearch'
import { searchLandscapes } from './herbTypes'
import { normalizeLocation } from './location'
import { regionalModifier, searchRegions } from './searchRegions'

describe('Kräutersuche in spezifischen Regionen (Fokusregel II, AdK S. 278–281)', () => {
   it('covers the 8 landscape types; their modifiers match S. 277 except Grasländer (S. 277 ±0, S. 279 −1, a book discrepancy)', () => {
      expect(searchRegions.map((table) => table.landscape)).toEqual([...searchLandscapes])
      const differing = searchRegions.filter((table) => table.modifier !== landscapeModifiers[table.landscape])
      expect(differing.map((table) => [table.landscape, landscapeModifiers[table.landscape], table.modifier])).toEqual([['Grasländer, Heiden und Steppen', 0, -1]])
   })
   it('regions per landscape: Hoher Norden 3, Grasländer 4, Sümpfe 2, Wälder 4, Regenwälder 6, Gebirge 3, Wüsten 2, Maraskan 1', () => {
      expect(searchRegions.map((table) => table.regions.length)).toEqual([3, 4, 2, 4, 6, 3, 2, 1])
   })
   it('book values: Ewiges Eis −5, Grimmfrostöde −6, Yeti-Land −7, Reichsforst +3, Totenmoor −3, Gorische Wüste −6', () => {
      expect(regionalModifier('Hoher Norden', 'Ewiges Eis', null)).toBe(-5)
      expect(regionalModifier('Hoher Norden', 'Ewiges Eis', 'Grimmfrostöde')).toBe(-6)
      expect(regionalModifier('Hoher Norden', 'Ewiges Eis', 'Yeti-Land und nördlich davon')).toBe(-7)
      expect(regionalModifier('Wälder', 'Mittelländische Wälder (gemäßigtes und tobrisches Klima)', 'Reichsforst')).toBe(3)
      expect(regionalModifier('Sümpfe, Marschen und Moore', 'Nördliche Feuchtländer', 'Totenmoor')).toBe(-3)
      expect(regionalModifier('Wüstenrandgebiete und Wüsten', 'Wüste', 'Gorische Wüste')).toBe(-6)
      expect(regionalModifier('Maraskan', 'Insel Maraskan mit dazugehörigen Inseln', null)).toBe(-2)
   })
   it('the same subregion name can sit in several regions (Hochland von H’Rabaal: −2, −1, ±0, −2)', () => {
      expect(['Überhoher Regenwald', 'Mittelhoher Regenwald', 'Halbhoher Regenwald', 'Nebelwald']
         .map((name) => regionalModifier('Regenwälder', name, 'Hochland von H’Rabaal'))).toEqual([-2, -1, 0, -2])
   })
   it('a region of another landscape, or an unknown subregion, gives no modifier', () => {
      expect(regionalModifier('Gebirge', 'Ewiges Eis', null)).toBeNull()
      expect(regionalModifier('Hoher Norden', 'Ewiges Eis', 'Reichsforst')).toBeNull()
   })
   it('the stored location drops a region that does not fit the landscape', () => {
      expect(normalizeLocation({ landscape: 'Hoher Norden', searchRegion: 'Tundra', searchSubregion: 'Bäreninseln' }))
         .toMatchObject({ searchRegion: 'Tundra', searchSubregion: 'Bäreninseln' })
      expect(normalizeLocation({ landscape: 'Wälder', searchRegion: 'Tundra', searchSubregion: 'Bäreninseln' }))
         .toMatchObject({ searchRegion: null, searchSubregion: null })
   })
})
