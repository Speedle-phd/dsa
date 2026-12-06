import { Dices } from 'lucide-react'
import { useState } from 'react'
import { throwColoredDice } from '@/components/diceEngine'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import type { RemedyRoute, RiskRow, RiskTable } from './diseaseApi'
import { rangeLabel, riskRow, routeLabels } from './diseaseRules'

// Risks and side effects of everyday plants (AdK S. 292–294): 2 × 1W20, the first die picks the first half of the
// result, the second die the second half. Shown only, never applied (app choice); a result naming a disease offers
// the infection when `onDisease` is given (on a hero).
export function RiskTableTool({ tables, onDisease }: { tables: RiskTable[]; onDisease?: (disease: string) => void }) {
   const language = useLanguageStore((state) => state.language)
   const [route, setRoute] = useState<RemedyRoute>('touch')
   const [result, setResult] = useState<{ rolls: [number, number]; rows: [RiskRow | null, RiskRow | null] } | null>(null)
   const [rolling, setRolling] = useState(false)
   const table = tables.find((entry) => entry.route === route)

   async function roll() {
      if (!table) return
      setRolling(true)
      try {
         const [first, second] = await throwColoredDice(20, ['#2f6f4f', '#7b3f6e'], { title: t('Side effects of a plant (2 × 1W20)', language), detail: t(routeLabels[route], language) })
         setResult({ rolls: [first, second], rows: [riskRow(table.first, first), riskRow(table.second, second)] })
      } finally {
         setRolling(false)
      }
   }

   return <fieldset className='risk-table-tool'>
      <legend>{t('Side effects of a plant (2 × 1W20)', language)} · AdK {t('S.', language)} {table?.page ?? 292}</legend>
      <div className='risk-table-controls'>
         <div className='probe-segmented' role='group' aria-label={t('Side effects of a plant (2 × 1W20)', language)}>
            {tables.map((entry) => <button key={entry.route} type='button' aria-pressed={route === entry.route} className={route === entry.route ? 'is-active' : ''}
               onClick={() => { setRoute(entry.route); setResult(null) }}>{t(routeLabels[entry.route], language)}</button>)}
         </div>
         <button className='primary-button' type='button' disabled={rolling || !table} onClick={() => void roll()}><Dices size={15} aria-hidden='true' />{t('Roll 2W20', language)}</button>
      </div>
      {result && <ol className='risk-table-result' role='status'>
         {result.rows.map((row, index) => row && <li key={index}>
            <span className='risk-table-roll'>{result.rolls[index]}</span>
            <span>{row.text[language]} <small>({rangeLabel(row.from, row.to)})</small>
               {row.disease && onDisease && <button className='quiet-button' type='button' onClick={() => onDisease(row.disease ?? '')}>{t('Disease check', language)}</button>}</span>
         </li>)}
      </ol>}
      <small className='combat-note'>{t('The effects last only a short time and give no AP for the “disadvantages”; the GM may strengthen a disadvantage the hero already has.', language)}</small>
   </fieldset>
}
