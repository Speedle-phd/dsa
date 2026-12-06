import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dices, Pill, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { throwColoredDice } from '@/components/diceEngine'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import { activeEffectsKey, useActiveEffects } from '@/features/heroes/activeEffectsApi'
import type { EquipmentEntry, Stats } from '@/features/heroes/statsApi'
import { talentCatalog } from '@/features/heroes/talentCatalog'
import { TalentProbeDialog } from '@/features/heroes/TalentProbeDialog'
import { useLanguageStore } from '@/locales/languageStore'
import { t, translateRuleLabel } from '@/locales/translation'
import { equipmentDisplayName } from '@/utils/storePricing'
import { getErrorMessage } from '@/utils/errorHandling'
import { drugName, rollAddictionCheck, takeDrug, type DrugOutcome, type TakeDrugInput } from './drugApi'
import { diseasesKey } from '@/features/diseases/diseaseApi'
import type { Recipe } from './herbApi'

const zechen = talentCatalog.find((talent) => talent.key === 'zechen')
const selfControl = talentCatalog.find((talent) => talent.key === 'selbstbeherrschung')
const dieColors = ['#7b3f6e', '#7b3f6e', '#7b3f6e']

type Step = 'choose' | 'zechen' | 'poison' | 'result' | 'selfControl'

// Taking a drug (AdK S. 301): Zechen (its QS raise the resistance, a failure lowers it by 1), then the poison check
// (RW S. 341: success = full effect), or the full effect without checks. The server applies the conditions, starts the
// effect and counts the dose; an addiction check that falls due is rolled here afterwards.
export function TakeDrugDialog({ stats, entry, index, recipe, onClose }: { stats: Stats; entry: EquipmentEntry; index: number; recipe: Recipe; onClose: () => void }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const titleId = useId()
   const dialogRef = useModalKeyboard(onClose)
   const [step, setStep] = useState<Step>('choose')
   const [zechenResult, setZechenResult] = useState<{ success: boolean; quality: number } | null>(null)
   const zechenRef = useRef<{ success: boolean; quality: number } | null>(null)
   const selfControlRef = useRef<boolean | null>(null)
   const [rolls, setRolls] = useState<number[] | null>(null)
   const [outcome, setOutcome] = useState<DrugOutcome | null>(null)
   const [addicted, setAddicted] = useState<boolean | null>(null)
   const [disease, setDisease] = useState<string | null>(null)
   const effects = useActiveEffects(stats)
   const name = drugName(entry.item)
   const record = stats.addictions?.find((item) => item.drug === name)
   const overdose = effects.some((effect) => effect.key === `drug:${name}`)
   const bySoul = /seelenkraft/i.test(recipe.poison?.resistance ?? '')
   const resistance = bySoul ? stats.soulPower.max : stats.toughness.max
   const level = recipe.poison?.level === 'QS' ? entry.quality ?? Number(/\(QS ([1-6])\)$/.exec(entry.item)?.[1] ?? 0) : recipe.poison?.level ?? 0
   const bonus = zechenResult ? (zechenResult.success ? Math.max(1, zechenResult.quality) : -1) : 0

   const take = useMutation({
      mutationFn: (input: Omit<TakeDrugInput, 'index' | 'item'>) => takeDrug(stats._id, { index, item: entry.item, ...input }),
      onSuccess: (result) => {
         queryClient.setQueryData(['stats', stats.charId], result.stats)
         queryClient.setQueryData(activeEffectsKey(stats._id), result.effects)
         setOutcome(result.outcome)
         setStep('result')
         if (result.outcome.disease) {
            setDisease(result.outcome.disease)
            void queryClient.invalidateQueries({ queryKey: diseasesKey(stats.charId) })
         }
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   const check = useMutation({
      mutationFn: (input: { roll?: number; selfControl?: boolean }) => rollAddictionCheck(stats._id, { drug: name, ...input }),
      onSuccess: (result) => {
         queryClient.setQueryData(['stats', stats.charId], result.stats)
         setAddicted(result.addicted)
         if (result.disease) {
            setDisease(result.disease)
            void queryClient.invalidateQueries({ queryKey: diseasesKey(stats.charId) })
         }
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })

   async function rollPoison() {
      const dice = await throwColoredDice(20, dieColors, { title: `${name} · ${t('Poison check', language)}`, detail: `${t('Level', language)} ${level}` })
      setRolls(dice)
      take.mutate({ mode: 'checks', zechen: zechenResult ?? { success: false, quality: 0 }, poisonRolls: dice })
   }
   async function rollAddiction() {
      const [roll] = await throwColoredDice(20, ['#9b2c2c'], { title: `${name} · ${t('Addiction check', language)}` })
      check.mutate({ roll })
   }

   if (step === 'zechen' && zechen) return <TalentProbeDialog key='zechen' stats={stats} talent={zechen} fixedApplication='Vermeidung von Betäubung durch Rauschmittel'
      value={stats.talents.find((talent) => talent.key === 'zechen')?.value ?? 0}
      renderResult={({ result, quality }) => { zechenRef.current = { success: result.success, quality: result.success ? quality ?? 1 : 0 }; return null }}
      onClose={() => {
         const done = zechenRef.current
         if (!done) { setStep('choose'); return }
         setZechenResult(done)
         setStep('poison')
      }} />
   if (step === 'selfControl' && selfControl && outcome?.addictionCheck?.kind === 'selfControl') return <TalentProbeDialog key='self-control' stats={stats} talent={selfControl}
      value={stats.talents.find((talent) => talent.key === 'selbstbeherrschung')?.value ?? 0}
      extraSources={[{ label: `${t('Earlier doses', language)} (AdK S. ${recipe.page})`, value: outcome.addictionCheck.modifier }]}
      renderResult={({ result }) => { selfControlRef.current = result.success; return null }}
      onClose={() => {
         setStep('result')
         if (selfControlRef.current !== null) check.mutate({ selfControl: selfControlRef.current })
      }} />

   const summary = recipe.summary?.effect[language]
   const effectLabel = outcome?.effect === 'full' ? t('Full effect', language) : outcome?.effect === 'weak' ? t('Weaker effect', language) : t('Overdose', language)
   const conditions = ['Berauscht', 'Betäubung', 'Paralyse', 'Verwirrung', 'Entrückung'].filter((key) => (stats.combatConditions[key] ?? 0) > 0)
      .map((key) => `${translateRuleLabel(key, language)} ${['', 'I', 'II', 'III', 'IV'][stats.combatConditions[key]] ?? stats.combatConditions[key]}`)

   return createPortal(
      <div className='modal-backdrop' role='presentation' onMouseDown={onClose}>
         <section ref={dialogRef} className='hero-editor herb-search-dialog take-drug-dialog' lang={language} role='dialog' aria-modal='true' aria-labelledby={titleId}
            onMouseDown={(event) => event.stopPropagation()}>
            <header className='editor-header'>
               <div><p className='eyebrow'>{t('Drug', language)} · AdK {t('S.', language)} {recipe.page}, 301</p><h2 id={titleId} lang='de'>{equipmentDisplayName(entry.item, language)}</h2></div>
               <button className='icon-button editor-close' type='button' onClick={onClose} aria-label={t('Close', language)}><X size={20} /></button>
            </header>
            <div className='store-purchase-body'>
               {summary && <div className='store-effect-card is-poison'><Pill size={18} aria-hidden='true' /><div><strong>{t('Full / weaker effect', language)}</strong><p>{summary}</p></div></div>}
               <p className='combat-note'>{t('Level', language)} {level} · {t('Resistance', language)}: {bySoul ? 'SK' : 'ZK'} {resistance}
                  {recipe.poison?.onset ? ` · ${t('Onset', language)}: ${recipe.poison.onset}` : ''}{recipe.poison?.duration ? ` · ${t('Duration', language)}: ${recipe.poison.duration}` : ''}
                  {recipe.legality ? ` · ${recipe.legality}` : ''}</p>

               {step === 'choose' && (overdose
                  ? <p className='field-error'>{t('The drug is still working: another dose is an overdose (no checks; see the summary).', language)}</p>
                  : record?.addicted
                     ? <p className='field-error'>{t('The hero is addicted: only the weaker effect and the side effects remain (S. 302).', language)}</p>
                     : <p>{t('Roll Zechen first: its QS raise the resistance for the poison check, a failure lowers it by 1. A successful poison check means the full effect. Or skip both and take the full effect.', language)}</p>)}

               {step === 'poison' && zechenResult && <p className='herb-search-sum'>
                  {t('Zechen', language)}: <strong>{zechenResult.success ? `QS ${zechenResult.quality}` : t('failed', language)}</strong>
                  {' · '}{t('Poison check', language)}: {t('level', language)} {level} {t('against', language)} {bySoul ? 'SK' : 'ZK'} {resistance} {bonus >= 0 ? `+ ${bonus}` : `− ${-bonus}`}</p>}

               {step === 'result' && outcome && <div className='take-drug-result' role='status'>
                  <p className='herb-search-sum'><strong>{effectLabel}</strong>
                     {outcome.check && rolls && ` · ${t('Poison check', language)} ${rolls.join(' / ')} ${t('against', language)} ${outcome.check.target}: ${t(outcome.check.success ? 'succeeded' : 'failed', language)}`}</p>
                  <p className='combat-note'>{conditions.length ? `${t('Conditions now', language)}: ${conditions.join(', ')}` : t('No conditions.', language)}
                     {' · '}{t('The effect runs in the active effects; end it there when it is over.', language)}</p>
                  {outcome.addicted && addicted === null && <p className='field-error'>{t('The hero is addicted to this drug.', language)}</p>}
                  {outcome.addictionCheck && addicted === null && <p>
                     {outcome.addictionCheck.kind === 'roll'
                        ? t('Addiction check due: addicted on {from}–{to} on 1W20.', language).replace('{from}', String(outcome.addictionCheck.from)).replace('{to}', String(outcome.addictionCheck.to))
                        : t('Addiction check due: Selbstbeherrschung, harder by the earlier doses.', language)}</p>}
                  {addicted !== null && <p className={addicted ? 'field-error' : 'probe-asp-spent'}>{t(addicted ? 'Addicted. The hero needs regular doses or suffers withdrawal (S. 302).' : 'Not addicted.', language)}</p>}
                  {disease && <p className='field-error'>{t('This addiction is a disease (S. 302): roll its disease check in the disease card (Overview).', language)}</p>}
               </div>}

               <footer className='store-purchase-footer'>
                  <span className='combat-note'>{t('Remaining', language)}: {entry.amount}</span>
                  <div className='modal-actions'>
                     {step === 'choose' && <>
                        {!overdose && !record?.addicted && <button type='button' className='quiet-button' disabled={take.isPending} onClick={() => take.mutate({ mode: 'full' })}>
                           {t('Full effect without checks', language)}</button>}
                        {(overdose || record?.addicted)
                           ? <button type='button' className='primary-button' disabled={take.isPending} onClick={() => take.mutate({ mode: 'full' })}><Pill size={16} aria-hidden='true' />{t('Take', language)}</button>
                           : <button type='button' className='primary-button' onClick={() => { zechenRef.current = null; setStep('zechen') }}><Dices size={16} aria-hidden='true' />{t('Roll Zechen', language)}</button>}
                     </>}
                     {step === 'poison' && <button type='button' className='primary-button' disabled={take.isPending} onClick={() => void rollPoison()}>
                        <Dices size={16} aria-hidden='true' />{t('Roll the poison check', language)}</button>}
                     {step === 'result' && outcome?.addictionCheck && addicted === null && (outcome.addictionCheck.kind === 'roll'
                        ? <button type='button' className='primary-button' disabled={check.isPending} onClick={() => void rollAddiction()}><Dices size={16} aria-hidden='true' />{t('Roll the addiction check', language)}</button>
                        : <button type='button' className='primary-button' onClick={() => { selfControlRef.current = null; setStep('selfControl') }}><Dices size={16} aria-hidden='true' />{t('Roll Selbstbeherrschung', language)}</button>)}
                     {step === 'result' && (!outcome?.addictionCheck || addicted !== null) && <button type='button' className='primary-button' onClick={onClose}>{t('Done', language)}</button>}
                  </div>
               </footer>
            </div>
         </section>
      </div>,
      document.body,
   )
}
