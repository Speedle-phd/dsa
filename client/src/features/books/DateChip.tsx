import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getStatsForHero } from '@/features/heroes/statsApi'
import type { Party } from '@/features/parties/partyApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { formatAventurianDate } from './aventurianCalendar'
import { useBookContext, type CalendarAction } from './bookApi'
import { calendarSteps } from './calendarSteps'
import { useHeroGameWorld, usePartyGameWorld } from './gameWorldActions'

// Quick date control (user request, Nov 2026: no trip to the settings to move the date). +1 day / +1 week directly,
// the other steps and the full card behind "More".
function DateChip({ calendarDay, editable, pending, readOnlyNote, cardLink, onCalendar }: {
   calendarDay: number | null; editable: boolean; pending: boolean; readOnlyNote: string | null; cardLink: string
   onCalendar: (change: CalendarAction) => void
}) {
   const language = useLanguageStore((state) => state.language)
   const date = calendarDay === null ? null : formatAventurianDate(calendarDay, language)
   return <div className='date-chip' role='group' aria-label={t('In-game date', language)}>
      <CalendarDays size={16} aria-hidden='true' />
      <span className='date-chip-value'>{date ?? t('No date set', language)}</span>
      {editable && date !== null && <>
         <button type='button' className='date-chip-step' disabled={pending} onClick={() => onCalendar({ action: 'advance', days: 1 })}>{t('+1 day', language)}</button>
         <button type='button' className='date-chip-step' disabled={pending} onClick={() => onCalendar({ action: 'advance', days: 7 })}>{t('+1 week', language)}</button>
         <details className='date-chip-more'>
            <summary aria-label={t('More date options', language)}><ChevronDown size={15} aria-hidden='true' /></summary>
            <div className='date-chip-menu'>
               {calendarSteps.filter(([days]) => days !== 1 && days !== 7).map(([days, label]) =>
                  <button key={days} type='button' className='quiet-button' disabled={pending} onClick={() => onCalendar({ action: 'advance', days })}>{t(label, language)}</button>)}
               <Link className='quiet-button' to={cardLink}>{t('Set another date', language)}</Link>
            </div>
         </details>
      </>}
      {editable && date === null && <Link className='date-chip-step' to={cardLink}>{t('Set date', language)}</Link>}
      {!editable && readOnlyNote && <small className='date-chip-note'>{readOnlyNote}</small>}
   </div>
}

// Hero header: a solo hero moves its own date; in a party the date is the GM's (read-only here)
export function HeroDateChip({ charId }: { charId: string }) {
   const language = useLanguageStore((state) => state.language)
   const stats = useQuery({ queryKey: ['stats', charId], queryFn: () => getStatsForHero(charId) }).data
   const context = useBookContext(stats?._id).data
   const change = useHeroGameWorld(stats?._id ?? '')
   if (!stats || !context) return null
   const solo = context.source === 'hero'
   return <DateChip calendarDay={context.calendarDay} editable={solo} pending={change.isPending} cardLink='/settings#game-world'
      readOnlyNote={context.party ? t('Set by the GM of {party}.', language).replace('{party}', context.party.name) : null}
      onCalendar={(calendar) => change.mutate({ calendar })} />
}

// Party page heading: the GM moves the party's date, members see it
export function PartyDateChip({ party }: { party: Party }) {
   const isGm = party.role === 'gm' && party.status === 'active'
   const change = usePartyGameWorld(party)
   return <DateChip calendarDay={party.calendarDay} editable={isGm} pending={change.isPending} cardLink='#game-world' readOnlyNote={null}
      onCalendar={(calendar) => change.mutate({ calendar })} />
}
