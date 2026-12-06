import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { useScrollingDown } from '@/components/scrollHooks'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { adjustHealth, getCombatReference } from './combatApi'
import { useConditionSave } from './conditionSave'
import { ConditionList, StatusList } from './ConditionControls'
import { useGameplayTarget } from './gameplayStore'
import { getHero } from './heroApi'
import { useKarmaSpend } from './karmaApi'
import { updateMagic, useManaSpend } from './magicApi'
import { getStatsForHero, incrementFatePoints, spendFatePoint, type Stats } from './statsApi'

type Tab = 'conditions' | 'status' | 'energy'
const tabs: Array<[Tab, string]> = [['conditions', 'Conditions'], ['status', 'Status'], ['energy', 'Energy']]

// Gameplay panel (user decision, Dec 2026): a button above the dice opens quick controls for Zustände (Schmerz first),
// Status and energy of the own hero. Side panel on wide screens, bottom sheet on phones.
export function GameplayLauncher() {
   const charId = useGameplayTarget((state) => state.charId)
   const language = useLanguageStore((state) => state.language)
   const scrollingDown = useScrollingDown()
   const [open, setOpen] = useState(false)
   const stats = useQuery({ queryKey: ['stats', charId], queryFn: () => getStatsForHero(charId ?? ''), enabled: Boolean(charId) }).data
   if (!charId || !stats) return null
   // Badge: active Zustände (pain included), coloured by the highest level
   const levels = [stats.checkModifiers.pain.total, stats.checkModifiers.burden,
      ...Object.entries(stats.combatConditions).filter(([key]) => key !== 'Belastung').map(([, level]) => level)].filter((level) => level > 0)
   const highest = Math.max(0, ...levels)
   return <>
      <button type='button' className={`gameplay-launcher${scrollingDown ? ' is-tucked' : ''}`} aria-haspopup='dialog'
         aria-label={`${t('Gameplay', language)}${levels.length ? ` · ${t('{count} active conditions', language).replace('{count}', String(levels.length))}` : ''}`}
         title={t('Gameplay', language)} onClick={() => setOpen(true)}>
         <Activity size={20} aria-hidden='true' />
         {levels.length > 0 && <span className={`gameplay-badge${highest >= 3 ? ' is-danger' : ''}`} aria-hidden='true'>{levels.length}</span>}
      </button>
      {open && <GameplayPanel charId={charId} stats={stats} onClose={() => setOpen(false)} />}
   </>
}

function GameplayPanel({ charId, stats, onClose }: { charId: string; stats: Stats; onClose: () => void }) {
   const language = useLanguageStore((state) => state.language)
   const dialogRef = useModalKeyboard(onClose)
   const [tab, setTab] = useState<Tab>('conditions')
   const hero = useQuery({ queryKey: ['heroes', charId], queryFn: () => getHero(charId) }).data
   const reference = useQuery({ queryKey: ['combat-reference'], queryFn: getCombatReference, staleTime: Infinity }).data
   const save = useConditionSave(charId, stats._id)
   const conditions = reference ? ['Schmerz', 'Belastung', ...reference.conditions] : []

   return createPortal(<div className='gameplay-backdrop' onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section ref={dialogRef} className='gameplay-panel' role='dialog' aria-modal='true' aria-labelledby='gameplay-title' lang={language}>
         <header className='gameplay-header'>
            <div>
               <p className='eyebrow'>{t('Gameplay', language)}</p>
               <h2 id='gameplay-title'>{hero?.name ?? t('Hero', language)}</h2>
            </div>
            <button type='button' className='icon-button' aria-label={t('Close', language)} onClick={onClose}><X size={18} /></button>
         </header>
         <div className='gameplay-tabs' role='tablist' aria-label={t('Gameplay', language)}>
            {tabs.map(([key, label]) => <button key={key} type='button' role='tab' id={`gameplay-tab-${key}`} aria-selected={tab === key}
               aria-controls='gameplay-tabpanel' className={tab === key ? 'is-active' : ''} onClick={() => setTab(key)}>{t(label, language)}</button>)}
         </div>
         <div className='gameplay-body' role='tabpanel' id='gameplay-tabpanel' aria-labelledby={`gameplay-tab-${tab}`}>
            {tab === 'conditions' && (reference
               ? <ConditionList stats={stats} conditions={conditions} save={(values) => save.mutate(values)} pending={save.isPending} language={language} />
               : <p className='party-muted'>{t('Loading…', language)}</p>)}
            {tab === 'status' && <StatusList stats={stats} save={(values) => save.mutate(values)} pending={save.isPending} language={language} />}
            {tab === 'energy' && <EnergyTab charId={charId} stats={stats} />}
         </div>
      </section>
   </div>, document.body)
}

// LeP, AsP, KaP (as the hero has them) and Schips; spends go through the rules (Schwacher Astral-/Karmalkörper, S. 177)
function EnergyTab({ charId, stats }: { charId: string; stats: Stats }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const store = (next: Stats) => queryClient.setQueryData(['stats', charId], next)
   const fail = (error: unknown) => toast.error(getErrorMessage(error))
   const health = useMutation({
      mutationFn: (delta: number) => adjustHealth(stats._id, delta < 0 ? 'damage' : 'heal', Math.abs(delta)), onSuccess: store, onError: fail,
   })
   const manaSpend = useManaSpend(stats)
   const manaRecover = useMutation({
      mutationFn: (amount: number) => updateMagic(stats._id, { action: 'adjust-mana', direction: 'recover', amount }), onSuccess: store, onError: fail,
   })
   const karma = useKarmaSpend(stats)
   const fate = useMutation({
      mutationFn: async (delta: number) => delta < 0 ? store(await spendFatePoint(stats._id)) : (await incrementFatePoints(stats._id),
         await queryClient.invalidateQueries({ queryKey: ['stats', charId] })),
      onError: fail,
   })
   const pending = health.isPending || manaSpend.isPending || manaRecover.isPending || karma.isPending || fate.isPending
   return <div className='energy-list'>
      <EnergyRow label={t('LeP', language)} current={stats.health.current} max={stats.health.max} pending={pending}
         onChange={(delta) => health.mutate(delta)} />
      {stats.mana.max > 0 && <EnergyRow label={t('AsP', language)} current={stats.mana.current} max={stats.mana.max} pending={pending}
         onChange={(delta) => delta < 0 ? manaSpend.mutate(-delta) : manaRecover.mutate(delta)} />}
      {stats.karmaEnergy.max > 0 && <EnergyRow label={t('KaP', language)} current={stats.karmaEnergy.current} max={stats.karmaEnergy.max} pending={pending}
         onChange={(delta) => karma.mutate({ amount: Math.abs(delta), direction: delta < 0 ? 'spend' : 'recover' })} />}
      <EnergyRow label={t('Fate points', language)} current={stats.fatePoints.current} max={stats.fatePoints.max} pending={pending} steps={[-1, 1]}
         onChange={(delta) => fate.mutate(delta)} />
   </div>
}

function EnergyRow({ label, current, max, pending, steps = [-5, -1, 1, 5], onChange }: {
   label: string; current: number; max: number; pending: boolean; steps?: number[]; onChange: (delta: number) => void
}) {
   const language = useLanguageStore((state) => state.language)
   const [amount, setAmount] = useState('')
   const value = Number(amount)
   const valid = Number.isInteger(value) && value > 0
   const apply = (sign: number) => { if (valid) { onChange(sign * value); setAmount('') } }
   const percent = max > 0 ? Math.max(0, Math.min(100, (current / max) * 100)) : 0
   return <section className='energy-row' aria-label={label}>
      <div className='energy-head'><strong>{label}</strong><span>{current} / {max}</span></div>
      <div className='energy-track' aria-hidden='true'><span style={{ transform: `scaleX(${percent / 100})` }} /></div>
      <div className='energy-steps' style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
         {steps.map((step) => <button key={step} type='button' className='quiet-button' disabled={pending}
            aria-label={`${label} ${step > 0 ? '+' : '−'}${Math.abs(step)}`} onClick={() => onChange(step)}>{step > 0 ? '+' : '−'}{Math.abs(step)}</button>)}
         {steps.length > 2 && <span className='energy-custom'>
            <input type='number' inputMode='numeric' min={1} value={amount} aria-label={`${label}: ${t('Amount', language)}`} placeholder={t('Amount', language)}
               onChange={(event) => setAmount(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') apply(1) }} />
            <button type='button' className='icon-button' disabled={pending || !valid} aria-label={`${label}: ${t('Subtract', language)}`} onClick={() => apply(-1)}><Minus size={16} /></button>
            <button type='button' className='icon-button' disabled={pending || !valid} aria-label={`${label}: ${t('Add', language)}`} onClick={() => apply(1)}><Plus size={16} /></button>
         </span>}
      </div>
   </section>
}
