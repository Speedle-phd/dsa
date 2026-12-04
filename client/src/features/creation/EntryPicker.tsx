import { ChevronDown, Plus, Search } from 'lucide-react'
import { useId, useState } from 'react'
import type { EntryCategory, EntryReference, EntrySelection, EntrySuggestion } from '@/features/heroes/characterEntryApi'
import { DetailInput, SuggestionChips } from '@/features/heroes/SuggestedDetail'
import { talentCatalog } from '@/features/heroes/talentCatalog'
import { t, translateRuleLabel } from '@/locales/translation'

type Entry = EntryReference['entries'][number]
type Budget = { used: number; max: number }
const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

// Creation picker for Vor-/Nachteile and Sonderfertigkeiten (S. 46–55): a category switch with its AP budget, a search
// over names and effects, and a list whose rows open in place with the entry's options and an Add button.
export function EntryPicker({ categories, category, onCategory, labels, budgets, options, takenSubjects, reference, language, onAdd }: {
   categories: EntryCategory[]; category: EntryCategory; onCategory: (category: EntryCategory) => void
   labels: Record<EntryCategory, string>; budgets: Partial<Record<EntryCategory, Budget>>
   options: Entry[]; takenSubjects: (entry: Entry) => Set<string>; reference: EntryReference | undefined
   language: 'de' | 'en'; onAdd: (selection: EntrySelection) => void
}) {
   const [query, setQuery] = useState('')
   const [openKey, setOpenKey] = useState('')
   const listId = useId()
   const search = query.trim().toLowerCase()
   const shown = options
      .map((entry) => ({ entry, name: translateRuleLabel(entry.key, language) }))
      .filter(({ entry, name }) => !search || [name, entry.key, entry.effect[language]].some((text) => text.toLowerCase().includes(search)))
      .sort((a, b) => a.name.localeCompare(b.name, language))
   const switchTo = (next: EntryCategory) => { onCategory(next); setOpenKey(''); setQuery('') }
   const active = Math.max(0, categories.indexOf(category))

   return <div className='entry-picker'>
      {categories.length > 1 && <div className='entry-picker-tabs' role='group' aria-label={t('Category', language)}
         style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` }}>
         <span className='entry-picker-indicator' aria-hidden='true'
            style={{ width: `calc((100% - 0.5rem) / ${categories.length})`, transform: `translateX(${active * 100}%)` }} />
         {categories.map((key) => {
            const budget = budgets[key]
            return <button key={key} type='button' aria-pressed={category === key} className={category === key ? 'is-active' : ''} onClick={() => switchTo(key)}>
               <span>{t(labels[key], language)}</span>
               {budget && <span className={`entry-meter${budget.used > budget.max ? ' is-over' : ''}`}>
                  <span className='entry-meter-track' aria-hidden='true'><span style={{ transform: `scaleX(${Math.min(1, budget.used / budget.max)})` }} /></span>
                  <small>{budget.used}/{budget.max} {t('AP', language)}</small>
               </span>}
            </button>
         })}
      </div>}
      <label className='entry-picker-search'>
         <Search size={16} aria-hidden='true' />
         <span className='sr-only'>{t('Search', language)}</span>
         <input type='search' value={query} placeholder={t('Name or effect…', language)} aria-controls={listId}
            onChange={(event) => { setQuery(event.target.value); setOpenKey('') }} />
         <small aria-live='polite'>{t('{count} entries', language).replace('{count}', String(shown.length))}</small>
      </label>
      <ul className='entry-picker-list' id={listId}>
         {shown.map(({ entry, name }) => <EntryRow key={entry.key} entry={entry} name={name} category={category} open={openKey === entry.key}
            onToggle={() => setOpenKey(openKey === entry.key ? '' : entry.key)} takenSubjects={takenSubjects} reference={reference} language={language}
            onAdd={(selection) => { onAdd(selection); setOpenKey(''); setQuery('') }} />)}
         {shown.length === 0 && <li className='entry-picker-empty'>{t('No entry matches “{query}”.', language).replace('{query}', query.trim())}</li>}
      </ul>
   </div>
}

function EntryRow({ entry, name, category, open, onToggle, takenSubjects, reference, language, onAdd }: {
   entry: Entry; name: string; category: EntryCategory; open: boolean; onToggle: () => void; takenSubjects: (entry: Entry) => Set<string>
   reference: EntryReference | undefined; language: 'de' | 'en'; onAdd: (selection: EntrySelection) => void
}) {
   const detailId = useId()
   const [level, setLevel] = useState(1)
   const [detail, setDetail] = useState('')
   const [potency, setPotency] = useState('')
   const needsDetail = Boolean(entry.parameter || entry.choices)
   const immunity = entry.parameter === 'immunity'
   const ready = (!needsDetail || Boolean(detail.trim())) && (!immunity || Number(potency) >= 1)
   const gives = category === 'disadvantages'
   const cost = immunity ? t('AP = ½ level', language)
      : `${gives ? '+' : ''}${entry.ap} ${t('AP', language)}${entry.levels ? ` / ${t('level', language)}` : ''}`
   const add = () => {
      onAdd({ category, catalogKey: entry.key, level: entry.levels ? level : 1, detail: needsDetail ? detail.trim() : '', application: '',
         ...(immunity && potency ? { potency: Number(potency) } : {}) })
      setLevel(1); setDetail(''); setPotency('')
   }
   const subjects = entry.choices ?? (entry.parameter === 'technique' ? reference?.techniques ?? [] : entry.parameter === 'talent' ? reference?.talents ?? [] : null)

   return <li className={open ? 'is-open' : ''}>
      <button type='button' className='entry-picker-row' aria-expanded={open} aria-controls={detailId} onClick={onToggle}>
         <span className='entry-picker-name' lang={language}>{name}</span>
         <span className={`entry-picker-cost${gives ? ' is-gain' : ''}`}>{cost}</span>
         <span className='entry-picker-effect'>{entry.effect[language]}</span>
         <ChevronDown size={16} className='entry-picker-chevron' aria-hidden='true' />
      </button>
      {open && <div className='entry-picker-detail' id={detailId}>
         <div className='entry-picker-detail-inner'>
            <p className='entry-picker-source'>{entry.effect.book === 'AdK' ? 'AdK ' : ''}{t('S.', language)} {entry.effect.page}</p>
            {(entry.levels || needsDetail) && <div className='creation-row-fields'>
               {entry.levels && <label className='field-group'>
                  <span>{t('Level', language)}</span>
                  <select value={level} onChange={(event) => setLevel(Number(event.target.value))}>
                     {Array.from({ length: entry.levels }, (_, index) => <option key={index} value={index + 1}>{romans[index]}</option>)}
                  </select>
               </label>}
               {needsDetail && <label className='field-group'>
                  <span>{t('Specification', language)}</span>
                  {subjects ? <select value={detail} onChange={(event) => setDetail(event.target.value)}>
                     <option value=''>{t('Choose', language)}</option>
                     {subjects.filter((key) => !takenSubjects(entry).has(key)).map((key) => <option key={key} value={key}>{subjectLabel(key, language)}</option>)}
                  </select>
                     : <DetailInput value={detail} hasSuggestions={Boolean(entry.suggestions?.length)} language={language}
                        onChange={(value) => { setDetail(value); const known = knownPotency(entry.suggestions, value); if (known) setPotency(known) }} />}
               </label>}
               {immunity && <label className='field-group'>
                  <span>{t('Poison / disease level', language)}</span>
                  <input type='number' min={1} max={100} step={1} value={potency} onChange={(event) => setPotency(event.target.value)} />
               </label>}
            </div>}
            {needsDetail && <SuggestionChips suggestions={entry.suggestions ?? []} value={detail} language={language}
               onPick={(suggestion) => { setDetail(suggestion.value); if (suggestion.level) setLevel(suggestion.level); if (suggestion.potency) setPotency(String(suggestion.potency)) }} />}
            <div className='entry-picker-actions'>
               {!ready && <small>{t(immunity && detail.trim() ? 'Enter the poison or disease level.' : 'Choose a specification first.', language)}</small>}
               <button className='primary-button' type='button' disabled={!ready} onClick={add}><Plus size={16} aria-hidden='true' />{t('Add', language)}</button>
            </div>
         </div>
      </div>}
   </li>
}

function subjectLabel(key: string, language: 'de' | 'en') {
   const talent = talentCatalog.find((entry) => entry.key === key)
   return talent ? t(talent.label, language) : translateRuleLabel(key, language)
}

// A typed poison/disease the book lists brings its Stufe (S. 342–344)
function knownPotency(suggestions: EntrySuggestion[] | undefined, value: string) {
   const known = suggestions?.find((suggestion) => suggestion.value.toLowerCase() === value.trim().toLowerCase())
   return known?.potency ? String(known.potency) : ''
}
