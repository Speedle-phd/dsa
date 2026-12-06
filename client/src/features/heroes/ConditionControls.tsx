import { Info, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { LevelGroup } from '@/components/LevelGroup'
import { Tooltip } from '@/components/Tooltip'
import { t } from '@/locales/translation'
import type { CombatSettingsInput } from './combatApi'
import { conditionTooltip, statusInfo, statusTooltip } from './conditionInfo'
import { PainIvNotice } from './PainIvNotice'
import type { Stats } from './statsApi'

const numerals = ['0', 'I', 'II', 'III', 'IV']
type Save = (values: CombatSettingsInput) => void

// Status (S. 34–36): on/off pills; statuses from a disadvantage stay on
export function StatusList({ stats, save, pending, language }: { stats: Stats; save: Save; pending: boolean; language: 'de' | 'en' }) {
   return <ul className='combat-status-list'>
      {Object.keys(statusInfo).map((key) => {
         const permanent = stats.permanentStatuses.includes(key)
         const active = permanent || stats.statuses.includes(key)
         return <li key={key} className={active ? 'is-active' : ''}>
            <label title={permanent ? `${t('From the disadvantage', language)} ${key}` : undefined}>
               <input type='checkbox' checked={active} disabled={pending || permanent} onChange={() => save({
                  statuses: active ? stats.statuses.filter((status) => status !== key) : [...stats.statuses, key],
               })} />
               <span lang='de'>{key}</span>
            </label>
            <Tooltip content={statusTooltip(key, language)} className='tooltip-icon-wrapper condition-tooltip' clickToToggle lang={language}>
               <Info size={15} aria-label={`${key}: ${t('Rule details', language)}`} />
            </Tooltip>
         </li>
      })}
   </ul>
}

// Zustände (S. 29–34) as level button groups; Schmerz is the LeP level plus a manual change (user decision, Dec 2026)
export function ConditionList({ stats, conditions, save, pending, language }: {
   stats: Stats; conditions: string[]; save: Save; pending: boolean; language: 'de' | 'en'
}) {
   return <ul className='condition-list'>
      {conditions.map((key) => key === 'Schmerz'
         ? <PainRow key={key} stats={stats} save={save} pending={pending} language={language} />
         : <li key={key} className='condition-row'>
            <ConditionName name={key} level={key === 'Belastung' ? stats.checkModifiers.burden : stats.combatConditions[key] ?? 0} language={language} />
            <LevelGroup label={`${t(key, language)} ${t('Level', language)}`} value={stats.combatConditions[key] ?? 0} disabled={pending}
               onChange={(level) => save({ conditions: { ...stats.combatConditions, [key]: level } })} />
         </li>)}
   </ul>
}

function ConditionName({ name, level, language }: { name: string; level: number; language: 'de' | 'en' }) {
   return <span className='condition-name'>
      {t(name, language)}
      <Tooltip content={conditionTooltip(name, level, language)} className='tooltip-icon-wrapper condition-tooltip' clickToToggle lang={language}>
         <Info size={15} aria-label={`${t(name, language)}: ${t('Rule details', language)}`} />
      </Tooltip>
   </span>
}

function PainRow({ stats, save, pending, language }: { stats: Stats; save: Save; pending: boolean; language: 'de' | 'en' }) {
   const pain = stats.checkModifiers.pain
   // The level the app computes (LeP rule + triggers); a click stores the difference to it
   const automatic = pain.lep + pain.triggered
   const [note, setNote] = useState(pain.note)
   const [shownNote, setShownNote] = useState(pain.note)
   if (shownNote !== pain.note) { setShownNote(pain.note); setNote(pain.note) }
   const setLevel = (level: number) => save({ painModifier: { delta: Math.max(-4, Math.min(4, level - automatic)), note: note.trim() } })
   const parts = [`${t('LeP', language)} ${numerals[pain.lep]}`,
      ...(pain.triggered ? [`${t('Triggers', language)} +${pain.triggered}`] : []),
      ...(pain.manual ? [`${pain.manual > 0 ? '+' : '−'}${Math.abs(pain.manual)} ${pain.note || t('manual', language)}`] : [])]
   return <li className='condition-row is-pain'>
      <ConditionName name='Schmerz' level={pain.total} language={language} />
      <LevelGroup label={`${t('Schmerz', language)} ${t('Level', language)}`} value={pain.total} disabled={pending}
         marker={Math.min(4, automatic)} markerLabel={t('LeP', language)} onChange={setLevel} />
      <p className='condition-breakdown'>
         {parts.join(' ')} = <strong>{numerals[pain.total]}</strong>
         {stats.checkModifiers.effectivePain !== pain.total && pain.total > 0 &&
            <> · {t('Effect', language)} {numerals[stats.checkModifiers.effectivePain]} (Zäher Hund / Zerbrechlich)</>}
      </p>
      <div className='condition-pain-iv'><PainIvNotice stats={stats} /></div>
      {(pain.manual !== 0 || pain.note) && <div className='condition-pain-tools'>
         <label className='field-group'>
            <span>{t('Reason', language)}</span>
            <input value={note} maxLength={60} placeholder={t('e.g. curse, wounds treated', language)} disabled={pending}
               onChange={(event) => setNote(event.target.value)}
               onBlur={() => { if (note.trim() !== pain.note) save({ painModifier: { delta: pain.manual, note: note.trim() } }) }}
               onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} />
         </label>
         <button type='button' className='quiet-button' disabled={pending} onClick={() => save({ painModifier: { delta: 0, note: '' } })}>
            <RotateCcw size={15} aria-hidden='true' />{t('Back to LeP', language)}</button>
      </div>}
   </li>
}
