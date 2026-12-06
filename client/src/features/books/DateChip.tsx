import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ChevronDown, Moon, Sun } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStatsForHero } from '@/features/heroes/statsApi'
import type { Party } from '@/features/parties/partyApi'
import { useLanguageStore } from '@/locales/languageStore'
import { playDayCycle } from '@/theme/dayCycle'
import { t } from '@/locales/translation'
import { formatAventurianDate } from './aventurianCalendar'
import { useBookContext, type CalendarAction } from './bookApi'
import { calendarSteps } from './calendarSteps'
import { useHeroGameWorld, usePartyGameWorld } from './gameWorldActions'

// Quick date control (user request, Nov 2026: no trip to the settings to move the date). +1 day / +1 week directly,
// the other steps and the full card behind "More". Moving the date plays the app's day-night cycle (user request, Dec
// 2026, `theme/dayCycle.ts`); the chip's icon turns to a moon (sun in dark themes) and the date buttons stay locked until
// the cycle ends. The cycle is the progress feedback, so no busy cursor.
type Phase = 'night' | 'return' | null

function DateChip({ calendarDay, editable, pending, readOnlyNote, cardLink, onCalendar }: {
   calendarDay: number | null; editable: boolean; pending: boolean; readOnlyNote: string | null; cardLink: string
   onCalendar: (change: CalendarAction) => void
}) {
   const language = useLanguageStore((state) => state.language)
   const date = calendarDay === null ? null : formatAventurianDate(calendarDay, language)
   const [phase, setPhase] = useState<Phase>(null)
   const [darkTheme, setDarkTheme] = useState(false)
   const menu = useRef<HTMLDetailsElement>(null)
   const locked = pending || phase !== null
   const advance = (days: number) => {
      if (locked) return
      if (menu.current) menu.current.open = false
      onCalendar({ action: 'advance', days })
      setDarkTheme(document.documentElement.classList.contains('dark'))
      setPhase('night')
      void playDayCycle(() => setPhase('return')).then(() => setPhase(null))
   }
   const PhaseIcon = darkTheme ? Sun : Moon
   const step = (days: number, label: string) => <button type='button' className='date-chip-step' disabled={locked}
      onClick={() => advance(days)}>{t(label, language)}</button>

   return <div className='date-chip' role='group' aria-label={t('In-game date', language)} data-phase={phase ?? undefined}>
      <span className='date-chip-icon' aria-hidden='true'>
         <CalendarDays size={16} className='date-chip-icon-day' />
         <PhaseIcon size={16} className='date-chip-icon-night' />
      </span>
      <span key={date ?? 'none'} className='date-chip-value'>{date ?? t('No date set', language)}</span>
      {editable && date !== null && <span className='date-chip-actions'>
         {step(1, '+1 day')}
         {step(7, '+1 week')}
         <details className='date-chip-more' ref={menu}>
            <summary aria-label={t('More date options', language)}><ChevronDown size={15} aria-hidden='true' /></summary>
            <div className='date-chip-menu'>
               {calendarSteps.filter(([days]) => days !== 1 && days !== 7).map(([days, label]) =>
                  <button key={days} type='button' className='quiet-button' disabled={locked} onClick={() => advance(days)}>{t(label, language)}</button>)}
               <Link className='quiet-button' to={cardLink}>{t('Set another date', language)}</Link>
            </div>
         </details>
      </span>}
      {editable && date === null && <Link className='date-chip-step date-chip-set' to={cardLink}>{t('Set date', language)}</Link>}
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
