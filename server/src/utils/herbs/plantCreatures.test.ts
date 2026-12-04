import { describe, expect, it } from 'vitest'
import { bestiary, creatureManeuvers, creatureRules } from '@/utils/bestiaryCatalog'
import { assertSummon } from '@/utils/summonRules'
import { talentCatalog } from '@/utils/talentCatalog'
import { chimeraImprovements, plantCreatures } from './plantCreatures'

const creature = (key: string) => {
   const found = plantCreatures.find((entry) => entry.key === key)
   if (!found) throw new Error(`missing ${key}`)
   return found
}

describe('Pflanzenwesen (AdK S. 236–258)', () => {
   it('adds the nine stat blocks of the book to the bestiary, tagged AdK', () => {
      expect(plantCreatures.map((entry) => entry.key)).toEqual(['Flinker Waldschrat', 'Stämmiger Waldschrat', 'Marwold', 'Arkhobal', 'Kah-Thurak-Arfai',
         'Sumpfranze', 'Astralgeist', 'Dryade', 'Pflanzenchimäre'])
      for (const entry of plantCreatures) {
         expect(entry.book).toBe('AdK')
         expect(entry.page).toBeGreaterThanOrEqual(240)
         expect(entry.page).toBeLessThanOrEqual(257)
         expect(entry.knowledge.facts.map((fact) => fact.qs)).toEqual([1, 2, 3])
         expect(bestiary).toContain(entry)
      }
   })
   it('reads the Waldschrat columns (S. 240): flink 200 LeP, AT 16 / stämmig 300 LeP, 40 AsP, AT 13', () => {
      expect(creature('Flinker Waldschrat')).toMatchObject({ health: 200, mana: null, initiative: 14, defense: 7, soulPower: 1, toughness: 8, speed: '13' })
      expect(creature('Stämmiger Waldschrat')).toMatchObject({ health: 300, mana: 40, initiative: 10, defense: 6, soulPower: 2, toughness: 11, speed: '10' })
      expect(creature('Flinker Waldschrat').attacks[0]).toMatchObject({ attack: 16, damage: '2W6+2' })
      expect(creature('Stämmiger Waldschrat').attacks[0]).toMatchObject({ attack: 13, damage: '2W6+5' })
      expect(creature('Flinker Waldschrat').painTable).toEqual([[150, 1], [100, 1], [50, 1], [5, 1]])
   })
   it('demons: Kah-Thurak-Arfai is summoned with Invocatio Maior (−5), the seven-horned Arkhobal has no core ritual', () => {
      expect(creature('Kah-Thurak-Arfai')).toMatchObject({ kind: 'demon', invocation: -5, summonedBy: 'Invocatio Maior', actions: 3, armor: 10 })
      expect(creature('Arkhobal')).toMatchObject({ kind: 'demon', invocation: -5, summonedBy: null })
      const caster = { spells: [{ key: 'Invocatio Maior' }] }
      expect(assertSummon(caster, { creature: 'Kah-Thurak-Arfai', ritual: 'Invocatio Maior', quality: 2, improvements: [] }).key).toBe('Kah-Thurak-Arfai')
      expect(() => assertSummon(caster, { creature: 'Arkhobal', ritual: 'Invocatio Maior', quality: 2, improvements: [] })).toThrow()
   })
   it('Arkhobal spells use its attributes: Horriphobus MU/IN/CH 24/14/14, Pandaemonium MU/CH/KK 24/14/30', () => {
      expect(creature('Arkhobal').spells).toEqual([{ name: 'Horriphobus', value: 12, probe: '24/14/14' }, { name: 'Pandaemonium', value: 12, probe: '24/14/30' }])
   })
   it('kinds and knowledge talents: Dryade fey (Sphärenkunde), chimera plant (Magiekunde), Sumpfranze animal (Tierkunde, Ungeheuer)', () => {
      expect(creature('Dryade')).toMatchObject({ kind: 'fairy', knowledge: { talent: 'sphaerenkunde' } })
      expect(creature('Pflanzenchimäre')).toMatchObject({ kind: 'plant', knowledge: { talent: 'magiekunde', application: 'Magische Wesen' } })
      expect(creature('Sumpfranze')).toMatchObject({ kind: 'animal', companionSpecies: null, knowledge: { talent: 'tierkunde', application: 'Ungeheuer' } })
      expect(creature('Marwold')).toMatchObject({ kind: 'supernatural', knowledge: { talent: 'pflanzenkunde' } })
      expect(creatureRules.fairy.page).toBe(255)
   })
   it('Sumpfranze without a printed table uses the hero rule (RW S. 34): ¾, ½, ¼ of 32 LeP and 5', () => {
      expect(creature('Sumpfranze').painTable).toEqual([[24, 1], [16, 1], [8, 1], [5, 1]])
   })
   it('uses only known talent keys', () => {
      const keys = new Set(talentCatalog.map((talent) => talent.key))
      for (const entry of plantCreatures) for (const talent of entry.talents) expect(keys.has(talent.key), `${entry.key}: ${talent.key}`).toBe(true)
   })
   it('chimera improvements (S. 256–258): 11, unique, each with at least one plant type; Klammergriff and Schwanzschwung as manoeuvres', () => {
      expect(chimeraImprovements).toHaveLength(11)
      expect(new Set(chimeraImprovements.map((entry) => entry.key)).size).toBe(11)
      for (const entry of chimeraImprovements) expect(entry.types.length).toBeGreaterThan(0)
      expect(chimeraImprovements.find((entry) => entry.key === 'giftig')?.types).toEqual(['gift'])
      expect(creatureManeuvers.filter((entry) => entry.book === 'AdK').map((entry) => entry.name)).toEqual(['Klammergriff', 'Schwanz-/Tentakelschwung'])
   })
})
