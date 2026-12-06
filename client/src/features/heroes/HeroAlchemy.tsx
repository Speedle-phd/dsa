import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Check, Dices, FlaskConical, FlaskRound, Info, Leaf, Plus, Search, Timer, Trash2, TreeDeciduous, X, Map as MapIcon } from 'lucide-react'
import { useDeferredValue, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { axiosInstance } from '@/axios/axios'
import { throwColoredDice } from '@/components/diceEngine'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import { Pagination } from '@/components/Pagination'
import { QuantityStepper } from '@/components/QuantityStepper'
import { usePagination } from '@/components/usePagination'
import { useBookContext } from '@/features/books/bookApi'
import { Herbarium } from '@/features/herbs/Herbarium'
import { RecipeBook } from '@/features/herbs/RecipeBook'
import { WoodWorkshop } from '@/features/herbs/WoodWorkshop'
import { LandscapeGuide } from '@/features/herbs/LandscapeGuide'
import { DrugStatus } from '@/features/herbs/DrugStatus'
import { EverydayRemedies } from '@/features/diseases/EverydayRemedies'
import { HomunculusCreation } from '@/features/herbs/HomunculusCreation'
import { adkElixirItems } from '@/features/herbs/recipeRules'
import { useHerbReference } from '@/features/herbs/herbApi'
import { PreserveHerbDialog } from '@/features/herbs/PreserveHerbDialog'
import { herbShelf } from '@/features/herbs/shelfLifeRules'
import { useLanguageStore } from '@/locales/languageStore'
import { t, translateRuleLabel } from '@/locales/translation'
import { aventurianStore } from '@/utils/aventurian_store'
import { equipmentDisplayName } from '@/utils/storePricing'
import { getErrorMessage } from '@/utils/errorHandling'
import { isConsumableItem } from './activeEffectsApi'
import {
   analysisModifiers, bestLaboratory, brewBlocker, brewCost, brewFailureFor, ingredientValue, isTypicalIngredient, laboratoryModifier, normalizeLaboratory, purseInSilver,
   reachableQuality, type BrewBlocker, type Laboratory,
} from './alchemyRules'
import { AddCharacterEntryDialog } from './CharacterEntryList'
import { ItemUseDialog } from './ConsumeDialog'
import { ElixirInfoDialog } from './ElixirInfoDialog'
import { elixirForItem } from './elixirInfo'
import type { Hero } from './heroApi'
import { PlacementSelect } from './PlacementSelect'
import { ProbeStepper } from './ProbeDialog'
import { getStatsForHero, setFreeBrewing, updateEquipmentForHero, type EquipmentEntry, type Stats } from './statsApi'
import { talentCatalog } from './talentCatalog'
import { TalentProbeDialog } from './TalentProbeDialog'

const elixirs = aventurianStore.Alchimica ?? []
type Elixir = (typeof elixirs)[number]
const alchimie = talentCatalog.find((talent) => talent.key === 'alchimie')!
const recipeKey = (name: string) => `Berufsgeheimnis (${name})`
const sections = [
   { id: 'laboratory', label: 'Laboratory', Icon: FlaskConical },
   { id: 'recipes', label: 'Recipes', Icon: BookOpen },
   { id: 'herbarium', label: 'Herbarium', Icon: Leaf },
   { id: 'woods', label: 'Woods', Icon: TreeDeciduous },
   { id: 'landscapes', label: 'Landscapes', Icon: MapIcon },
] as const
type AlchemySection = (typeof sections)[number]['id']
const isSection = (value: string | null): value is AlchemySection => sections.some((item) => item.id === value)

type BrewInput = {
   elixir: string; level: number; asp: 0 | 4 | 8; success: boolean; quality: number; placement: string; substitution: number
   ingredientItems: Array<{ index: number; item: string; amount: number }>
}
// Why the Brew button is off (S. 270–271)
const blockerText: Record<BrewBlocker, string> = {
   recipe: 'Needs the recipe (Learn).',
   'no-lab': 'Needs a laboratory in the inventory.',
   'lab-too-low': 'Your laboratory is two levels too low.',
}
// The owned typical ingredients of a recipe (S. 272–274), by equipment index
const ownedIngredients = (equipment: readonly EquipmentEntry[], ingredients: readonly string[]) =>
   equipment.map((entry, index) => ({ entry, index })).filter(({ entry }) => entry.amount > 0 && isTypicalIngredient(ingredients, entry.item))
async function brewElixir(statsId: string, input: BrewInput) {
   return (await axiosInstance.put<{ stats: Stats; brewed: number | null }>(`/api/stats/brew-elixir/${statsId}`, input)).data
}

// Alchemy tab (S. 270–274, 342–346): supplies, laboratory, recipes, brewing and analysis.
export function HeroAlchemy({ hero }: { hero: Hero }) {
   const language = useLanguageStore((state) => state.language)
   const statsQuery = useQuery({ queryKey: ['stats', hero._id], queryFn: () => getStatsForHero(hero._id) })
   const [consume, setConsume] = useState<EquipmentEntry | null>(null)
   const [brewing, setBrewing] = useState<Elixir | null>(null)
   const [analysing, setAnalysing] = useState<Elixir | null>(null)
   const [learning, setLearning] = useState<string | null>(null)
   const [preserving, setPreserving] = useState<EquipmentEntry | null>(null)
   // What an elixir does (info dialog); `quality` marks the hero's own bottle
   const [info, setInfo] = useState<{ elixir: Elixir; quality?: number } | null>(null)
   // The section lives in the URL (?tab=alchemy&section=recipes): reload, links and the back button keep it
   const [searchParams, setSearchParams] = useSearchParams()
   const requested = searchParams.get('section')
   const section: AlchemySection = isSection(requested) ? requested : 'laboratory'
   // Sections stay mounted once opened, so their searches, filters and pages survive a switch
   const [visited, setVisited] = useState<ReadonlySet<AlchemySection>>(() => new Set([section]))
   const [query, setQuery] = useState('')
   const [knownOnly, setKnownOnly] = useState(false)
   const sectionListRef = useRef<HTMLDivElement>(null)
   const stats = statsQuery.data
   // Archiv der Kräuter switched on for this hero (its party's rules or its own), the in-game date and the shelf-life tables
   const bookContext = useBookContext(stats?._id).data
   const bookRules = bookContext?.rules
   const adk = bookRules?.adk ?? false
   const today = bookContext?.calendarDay ?? null
   const herbReferenceQuery = useHerbReference(adk)
   const herbReference = herbReferenceQuery.data
   const shelfTables = herbReference?.shelfLife
   // Archiv der Kräuter adds its alchemical recipes to the laboratory table (AdK S. 158–178)
   const brewable = useMemo(() => [...elixirs, ...(adk && herbReference ? adkElixirItems(herbReference.recipes) : [])], [adk, herbReference])
   const search = useDeferredValue(query.trim().toLocaleLowerCase())
   const knownSecrets = stats?.generalSpecialAbilities
   // Recipes the hero knows come first (then the book order); optionally only those
   const matchingElixirs = useMemo(() => {
      const isKnown = (name: string) => knownSecrets?.includes(recipeKey(name)) ?? false
      return brewable.filter((elixir) => elixir.name.toLocaleLowerCase().includes(search) && (!knownOnly || isKnown(elixir.name)))
         .map((elixir, order) => ({ elixir, order, known: isKnown(elixir.name) }))
         .sort((a, b) => Number(b.known) - Number(a.known) || a.order - b.order).map(({ elixir }) => elixir)
   }, [brewable, search, knownOnly, knownSecrets])
   const pagination = usePagination(matchingElixirs)
   const queryClient = useQueryClient()
   // A spoiled plant can only be thrown away (user decision, Nov 2026)
   const discard = useMutation({
      mutationFn: (entry: EquipmentEntry) => updateEquipmentForHero(stats?._id ?? '', {
         equipment: (stats?.equipment ?? []).filter((item) => item !== entry), purse: stats?.purse ?? { dukaten: 0, silbertaler: 0, heller: 0, kreuzer: 0 } }),
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['stats', hero._id] }),
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   if (statsQuery.isError) return <p className='field-error'>{getErrorMessage(statsQuery.error)}</p>
   if (!stats) return <p>{t('Loading...', language)}</p>
   const owned = stats.equipment.filter((item) => item.amount > 0)
   const supplies = owned.filter((item) => isConsumableItem(item.item, item.herb, item.category))
   const lab = bestLaboratory(owned.map((item) => item.item))
   const talentValue = stats.talents.find((entry) => entry.key === 'alchimie')?.value ?? 0
   const known = (name: string) => stats.generalSpecialAbilities.includes(recipeKey(name))
   // The Belebte Landschaften are GM material: a hero in a party leaves them to its GM (user decision, Nov 2026)
   const visibleSections = sections.filter((item) => item.id === 'laboratory' || (adk && (item.id !== 'landscapes' || bookContext?.source === 'hero')))
   const activeSection = visibleSections.some((item) => item.id === section) ? section : 'laboratory'
   const knownCount = brewable.filter((elixir) => known(elixir.name)).length
   function selectSection(next: AlchemySection) {
      const params = new URLSearchParams(searchParams)
      params.set('section', next)
      setSearchParams(params)
      setVisited((current) => current.has(next) ? current : new Set([...current, next]))
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      sectionListRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
   }
   function handleSectionKey(event: KeyboardEvent<HTMLButtonElement>) {
      const index = visibleSections.findIndex((item) => item.id === activeSection)
      let next: number
      if (event.key === 'ArrowRight') next = (index + 1) % visibleSections.length
      else if (event.key === 'ArrowLeft') next = (index - 1 + visibleSections.length) % visibleSections.length
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = visibleSections.length - 1
      else return
      event.preventDefault()
      selectSection(visibleSections[next].id)
      document.getElementById(`alchemy-tab-${visibleSections[next].id}`)?.focus({ preventScroll: true })
   }

   return <div className='hero-alchemy'>
      <section className='overview-section'>
         <header className='section-heading'><FlaskRound size={19} /><div><p className='eyebrow'>{t('Alchemy', language)}</p><h2>{t('Elixirs, herbs and poisons', language)}</h2></div></header>
         {supplies.length ? <ul className='alchemy-supplies'>{supplies.map((entry) => {
            // Plants (Archiv der Kräuter): form, day and shelf life by the calendar (AdK S. 284–286)
            const shelf = entry.herb && shelfTables ? herbShelf(entry, bookRules?.shelfLife ?? false, shelfTables, today, language) : null
            const canPreserve = Boolean(entry.herb?.form === 'raw' && bookRules?.shelfLife && today !== null && shelf && !shelf.spoiled)
            const elixirInfo = entry.herb ? null : elixirForItem(entry.item, entry.quality, brewable)
            return <li key={`${entry.item}-${entry.carriedOn}-${entry.quality ?? ''}-${entry.herb?.form ?? ''}-${entry.herb?.obtainedDay ?? ''}-${entry.herb?.keepsUntilDay ?? ''}`}
               className={shelf?.spoiled ? 'is-spoiled' : undefined}>
               {entry.herb ? <Leaf size={16} aria-hidden='true' /> : <FlaskRound size={16} aria-hidden='true' />}
               <span><strong>{equipmentDisplayName(entry.item, language)}</strong><small>{entry.amount} × · {t(entry.carriedOn, language)}{shelf && ` · ${shelf.text}`}</small></span>
               {shelf?.spoiled
                  ? <button className='quiet-button' type='button' disabled={discard.isPending} onClick={() => discard.mutate(entry)}
                     aria-label={`${t('Throw away', language)}: ${entry.item}`}><Trash2 size={15} aria-hidden='true' />{t('Throw away', language)}</button>
                  : <>
                     {canPreserve && <button className='quiet-button' type='button' onClick={() => setPreserving(entry)}
                        aria-label={`${t('Preserve', language)}: ${entry.item}`}><Timer size={15} aria-hidden='true' />{t('Preserve', language)}</button>}
                     {elixirInfo && <button className='quiet-button' type='button' aria-haspopup='dialog' onClick={() => setInfo(elixirInfo)}
                        aria-label={`${t('Effects', language)}: ${equipmentDisplayName(entry.item, language)}`}><Info size={15} aria-hidden='true' />{t('Effects', language)}</button>}
                     <button className='quiet-button' type='button' onClick={() => setConsume(entry)}>{t('Use', language)}</button>
                  </>}
            </li>
         })}</ul> : <p className='combat-empty'>{t('No elixirs, herbs or poisons in the inventory.', language)}</p>}
         {adk && supplies.some((entry) => entry.herb) && today === null && <p className='combat-note'>{t('No in-game date is set: plants cannot spoil or be preserved until one is (settings or party page).', language)}</p>}
      </section>
      {adk && bookRules?.addiction && herbReference && <DrugStatus stats={stats} recipes={herbReference.recipes} today={today} />}

      {adk && <div ref={sectionListRef} className='alchemy-tablist hero-tablist' role='tablist' aria-label={t('Alchemy sections', language)}>
         {visibleSections.map((item) => <button key={item.id} id={`alchemy-tab-${item.id}`} type='button' role='tab'
            className={item.id === activeSection ? 'hero-tab is-active' : 'hero-tab'} aria-selected={item.id === activeSection}
            aria-controls={`alchemy-panel-${item.id}`} tabIndex={item.id === activeSection ? 0 : -1}
            onClick={() => selectSection(item.id)} onKeyDown={handleSectionKey}>
            <item.Icon size={16} aria-hidden='true' />{t(item.label, language)}
         </button>)}
      </div>}
      {visibleSections.filter((item) => item.id === activeSection || visited.has(item.id)).map((item) =>
         <div key={item.id} id={`alchemy-panel-${item.id}`} className='alchemy-section-panel' hidden={item.id !== activeSection}
            role={adk ? 'tabpanel' : undefined} aria-labelledby={adk ? `alchemy-tab-${item.id}` : undefined} tabIndex={adk ? 0 : undefined}>
            {item.id === 'laboratory' && <section className='overview-section'>
            <header className='section-heading'><FlaskConical size={19} /><div><p className='eyebrow'>{t('S.', language)} 270–274</p><h2>{t('Laboratory and recipes', language)}</h2></div></header>
            <p className='combat-note'>{lab ? `${t('Best laboratory', language)}: ${lab}` : t('No laboratory in the inventory (Archaisches Labor, Hexenküche or Alchemistenlabor).', language)}
               {' · '}{`${t('Alchimie', language)} FW ${talentValue}`}</p>
            <p className='combat-note'>{t('Brewing needs the recipe (a Berufsgeheimnis), ingredients and a laboratory. One elixir per day; the ingredient level caps the QS. The GM may roll secretly (S. 271).', language)}</p>
            <FreeBrewing stats={stats} solo={bookContext?.source === 'hero'} />
            {adk && herbReferenceQuery.isError && <p className='field-error'>{getErrorMessage(herbReferenceQuery.error)} <button className='quiet-button' type='button' onClick={() => void herbReferenceQuery.refetch()}>{t('Try again', language)}</button></p>}
            <div className='toolbar-row'><label className='search-field search-field--wide'><Search size={17} aria-hidden='true' />
               <input type='search' value={query} placeholder={t('Search elixirs', language)} aria-label={t('Search elixirs', language)}
                  onChange={(event) => { setQuery(event.target.value); pagination.setPage(1) }} /></label>
               <div className='probe-segmented alchemy-known-filter' role='group' aria-label={t('Recipes', language)}>
                  {([false, true] as const).map((value) => <button key={String(value)} type='button' aria-pressed={knownOnly === value} className={knownOnly === value ? 'is-active' : ''}
                     onClick={() => { setKnownOnly(value); pagination.setPage(1) }}>
                     {value ? `${t('Known', language)} (${knownCount})` : `${t('All', language)} (${brewable.length})`}</button>)}
               </div></div>
            <p className='party-muted' role='status'>{t('{count} of {total} elixirs', language).replace('{count}', String(matchingElixirs.length)).replace('{total}', String(brewable.length))}</p>
            {matchingElixirs.length ? <>
            <div className='table-scroll'><table className='talent-table alchemy-table'>
               <thead><tr><th>{t('Elixir', language)}</th><th>{t('Laboratory', language)}</th><th>{t('Brauschwierigkeit', language)}</th>
                  <th>{t('Ingredients', language)}</th><th>{t('Recipe', language)}</th><th /></tr></thead>
               <tbody>{pagination.items.map((elixir) => {
                  const needed = normalizeLaboratory(elixir.alchemy!.laboratory)
                  const labModifier = laboratoryModifier(lab, needed)
                  const blocker = brewBlocker(known(elixir.name), lab, needed)
                  const ownedCount = ownedIngredients(stats.equipment, elixir.alchemy!.typicalIngredients ?? []).length
                  return <tr key={elixir.name} className={known(elixir.name) ? 'is-known' : undefined}>
                     <td className='alchemy-name'><span className='alchemy-name-cell'>
                        <span lang='de'>{elixir.name}{elixir.sourceBook === 'AdK' && <small> AdK {t('S.', language)} {elixir.sourcePage}</small>}</span>
                        <button className='icon-button' type='button' aria-haspopup='dialog' title={t('Effects', language)}
                           aria-label={`${t('Effects', language)}: ${elixir.name}`} onClick={() => setInfo({ elixir })}><Info size={16} aria-hidden='true' /></button>
                     </span></td>
                     <td data-label={t('Laboratory', language)}>{needed}{lab && <small> ({labModifier === null ? t('impossible', language) : labModifier > 0 ? `+${labModifier}` : labModifier})</small>}</td>
                     <td data-label={t('Brauschwierigkeit', language)}>{elixir.alchemy!.brewingDifficulty}</td>
                     <td data-label={t('Ingredients', language)}>{elixir.alchemy!.ingredientCostPerLevel} S / {t('level', language)}
                        {ownedCount > 0 && <small className='alchemy-owned'> · {t('{n} typical ingredients owned', language).replace('{n}', String(ownedCount))}</small>}</td>
                     <td data-label={t('Recipe', language)}>{known(elixir.name) ? <Check size={16} aria-label={t('Known', language)} /> : <button className='quiet-button' type='button'
                        onClick={() => setLearning(recipeKey(elixir.name))}><Plus size={14} />{t('Learn', language)}</button>}</td>
                     <td className='alchemy-actions'>
                        <button className='quiet-button' type='button' disabled={blocker !== null}
                           aria-describedby={blocker ? `brew-blocker-${elixir.name}` : undefined}
                           onClick={() => setBrewing(elixir)}><FlaskConical size={15} />{t('Brew', language)}</button>
                        <button className='quiet-button' type='button' onClick={() => setAnalysing(elixir)}>
                           <Search size={15} />{t('Analyse', language)}</button>
                        {blocker && <small id={`brew-blocker-${elixir.name}`} className='alchemy-blocker'>{t(blockerText[blocker], language)}</small>}
                     </td>
                  </tr>
               })}</tbody>
            </table></div>
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={pagination.setPage} />
            </> : <p className='combat-empty'>{t(knownOnly && !knownCount ? 'The hero knows no recipe yet: learn one with “Learn” (a Berufsgeheimnis).' : 'No elixir matches this search.', language)}</p>}
            </section>}
            {item.id === 'laboratory' && adk && <HomunculusCreation stats={stats} />}
            {item.id === 'recipes' && <RecipeBook stats={stats} shelfLife={bookRules?.shelfLife ?? false} today={today} />}
            {item.id === 'herbarium' && <Herbarium stats={stats} searchEnabled={bookRules?.herbSearch ?? false} />}
            {item.id === 'woods' && <WoodWorkshop stats={stats} />}
            {item.id === 'landscapes' && <LandscapeGuide calendarDay={today} currentSetting={bookContext?.location.setting ?? null} />}
            {item.id === 'herbarium' && bookRules?.everydayRemedies && <EverydayRemedies stats={stats} rules={bookRules} />}
         </div>)}
      {!adk && <p className='party-muted alchemy-book-hint'>{t('More plants and recipes: switch on Archiv der Kräuter under Settings → Game world (for a party: the GM on the party page).', language)} <Link to='/settings#game-world'>{t('Settings', language)}</Link></p>}

      {preserving && shelfTables && today !== null && <PreserveHerbDialog stats={stats} entry={preserving} index={stats.equipment.indexOf(preserving)} today={today}
         partsAllowed={bookRules?.shelfLifeParts ?? false} tables={shelfTables} onClose={() => setPreserving(null)} />}
      {consume && <ItemUseDialog stats={stats} entry={consume} index={stats.equipment.indexOf(consume)} onClose={() => setConsume(null)} />}
      {brewing && lab && <BrewDialog stats={stats} elixir={brewing} lab={lab} onClose={() => setBrewing(null)}
         canSubstitute={adk && stats.generalSpecialAbilities.includes('Alchimistische Äquivalenzlehre')} />}
      {analysing && <TalentProbeDialog stats={stats} talent={alchimie} value={talentValue} onClose={() => setAnalysing(null)}
         extraSources={analysisModifiers(analysing.alchemy!.brewingDifficulty, lab, known(analysing.name))}
         renderResult={({ result, quality }) => result.success ? <p className='probe-asp-spent'><Check size={16} />
            {t(quality && quality >= 2 ? 'Identified: {name}, and its quality is known (S. 272).' : 'Identified: {name}; the quality stays unknown (needs QS 2).', language)
               .replace('{name}', analysing.name)}</p> : <p className='field-error'>{t('The analysis gives no result. The elixir is not used up.', language)}</p>} />}
      {info && <ElixirInfoDialog elixir={info.elixir} quality={info.quality} recipes={herbReference?.recipes ?? []} onClose={() => setInfo(null)} />}
      {learning && <AddCharacterEntryDialog stats={stats} category='generalSpecialAbilities' catalogKey={learning} detail='' onClose={() => setLearning(null)} />}
   </div>
}

// source: DSA5 Regelwerk, S. 270–271 (ingredient level caps the QS, lab, AsP with an Alraune, Brauschwierigkeit; failure table)
// canSubstitute: the hero has the Alchimistische Äquivalenzlehre (AdK S. 297) and the book is switched on.
// Owned typical ingredients pay their book price toward the level cost and are used up (user decision, Nov 2026).
// Free brewing (REMINDER #3, user decision Nov 2026): a hero without a party switches it itself; in a party only the GM
// does (GM actions on the party page), the player sees whether it is granted
function FreeBrewing({ stats, solo }: { stats: Stats; solo: boolean }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const save = useMutation({
      mutationFn: (free: boolean) => setFreeBrewing(stats._id, free),
      onSuccess: (next) => queryClient.setQueryData(['stats', stats.charId], next),
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   if (!solo) return stats.freeBrewing ? <p className='combat-note'><strong>{t('Free brewing', language)}</strong>: {t('your GM pays for the ingredients.', language)}</p> : null
   return <label className='regen-toggle'>
      <input type='checkbox' checked={stats.freeBrewing} disabled={save.isPending} onChange={(event) => save.mutate(event.target.checked)} />
      <span><strong>{t('Free brewing', language)}</strong>
         <small>{t('This hero brews without paying for ingredients; lab, recipe, AsP and the Alraune are still needed.', language)} {t('Without a party you decide this as your own GM.', language)}</small></span>
   </label>
}

function BrewDialog({ stats, elixir, lab, canSubstitute, onClose }: { stats: Stats; elixir: Elixir; lab: Laboratory; canSubstitute: boolean; onClose: () => void }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const titleId = useId()
   const dialogRef = useModalKeyboard(onClose)
   const recipe = elixir.alchemy!
   const typical = recipe.typicalIngredients ?? []
   const talentValue = stats.talents.find((entry) => entry.key === 'alchimie')?.value ?? 0
   const reachable = reachableQuality(talentValue)
   const [level, setLevel] = useState(Math.min(3, reachable))
   const [asp, setAsp] = useState<0 | 4 | 8>(0)
   const [placement, setPlacement] = useState('Other')
   const [rolling, setRolling] = useState(false)
   const [failure, setFailure] = useState<{ total: number; text: string } | null>(null)
   // The brew roll is binding (S. 271): the latest result, recorded automatically when the check is closed unrecorded
   const lastResult = useRef<{ success: boolean; quality: number; botch: boolean } | null>(null)
   // Applications of each owned typical ingredient to use, by equipment index
   const [use, setUse] = useState<Readonly<Record<number, number>>>({})
   const herbs = useHerbReference().data?.herbs ?? []
   const labModifier = laboratoryModifier(lab, normalizeLaboratory(recipe.laboratory)) ?? 0
   const [substitution, setSubstitution] = useState(0)
   const owned = ownedIngredients(stats.equipment, typical).map((item) => ({ ...item, value: ingredientValue(herbs, item.entry.item, item.entry.herb?.form) }))
   const ownedValue = owned.reduce((sum, { index, value }) => sum + (value ?? 0) * (use[index] ?? 0), 0)
   // AdK S. 297: each point of extra difficulty saves 10 % of the ingredient cost, at most 50 %
   const levelCost = level * recipe.ingredientCostPerLevel * (10 - substitution) / 10
   // Free brewing: the GM pays the ingredients, so nothing comes from the purse or the inventory
   const free = stats.freeBrewing
   const cost = free ? 0 : brewCost(level, recipe.ingredientCostPerLevel, substitution, ownedValue)
   const money = new Intl.NumberFormat(language, { maximumFractionDigits: 2 })
   const costLabel = money.format(cost)
   const purse = purseInSilver(stats.purse)
   const tooExpensive = cost > purse
   const hasAlraune = stats.equipment.some((item) => item.item === 'Alraune' && item.amount > 0)
   const brew = useMutation({
      mutationFn: (input: { success: boolean; quality: number }) => brewElixir(stats._id, {
         elixir: elixir.name, level, asp, placement, substitution,
         ingredientItems: free ? [] : owned.filter(({ index }) => (use[index] ?? 0) > 0).map(({ entry, index }) => ({ index, item: entry.item, amount: use[index] })), ...input,
      }),
      onSuccess: ({ stats: next, brewed }) => {
         queryClient.setQueryData(['stats', stats.charId], next)
         toast.success(brewed ? t('{name} (QS {qs}) added to the inventory.', language).replace('{name}', elixir.name).replace('{qs}', String(brewed))
            : t('The ingredients are lost.', language))
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   const sources = [
      { label: 'Brauschwierigkeit', value: recipe.brewingDifficulty },
      ...(labModifier ? [{ label: 'Laboratory', value: labModifier }] : []),
      ...(asp ? [{ label: 'AsP charge (Alraune)', value: asp / 4 }] : []),
      ...(substitution ? [{ label: 'Äquivalenzlehre (AdK S. 297)', value: -substitution }] : []),
   ]
   async function rollFailure(botch: boolean) {
      const [roll] = await throwColoredDice(20, ['#b7791f'], { title: `${elixir.name} · ${t('Failed', language)}`, detail: botch ? 'W20 + 5' : undefined })
      const total = roll + (botch ? 5 : 0)
      setFailure({ total, text: brewFailureFor(total)[language] })
   }
   return createPortal(<div className='modal-backdrop' role='presentation' onMouseDown={onClose}>
      <section ref={dialogRef} className='hero-editor brew-dialog' lang={language} role='dialog' aria-modal='true' aria-labelledby={titleId}
         onMouseDown={(event) => event.stopPropagation()}>
         <header className='editor-header'><div><p className='eyebrow'>{t('Brew', language)} · {t('S.', language)} 270–271</p><h2 id={titleId} lang='de'>{elixir.name}</h2></div>
            <button className='icon-button editor-close' type='button' onClick={onClose} aria-label={t('Close', language)}><X size={20} /></button></header>
         <div className='hero-form'>
            <div className='field-group'><span>{t('Ingredient level (caps the QS)', language)}</span>
               <ProbeStepper value={level} min={1} max={6} label={t('Ingredient level (caps the QS)', language)} lowerLabel={t('Less', language)}
                  raiseLabel={t('More', language)} onChange={setLevel} />
               <div className='store-effect-card brew-cap' role='status'><FlaskConical size={18} aria-hidden='true' /><div>
                  <strong>{t('At most QS {qs}', language).replace('{qs}', String(level))}</strong>
                  <p>{recipe.levels[level - 1]?.[language]}</p></div></div>
               {reachable > level && <small className='brew-warning'>{t('Your Alchimie FW {fw} can reach QS {reach}, but ingredients of level {level} cap the elixir at QS {level} (S. 271).', language)
                  .replace('{fw}', String(talentValue)).replace('{reach}', String(reachable)).replaceAll('{level}', String(level))}</small>}
            </div>

            <fieldset className='brew-ingredients'><legend>{t('Ingredients', language)}</legend>
               {/* source: DSA5 Regelwerk, S. 271 (ingredient level × the elixir's cost per level); AdK S. 297 (Äquivalenzlehre −10 % per point) */}
               {free ? <small><strong>{t('Free brewing', language)}</strong>: {t('your GM pays for the ingredients; nothing is taken from the purse or the inventory.', language)}</small>
                  : <small>{t('Ingredient level {level} × {rate} S per level', language).replace('{level}', String(level)).replace('{rate}', money.format(recipe.ingredientCostPerLevel))}
                  {substitution > 0 && ` − ${substitution * 10} % (${t('Äquivalenzlehre (AdK S. 297)', language)})`}
                  {ownedValue > 0 && ` − ${t('{value} S own ingredients', language).replace('{value}', money.format(ownedValue))}`}
                  {` = ${t('{cost} S from the purse', language).replace('{cost}', costLabel)} · ${t('Purse', language)}: ${money.format(purse)} S`}</small>}
               {!free && ownedValue > levelCost && <small className='brew-warning'>{t('Your ingredients are worth more than the cost; the rest is not refunded.', language)}</small>}
               {tooExpensive && <small className='field-error'>{t('Not enough money for the ingredients.', language)}</small>}
               {!free && owned.length > 0 && <ul className='brew-owned' aria-label={t('Own ingredients', language)}>{owned.map(({ entry, index, value }) => <li key={index}>
                  <span><strong lang='de'>{entry.item}</strong> <small>{entry.amount} × · {value === null
                     ? t('no price in the books: cannot pay for ingredients', language)
                     : t('{value} S per application', language).replace('{value}', money.format(value))}</small></span>
                  {value !== null && <QuantityStepper value={use[index] ?? 0} min={0} max={entry.amount} label={`${t('Use', language)}: ${entry.item}`}
                     onChange={(amount) => setUse((current) => ({ ...current, [index]: amount }))} />}
               </li>)}</ul>}
               {typical.length > 0 && <div className='brew-typical'>
                  <p className='eyebrow'>{t('Typical ingredients', language)}</p>
                  <p lang='de' className='brew-typical-list'>{typical.map((name, position) => {
                     const have = stats.equipment.some((entry) => entry.amount > 0 && isTypicalIngredient([name], entry.item))
                     return <span key={name}>{position > 0 && ', '}{have ? <strong>{name} ✓</strong> : name}</span>
                  })}</p>
                  {!free && <small>{t('The cost per level buys the whole set (RW S. 271–272); an owned typical ingredient pays its book price toward it and is used up, also on a failure.', language)}</small>}
               </div>}
            </fieldset>

            {canSubstitute && <fieldset className='probe-difficulty'><legend>{t('Substitute ingredients (Äquivalenzlehre, AdK S. 297)', language)}</legend>
               <div className='probe-segmented'>{[0, 1, 2, 3, 4, 5].map((value) => <button key={value} type='button' aria-pressed={substitution === value}
                  className={substitution === value ? 'is-active' : ''} onClick={() => setSubstitution(value)}>
                  {value ? `−${value} · −${value * 10} %` : t('None', language)}</button>)}</div>
               <small>{t('Each point of extra difficulty saves 10 % of the ingredient cost.', language)}</small></fieldset>}
            {stats.isSorcerer && <fieldset className='probe-difficulty'><legend>{t('Charge with AsP (uses an Alraune)', language)}</legend>
               <div className='probe-segmented'>{([0, 4, 8] as const).map((value) => <button key={value} type='button' aria-pressed={asp === value}
                  className={asp === value ? 'is-active' : ''} disabled={value > 0 && (!hasAlraune || value > stats.mana.current)} onClick={() => setAsp(value)}>
                  {value ? `${value} AsP (+${value / 4})` : t('None', language)}</button>)}</div>
               <small>{t('The Alraune only carries the AsP: the check gets +1 per 4 AsP (at most +2). It does not improve the elixir (S. 271).', language)}</small>
               {!hasAlraune && <small>{t('No Alraune in the inventory.', language)}</small>}</fieldset>}
            <label className='field-group'><span>{t('Placement of the elixir', language)}</span>
               <PlacementSelect equipment={stats.equipment} item={elixir.name} amount={1} value={placement} onChange={setPlacement} /></label>
            <p className='combat-note'>{translateRuleLabel('Alchimie', language)} FW {talentValue}: {sources.map((source) => `${t(source.label, language)} ${source.value > 0 ? '+' : ''}${source.value}`).join(' · ')}
               {' · '}{t('One elixir per day.', language)} {t('The roll is binding: a failure destroys the ingredients (S. 271); only a Schip reroll changes it.', language)}</p>
            {brew.isSuccess ? <p className='probe-asp-spent'><Check size={16} />{t('Recorded.', language)}</p> : null}
            {failure && <p className='arcana-warning'>1W20 = {failure.total}: <span lang={language}>{failure.text}</span></p>}
            <footer className='editor-actions'>
               <button className='quiet-button' type='button' onClick={onClose}>{t('Close', language)}</button>
               <button className='primary-button' type='button' disabled={brew.isPending || brew.isSuccess || tooExpensive} onClick={() => setRolling(true)}>
                  <Dices size={16} />{t('Roll Alchimie', language)}</button>
            </footer>
         </div>
         {rolling && <TalentProbeDialog stats={stats} talent={alchimie} value={talentValue} binding
            extraSources={sources} onClose={() => {
               setRolling(false)
               const pending = lastResult.current
               if (pending && !brew.isSuccess && !brew.isPending) {
                  brew.mutate({ success: pending.success, quality: pending.success ? pending.quality : 0 })
                  if (!pending.success) void rollFailure(pending.botch)
               }
            }}
            renderResult={({ result, quality }) => {
               const botch = result.outcome === 'botch' || result.outcome === 'disaster'
               const rolled = quality ?? 1
               lastResult.current = brew.isSuccess ? null : { success: result.success, quality: rolled, botch }
               const final = Math.min(rolled, level)
               return brew.isSuccess ? <p className='probe-asp-spent'><Check size={16} />{t('Recorded.', language)}</p> : <section className='probe-asp'>
                  {result.success
                     ? <>
                        <p className={rolled > level ? 'brew-warning' : 'combat-note'}>{rolled > level
                           ? t('Rolled QS {rolled} → QS {qs}: the ingredient level caps it (S. 271).', language).replace('{rolled}', String(rolled)).replaceAll('{qs}', String(final))
                           : t('QS {qs}', language).replace('{qs}', String(final))}{' · '}{recipe.levels[final - 1]?.[language]}</p>
                        <button className='primary-button' type='button' disabled={brew.isPending} onClick={() => { lastResult.current = null; brew.mutate({ success: true, quality: rolled }) }}>
                           <FlaskConical size={16} />{t('Add {name} with QS {qs} ({cost} S)', language)
                              .replace('{name}', elixir.name).replace('{qs}', String(final)).replace('{cost}', costLabel)}</button>
                     </>
                     : <>
                        <button className='quiet-button' type='button' disabled={brew.isPending} onClick={() => { lastResult.current = null; brew.mutate({ success: false, quality: 0 }); void rollFailure(botch) }}>
                           <Dices size={16} />{t('Ingredients lost: roll the failure table', language)}{botch && ' (+5)'}</button>
                     </>}
               </section>
            }} />}
      </section>
   </div>, document.body)
}
