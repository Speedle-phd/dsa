import { useOptionalRules } from '@/features/books/bookApi'
import type { Stats } from './statsApi'
import { talentGroupProbes, type TalentDefinition } from './talentCatalog'

// source: DSA5 Regelwerk, S. 184 (optional rule Talentgruppenprobe: one probe per talent group). User decision (Nov 2026):
// the GM switches it for the party (a solo hero for itself) in the optional rules.
export function useTalentProbe(talent: TalentDefinition, stats: Pick<Stats, '_id'>) {
   const groupProbe = useOptionalRules(stats._id).talentGroupProbe
   return groupProbe ? talentGroupProbes[talent.category] : talent.probe
}

// An unlocking entry is owned as written or with a level/detail suffix ("Heraldik", "Schriftstellerei (Poesie)").
export const ownsEntry = (stats: Pick<Stats, 'advantages' | 'generalSpecialAbilities'>, name: string) =>
   [...stats.advantages, ...stats.generalSpecialAbilities].some((entry) => entry === name || entry.startsWith(`${name} `))
