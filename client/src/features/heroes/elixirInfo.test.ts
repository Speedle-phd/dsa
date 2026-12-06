import { describe, expect, it } from 'vitest'
import type { Recipe } from '@/features/herbs/herbApi'
import { aventurianStore, type AventurianStoreItem } from '@/utils/aventurian_store'
import { elixirForItem, elixirSummary } from './elixirInfo'

const core = aventurianStore.Alchimica ?? []
const adkElixir = { name: 'Bannstaub', kind: 'elixir', weight: 0, price: { silbertaler: 0 }, sourceBook: 'AdK', sourcePage: 160,
   alchemy: { laboratory: 'Alchimistenlabor', brewingDifficulty: -1, ingredientCostPerLevel: 30, levels: [] } } as AventurianStoreItem

describe('Elixir info', () => {
   it('finds the elixir and QS from an inventory name (store purchase, brewing)', () => {
      expect(elixirForItem('Heiltrank (QS 3)', undefined, core)).toMatchObject({ elixir: { name: 'Heiltrank' }, quality: 3 })
      expect(elixirForItem('Heiltrank (QS 3)', 5, core)?.quality).toBe(5)
      expect(elixirForItem('Seil', undefined, core)).toBeNull()
   })
   it('core elixirs show their QS effects from the book (S. 272)', () => {
      expect(elixirForItem('Heiltrank', undefined, core)?.elixir.alchemy?.levels[0].de).toBe('Heilt bei Einnahme 1W3 LeP.')
   })
   it('summaries come from the catalog (core) or the recipe (AdK)', () => {
      const heal = core.find((item) => item.name === 'Heiltrank')!
      expect(elixirSummary(heal, [], 'de')).toBe('Heilt sofort LeP und kann jemanden von der Schwelle des Todes retten.')
      const recipe = { key: 'Bannstaub', summary: { effect: { de: 'Löst Zauber.', en: 'Breaks spells.' } } } as unknown as Recipe
      expect(elixirSummary(adkElixir, [recipe], 'en')).toBe('Breaks spells.')
      expect(elixirSummary(adkElixir, [], 'en')).toBeNull()
   })
})
