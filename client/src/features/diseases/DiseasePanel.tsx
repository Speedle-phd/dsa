import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, Dices, HeartPulse, Plus, Sparkles, Thermometer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { throwColoredDice } from '@/components/diceEngine'
import type { RollLabel } from '@/components/manualRolls'
import { Tooltip } from '@/components/Tooltip'
import { formatAventurianDate } from '@/features/books/aventurianCalendar'
import { useBookContext } from '@/features/books/bookApi'
import type { Stats } from '@/features/heroes/statsApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t, translateRuleLabel } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import {
   diseaseAction, diseasesKey, removeDisease, useDiseaseReference, useDiseases,
   type DiseaseActionInput, type DiseaseInfo, type DiseaseOutcome, type DiseaseRecord,
} from './diseaseApi'
import { diceToThrow } from './diseaseRules'
import { InfectDialog } from './InfectDialog'

const checkColors = ['#5b6b2f', '#5b6b2f', '#5b6b2f']
const damageColor = '#b7862b'
const roman = ['', 'I', 'II', 'III', 'IV']

// Diseases of the hero (RW S. 343–344, AdK S. 302–304; user decision, Nov 2026: tracked with a daily button). The
// server applies the rules; this panel rolls the dice and shows the stage of each disease.
export function DiseasePanel({ stats }: { stats: Stats }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const context = useBookContext(stats._id).data
   const reference = useDiseaseReference()
   const records = useDiseases(stats)
   const [infecting, setInfecting] = useState(false)
   const today = context?.calendarDay ?? null

   const mutation = useMutation({
      mutationFn: ({ record, input }: { record: DiseaseRecord; input: DiseaseActionInput | 'remove' }) =>
         input === 'remove' ? removeDisease(stats._id, record._id) : diseaseAction(stats._id, record._id, input),
      onSuccess: (result, { record }) => {
         queryClient.setQueryData(['stats', stats.charId], result.stats)
         queryClient.setQueryData(diseasesKey(stats.charId), result.diseases)
         const disease = reference.data?.diseases.find((entry) => entry.key === record.disease)
         const message = outcomeMessage(result.outcome, disease, language)
         if (message) toast.success(message)
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   const busy = mutation.isPending
   const run = (record: DiseaseRecord, input: DiseaseActionInput | 'remove') => mutation.mutate({ record, input })
   // Own dice (Settings → Dice): what the prompt shows for the disease check (S. 343) and the damage dice
   const checkLabel = (disease: DiseaseInfo) => ({ title: `${disease.name} · ${t('Disease check', language)}`,
      detail: `${t('Level', language)} ${disease.level} · ${disease.resistance === 'lower' ? t('lower of SK/ZK', language) : disease.resistance}` })
   async function rollCheck(record: DiseaseRecord, input: (rolls: number[]) => DiseaseActionInput, label: RollLabel) {
      run(record, input(await throwColoredDice(20, checkColors, label)))
   }
   async function rollDamage(record: DiseaseRecord, action: 'day' | 'hour', dice: ReturnType<typeof diceToThrow>, disease: DiseaseInfo) {
      const rolls = dice ? await throwColoredDice(dice.sides, Array.from({ length: dice.count }, () => damageColor),
         { title: disease.name, detail: `${dice.count}W${dice.sides} SP` }) : []
      run(record, { action, rolls })
   }

   const list = records.data ?? []
   return <section className='overview-section disease-panel'>
      <header className='section-heading'>
         <Thermometer size={19} aria-hidden='true' />
         <div><p className='eyebrow'>{t('S.', language)} 343–344{context?.rules.adk ? ' · AdK 302–304' : ''}</p><h2>{t('Diseases', language)}</h2></div>
         <button className='quiet-button section-action' type='button' disabled={!reference.data} onClick={() => setInfecting(true)}>
            <Plus size={15} aria-hidden='true' />{t('Add disease', language)}</button>
      </header>
      {(records.isError || reference.isError) && <p className='field-error'>{getErrorMessage(records.error ?? reference.error)}
         {' '}<button className='quiet-button' type='button' onClick={() => { void records.refetch(); void reference.refetch() }}>{t('Try again', language)}</button></p>}
      {records.isLoading ? <p className='combat-empty'>{t('Loading...', language)}</p>
         : !list.length ? <p className='combat-empty'>{t('No diseases.', language)}</p>
         : <ul className='disease-records'>{list.map((record) => {
            const disease = reference.data?.diseases.find((entry) => entry.key === record.disease)
            if (!disease) return null
            return <DiseaseCard key={record._id} record={record} disease={disease} today={today} busy={busy}
               onCheck={() => void rollCheck(record, (rolls) => ({ action: 'check', rolls }), checkLabel(disease))}
               onCourse={(course) => run(record, { action: 'course', course })}
               onOutbreak={() => run(record, { action: 'outbreak' })}
               onDay={() => void rollDamage(record, 'day', diceToThrow(record.nextDice), disease)}
               onHour={(dice) => void rollDamage(record, 'hour', dice, disease)}
               onTreat={(cure, roll) => roll ? void rollCheck(record, (rolls) => ({ action: 'treat', cure, rolls }), checkLabel(disease)) : run(record, { action: 'treat', cure })}
               onRemove={() => run(record, 'remove')} />
         })}</ul>}
      {today === null && list.some((record) => record.brokeOut) && <p className='combat-note'>{t('No in-game date is set: each “day” click counts as one day of the disease.', language)}</p>}
      {infecting && reference.data && <InfectDialog stats={stats} reference={reference.data} rules={context?.rules} onClose={() => setInfecting(false)} />}
   </section>
}

type CardProps = {
   record: DiseaseRecord; disease: DiseaseInfo; today: number | null; busy: boolean
   onCheck: () => void; onCourse: (course: 'full' | 'weak') => void; onOutbreak: () => void; onDay: () => void
   onHour: (dice: ReturnType<typeof diceToThrow>) => void; onTreat: (cure: string, roll: boolean) => void; onRemove: () => void
}

function DiseaseCard({ record, disease, today, busy, onCheck, onCourse, onOutbreak, onDay, onHour, onTreat, onRemove }: CardProps) {
   const language = useLanguageStore((state) => state.language)
   const course = record.course ? disease[record.course] : null
   const resistanceLabel = disease.resistance === 'lower' ? t('lower of SK/ZK', language) : disease.resistance
   const hourly = course?.damage?.per === 'hour' && course.damage.dice !== null ? course.damage.dice : null
   const conditions = Object.entries(record.appliedConditions).filter(([, level]) => level > 0)
      .map(([key, level]) => `${translateRuleLabel(key, language)} ${roman[level] ?? level}`)
   const date = (day: number) => formatAventurianDate(day, language)

   let stage: string
   if (record.transformed) stage = t('Baumartig: the hero has turned into a tree (AdK S. 304).', language)
   else if (record.course === null) stage = t('Disease check due: level {level} against {resistance}.', language)
      .replace('{level}', String(disease.level)).replace('{resistance}', resistanceLabel)
   else if (!record.brokeOut) stage = record.outbreakDay !== null
      ? t('Incubation: breaks out on {date}.', language).replace('{date}', date(record.outbreakDay))
      : t('Incubation: {n} days.', language).replace('{n}', String(disease.incubationDays))
   else stage = [
      record.length !== null ? t('Day {day} of {length}', language).replace('{day}', String(record.day)).replace('{length}', String(record.length))
         : `${t('Day {day}', language).replace('{day}', String(record.day))} · ${t(disease.key === 'belmartfieber' ? 'until every other disease is healed, then 3 days' : 'no end date (until cured)', language)}`,
      record.endDay !== null ? t('ends on {date}', language).replace('{date}', date(record.endDay)) : '',
      record.pausedDays > 0 ? t('{n} symptom-free days (Belmart)', language).replace('{n}', String(record.pausedDays)) : '',
   ].filter(Boolean).join(' · ')

   const dayOpen = record.openDays === null || record.openDays > 0
   const active = record.brokeOut && !record.transformed && record.course !== null
   const appliedCures = disease.cures.filter((cure) => cure.action.kind !== 'info')
   const infoCures = disease.cures.filter((cure) => cure.action.kind === 'info')
   const dayLabel = record.nextPaused ? t('Day without symptoms', language)
      : typeof record.nextDice === 'string' ? t('Day {day}: roll {dice} SP', language).replace('{day}', String(record.day + 1)).replace('{dice}', record.nextDice)
      : typeof record.nextDice === 'number' ? t('Day {day}: {dice} SP', language).replace('{day}', String(record.day + 1)).replace('{dice}', String(record.nextDice))
      : t('Day {day} passes', language).replace('{day}', String(record.day + 1))

   return <li className={`disease-card${record.transformed ? ' is-transformed' : ''}`}>
      <div className='disease-card-head'>
         <span><strong lang='de'>{disease.name}</strong>
            <small>{disease.book === 'RW' ? t('S.', language) : 'AdK'} {disease.page} · {t('Level', language)} {disease.level} · {resistanceLabel}
               {record.source === 'gm' ? ` · ${t('by the GM', language)}` : record.source === 'cause' ? ` · ${t('from a cause', language)}` : ''}</small></span>
         <span className={`drug-badge${record.course === 'full' ? ' is-addicted' : ''}`}>
            {record.course === null ? t('Check pending', language) : t(record.course === 'full' ? 'Full course' : 'Weaker course', language)}</span>
      </div>
      <p className='disease-stage'>{stage}</p>
      {course && <p className='combat-note'>{course.text[language] || disease.courseText[language]}
         {conditions.length > 0 && ` · ${t('Conditions from the disease', language)}: ${conditions.join(', ')}`}</p>}
      {!course && <p className='combat-note'>{disease.courseText[language]}</p>}

      <div className='disease-actions'>
         {record.course === null && <>
            <button className='primary-button' type='button' disabled={busy} onClick={onCheck}><Dices size={15} aria-hidden='true' />{t('Roll the disease check', language)}</button>
            <span className='probe-segmented disease-course-choice' role='group' aria-label={`${t('The GM decides', language)}: ${disease.name}`}>
               <button type='button' disabled={busy} onClick={() => onCourse('full')}>{t('Full course', language)}</button>
               <button type='button' disabled={busy} onClick={() => onCourse('weak')}>{t('Weaker course', language)}</button>
            </span>
         </>}
         {record.course !== null && !record.brokeOut && (today === null || record.outbreakDue) &&
            <button className='quiet-button' type='button' disabled={busy} onClick={onOutbreak}><CalendarClock size={15} aria-hidden='true' />{t('Breaks out now', language)}</button>}
         {active && (record.length === null || record.day < record.length) && <button className='primary-button' type='button' disabled={busy || !dayOpen} onClick={onDay}
            aria-label={`${dayLabel}: ${disease.name}`}><Dices size={15} aria-hidden='true' />{dayLabel}</button>}
         {active && hourly !== null && <button className='quiet-button' type='button' disabled={busy} onClick={() => onHour(diceToThrow(hourly))}>
            <Dices size={15} aria-hidden='true' />{t('1 hour: {dice} SP', language).replace('{dice}', String(hourly))}</button>}
         {active && appliedCures.map((cure) => {
            const recheck = cure.action.kind === 'recheck'
            const done = (cure.action.kind === 'lessDamage' && record.lessDamage > 0) || (cure.action.kind === 'dayDice' && record.dayDice.length > 0)
            const blocked = recheck && !record.recheckAllowed
            return <button key={cure.key} className='quiet-button' type='button' disabled={busy || done || blocked} onClick={() => onTreat(cure.key, recheck)}
               title={blocked ? t('The next repeat of the disease check is due 3 days after the last one.', language) : undefined}>
               {cure.antidote ? <Sparkles size={15} aria-hidden='true' /> : <HeartPulse size={15} aria-hidden='true' />}{cure.label[language]}{done ? ' ✓' : ''}</button>
         })}
         <button className='quiet-button' type='button' disabled={busy} onClick={onRemove} aria-label={`${t('Cured (GM decision)', language)}: ${disease.name}`}>
            {t('Cured (GM decision)', language)}</button>
      </div>
      {active && !dayOpen && <p className='combat-note'>{t('Today’s disease day is applied; the next one opens when the in-game date advances.', language)}</p>}
      {infoCures.length > 0 && <p className='combat-note'>{t('Treatment (by hand)', language)}: {infoCures.map((cure) => cure.label[language]).join(' · ')}
         {' '}<Tooltip content={t('Heilkunde Krankheiten (harder by the level) reveals treatments and antidotes (RW S. 343).', language)} clickToToggle><span aria-hidden='true'>ⓘ</span></Tooltip></p>}
   </li>
}

function outcomeMessage(outcome: DiseaseOutcome, disease: DiseaseInfo | undefined, language: 'de' | 'en') {
   const name = disease?.name ?? ''
   if (outcome.ended?.transformed) return t('{name}: the hero has turned into a tree (Baumartig).', language).replace('{name}', name)
   if (outcome.ended) return [
      t('{name} is over.', language).replace('{name}', name),
      outcome.ended.onceInLife ? t('This disease strikes once in a life: add the advantage Immunität gegen Krankheit ({name}) without AP.', language).replace('{name}', name) : '',
   ].filter(Boolean).join(' ')
   if (outcome.paused) return t('A day without symptoms (Belmart): it does not count towards the duration.', language)
   if (outcome.day !== undefined) return outcome.damage !== undefined
      ? t('Day {day}: {damage} SP.', language).replace('{day}', String(outcome.day)).replace('{damage}', String(outcome.damage))
      : t('Day {day} passed.', language).replace('{day}', String(outcome.day))
   if (outcome.damage !== undefined) return t('{damage} SP damage.', language).replace('{damage}', String(outcome.damage))
   if (outcome.course) return outcome.check
      ? t('Disease check against {target}: {result}.', language).replace('{target}', String(outcome.check.target))
         .replace('{result}', t(outcome.course === 'full' ? 'Full course' : 'Weaker course', language))
      : t(outcome.course === 'full' ? 'Full course' : 'Weaker course', language)
   return null
}
