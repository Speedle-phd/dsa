import { FlaskRound } from 'lucide-react'
import { useId } from 'react'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import type { Recipe } from '@/features/herbs/herbApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import type { AventurianStoreItem } from '@/utils/aventurian_store'
import { elixirSummary } from './elixirInfo'

// What an elixir does at each QS, where it is brewed and what goes in (user request, Dec 2026).
// `quality`: the QS of the hero's own bottle, marked in the table.
export function ElixirInfoDialog({ elixir, quality, recipes, onClose }: {
   elixir: AventurianStoreItem; quality?: number; recipes: readonly Recipe[]; onClose: () => void
}) {
   const language = useLanguageStore((state) => state.language)
   const dialogRef = useModalKeyboard(onClose)
   const titleId = useId()
   const alchemy = elixir.alchemy
   if (!alchemy) return null
   const summary = elixirSummary(elixir, recipes, language)
   const ingredients = alchemy.typicalIngredients ?? []
   const adk = elixir.sourceBook === 'AdK'
   const source = adk ? `AdK ${t('S.', language)} ${elixir.sourcePage}` : `${t('S.', language)} 272–274, 379`
   return <div className='modal-backdrop' role='presentation' onMouseDown={onClose}>
      <section ref={dialogRef} className='modal-card elixir-info' role='dialog' aria-modal='true' aria-labelledby={titleId}
         onMouseDown={(event) => event.stopPropagation()}>
         <header className='elixir-info-head'>
            <FlaskRound size={20} aria-hidden='true' />
            <div>
               <h3 id={titleId} lang='de'>{elixir.name}</h3>
               <small>{source}</small>
            </div>
         </header>
         {summary && <p>{summary}</p>}
         <table className='elixir-info-levels'>
            <caption>{t('Effect by quality level', language)}</caption>
            <thead><tr><th scope='col'>{t('QS', language)}</th><th scope='col'>{t('Effect', language)}</th></tr></thead>
            <tbody>{alchemy.levels.map((level, index) => {
               const own = quality === index + 1
               return <tr key={index} className={own ? 'is-own' : undefined} aria-current={own ? 'true' : undefined}>
                  <th scope='row'>{index + 1}</th>
                  <td>{level[language]}{own && <strong className='elixir-info-own'> · {t('your bottle', language)}</strong>}</td>
               </tr>
            })}</tbody>
         </table>
         <dl className='elixir-info-facts'>
            <div><dt>{t('Laboratory', language)}</dt><dd>{t(alchemy.laboratory, language)}</dd></div>
            <div><dt>{t('Brauschwierigkeit', language)}</dt><dd>{alchemy.brewingDifficulty > 0 ? `+${alchemy.brewingDifficulty}` : alchemy.brewingDifficulty}</dd></div>
            <div><dt>{t('Ingredients', language)}</dt><dd>{alchemy.ingredientCostPerLevel} S / {t('level', language)}</dd></div>
            {elixir.price.silbertaler > 0 && <div><dt>{t('Price', language)}</dt><dd>{elixir.price.silbertaler} S × QS</dd></div>}
         </dl>
         {ingredients.length > 0 && <p className='elixir-info-ingredients'>
            <strong>{t('Typical ingredients', language)}:</strong> <span lang='de'>{ingredients.join(', ')}</span></p>}
         <div className='modal-actions'>
            <button className='primary-button' type='button' autoFocus onClick={onClose}>{t('Close', language)}</button>
         </div>
      </section>
   </div>
}
