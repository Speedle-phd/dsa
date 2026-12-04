import { describe, expect, it } from 'vitest'
import { diseaseByKey } from '@/utils/diseases/diseaseCatalog'
import { baseRecipes, riskRow, riskTables } from './everydayRemedies'

describe('Alltagsarzneien (AdK S. 291–294)', () => {
   it('has the three base recipes, one per route, each with three example effects', () => {
      expect(baseRecipes.map((recipe) => [recipe.name, recipe.route])).toEqual([['Salbe', 'touch'], ['Räucherwerk', 'inhale'], ['Tee und Sud', 'eat']])
      for (const recipe of baseRecipes) expect(recipe.effects).toHaveLength(3)
   })
   it('each half of the 2W20 tables covers 1–20 exactly once', () => {
      expect(riskTables.map((table) => table.route)).toEqual(['touch', 'inhale', 'eat'])
      for (const table of riskTables) for (const half of [table.first, table.second]) {
         for (let roll = 1; roll <= 20; roll += 1) expect(half.filter((entry) => roll >= entry.from && roll <= entry.to)).toHaveLength(1)
      }
   })
   it('inhaled 19 (second die) calls for Lutanas, eaten 14–17 (first die) for Flinker Difar (S. 293)', () => {
      const [, inhale, eat] = riskTables
      expect(riskRow(inhale.second, 19)?.disease).toBe('lutanas')
      expect(riskRow(eat.first, 15)?.disease).toBe('flinkerDifar')
      expect(riskRow(eat.first, 13)?.disease).toBeUndefined()
      for (const table of riskTables) for (const entry of [...table.first, ...table.second]) {
         if (entry.disease) expect(diseaseByKey(entry.disease)).not.toBeNull()
      }
   })
})
