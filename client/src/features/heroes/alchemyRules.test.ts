import { describe, expect, it } from 'vitest'
import { analysisModifiers, bestLaboratory, brewBlocker, brewCost, brewFailureFor, ingredientValue, isTypicalIngredient, laboratoryModifier, normalizeLaboratory, purseInSilver, reachableQuality, splitIngredients } from './alchemyRules'

describe('Alchemy (S. 270–272)', () => {
   it('says why brewing is blocked: recipe, no lab, lab two levels too low', () => {
      expect(brewBlocker(false, 'Alchemistenlabor', 'Archaisches Labor')).toBe('recipe')
      expect(brewBlocker(true, null, 'Archaisches Labor')).toBe('no-lab')
      expect(brewBlocker(true, 'Archaisches Labor', 'Alchemistenlabor')).toBe('lab-too-low')
      expect(brewBlocker(true, 'Hexenküche', 'Alchemistenlabor')).toBeNull()
   })
   it('matches owned typical ingredients like the server (S. 272–274)', () => {
      expect(isTypicalIngredient(['Einbeeren', 'Wirselkraut'], 'Wirselkraut')).toBe(true)
      expect(isTypicalIngredient(['Alraunen'], 'Alraune')).toBe(true)
      expect(isTypicalIngredient(['Ei oder Embryo des jeweiligen Tieres'], 'Ei')).toBe(false)
      expect(splitIngredients('Alkohol, Lulanie, Wasser')).toEqual(['Alkohol', 'Lulanie', 'Wasser'])
   })
   it('owned ingredients pay their book price toward the level cost, like the server', () => {
      const herbs = [{ key: 'Wirselkraut', price: { raw: 2, processed: 2.2 } }]
      expect(ingredientValue(herbs, 'Wirselkraut', 'raw')).toBe(2)
      expect(ingredientValue(herbs, 'Wirselkraut', 'preserved')).toBe(2.2)
      expect(ingredientValue(herbs, 'Achat')).toBeNull()
      expect(brewCost(3, 40, 0, 0)).toBe(120)
      expect(brewCost(3, 40, 0, 2.2)).toBe(117.8)
      expect(brewCost(3, 40, 2, 6)).toBe(90)
      expect(brewCost(1, 40, 0, 50)).toBe(0)
   })
   it('reachable QS from the FW (S. 23) and the purse in Silbertaler (S. 364)', () => {
      expect(reachableQuality(12)).toBe(4)
      expect(reachableQuality(16)).toBe(6)
      expect(reachableQuality(0)).toBe(1)
      expect(purseInSilver({ dukaten: 1, silbertaler: 5, heller: 3, kreuzer: 0 })).toBeCloseTo(15.3)
   })
   it('rates labs like the server', () => {
      expect(bestLaboratory(['Hexenküche', 'Archaisches Labor'])).toBe('Hexenküche')
      expect(laboratoryModifier('Hexenküche', normalizeLaboratory('Alchimistenlabor'))).toBe(-3)
      expect(laboratoryModifier('Archaisches Labor', 'Alchemistenlabor')).toBeNull()
      expect(laboratoryModifier(null, 'Archaisches Labor')).toBeNull()
   })
   it('builds the analysis modifiers', () => {
      expect(analysisModifiers(-2, 'Alchemistenlabor', true)).toEqual([
         { label: 'Half the Brauschwierigkeit', value: -1 }, { label: 'Laboratory', value: 1 }, { label: 'Recipe known', value: 1 }])
      expect(analysisModifiers(0, 'Hexenküche', false)).toEqual([])
   })
   it('looks up the failure table including the Patzer bonus', () => {
      expect(brewFailureFor(5).en).toBe('Nothing else happens.')
      expect(brewFailureFor(18).en).toContain('QS 3')
      expect(brewFailureFor(20 + 5).en).toContain('eats through')
   })
})
