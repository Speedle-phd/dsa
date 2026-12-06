import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, HeartCrack, HeartPulse, Minus, Plus, Thermometer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { LevelGroup } from '@/components/LevelGroup'
import { QuantityStepper } from '@/components/QuantityStepper'
import { adjustHealth, getCombatReference, updateCombatSettings } from '@/features/heroes/combatApi'
import { statusInfo } from '@/features/heroes/conditionInfo'
import { setFreeBrewing, updateExperience } from '@/features/heroes/statsApi'
import { axiosInstance } from '@/axios/axios'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { partiesKey, type PartyHero } from './partyApi'
import type { BookRules } from '@/features/books/bookRules'
import { infectDisease, useDiseaseReference } from '@/features/diseases/diseaseApi'
import { diseaseAllowed } from '@/features/diseases/diseaseRules'


// Game effects the party GM may apply to an accepted hero (user decision, Nov 2026). The server checks the GM role
// on the same endpoints the owner uses; AsP/KaP losses from the GM are plain losses (no casting surcharges).
export function GmHeroActions({ hero, partyId, rules }: { hero: PartyHero; partyId: string; rules: BookRules }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const statsId = hero.statsId ?? ''
   const [amount, setAmount] = useState(1)
   const [ap, setAp] = useState(10)
   const reference = useQuery({ queryKey: ['combat-reference'], queryFn: getCombatReference, staleTime: Infinity })
   // Infecting the hero (user decision, Nov 2026): the GM picks the disease, the player rolls the disease check
   const diseases = (useDiseaseReference().data?.diseases ?? []).filter((disease) => diseaseAllowed(disease, rules))
   const [disease, setDisease] = useState('')
   const chosenDisease = disease || diseases[0]?.key || ''
   const mutation = useMutation({
      mutationFn: (action: () => Promise<unknown>) => action(),
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: [...partiesKey, partyId] }),
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   const busy = mutation.isPending
   const run = (action: () => Promise<unknown>, message: string) => mutation.mutate(action, { onSuccess: () => toast.success(t(message, language)) })
   const energy = (path: 'adjust-mana' | 'adjust-karma', direction: 'spend' | 'recover') =>
      () => axiosInstance.put(`/api/stats/${path}/${statsId}`, { direction, amount })
   const stored = hero.storedStatuses ?? []
   const permanent = hero.permanentStatuses ?? []
   const conditions = hero.conditions ?? {}

   return <div className='gm-actions'>
      <div className='gm-actions-row'>
         <span>{t('Amount', language)}</span>
         <QuantityStepper value={amount} min={1} max={200} label={t('Amount', language)} onChange={setAmount} />
      </div>
      <div className='gm-actions-buttons'>
         <button className='quiet-button' type='button' disabled={busy} onClick={() => run(() => adjustHealth(statsId, 'damage', amount), 'LeP lost.')}>
            <HeartCrack size={15} aria-hidden='true' />{t('LeP damage', language)}</button>
         <button className='quiet-button' type='button' disabled={busy} onClick={() => run(() => adjustHealth(statsId, 'heal', amount), 'LeP healed.')}>
            <HeartPulse size={15} aria-hidden='true' />{t('Heal LeP', language)}</button>
         {hero.mana && <>
            <button className='quiet-button' type='button' disabled={busy} onClick={() => run(energy('adjust-mana', 'spend'), 'AsP changed.')}>
               <Minus size={15} aria-hidden='true' />{t('AsP', language)}</button>
            <button className='quiet-button' type='button' disabled={busy} onClick={() => run(energy('adjust-mana', 'recover'), 'AsP changed.')}>
               <Plus size={15} aria-hidden='true' />{t('AsP', language)}</button>
         </>}
         {hero.karmaEnergy && <>
            <button className='quiet-button' type='button' disabled={busy} onClick={() => run(energy('adjust-karma', 'spend'), 'KaP changed.')}>
               <Minus size={15} aria-hidden='true' />{t('KaP', language)}</button>
            <button className='quiet-button' type='button' disabled={busy} onClick={() => run(energy('adjust-karma', 'recover'), 'KaP changed.')}>
               <Plus size={15} aria-hidden='true' />{t('KaP', language)}</button>
         </>}
      </div>

      <fieldset className='gm-actions-group'>
         <legend>{t('Status', language)}</legend>
         <ul className='combat-status-list'>
            {Object.keys(statusInfo).map((key) => {
               const fixed = permanent.includes(key)
               const active = fixed || stored.includes(key)
               return <li key={key} className={active ? 'is-active' : ''}>
                  <label title={fixed ? `${t('From the disadvantage', language)} ${key}` : undefined}>
                     <input type='checkbox' checked={active} disabled={busy || fixed} onChange={() => run(() => updateCombatSettings(statsId, {
                        statuses: active ? stored.filter((status) => status !== key) : [...stored, key],
                     }), 'Status changed.')} />
                     <span lang='de'>{key}</span>
                  </label>
               </li>
            })}
         </ul>
      </fieldset>

      {reference.data && <fieldset className='gm-actions-group'>
         <legend>{t('Conditions', language)}</legend>
         <ul className='condition-list'>
            {reference.data.conditions.map((key) => <li key={key} className='condition-row'>
               <span className='condition-name'>{t(key, language)}</span>
               <LevelGroup label={`${t(key, language)} ${t('Level', language)}`} value={conditions[key] ?? 0} disabled={busy}
                  onChange={(level) => run(() => updateCombatSettings(statsId, { conditions: { ...conditions, [key]: level } }), 'Condition changed.')} />
            </li>)}
            {hero.painModifier && <li className='condition-row is-pain'>
               <span className='condition-name'>{t('Schmerz', language)}</span>
               <LevelGroup label={`${t('Schmerz', language)} ${t('Level', language)}`} value={hero.pain ?? 0} disabled={busy}
                  marker={Math.min(4, hero.painAutomatic ?? 0)} markerLabel={t('LeP', language)}
                  onChange={(level) => run(() => updateCombatSettings(statsId, { painModifier: {
                     delta: Math.max(-4, Math.min(4, level - (hero.painAutomatic ?? 0))), note: hero.painModifier?.note ?? '' } }), 'Condition changed.')} />
               {hero.painModifier.delta !== 0 && <button type='button' className='quiet-button' disabled={busy}
                  onClick={() => run(() => updateCombatSettings(statsId, { painModifier: { delta: 0, note: '' } }), 'Condition changed.')}>
                  {t('Back to LeP', language)}</button>}
            </li>}
         </ul>
      </fieldset>}

      {diseases.length > 0 && <div className='gm-actions-row'>
         <label className='gm-disease-pick'><span>{t('Disease', language)}</span>
            <select value={chosenDisease} disabled={busy} onChange={(event) => setDisease(event.target.value)}>
               {diseases.map((entry) => <option key={entry.key} value={entry.key}>{entry.name}</option>)}
            </select></label>
         <button className='quiet-button' type='button' disabled={busy || !chosenDisease}
            onClick={() => run(() => infectDisease(statsId, { mode: 'pending', disease: chosenDisease }), 'Infected: the player rolls the disease check.')}>
            <Thermometer size={15} aria-hidden='true' />{t('Infect', language)}</button>
      </div>}

      {/* REMINDER #3 (user decision, Nov 2026): the GM waives the ingredient cost of this hero's brews */}
      <label className='regen-toggle'>
         <input type='checkbox' checked={hero.freeBrewing ?? false} disabled={busy}
            onChange={(event) => {
               const free = event.target.checked
               run(() => setFreeBrewing(statsId, free), free ? 'Free brewing granted.' : 'Free brewing ended.')
            }} />
         <span><strong>{t('Free brewing', language)}</strong>
            <small>{t('This hero brews without paying for ingredients; lab, recipe, AsP and the Alraune are still needed.', language)}</small></span>
      </label>

      <div className='gm-actions-row'>
         <span>{t('Award AP', language)}</span>
         <QuantityStepper value={ap} min={1} max={1000} label={t('Award AP', language)} onChange={setAp} />
         <button className='primary-button' type='button' disabled={busy} onClick={() => run(() => updateExperience(statsId, { gathered: ap }), 'AP awarded.')}>
            <Award size={15} aria-hidden='true' />{t('Award', language)}</button>
      </div>
   </div>
}
