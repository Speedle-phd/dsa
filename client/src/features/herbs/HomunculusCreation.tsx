import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Dices, Sprout, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { throwColoredDice } from '@/components/diceEngine'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import { bestLaboratory, brewFailureFor, laboratoryModifier, purseInSilver } from '@/features/heroes/alchemyRules'
import { companionsKey, createHomunculus, getCompanions, homunculusSpecies } from '@/features/heroes/companionApi'
import { ProbeStepper } from '@/features/heroes/ProbeDialog'
import type { Stats } from '@/features/heroes/statsApi'
import { talentCatalog } from '@/features/heroes/talentCatalog'
import { TalentProbeDialog } from '@/features/heroes/TalentProbeDialog'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { creationDice, homunculusQualities, homunculusRecipe, sumBlood } from './homunculusRules'

const alchimie = talentCatalog.find((talent) => talent.key === 'alchimie')
const bloodColor = '#9b2c2c'
const powerColor = '#3b5b9b'

// Der Alraunige Homunculus (AdK S. 241–247): requirements and the creation brew in the laboratory. User decisions (Nov 2026):
// creation and upkeep are built; the blood and AsP cost is rolled and applied to the creator.
export function HomunculusCreation({ stats }: { stats: Stats }) {
   const language = useLanguageStore((state) => state.language)
   const companions = useQuery({ queryKey: companionsKey(stats._id), queryFn: () => getCompanions(stats._id) })
   const [open, setOpen] = useState(false)
   const owned = stats.equipment.filter((item) => item.amount > 0).map((item) => item.item)
   const lab = bestLaboratory(owned)
   const alchemyValue = stats.talents.find((talent) => talent.key === 'alchimie')?.value ?? 0
   const requirements: Array<{ label: string; met: boolean }> = [
      { label: t('Recipe: {name} (20 AP, Alchimie 12)', language).replace('{name}', homunculusRecipe.secret), met: stats.generalSpecialAbilities.includes(homunculusRecipe.secret) },
      { label: t('Special ability Homunculusbindung (30 AP), bought before the brew', language), met: stats.generalSpecialAbilities.includes(homunculusRecipe.binding) },
      { label: t('A laboratory (archaic or better)', language), met: laboratoryModifier(lab, homunculusRecipe.laboratory) !== null },
      { label: t('A fresh Alraune resembling the creator', language), met: owned.includes('Alraune') },
      { label: t('No familiar and no other homunculus bound', language),
         met: !(companions.data ?? []).some((companion) => companion.familiar || companion.species === homunculusSpecies) },
   ]
   const ready = requirements.every((entry) => entry.met) && companions.data !== undefined
   return <section className='overview-section homunculus-creation'>
      <header className='section-heading'><Sprout size={19} aria-hidden='true' /><div><p className='eyebrow'>AdK {t('S.', language)} 241–247</p><h2 lang='de'>Alrauniger Homunculus</h2></div>
         <button className='quiet-button section-action' type='button' disabled={!ready} onClick={() => setOpen(true)}>
            <Sprout size={15} aria-hidden='true' />{t('Create a homunculus', language)}</button></header>
      <p className='combat-note'>{t('An alchemical brew that brings a mandrake to life as a servant: Alchimie −4, 500 S per ingredient level, the creator’s blood and power. It takes talents, LeP and KL from its creator by QS.', language)}
         {' '}{`${t('Alchimie', language)} FW ${alchemyValue}`}</p>
      <ul className='homunculus-requirements'>{requirements.map((entry) => <li key={entry.label} className={entry.met ? 'is-met' : undefined}>
         {entry.met ? <Check size={15} aria-label={t('Met', language)} /> : <X size={15} aria-label={t('Missing', language)} />}<span>{entry.label}</span></li>)}</ul>
      {open && <CreationDialog stats={stats} labModifier={laboratoryModifier(lab, homunculusRecipe.laboratory) ?? 0} onClose={() => setOpen(false)} />}
   </section>
}

type Dice = { blood: number[]; power: number[] }

function CreationDialog({ stats, labModifier, onClose }: { stats: Stats; labModifier: number; onClose: () => void }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const titleId = useId()
   const nameId = useId()
   const casterId = useId()
   const dialogRef = useModalKeyboard(onClose)
   const caster = stats.mana.max > 0
   const [name, setName] = useState('')
   const [level, setLevel] = useState(1)
   const [ownCasterBlood, setOwnCasterBlood] = useState(caster)
   const [dice, setDice] = useState<Dice | null>(null)
   const [rolling, setRolling] = useState(false)
   const [failure, setFailure] = useState<string | null>(null)
   // The creation roll is binding (S. 271): recorded automatically when the check is closed unrecorded
   const lastResult = useRef<{ success: boolean; quality: number; botch: boolean } | null>(null)
   const cost = level * homunculusRecipe.costPerLevel
   const purse = purseInSilver(stats.purse)
   const portions = creationDice(level, ownCasterBlood)
   const health = dice ? sumBlood(dice.blood, portions.blood) : null
   const power = dice ? dice.power.reduce((sum, roll) => sum + roll, 0) : null
   const share = homunculusQualities[level - 1]
   const blocked = cost > purse ? t('Not enough money for the ingredients.', language)
      : health !== null && stats.health.current - health <= 0 ? t('The blood would cost the creator too many LeP (AdK S. 244).', language)
      : caster && power !== null && stats.mana.current < power ? t('Not enough AsP for the alchimica of this level (AdK S. 244).', language) : null

   const create = useMutation({
      mutationFn: (input: { success: boolean; quality: number; botch: boolean }) => createHomunculus(stats._id, {
         name: name.trim(), level, ownCasterBlood, bloodRolls: dice?.blood ?? [], powerRolls: dice?.power ?? [], ...input }),
      onSuccess: (result) => {
         queryClient.setQueryData(['stats', stats.charId], result.stats)
         queryClient.setQueryData(companionsKey(stats._id), result.companions)
         toast.success(result.outcome.quality === null ? t('The ingredients are lost.', language)
            : t(result.outcome.rebellious ? 'The homunculus lives, but it refuses to obey and tries to flee (AdK S. 245).' : 'The homunculus lives (QS {qs}); it is in the Companions tab.', language)
               .replace('{qs}', String(result.outcome.quality)))
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   async function rollDice() {
      const blood = await throwColoredDice(6, Array.from({ length: portions.blood * 2 }, () => bloodColor), { title: 'Alrauniger Homunculus', detail: t('Blood', language) })
      const powerRolls = await throwColoredDice(6, Array.from({ length: portions.power * 2 }, () => powerColor), { title: 'Alrauniger Homunculus', detail: t('Power', language) })
      setDice({ blood, power: powerRolls })
   }
   async function rollFailure(botch: boolean) {
      const [roll] = await throwColoredDice(20, ['#b7791f'], { title: `Alrauniger Homunculus · ${t('Failed', language)}`, detail: botch ? 'W20 + 5' : undefined })
      setFailure(`1W20 = ${roll + (botch ? 5 : 0)}: ${brewFailureFor(roll + (botch ? 5 : 0))[language]}`)
   }
   const sources = [{ label: 'Brauschwierigkeit', value: homunculusRecipe.difficulty }, ...(labModifier ? [{ label: 'Laboratory', value: labModifier }] : [])]

   return createPortal(<div className='modal-backdrop' role='presentation' onMouseDown={onClose}>
      <section ref={dialogRef} className='hero-editor brew-dialog' lang={language} role='dialog' aria-modal='true' aria-labelledby={titleId}
         onMouseDown={(event) => event.stopPropagation()}>
         <header className='editor-header'><div><p className='eyebrow'>AdK {t('S.', language)} 244–245</p><h2 id={titleId} lang='de'>Alrauniger Homunculus</h2></div>
            <button className='icon-button editor-close' type='button' onClick={onClose} aria-label={t('Close', language)}><X size={20} /></button></header>
         <div className='hero-form'>
            <label className='field-group' htmlFor={nameId}><span>{t('Name', language)}</span>
               <input id={nameId} value={name} maxLength={100} disabled={dice !== null} onChange={(event) => setName(event.target.value)} /></label>
            <div className='field-group'><span>{t('Ingredient level (caps the QS)', language)}</span>
               <ProbeStepper value={level} min={1} max={6} label={t('Ingredient level (caps the QS)', language)} lowerLabel={t('Less', language)}
                  raiseLabel={t('More', language)} onChange={(next) => { if (!dice) setLevel(next) }} />
               <div className='store-effect-card brew-cap' role='status'><Sprout size={18} aria-hidden='true' /><div>
                  <strong>{t('At most QS {qs}', language).replace('{qs}', String(level))}</strong>
                  <p>{t('{talents} % of your talents, +{health} % of your LeP, +{wisdom} % of your KL, {ap} AP to spend.', language)
                     .replace('{talents}', String(share.talents)).replace('{health}', String(share.health)).replace('{wisdom}', String(share.wisdom)).replace('{ap}', String(share.ap))}</p></div></div>
               <small>{t('Ingredient level {level} × {rate} S per level', language).replace('{level}', String(level)).replace('{rate}', '500')} = {cost} S · {t('Purse', language)}: {purse} S</small>
            </div>
            <div className='brew-owned-blood'>
               <label className='initiative-check' htmlFor={casterId}>
                  <input id={casterId} type='checkbox' checked={ownCasterBlood} disabled={dice !== null} onChange={(event) => setOwnCasterBlood(event.target.checked)} />
                  {t('I give the caster’s blood myself (another 2W6+6 LeP per level)', language)}</label>
               <p className='combat-note'>{t('Per level: own blood 2W6+6 LeP, a caster’s blood (yours or someone else’s), alchimica worth 2W6 AsP{caster}.', language)
                  .replace('{caster}', caster ? '' : t(' (part of the bought ingredients for a non-caster)', language))}</p>
            </div>
            {dice && <p className='herb-search-sum' role='status'>{t('Blood: −{health} LeP', language).replace('{health}', String(health))}
               {caster && ` · ${t('Power: −{power} AsP', language).replace('{power}', String(power))}`}
               {' '}<small>({dice.blood.join(' ')} | {dice.power.join(' ')})</small></p>}
            {blocked && <p className='field-error'>{blocked}</p>}
            {failure && <p className='arcana-warning'>{failure}</p>}
            {create.isSuccess && <p className='probe-asp-spent'><Check size={16} />{t('Recorded.', language)}</p>}
            <footer className='editor-actions'>
               <button className='quiet-button' type='button' onClick={onClose}>{t('Close', language)}</button>
               {!dice ? <button className='primary-button' type='button' disabled={!name.trim() || cost > purse} onClick={() => void rollDice()}>
                  <Dices size={16} />{t('Roll blood and power', language)}</button>
                  : <button className='primary-button' type='button' disabled={blocked !== null || create.isPending || create.isSuccess} onClick={() => setRolling(true)}>
                     <Dices size={16} />{t('Roll Alchimie', language)}</button>}
            </footer>
         </div>
         {rolling && alchimie && <TalentProbeDialog stats={stats} talent={alchimie} value={stats.talents.find((entry) => entry.key === 'alchimie')?.value ?? 0} binding
            extraSources={sources} onClose={() => {
               setRolling(false)
               const pending = lastResult.current
               if (pending && !create.isSuccess && !create.isPending) {
                  create.mutate(pending)
                  if (!pending.success && !pending.botch) void rollFailure(false)
               }
            }}
            renderResult={({ result, quality }) => {
               const botch = result.outcome === 'botch' || result.outcome === 'disaster'
               const final = Math.min(quality ?? 1, level)
               lastResult.current = create.isSuccess ? null : { success: result.success, quality: result.success ? quality ?? 1 : 0, botch: !result.success && botch }
               if (create.isSuccess) return <p className='probe-asp-spent'><Check size={16} />{t('Recorded.', language)}</p>
               return <section className='probe-asp'>
                  {result.success ? <>
                     {(quality ?? 1) > level && <p className='brew-warning'>{t('Rolled QS {rolled} → QS {qs}: the ingredient level caps it (S. 271).', language)
                        .replace('{rolled}', String(quality)).replaceAll('{qs}', String(final))}</p>}
                     <button className='primary-button' type='button' disabled={create.isPending} onClick={() => { lastResult.current = null; create.mutate({ success: true, quality: quality ?? 1, botch: false }) }}>
                        <Sprout size={16} />{t('Create the homunculus (QS {qs})', language).replace('{qs}', String(final))}</button></>
                  : botch ? <button className='quiet-button' type='button' disabled={create.isPending} onClick={() => { lastResult.current = null; create.mutate({ success: false, quality: 0, botch: true }) }}>
                     <Sprout size={16} />{t('Botch: it lives, but disobeys and flees', language)}</button>
                  : <button className='quiet-button' type='button' disabled={create.isPending} onClick={() => { lastResult.current = null; create.mutate({ success: false, quality: 0, botch: false }); void rollFailure(false) }}>
                     <Dices size={16} />{t('Ingredients lost: roll the failure table', language)}</button>}
               </section>
            }} />}
      </section>
   </div>, document.body)
}
