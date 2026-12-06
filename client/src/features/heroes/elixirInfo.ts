import type { Recipe } from '@/features/herbs/herbApi'
import type { Language } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import type { AventurianStoreItem } from '@/utils/aventurian_store'

// What an elixir does, for the info dialog (user request, Dec 2026): core elixirs from the store catalog (S. 272–274, 379),
// Archiv der Kräuter elixirs from their recipe summary (AdK S. 158–178).

// Inventory names carry the QS: "Heiltrank (QS 3)" (store purchase and brewing)
const qualitySuffix = /\s*\(QS (\d)\)$/

export function elixirForItem(name: string, quality: number | undefined, elixirs: readonly AventurianStoreItem[]) {
   const match = qualitySuffix.exec(name)
   const base = match ? name.slice(0, match.index) : name
   const elixir = elixirs.find((item) => item.name === base && item.alchemy)
   return elixir ? { elixir, quality: quality ?? (match ? Number(match[1]) : undefined) } : null
}

// One or two sentences on what the elixir is for; the per-QS effects are listed separately
export function elixirSummary(elixir: AventurianStoreItem, recipes: readonly Recipe[], language: Language) {
   if (elixir.sourceBook === 'AdK') return recipes.find((recipe) => recipe.key === elixir.name)?.summary?.effect[language] ?? null
   return elixir.description ? t(elixir.description, language) : null
}
