import { describe, expect, it } from 'vitest'
import { availableTricks } from '@/utils/companionRules'
import { creationCost, creationDice, homunculusAbilities, homunculusFromCreator, homunculusQualities, homunculusSpecies, weeksWithoutBath } from './homunculus'

const creator = {
   talents: [{ key: 'alchimie', value: 14 }, { key: 'pflanzenkunde', value: 12 }, { key: 'willenskraft', value: 7 }, { key: 'magiekunde', value: null }],
   wisdom: 15, healthMax: 32, soulPowerBase: 1,
}

describe('Alrauniger Homunculus (AdK S. 241–247)', () => {
   it('QS table (S. 244): talents 50–100 %, LeP 30/30/40/50/50/50 %, KL 30/30/40/40/40/50 %, AP 50–100', () => {
      expect(homunculusQualities.map((entry) => entry.talents)).toEqual([50, 60, 70, 80, 90, 100])
      expect(homunculusQualities.map((entry) => entry.health)).toEqual([30, 30, 40, 50, 50, 50])
      expect(homunculusQualities.map((entry) => entry.wisdom)).toEqual([30, 30, 40, 40, 40, 50])
      expect(homunculusQualities.map((entry) => entry.ap)).toEqual([50, 60, 70, 80, 90, 100])
   })
   it('QS 3 from a creator with KL 15, 32 LeP, Alchimie 14: KL 6+6, LeP 7+12, Alchimie 1+9, 70 AP (percentages rounded down)', () => {
      const homunculus = homunculusFromCreator(creator, 3, 'Mandra', 100)
      expect(homunculus.attributes.wisdom).toBe(12)
      expect(homunculus.health).toEqual({ max: 19, current: 19 })
      expect(homunculus.talents.find((talent) => talent.key === 'alchimie')?.value).toBe(10)
      expect(homunculus.talents.find((talent) => talent.key === 'pflanzenkunde')?.value).toBe(8)
      expect(homunculus.talents.find((talent) => talent.key === 'willenskraft')?.value).toBe(4)
      expect(homunculus.talents.find((talent) => talent.key === 'magiekunde')?.value).toBe(0)
      expect(homunculus.talents.find((talent) => talent.key === 'zechen')?.value).toBe(12)
      expect(homunculus).toMatchObject({ species: homunculusSpecies, familiar: false, soulPower: 1, toughness: 2, speed: '5', armor: 1, initiative: 11, defense: 5,
         mana: { base: 15, current: 15 }, experience: { total: 70, spent: 0 }, loyalty: null, homunculus: { quality: 3, lastBathDay: 100, rebellious: false } })
   })
   it('QS 6 gives 100 % of the creator’s talents (Alchimie 1 + 14)', () => {
      expect(homunculusFromCreator(creator, 6, 'Mandra', null).talents.find((talent) => talent.key === 'alchimie')?.value).toBe(15)
   })
   it('creation cost per level (S. 244): own blood 2W6+6, a caster’s blood the same again if it is the creator’s, alchimica 2W6 AsP', () => {
      expect(creationDice(2, false)).toEqual({ blood: 2, power: 2 })
      expect(creationDice(2, true)).toEqual({ blood: 4, power: 2 })
      // level 1, own caster blood: (3+4+6) + (1+1+6) LeP, 2+5 AsP
      expect(creationCost(1, true, [3, 4, 1, 1], [2, 5])).toEqual({ health: 21, power: 7 })
      expect(creationCost(1, false, [3, 4], [2])).toBeNull()
      expect(creationCost(1, false, [3, 7], [2, 2])).toBeNull()
   })
   it('abilities (S. 246–247) with their AP, offered only to a homunculus', () => {
      expect(homunculusAbilities.map((entry) => [entry.key, entry.ap])).toEqual([['Alraunenbeere', 12], ['Alraunenschrei', 25], ['Elixierspeicher', 12],
         ['Giftabsorption', 12], ['Heilendes Raunen', 10], ['Ingredienz erspüren', 10]])
      expect(availableTricks({ species: homunculusSpecies, familiar: false })).toBe(homunculusAbilities)
      expect(availableTricks({ species: 'Hund', familiar: false })).toEqual([])
   })
   it('decay (S. 246): full weeks since the last bath; none without a calendar', () => {
      expect(weeksWithoutBath({ lastBathDay: 100 }, 106)).toBe(0)
      expect(weeksWithoutBath({ lastBathDay: 100 }, 114)).toBe(2)
      expect(weeksWithoutBath({ lastBathDay: null }, 114)).toBeNull()
      expect(weeksWithoutBath({ lastBathDay: 100 }, null)).toBeNull()
   })
})
