import { describe, expect, it } from 'vitest'
import type { BestiaryCreature, ChimeraImprovement } from '@/features/heroes/bestiaryApi'
import { improvementBlocked, improvementsFor, toggleImprovement, withChimeraImprovements } from './chimera'
import { fromBestiary } from './npcSheet'

const improvement = (key: string, types: ChimeraImprovement['types'], change?: ChimeraImprovement['change']): ChimeraImprovement =>
   ({ key, name: key, types, change, de: `${key} de`, en: `${key} en` })
const all = [
   improvement('brutal', ['gift', 'heil', 'nutz'], { attack: { name: 'Biss', attack: 14, damage: '1W6+3', reach: 'kurz' }, ability: 'Wuchtschlag I' }),
   improvement('giftig', ['gift']),
   improvement('laufend', ['gift', 'heil', 'nutz'], { speed: '6' }),
   improvement('unauffaellig', ['gift', 'heil', 'nutz'], { talent: { key: 'verbergen', value: 10 } }),
   improvement('langlebig', ['gift', 'heil', 'nutz']),
]
const chimera = {
   key: 'Pflanzenchimäre', kind: 'plant', page: 257, book: 'AdK', companionSpecies: null, size: 'mittel', typus: 'Pflanze, Chimäre', animalWisdom: true,
   attributes: { courage: 20, wisdom: 8, intuition: 11, charisma: 12, fingerDexterity: 7, dexterity: 10, constitution: 11, strength: 13 },
   health: 60, mana: null, initiative: 11, defense: 1, dodge: null, soulPower: 3, toughness: 2, speed: '0', armor: 1, actions: 1,
   attacks: [{ name: 'Ranke/Wurzel', attack: 11, damage: '1W6+1', reach: 'mittel' }],
   talents: [{ key: 'verbergen', value: 2, note: '' }], spells: [], traits: 'keine', abilities: 'Klammergriff (Ranke/Wurzel)', count: '1', loot: null, hunt: null,
   behaviour: { de: '', en: '' }, flight: { de: '', en: '' }, special: [], painTable: null, invocation: null, summonedBy: null, extraServices: [],
   knowledge: { talent: 'magiekunde', application: 'Magische Wesen', facts: [] },
} satisfies BestiaryCreature

describe('Pflanzenchimäre improvements (AdK S. 256–258)', () => {
   it('offers only the improvements of the chimera type', () => {
      expect(improvementsFor(all, 'heil').map((entry) => entry.key)).toEqual(['brutal', 'laufend', 'unauffaellig', 'langlebig'])
      expect(improvementsFor(all, 'gift').map((entry) => entry.key)).toContain('giftig')
   })
   it('at most 3, each once; Langlebig stands alone', () => {
      let selected = toggleImprovement([], 'brutal')
      selected = toggleImprovement(selected, 'laufend')
      selected = toggleImprovement(selected, 'unauffaellig')
      expect(toggleImprovement(selected, 'giftig')).toEqual(['brutal', 'laufend', 'unauffaellig'])
      expect(improvementBlocked(selected, 'giftig')).toBe('limit')
      expect(toggleImprovement(selected, 'brutal')).toEqual(['laufend', 'unauffaellig'])
      expect(toggleImprovement(selected, 'langlebig')).toEqual(['langlebig'])
      expect(improvementBlocked(['langlebig'], 'brutal')).toBe('longLived')
   })
   it('applies attack, ability, GS and talent to the imported NPC and lists all improvements in the special rules', () => {
      const draft = fromBestiary(chimera, 'en').draft
      const result = withChimeraImprovements(draft, [all[0], all[2], all[3]], 'en')
      expect(result.sheet?.weapons.map((weapon) => weapon.name)).toEqual(['Ranke/Wurzel', 'Biss'])
      expect(result.sheet?.weapons[1]).toMatchObject({ kind: 'natural', attack: 14, damage: '1W6+3', reach: 'short' })
      expect(result.sheet?.abilities).toContain('Wuchtschlag I')
      expect(result.speed).toBe(6)
      expect(result.sheet?.talents.find((talent) => talent.name === 'verbergen')?.value).toBe(10)
      expect(result.sheet?.special).toContain('brutal: brutal en')
      expect(withChimeraImprovements(draft, [], 'en')).toBe(draft)
   })
})
