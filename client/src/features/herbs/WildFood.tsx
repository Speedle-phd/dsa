import { useState } from 'react'
import { useBookContext, type FoodRegion } from '@/features/books/bookApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { useHerbReference } from './herbApi'
import { wildFoodIn } from './landscapeRules'

// After a successful Pflanzenkunde check for food: the wild food plants of the current region (AdK S. 282–283), when the
// book is on and the GM (or the solo player) has set a region
export function WildFoodHere({ statsId }: { statsId: string }) {
   const language = useLanguageStore((state) => state.language)
   const context = useBookContext(statsId).data
   const region = context?.rules.adk ? context.location.region : null
   const reference = useHerbReference(region !== null).data
   if (!region || !reference) return null
   const plants = wildFoodIn(reference.wildFood, region)
   return <p className='probe-talent-notes'>
      {t('Wild food in {region} (AdK S. 282–283)', language).replace('{region}', reference.foodRegionNames[region])}: <span lang='de'>{plants.map((entry) => entry.name).join(', ')}</span>
   </p>
}

// Herbarium: the wild-food table, filtered by region (the current one first)
export function WildFoodTable({ statsId }: { statsId: string }) {
   const language = useLanguageStore((state) => state.language)
   const reference = useHerbReference().data
   const current = useBookContext(statsId).data?.location.region ?? null
   const [chosen, setChosen] = useState<FoodRegion | '' | null>(null)
   if (!reference) return null
   const region = chosen === null ? current : chosen || null
   const rows = wildFoodIn(reference.wildFood, region)
   return <details className='herb-more wild-food'>
      <summary>{t('Wild food (AdK S. 282–283)', language)}</summary>
      <label className='field-group'><span>{t('Region', language)}</span>
         <select value={region ?? ''} onChange={(event) => setChosen(event.target.value as FoodRegion | '')}>
            <option value=''>{t('All regions', language)}</option>
            {reference.foodRegions.map((entry) => <option key={entry} value={entry}>{reference.foodRegionNames[entry]}{entry === current ? ` · ${t('current', language)}` : ''}</option>)}
         </select></label>
      <div className='table-scroll'><table className='talent-table'>
         <thead><tr><th>{t('Plant', language)}</th><th>{t('Group', language)}</th><th>{t('Regions', language)}</th><th>{t('Pages', language)}</th></tr></thead>
         <tbody>{rows.map((entry) => <tr key={entry.name}>
            <td lang='de' data-label={t('Plant', language)}><strong>{entry.name}</strong>{entry.aliases && <small> ({entry.aliases})</small>}</td>
            <td lang='de' data-label={t('Group', language)}>{entry.group}</td>
            <td lang='de' data-label={t('Regions', language)}>{entry.regions.map((key) => reference.foodRegionNames[key]).join(', ')}</td>
            <td data-label={t('Pages', language)}>AdK {t('S.', language)} {entry.pages}</td>
         </tr>)}</tbody>
      </table></div>
   </details>
}
