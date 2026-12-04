import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Globe2, MapPin } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { getHeroes } from '@/features/heroes/heroApi'
import { useHeroStore } from '@/features/heroes/heroStore'
import { getStatsForHero } from '@/features/heroes/statsApi'
import type { Party } from '@/features/parties/partyApi'
import { useHerbReference, useLandscapeReference } from '@/features/herbs/herbApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { calendarMonths, daysInMonth, formatAventurianDate, fromAventurianDate, toAventurianDate } from './aventurianCalendar'
import { useBookContext, type CalendarAction, type FoodRegion, type HeroLocation } from './bookApi'
import { bookRuleInfo, ruleGroups, type BookRuleKey, type BookRules } from './bookRules'
import { calendarSteps } from './calendarSteps'
import { useHeroGameWorld, usePartyGameWorld, type GameWorldChange } from './gameWorldActions'

type Props = {
   // e.g. the hero picker in the settings, shown under the heading
   picker?: ReactNode
   note?: string
   rules: BookRules
   calendarDay: number | null
   // Current location (AdK S. 213–283); `withSetting`: the viewer may see and pick the Belebte Landschaft (GM, solo player)
   location: HeroLocation
   withSetting: boolean
   editable: boolean
   pending: boolean
   onChange: (change: GameWorldChange) => void
}

// The game world of a party or a solo hero (user decisions, Nov 2026): in-game date, current location and the optional
// rules (core rulebook and Archiv der Kräuter), grouped by book and theme. The GM sets them for the party; a hero
// without a party sets its own; party members see them read-only.
function GameWorldCard({ picker, note, rules, calendarDay, location, withSetting, editable, pending, onChange }: Props) {
   const language = useLanguageStore((state) => state.language)
   // The date chip's "Set another date" links here (#game-world)
   const { hash } = useLocation()
   const ref = useRef<HTMLElement>(null)
   useEffect(() => {
      if (hash === '#game-world') ref.current?.scrollIntoView({ block: 'start' })
   }, [hash])
   return <section ref={ref} id='game-world' className='overview-section game-world'>
      <header className='section-heading'><Globe2 size={19} aria-hidden='true' /><div><p className='eyebrow'>{t('Game world', language)}</p>
         <h2>{t('Date, location and optional rules', language)}</h2></div></header>
      {picker}
      {note && <p className='party-muted'>{note}</p>}
      <div className='game-world-grid'>
         <section className='game-world-panel' aria-labelledby='game-world-date'>
            <h3 id='game-world-date'><CalendarDays size={17} aria-hidden='true' />{t('In-game date', language)}</h3>
            <CalendarControl key={calendarDay ?? 'none'} calendarDay={calendarDay} editable={editable} pending={pending}
               onCalendar={(calendar) => onChange({ calendar })} />
         </section>
         {rules.adk && <section className='game-world-panel' aria-labelledby='game-world-location'>
            <h3 id='game-world-location'><MapPin size={17} aria-hidden='true' />{t('Current location', language)}</h3>
            <LocationControl location={location} rules={rules} editable={editable} pending={pending} withSetting={withSetting}
               onLocation={(change) => onChange({ location: change })} />
         </section>}
      </div>
      <OptionalRules rules={rules} editable={editable} pending={pending} onRules={(change) => onChange({ rules: change })} />
   </section>
}

function CalendarControl({ calendarDay, editable, pending, onCalendar }: {
   calendarDay: number | null; editable: boolean; pending: boolean; onCalendar: (change: CalendarAction) => void
}) {
   const language = useLanguageStore((state) => state.language)
   const current = calendarDay === null ? null : toAventurianDate(calendarDay)
   const [draft, setDraft] = useState({ day: String(current?.day ?? 1), month: current?.month ?? 0, year: String(current?.year ?? '') })
   const dayNumber = fromAventurianDate({ year: Number(draft.year), month: draft.month, day: Number(draft.day) })
   const invalid = draft.year.trim() === '' ? 'Enter the year (BF).' : dayNumber === null ? 'This day does not exist in that month.' : null
   const form = <form className='book-calendar-set' onSubmit={(event) => { event.preventDefault(); if (dayNumber !== null) onCalendar({ action: 'set', day: dayNumber }) }}>
      <label className='field-group'><span>{t('Day', language)}</span>
         <input type='number' inputMode='numeric' min={1} max={daysInMonth(draft.month)} value={draft.day} onChange={(event) => setDraft({ ...draft, day: event.target.value })} /></label>
      <label className='field-group'><span>{t('Month', language)}</span>
         <select value={draft.month} onChange={(event) => setDraft({ ...draft, month: Number(event.target.value) })}>
            {calendarMonths.map((month, index) => <option key={month} value={index}>{month}</option>)}
         </select></label>
      <label className='field-group'><span>{t('Year (BF)', language)}</span>
         <input type='number' inputMode='numeric' min={0} placeholder='1045' value={draft.year} aria-describedby={invalid ? 'calendar-set-hint' : undefined}
            onChange={(event) => setDraft({ ...draft, year: event.target.value })} /></label>
      <button className='primary-button' type='submit' disabled={pending || dayNumber === null}>{t('Set date', language)}</button>
      {invalid && <small id='calendar-set-hint' className='book-calendar-hint'>{t(invalid, language)}</small>}
   </form>
   return <div className='book-calendar'>
      <p className='book-calendar-today'><strong>{calendarDay === null ? t('No date set', language) : formatAventurianDate(calendarDay, language)}</strong></p>
      {editable && calendarDay !== null && <div className='book-calendar-steps' role='group' aria-label={t('Advance the date', language)}>
         {calendarSteps.map(([days, label]) => <button key={days} className='quiet-button' type='button' disabled={pending}
            onClick={() => onCalendar({ action: 'advance', days })}>{t(label, language)}</button>)}
      </div>}
      {editable && (calendarDay === null ? form : <details className='book-calendar-more'>
         <summary>{t('Set another date', language)}</summary>
         {form}
      </details>)}
   </div>
}

// Where the party is (user decision, Nov 2026): the landscape prefills herb searches (AdK S. 260, 277), with Fokusregel II
// also its region and subregion (S. 278–281); the region lists the wild food (S. 282–283); the setting picks a Belebte
// Landschaft (S. 213–234, GM material)
function LocationControl({ location, rules, editable, pending, withSetting, onLocation }: {
   location: HeroLocation; rules: BookRules; editable: boolean; pending: boolean; withSetting: boolean; onLocation: (change: Partial<HeroLocation>) => void
}) {
   const language = useLanguageStore((state) => state.language)
   const herbs = useHerbReference().data
   const landscapes = useLandscapeReference(withSetting).data
   if (!herbs) return null
   const settingName = landscapes?.settings.find((setting) => setting.key === location.setting)?.name ?? null
   const regionName = location.region ? herbs.foodRegionNames[location.region] : null
   const regionTable = rules.herbSearchRegions ? herbs.search.regions.find((table) => table.landscape === location.landscape) : undefined
   const searchRegion = regionTable?.regions.find((entry) => entry.name === location.searchRegion)
   const signed = (value: number) => value > 0 ? `+${value}` : value === 0 ? '±0' : `−${Math.abs(value)}`
   if (!editable) {
      const parts = [location.landscape, location.searchRegion, location.searchSubregion, regionName, withSetting ? settingName : null].filter(Boolean)
      return <p className='book-location-summary' lang='de'>{parts.join(' · ') || t('Not set', language)}</p>
   }
   return <div className='book-location-grid'>
      <label className='field-group'><span>{t('Landscape (herb search)', language)}</span>
         <select value={location.landscape ?? ''} disabled={pending} onChange={(event) => onLocation({ landscape: event.target.value || null })}>
            <option value=''>{t('Not set', language)}</option>
            {herbs.search.landscapes.map((landscape) => <option key={landscape} value={landscape}>{landscape}</option>)}
         </select></label>
      {regionTable && <label className='field-group'><span>{t('Region (Fokusregel II)', language)}</span>
         <select value={location.searchRegion ?? ''} disabled={pending} onChange={(event) => onLocation({ searchRegion: event.target.value || null, searchSubregion: null })}>
            <option value=''>{t('Whole landscape', language)}</option>
            {regionTable.regions.map((entry) => <option key={entry.name} value={entry.name}>{entry.name} ({signed(entry.modifier)})</option>)}
         </select></label>}
      {searchRegion && searchRegion.subregions.length > 0 && <label className='field-group'><span>{t('Subregion', language)}</span>
         <select value={location.searchSubregion ?? ''} disabled={pending} onChange={(event) => onLocation({ searchSubregion: event.target.value || null })}>
            <option value=''>{t('Whole region', language)}</option>
            {searchRegion.subregions.map((entry) => <option key={entry.name} value={entry.name}>{entry.name} ({signed(entry.modifier)})</option>)}
         </select></label>}
      <label className='field-group'><span>{t('Region (wild food)', language)}</span>
         <select value={location.region ?? ''} disabled={pending} onChange={(event) => onLocation({ region: (event.target.value || null) as FoodRegion | null })}>
            <option value=''>{t('Not set', language)}</option>
            {herbs.foodRegions.map((region) => <option key={region} value={region}>{herbs.foodRegionNames[region]}</option>)}
         </select></label>
      {withSetting && landscapes && <label className='field-group'><span>{t('Belebte Landschaft (GM only)', language)}</span>
         <select value={location.setting ?? ''} disabled={pending} onChange={(event) => onLocation({ setting: event.target.value || null })}>
            <option value=''>{t('None', language)}</option>
            {landscapes.settings.map((setting) => <option key={setting.key} value={setting.key}>{setting.name}</option>)}
         </select></label>}
   </div>
}

// The optional rules by book, then theme (user decision, Nov 2026). Archiv der Kräuter is one switch; its rules show
// once it is on. A Fokusregel Stufe II sits indented under its Stufe I.
function OptionalRules({ rules, editable, pending, onRules }: { rules: BookRules; editable: boolean; pending: boolean; onRules: (change: Partial<BookRules>) => void }) {
   const language = useLanguageStore((state) => state.language)
   return <div className='rule-groups'>
      {ruleGroups.map((group) => {
         const keys = group.themes.flatMap((theme) => theme.rules)
         const active = keys.filter((key) => rules[key]).length
         const open = group.bookSwitch === null || rules[group.bookSwitch]
         return <section key={group.book} className='rule-group' aria-labelledby={`rule-group-${group.book}`}>
            <header className='rule-group-head'>
               <h3 id={`rule-group-${group.book}`} lang='de'>{group.book === 'core' ? t(group.title, language) : group.title}</h3>
               {open && <small>{t('{n} of {total} on', language).replace('{n}', String(active)).replace('{total}', String(keys.length))}</small>}
            </header>
            {group.bookSwitch && <RuleToggle ruleKey={group.bookSwitch} rules={rules} editable={editable} pending={pending} onRules={onRules} />}
            {open && group.themes.map((theme) => <div key={theme.title} className='rule-theme'>
               <h4>{t(theme.title, language)}</h4>
               {theme.rules.map((key) => <RuleToggle key={key} ruleKey={key} rules={rules} editable={editable} pending={pending} onRules={onRules} />)}
            </div>)}
            {!open && <p className='party-muted'>{t('Switch the book on to choose its rules.', language)}</p>}
         </section>
      })}
   </div>
}

function RuleToggle({ ruleKey, rules, editable, pending, onRules }: { ruleKey: BookRuleKey; rules: BookRules; editable: boolean; pending: boolean; onRules: (change: Partial<BookRules>) => void }) {
   const language = useLanguageStore((state) => state.language)
   const info = bookRuleInfo[ruleKey]
   // The book itself is not a "requirement" inside its own group; only a Stufe I is worth naming
   const blockedBy = info.requires && info.requires !== 'adk' && !rules[info.requires] ? bookRuleInfo[info.requires].label : null
   const source = info.page ? `${info.book === 'adk' ? 'AdK ' : ''}${t('S.', language)} ${info.page}` : null
   return <label className={`regen-toggle rule-toggle${info.level === 2 ? ' is-nested' : ''}`}>
      <input type='checkbox' checked={rules[ruleKey]} disabled={!editable || pending || blockedBy !== null} aria-describedby={`rule-hint-${ruleKey}`}
         onChange={(event) => onRules({ [ruleKey]: event.target.checked })} />
      <span><strong lang='de'>{info.label}</strong>
         {info.level && <span className='rule-level'>{t('Fokusregel', language)} {info.level === 1 ? 'I' : 'II'}</span>}
         <small id={`rule-hint-${ruleKey}`}>{[t(info.hint, language), source].filter(Boolean).join(' · ')}</small>
         {blockedBy && <small className='rule-blocked'>{t('Needs {rule}.', language).replace('{rule}', blockedBy)}</small>}
      </span>
   </label>
}

// The GM's card on the party page; members see the same values read-only
export function PartyBookSettings({ party }: { party: Party }) {
   const language = useLanguageStore((state) => state.language)
   const isGm = party.role === 'gm'
   const change = usePartyGameWorld(party)
   return <GameWorldCard rules={party.rules} calendarDay={party.calendarDay} location={party.location} withSetting={isGm}
      editable={isGm && party.status === 'active'} pending={change.isPending} onChange={(next) => change.mutate(next)}
      note={isGm ? t('These apply to every hero of the party.', language) : t('The GM sets the date, the location and the optional rules.', language)} />
}

// A hero's card (settings page): its own values without a party, the party's (read-only) while it plays in one
export function HeroBookSettings({ statsId, picker }: { statsId: string; picker?: ReactNode }) {
   const language = useLanguageStore((state) => state.language)
   const context = useBookContext(statsId)
   const change = useHeroGameWorld(statsId)
   if (context.isError) return <p className='field-error'>{getErrorMessage(context.error)}</p>
   if (!context.data) return null
   const data = context.data
   return <GameWorldCard picker={picker} rules={data.rules} calendarDay={data.calendarDay} location={data.location} withSetting={data.source === 'hero'}
      editable={data.source === 'hero'} pending={change.isPending} onChange={(next) => change.mutate(next)}
      note={data.party ? t('Set by the GM of {party}.', language).replace('{party}', data.party.name) : t('This hero plays without a party: you set the date, the location and the optional rules.', language)} />
}

// Settings page: the game world of one of the user's heroes (user request, Nov 2026: in the settings, per hero).
// Starts with the active hero; a hero in a party shows the party's values read-only.
export function HeroBookSettingsPicker() {
   const language = useLanguageStore((state) => state.language)
   const activeHero = useHeroStore((state) => state.hero)
   const heroes = useQuery({ queryKey: ['heroes'], queryFn: getHeroes })
   const [chosen, setChosen] = useState('')
   const list = heroes.data ?? []
   const charId = list.some((hero) => hero._id === chosen) ? chosen : list.find((hero) => hero._id === activeHero?._id)?._id ?? list[0]?._id
   const stats = useQuery({ queryKey: ['stats', charId], queryFn: () => getStatsForHero(charId ?? ''), enabled: Boolean(charId) })
   if (heroes.isError) return <p className='field-error'>{getErrorMessage(heroes.error)}</p>
   if (heroes.data && !list.length) return <section className='overview-section'><header className='section-heading'><h2>{t('Date, location and optional rules', language)}</h2></header>
      <p className='party-muted'>{t('Create a hero first: the game world belongs to a hero or its party.', language)}</p></section>
   if (!charId || !stats.data) return null
   const picker = list.length > 1 ? <label className='field-group book-hero-picker'><span>{t('Hero', language)}</span>
      <select value={charId} onChange={(event) => setChosen(event.target.value)}>
         {list.map((hero) => <option key={hero._id} value={hero._id}>{hero.name}</option>)}
      </select></label> : <p className='book-hero-picker'><strong>{list[0].name}</strong></p>
   return <HeroBookSettings key={stats.data._id} statsId={stats.data._id} picker={picker} />
}
