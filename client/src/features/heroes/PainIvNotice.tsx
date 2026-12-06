import { AlertTriangle, Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DieIcon } from '@/components/DieIcon'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { useConditionSave } from './conditionSave'
import type { ProbeResultState } from './ProbeDialog'
import type { Stats } from './statsApi'
import { talentCatalog } from './talentCatalog'
import { TalentProbeDialog } from './TalentProbeDialog'

const selfControl = talentCatalog.find((talent) => talent.key === 'selbstbeherrschung')

// source: DSA5 Regelwerk, S. 34 (Schmerz IV: handlungsunfähig unless a Selbstbeherrschung check (Handlungsfähigkeit bewahren)
// succeeds; then all checks −4). A success lasts while the pain stays as it is; a new try after a failure is the GM's call
// (user decisions, Dec 2026). Stored on the hero, so the GM and every check see it.
export function PainIvNotice({ stats }: { stats: Stats }) {
   const language = useLanguageStore((state) => state.language)
   const save = useConditionSave(stats.charId, stats._id)
   const [rolling, setRolling] = useState(false)
   const pain = stats.checkModifiers.pain
   const painIv = pain.total >= 4 || stats.checkModifiers.effectivePain >= 4
   // The dialog stays open after a success saves (the notice then switches to "capable of acting")
   const dialog = rolling && selfControl && <TalentProbeDialog stats={stats} talent={selfControl} fixedApplication='Handlungsfähigkeit bewahren'
      value={stats.talents.find((talent) => talent.key === 'selbstbeherrschung')?.value ?? 0} onClose={() => setRolling(false)}
      renderResult={(state) => <PainIvResult state={state} onSuccess={() => save.mutate({ painResisted: true })} />} />
   if (!painIv) return dialog || null
   if (pain.resisted) return <div className='pain-iv is-resisted' role='status'>
      <Check size={16} aria-hidden='true' />
      <p><strong>{t('Capable of acting despite Schmerz IV', language)}</strong> · {t('all checks −4 (S. 34). Ends when the pain changes.', language)}</p>
      <button type='button' className='quiet-button' disabled={save.isPending} onClick={() => save.mutate({ painResisted: false })}>
         <X size={15} aria-hidden='true' />{t('End', language)}</button>
      {dialog}
   </div>
   return <div className='pain-iv' role='status'>
      <AlertTriangle size={16} aria-hidden='true' />
      <p><strong>{t('Schmerz IV: incapacitated', language)}</strong> · {t('A successful Selbstbeherrschung check (Handlungsfähigkeit bewahren) keeps the hero capable of acting (S. 34).', language)}</p>
      {selfControl && <button type='button' className='primary-button' onClick={() => setRolling(true)}>
         <DieIcon sides={20} />{t('Roll Selbstbeherrschung', language)}</button>}
      {dialog}
   </div>
}

// A success is recorded once per roll (no extra click); a failure leaves the hero incapacitated, "Roll again" stays for the GM to allow
function PainIvResult({ state, onSuccess }: { state: ProbeResultState; onSuccess: () => void }) {
   const language = useLanguageStore((store) => store.language)
   const recorded = useRef(false)
   useEffect(() => {
      if (state.result.success && !recorded.current) { recorded.current = true; onSuccess() }
   }, [state.result.success, onSuccess])
   // The success note comes from TalentResultActions once the save arrives
   return state.result.success ? null : <p className='probe-talent-notes'>{t('Still incapacitated. Whether and when the hero may try again is the GM’s call.', language)}</p>
}
