import { Dices, Map as MapIcon } from 'lucide-react'
import { useState } from 'react'
import { throwColoredDice } from '@/components/diceEngine'
import { calendarMonths } from '@/features/books/aventurianCalendar'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { useHerbReference, useLandscapeReference, type LivingLandscape, type MonthKey, type PoisonMushroom, type SacredPlants } from './herbApi'
import { currentMonthKey, monthOrder, mushroomForRoll } from './landscapeRules'

const monthLabel = (key: MonthKey, language: 'de' | 'en') =>
   key === 'fullMoon' ? t('Full moon', language) : key === 'newMoon' ? t('New moon', language) : calendarMonths[Number(key)]

// GM material of Archiv der Kräuter (AdK S. 213–234; user decision, Nov 2026): the six Belebte Landschaften with their
// plants and month events (the current month from the calendar), the poisonous-mushroom table and the sacred plants.
// Shown to the party's GM and to solo heroes.
export function LandscapeGuide({ calendarDay, currentSetting }: { calendarDay: number | null; currentSetting: string | null }) {
   const language = useLanguageStore((state) => state.language)
   const reference = useLandscapeReference()
   const [chosen, setChosen] = useState<string | null>(null)
   if (reference.isError) return <p className='field-error'>{getErrorMessage(reference.error)}</p>
   const data = reference.data
   if (!data) return null
   const setting = data.settings.find((entry) => entry.key === (chosen ?? currentSetting)) ?? data.settings[0]
   return <section className='overview-section landscape-guide'>
      <header className='section-heading'><MapIcon size={19} aria-hidden='true' /><div><p className='eyebrow'>AdK {t('S.', language)} 213–234 · {t('GM material', language)}</p>
         <h2>{t('Belebte Landschaften', language)}</h2></div></header>
      <div className='suggestion-chips' role='group' aria-label={t('Belebte Landschaften', language)}>
         {data.settings.map((entry) => <button key={entry.key} type='button' aria-pressed={entry.key === setting.key} lang='de'
            onClick={() => setChosen(entry.key)}>{entry.name}{entry.key === currentSetting && ` · ${t('current', language)}`}</button>)}
      </div>
      <SettingCard setting={setting} calendarDay={calendarDay} />
      <MushroomTable mushrooms={data.mushrooms} />
      <SacredPlantTable rows={data.sacredPlants} />
   </section>
}

function SettingCard({ setting, calendarDay }: { setting: LivingLandscape; calendarDay: number | null }) {
   const language = useLanguageStore((state) => state.language)
   const herbs = useHerbReference().data
   const now = currentMonthKey(calendarDay)
   const fits = [...setting.fits.landscapes, ...setting.fits.regions.map((region) => herbs?.foodRegionNames[region] ?? region)]
   const months = monthOrder.filter((key) => setting.months[key])
   return <article className='landscape-card'>
      <header><h3 lang='de'>{setting.name}</h3><small>AdK {t('S.', language)} {setting.pages}</small></header>
      <p className='herb-note'>{setting.place[language]}{fits.length > 0 && <> · <span lang='de'>{fits.join(', ')}</span></>}</p>
      <p>{setting.summary[language]}</p>
      <h4>{t('Plants with rules', language)}</h4>
      <div className='table-scroll'><table className='talent-table landscape-plants'>
         <thead><tr><th>{t('Plant', language)}</th><th>{t('Where', language)}</th><th>{t('Effect or feature', language)}</th></tr></thead>
         <tbody>{setting.plants.map((plant) => <tr key={`${plant.name}-${plant.where?.de ?? ''}`}>
            <td data-label={t('Plant', language)}><span lang='de'>{plant.name}</span> <small>AdK {t('S.', language)} {plant.page}</small></td>
            <td data-label={t('Where', language)}>{plant.where?.[language] ?? '—'}</td>
            <td data-label={t('Effect or feature', language)}>{plant.note[language]}</td>
         </tr>)}</tbody>
      </table></div>
      <p className='herb-note'><strong>{t('Everyday plants', language)}:</strong> {setting.everyday[language]}</p>
      <h4>{t('Through the year', language)} <small>AdK {t('S.', language)} {setting.monthsPage}</small></h4>
      {now === null && <p className='herb-note'>{t('Set an in-game date to mark the current month.', language)}</p>}
      <ol className='landscape-months'>
         {months.map((key) => <li key={key} className={key === now ? 'is-current' : undefined} aria-current={key === now ? 'date' : undefined}>
            <strong lang='de'>{monthLabel(key, language)}</strong>{key === now && <span className='landscape-now'>{t('now', language)}</span>}
            <span>{setting.months[key]?.[language]}</span>
         </li>)}
      </ol>
      {setting.variants && <details className='herb-more'>
         <summary>{t('Variants', language)}</summary>
         <dl className='herb-effects'>{setting.variants.map((variant) => <div key={variant.name}><dt lang='de'>{variant.name}</dt><dd>{variant.text[language]}</dd></div>)}</dl>
      </details>}
   </article>
}

// source: Archiv der Kräuter, S. 214 (roll 2W6 for an effect, or (Giftstufe / 2) × 2W6 for a given mushroom)
function MushroomTable({ mushrooms }: { mushrooms: PoisonMushroom[] }) {
   const language = useLanguageStore((state) => state.language)
   const [rolled, setRolled] = useState<number | null>(null)
   const hit = rolled === null ? null : mushroomForRoll(mushrooms, rolled)
   return <details className='herb-more'>
      <summary>{t('Everyday poisonous mushrooms (AdK S. 214)', language)}</summary>
      <p className='herb-note'>{t('Roll 2W6 for an effect, or pick effects for a mushroom: (poison level / 2) × 2W6.', language)}</p>
      <div className='probe-asp-actions'>
         <button className='quiet-button' type='button' onClick={() => void throwColoredDice(6, ['#7c3aed', '#7c3aed'], { title: t('Everyday poisonous mushrooms (AdK S. 214)', language) }).then(([a, b]) => setRolled(a + b))}>
            <Dices size={16} aria-hidden='true' />{t('Roll 2W6', language)}</button>
         {hit && <p role='status'><strong>{rolled}</strong>: <span lang='de'>{hit.name}</span> – {hit.effect[language]}</p>}
      </div>
      <div className='table-scroll'><table className='talent-table'>
         <thead><tr><th>{t('Mushroom', language)}</th><th>{t('Poison level', language)}</th><th>2W6</th><th>{t('Effect', language)}</th></tr></thead>
         <tbody>{mushrooms.map((mushroom) => <tr key={mushroom.name} className={hit?.name === mushroom.name ? 'is-current' : undefined}>
            <td lang='de' data-label={t('Mushroom', language)}>{mushroom.name}</td>
            <td data-label={t('Poison level', language)}>{mushroom.level}</td>
            <td data-label='2W6'>{mushroom.roll[0] === mushroom.roll[1] ? mushroom.roll[0] : `${mushroom.roll[0]}–${mushroom.roll[1]}`}</td>
            <td data-label={t('Effect', language)}>{mushroom.effect[language]}</td>
         </tr>)}</tbody>
      </table></div>
   </details>
}

// source: Archiv der Kräuter, S. 229–230 (Heilige Pflanzen)
function SacredPlantTable({ rows }: { rows: SacredPlants[] }) {
   const language = useLanguageStore((state) => state.language)
   return <details className='herb-more'>
      <summary>{t('Sacred plants (AdK S. 229–230)', language)}</summary>
      <div className='table-scroll'><table className='talent-table'>
         <thead><tr><th>{t('Deity', language)}</th><th>{t('Tree', language)}</th><th>{t('Flower, mushroom, bush', language)}</th><th>{t('Spice', language)}</th></tr></thead>
         <tbody>{rows.map((row) => <tr key={row.deity}>
            <td lang='de' data-label={t('Deity', language)}><strong>{row.deity}</strong></td>
            {row.note ? <td colSpan={3} data-label={t('Note', language)}>{row.note[language]}</td> : <>
               <td lang='de' data-label={t('Tree', language)}>{row.tree}</td>
               <td lang='de' data-label={t('Flower, mushroom, bush', language)}>{row.flower}</td>
               <td lang='de' data-label={t('Spice', language)}>{row.spice}</td>
            </>}
         </tr>)}</tbody>
      </table></div>
   </details>
}
