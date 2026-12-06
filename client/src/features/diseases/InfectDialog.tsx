import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dices, Thermometer, X } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { throwColoredDice } from '@/components/diceEngine'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import type { BookRules } from '@/features/books/bookRules'
import type { Stats } from '@/features/heroes/statsApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t, translateRuleLabel } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { diseasesKey, infectDisease, type DiseaseCourse, type DiseaseOutcome, type DiseaseReference, type InfectInput } from './diseaseApi'
import { damageSummary, diseaseAllowed, rangeLabel } from './diseaseRules'

const checkColors = ['#5b6b2f', '#5b6b2f', '#5b6b2f']
const groups = [
   { group: 'core', label: 'Regelwerk' },
   { group: 'adk', label: 'Archiv der Kräuter' },
   { group: 'addiction', label: 'Sucht (AdK S. 302)' },
] as const

// Adding a disease to the hero (RW S. 343): roll a W20 cause chance, roll the disease check (3W20 on 10 + level, FW =
// level, against ZK or SK) or take the course the GM decided. The server applies everything.
export function InfectDialog({ stats, reference, rules, initial, onClose }: {
   stats: Stats; reference: DiseaseReference; rules: BookRules | undefined; initial?: string; onClose: () => void
}) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const titleId = useId()
   const selectId = useId()
   const dialogRef = useModalKeyboard(onClose)
   const available = useMemo(() => reference.diseases.filter((disease) => diseaseAllowed(disease, rules)), [reference, rules])
   const [key, setKey] = useState(initial && available.some((disease) => disease.key === initial) ? initial : available[0]?.key ?? '')
   const [result, setResult] = useState<{ outcome: DiseaseOutcome; rolls: number[] | null } | null>(null)
   const disease = available.find((entry) => entry.key === key)

   const mutation = useMutation({
      mutationFn: ({ input }: { input: InfectInput; rolls: number[] | null }) => infectDisease(stats._id, input),
      onSuccess: (response, { rolls }) => {
         queryClient.setQueryData(['stats', stats.charId], response.stats)
         queryClient.setQueryData(diseasesKey(stats.charId), response.diseases)
         setResult({ outcome: response.outcome, rolls })
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   async function rollCheck() {
      const rolls = await throwColoredDice(20, checkColors, disease && { title: `${disease.name} · ${t('Disease check', language)}`,
         detail: `${t('Level', language)} ${disease.level} · ${resistanceLabel}` })
      mutation.mutate({ input: { mode: 'check', disease: key, rolls }, rolls })
   }
   async function rollCause(cause: number) {
      const [roll] = await throwColoredDice(20, ['#9b2c2c'], disease && { title: `${disease.name} · ${disease.causes[cause]?.text[language] ?? ''}` })
      mutation.mutate({ input: { mode: 'cause', disease: key, cause, roll }, rolls: [roll] })
   }

   const words = {
      perDay: t('per day', language), perHour: t('per hour', language), everyDays: t('every {n} days', language),
      fromDay: t('from day {n}', language), day: t('day {n}', language), none: t('no damage', language),
   }
   const courseRow = (course: DiseaseCourse, label: string) => {
      const days = course.days === null ? t('permanent / until cured', language)
         : typeof course.days === 'number' ? t('{n} days', language).replace('{n}', String(course.days))
         : t('turns into a tree in {dice} days', language).replace('{dice}', course.days.transform)
      const conditions = Object.entries({ ...course.conditions, ...course.daily }).map(([name, level]) => `${translateRuleLabel(name, language)} ${level}`)
      return <div className='infect-course'><dt>{label} <small>{days}</small></dt>
         <dd>{damageSummary(course, words)}{conditions.length ? ` · ${conditions.join(', ')}` : ''}
            {course.text[language] ? <small>{course.text[language]}</small> : null}</dd></div>
   }

   const resistanceLabel = disease?.resistance === 'lower' ? t('lower of SK/ZK', language) : disease?.resistance
   return createPortal(
      <div className='modal-backdrop' role='presentation' onMouseDown={onClose}>
         <section ref={dialogRef} className='hero-editor herb-search-dialog infect-dialog' lang={language} role='dialog' aria-modal='true' aria-labelledby={titleId}
            onMouseDown={(event) => event.stopPropagation()}>
            <header className='editor-header'>
               <div><p className='eyebrow'>{t('Diseases', language)} · {t('S.', language)} 343</p><h2 id={titleId}>{t('Add disease', language)}</h2></div>
               <button className='icon-button editor-close' type='button' onClick={onClose} aria-label={t('Close', language)}><X size={20} /></button>
            </header>
            <div className='store-purchase-body'>
               <label className='infect-select' htmlFor={selectId}>{t('Disease', language)}
                  <select id={selectId} value={key} disabled={mutation.isPending || result !== null} onChange={(event) => setKey(event.target.value)}>
                     {groups.map(({ group, label }) => {
                        const entries = available.filter((entry) => entry.group === group)
                        return entries.length ? <optgroup key={group} label={label}>{entries.map((entry) => <option key={entry.key} value={entry.key}>{entry.name}</option>)}</optgroup> : null
                     })}
                  </select>
               </label>
               {disease && <>
                  <div className='store-effect-card'><Thermometer size={18} aria-hidden='true' /><div>
                     <strong lang='de'>{disease.name}</strong> <small>{disease.book === 'RW' ? t('S.', language) : 'AdK'} {disease.page}</small>
                     <p>{disease.courseText[language]}</p></div></div>
                  <p className='combat-note'>{t('Level', language)} {disease.level} · {t('Resistance', language)}: {resistanceLabel}
                     {' · '}{t('Incubation', language)}: {disease.incubationDays ? t('{n} days', language).replace('{n}', String(disease.incubationDays)) : t('at once', language)}</p>
                  <dl className='infect-courses'>{courseRow(disease.full, t('Full course', language))}{courseRow(disease.weak, t('Weaker course', language))}</dl>
                  {disease.causes.length > 0 && <div className='infect-causes'>
                     <p className='eyebrow'>{t('Causes', language)}</p>
                     <ul>{disease.causes.map((cause, index) => <li key={index}>
                        <span>{cause.text[language]}{cause.from !== undefined && cause.to !== undefined ? ` (${rangeLabel(cause.from, cause.to)} ${t('on 1W20', language)})` : ''}</span>
                        {cause.from !== undefined && !result && <button className='quiet-button' type='button' disabled={mutation.isPending} onClick={() => void rollCause(index)}
                           aria-label={`${t('Roll W20', language)}: ${cause.text[language]}`}><Dices size={15} aria-hidden='true' />{t('Roll W20', language)}</button>}
                     </li>)}</ul>
                  </div>}
               </>}

               {disease && !result && <div className='infect-gm-choice'>
                  <span>{t('The GM decides', language)}</span>
                  <span className='probe-segmented' role='group' aria-label={t('The GM decides', language)}>
                     <button type='button' disabled={mutation.isPending} onClick={() => mutation.mutate({ input: { mode: 'course', disease: key, course: 'full' }, rolls: null })}>
                        {t('Full course', language)}</button>
                     <button type='button' disabled={mutation.isPending} onClick={() => mutation.mutate({ input: { mode: 'course', disease: key, course: 'weak' }, rolls: null })}>
                        {t('Weaker course', language)}</button>
                  </span>
               </div>}

               {result && <div role='status' className='take-drug-result'>
                  {result.outcome.infected === false
                     ? <p className='probe-asp-spent'>{t('W20: {roll}. Not infected.', language).replace('{roll}', String(result.outcome.roll))}</p>
                     : result.outcome.course
                        ? <p className='herb-search-sum'><strong>{t(result.outcome.course === 'full' ? 'Full course' : 'Weaker course', language)}</strong>
                           {result.outcome.check && result.rolls && ` · ${t('Disease check', language)} ${result.rolls.join(' / ')} ${t('against', language)} ${result.outcome.check.target}: ${t(result.outcome.check.success ? 'succeeded' : 'failed', language)}`}</p>
                        : <p className='field-error'>{result.outcome.roll !== undefined
                           ? t('W20: {roll}. Infected: roll the disease check in the disease card.', language).replace('{roll}', String(result.outcome.roll))
                           : t('Infected: roll the disease check in the disease card.', language)}</p>}
               </div>}

               <footer className='store-purchase-footer'>
                  <span className='combat-note'>{t('Success = the full course, failure = the weaker one.', language)}</span>
                  <div className='modal-actions'>
                     {result ? <button type='button' className='primary-button' onClick={onClose}>{t('Done', language)}</button>
                        : <button type='button' className='primary-button' disabled={!disease || mutation.isPending} onClick={() => void rollCheck()}>
                           <Dices size={16} aria-hidden='true' />{t('Roll the disease check', language)}</button>}
                  </div>
               </footer>
            </div>
         </section>
      </div>,
      document.body,
   )
}
