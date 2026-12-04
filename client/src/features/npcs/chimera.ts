import type { ChimeraImprovement, ChimeraType } from '@/features/heroes/bestiaryApi'
import type { Language } from '@/locales/languageStore'
import type { NpcDraft } from './npcSheet'

// Pflanzenchimäre improvements (AdK S. 256–258): one per dose of Zurbarans Pflanzentinktur, at most 3, each once, only of the
// chimera's plant type. "Langlebige Pflanzenchimäre" forbids further improvements (app reading: it stands alone).
export const maxChimeraImprovements = 3
const exclusive = 'langlebig'

export const improvementsFor = (all: readonly ChimeraImprovement[], type: ChimeraType) => all.filter((entry) => entry.types.includes(type))

// The selection after clicking an improvement
export function toggleImprovement(selected: readonly string[], key: string): string[] {
   if (selected.includes(key)) return selected.filter((entry) => entry !== key)
   if (key === exclusive) return [key]
   const rest = selected.filter((entry) => entry !== exclusive)
   return rest.length >= maxChimeraImprovements ? rest : [...rest, key]
}

// Why an improvement cannot be added now (null = it can)
export function improvementBlocked(selected: readonly string[], key: string): 'limit' | 'longLived' | null {
   if (selected.includes(key) || key === exclusive) return null
   if (selected.includes(exclusive)) return 'longLived'
   return selected.length >= maxChimeraImprovements ? 'limit' : null
}

// The imported NPC with its improvements: extra attack, ability, GS, talent value; every improvement's text goes to the special rules
export function withChimeraImprovements(draft: NpcDraft, chosen: readonly ChimeraImprovement[], language: Language): NpcDraft {
   if (!chosen.length || !draft.sheet) return draft
   const sheet = { ...draft.sheet, weapons: [...draft.sheet.weapons], abilities: [...draft.sheet.abilities], talents: [...draft.sheet.talents] }
   let speed = draft.speed
   for (const { change } of chosen) {
      if (change?.attack) sheet.weapons.push({ name: change.attack.name, kind: 'natural', attack: change.attack.attack, parry: null, damage: change.attack.damage,
         reach: change.attack.reach === 'kurz' ? 'short' : change.attack.reach === 'lang' ? 'long' : 'medium', range: null, reload: null, ammo: null, perRound: null })
      if (change?.ability && !sheet.abilities.includes(change.ability)) sheet.abilities.push(change.ability)
      if (change?.speed) speed = Number.parseInt(change.speed, 10)
      if (change?.talent) {
         const { key, value } = change.talent
         const index = sheet.talents.findIndex((talent) => talent.name === key)
         if (index >= 0) sheet.talents[index] = { name: key, value }
         else sheet.talents.push({ name: key, value })
      }
   }
   sheet.special = [sheet.special, ...chosen.map((entry) => `${entry.name}: ${entry[language]}`)].filter(Boolean).join('\n')
   return { ...draft, speed, sheet }
}
