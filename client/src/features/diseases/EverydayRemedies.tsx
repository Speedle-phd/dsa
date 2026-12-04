import { Sprout } from 'lucide-react'
import { useState } from 'react'
import type { BookRules } from '@/features/books/bookRules'
import type { Stats } from '@/features/heroes/statsApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { useDiseaseReference } from './diseaseApi'
import { InfectDialog } from './InfectDialog'
import { routeLabels } from './diseaseRules'
import { RiskTableTool } from './RiskTableTool'

// Alltagsarzneien (AdK S. 291–294, Fokusregel I): the three base recipes (no check; the example effects are the GM's
// option) and the side-effect tables. `stats` = on a hero (a disease result can be started); without it, the GM's view.
export function EverydayRemedies({ stats, rules }: { stats?: Stats; rules: BookRules | undefined }) {
   const language = useLanguageStore((state) => state.language)
   const reference = useDiseaseReference()
   const [infect, setInfect] = useState<string | null>(null)
   if (reference.isError) return <p className='field-error'>{getErrorMessage(reference.error)}</p>
   if (!reference.data) return null
   return <section className='overview-section everyday-remedies'>
      <header className='section-heading'><Sprout size={19} aria-hidden='true' /><div><p className='eyebrow'>AdK {t('S.', language)} 291–294</p><h2>{t('Alltagsarzneien', language)}</h2></div></header>
      <p className='combat-note'>{t('Everyday plants have no fixed values. Their recipes are regional lore: known to anyone who passes Pflanzenkunde, Sagen & Legenden or sometimes Götter & Kulte for the region with QS 1+. The base recipes need no check.', language)}</p>
      <div className='remedy-grid'>{reference.data.baseRecipes.map((recipe) => <article key={recipe.key} className='remedy-card'>
         <h3 lang='de'>{recipe.name} <small>{t(routeLabels[recipe.route], language)} · AdK {t('S.', language)} {recipe.page}</small></h3>
         <p>{recipe.recipe[language]}</p>
         <p className='eyebrow'>{t('Possible effects (GM’s choice)', language)}</p>
         <ul>{recipe.effects.map((effect, index) => <li key={index}>{effect[language]}</li>)}</ul>
      </article>)}</div>
      <RiskTableTool tables={reference.data.riskTables} onDisease={stats ? setInfect : undefined} />
      {stats && infect && <InfectDialog stats={stats} reference={reference.data} rules={rules} initial={infect} onClose={() => setInfect(null)} />}
   </section>
}
