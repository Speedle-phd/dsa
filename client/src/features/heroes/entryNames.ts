import { translateRuleLabel } from '@/locales/translation'
import { talentCatalog } from './talentCatalog'

// Stored entries keep the talent key ("Unfähig (schwimmen)", "Fertigkeitsspezialisierung (goetterUndKulte: Praios)");
// show the talent's name instead, in the current language.
export function entryDisplayName(name: string, language: 'de' | 'en'): string {
   const parts = /^(.*?) \(([^:()]+)(?:: (.+))?\)( [IVX]+)?$/.exec(name)
   const talent = parts && talentCatalog.find((entry) => entry.key === parts[2])
   if (parts && talent) {
      const application = parts[3] ? `: ${parts[3]}` : ''
      return `${translateRuleLabel(parts[1], language)} (${translateRuleLabel(talent.label, language)}${application})${parts[4] ?? ''}`
   }
   return translateRuleLabel(name, language)
}
