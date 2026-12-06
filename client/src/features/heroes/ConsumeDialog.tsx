import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FlaskConical, Leaf, Skull, X } from 'lucide-react'
import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { useModalKeyboard } from '@/components/useModalKeyboard'
import { useLanguageStore, type Language } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { aventurianStore } from '@/utils/aventurian_store'
import { getErrorMessage } from '@/utils/errorHandling'
import { catalogEntry, equipmentDisplayName } from '@/utils/storePricing'
import { activeEffectsKey, consumeItem, type ConsumeOutcome } from './activeEffectsApi'
import { useHerbReference } from '@/features/herbs/herbApi'
import { herbEffectText } from '@/features/herbs/herbStore'
import { isPlantRecipe, recipeKindLabels } from '@/features/herbs/recipeRules'
import { useBookContext } from '@/features/books/bookApi'
import { drugName } from '@/features/herbs/drugApi'
import { TakeDrugDialog } from '@/features/herbs/TakeDrugDialog'
import { PoisonCheckTool } from '@/features/herbs/PoisonCheckTool'
import { diseasesKey } from '@/features/diseases/diseaseApi'
import { formatDamage, parseDamage } from './combatRoll'
import { rollDamage } from './fightHelpers'
import type { EquipmentEntry, Stats } from './statsApi'

// source: DSA5 Regelwerk, S. 272 (Heiltrank), S. 274 (Zaubertrank)
const potionDice = ['1W3', '1W6', '1W6+2', '1W6+4', '1W6+6', '1W6+8']
const weaponItems = new Set(Object.values(aventurianStore).flat().filter((item) => item.weapon && item.kind !== 'shield').map((item) => item.name))
const weaponTargets = ['Waffenbalsam', 'Arax', 'Kelmon', 'Tulmadron', 'Wurara']
const potionColor = '#2f8f6f'

// Using an item: drugs of Archiv der Kräuter (with the Sucht rules switched on, AdK S. 301) get the drug dialog with
// Zechen, poison check and addiction; everything else the consume dialog
export function ItemUseDialog(props: { stats: Stats; entry: EquipmentEntry; index: number; onClose: () => void }) {
   const rules = useBookContext(props.stats._id).data?.rules
   const recipes = useHerbReference(Boolean(rules?.addiction)).data?.recipes
   const recipe = rules?.addiction ? recipes?.find((entry) => entry.key === drugName(props.entry.item)) : undefined
   if (recipe && (recipe.kind === 'rauschmittel' || recipe.kind === 'alchimistischesRauschmittel')) return <TakeDrugDialog {...props} recipe={recipe} />
   return <ConsumeDialog {...props} />
}

function ConsumeDialog({ stats, entry, index, onClose }: { stats: Stats; entry: EquipmentEntry; index: number; onClose: () => void }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const titleId = useId()
   const dialogRef = useModalKeyboard(onClose)
   const catalog = catalogEntry(entry.item)
   const item = catalog?.item
   const quality = entry.quality ?? catalog?.variant?.quality
   const name = item?.name ?? entry.item
   // Plants of Archiv der Kräuter: the summary per route from the book data (the core herbs keep their store text).
   // Products of its recipes (made, or brewed as "Name (QS n)"): the recipe summary, for a brew its QS line (AdK S. 145–178).
   const reference = useHerbReference(Boolean(entry.herb) || !item).data
   const adkHerb = reference?.herbs.find((herb) => herb.key === entry.item) ?? null
   const adkRecipe = !item && !adkHerb ? reference?.recipes.find((recipe) => recipe.key === entry.item.replace(/ \(QS [1-6]\)$/, '')) ?? null : null
   const recipePoison = adkRecipe?.kind === 'gift' || adkRecipe?.kind === 'alchimistischesGift'
   const weapons = [...new Set(stats.equipment.filter((other) => other.amount > 0 && weaponItems.has(other.item)).map((other) => other.item))]
   // Weapon poisons of Archiv der Kräuter go on a weapon like the core ones (AdK S. 152–153, 172–175; RW S. 342)
   const needsWeapon = weaponTargets.includes(name) || (recipePoison && /waffengift/i.test(adkRecipe?.poison?.type ?? ''))
   const [weapon, setWeapon] = useState(weapons[0] ?? '')
   const [cure, setCure] = useState(false)
   const [confirmWeaker, setConfirmWeaker] = useState(false)
   const [needsConfirm, setNeedsConfirm] = useState(false)
   const [rolls, setRolls] = useState<number[] | null>(null)
   const dice = (name === 'Heiltrank' || name === 'Zaubertrank') && quality ? parseDamage(potionDice[quality - 1]) : null
   const poisoned = (stats.statuses ?? []).includes('Vergiftet')
   const noMana = name === 'Zaubertrank' && !(stats.mana.max > 0)
   const blocked = noMana ? t('This hero has no astral energy to restore.', language)
      : needsWeapon && !weapon ? t('No weapon in the equipment.', language)
         : needsConfirm && !confirmWeaker ? t('Confirm that you use it anyway.', language) : null

   const mutation = useMutation({
      mutationFn: async () => {
         const rolled = dice ? await rollDamage(dice, potionColor, { title: t(name, language), detail: formatDamage(dice) }) : []
         if (dice) setRolls(rolled)
         return consumeItem(stats._id, { index, item: entry.item, rolls: rolled, ...(needsWeapon ? { weapon } : {}), cure, confirmWeaker })
      },
      onSuccess: ({ stats: next, effects, outcome }) => {
         queryClient.setQueryData(['stats', stats.charId], next)
         queryClient.setQueryData(activeEffectsKey(stats._id), effects)
         toast.success(outcomeMessage(outcome, language))
         const causes = causeMessages(outcome, language)
         if (causes.length) {
            void queryClient.invalidateQueries({ queryKey: diseasesKey(stats.charId) })
            for (const message of causes) toast.warning(message)
         }
         onClose()
      },
      onError: (error) => {
         const message = getErrorMessage(error)
         if (message.includes('stronger effect')) setNeedsConfirm(true)
         toast.error(message)
      },
   })

   const recipeQuality = quality ?? Number(/\(QS ([1-6])\)$/.exec(entry.item)?.[1] ?? 0)
   // Alchemical poisons have the brew's QS as their level (AdK S. 158)
   const adkPoisonLevel = adkRecipe?.poison?.level === 'QS' ? recipeQuality : adkRecipe?.poison?.level ?? 0
   const isHerb = item?.kind === 'herb' || adkHerb !== null || (adkRecipe !== null && isPlantRecipe(adkRecipe))
   const effectText = item?.alchemy && quality ? item.alchemy.levels[quality - 1]?.[language]
      : adkHerb ? herbEffectText(adkHerb)[language]
      : adkRecipe ? (adkRecipe.summary?.qualities && recipeQuality ? adkRecipe.summary.qualities[recipeQuality - 1] : adkRecipe.summary?.effect)?.[language]
         ?? t('Effect: see the recipe page (summary to come).', language)
      : item?.herb?.effect[language]
   const Icon = item?.kind === 'poison' || recipePoison ? Skull : isHerb ? Leaf : FlaskConical
   const action = item?.kind === 'poison' || name === 'Waffenbalsam' ? 'Apply' : isHerb || recipePoison ? 'Use' : 'Drink'
   const adkPage = adkHerb?.page ?? adkRecipe?.page
   const pageLabel = adkPage ? `AdK ${t('S.', language)} ${adkPage}` : item?.sourcePage ? `${t('S.', language)} ${item.alchemy ? '272–274' : item.sourcePage}` : ''

   return createPortal(
      <div className='modal-backdrop' role='presentation' onMouseDown={onClose}>
         <section ref={dialogRef} className='hero-editor consume-dialog' lang={language} role='dialog' aria-modal='true' aria-labelledby={titleId}
            onMouseDown={(event) => event.stopPropagation()}>
            <header className='editor-header'>
               <div>
                  <p className='eyebrow'>{t(adkRecipe ? recipeKindLabels[adkRecipe.kind] : isHerb ? 'herb' : item?.kind ?? 'equipment', language)}{pageLabel ? ` · ${pageLabel}` : ''}</p>
                  <h2 id={titleId}>{equipmentDisplayName(entry.item, language)}</h2>
               </div>
               <button className='icon-button editor-close' type='button' onClick={onClose} aria-label={t('Close', language)}><X size={20} /></button>
            </header>

            <div className='store-purchase-body'>
               {effectText && <div className={`store-effect-card${isHerb ? ' is-herb' : ''}`}>
                  <Icon size={18} aria-hidden='true' />
                  <div><strong>{quality || (adkRecipe?.summary?.qualities && recipeQuality) ? `${t('Effect at', language)} QS ${quality ?? recipeQuality}` : t('Effect', language)}</strong><p>{effectText}</p></div>
               </div>}
               {item?.poison && <div className='store-effect-card is-poison'>
                  <Skull size={18} aria-hidden='true' />
                  <dl>
                     <div><dt>{t('Check succeeds', language)}</dt><dd>{item.poison.effect[0][language]}</dd></div>
                     <div><dt>{t('Check fails', language)}</dt><dd>{item.poison.effect[1][language]}</dd></div>
                  </dl>
               </div>}
               {item?.poison && <PoisonCheckTool level={item.poison.level} resistance={item.poison.resistance}
                  full={item.poison.effect[0][language]} weak={item.poison.effect[1][language]} />}
               {recipePoison && adkPoisonLevel > 0 && <PoisonCheckTool level={adkPoisonLevel}
                  resistance={/seelenkraft/i.test(adkRecipe?.poison?.resistance ?? '') ? 'SK' : 'ZK'} />}

               {dice && <p className='consume-dice'>
                  {t('Roll', language)} <strong>{potionDice[(quality ?? 1) - 1]}</strong>
                  {rolls && <> · {rolls.join(' + ')}{dice.bonus ? ` + ${dice.bonus}` : ''}</>}
               </p>}

               {needsWeapon && <label className='field-group'>
                  <span>{t('Weapon', language)}</span>
                  {weapons.length ? <select value={weapon} onChange={(event) => setWeapon(event.target.value)}>
                     {weapons.map((option) => <option key={option} value={option}>{equipmentDisplayName(option, language)}</option>)}
                  </select> : <small className='field-error'>{t('No weapon in the equipment.', language)}</small>}
               </label>}

               {name === 'Antidot' && (poisoned
                  ? <label className='regen-toggle'>
                     <input type='checkbox' checked={cure} onChange={(event) => setCure(event.target.checked)} />
                     <span><strong>{t('Remove Vergiftet', language)}</strong>
                        <small>{t('Only if the poison’s level is at most QS {quality} (S. 272).', language).replace('{quality}', String(quality ?? 0))}</small></span>
                  </label>
                  : <p className='combat-note'>{t('The hero is not Vergiftet: the antidote is used without effect.', language)}</p>)}

               {needsConfirm && <label className='regen-toggle'>
                  <input type='checkbox' checked={confirmWeaker} onChange={(event) => setConfirmWeaker(event.target.checked)} />
                  <span><strong>{t('Use it anyway', language)}</strong>
                     <small>{t('A stronger effect of this kind is running; only the strongest counts (S. 272). The item is used up without a new effect.', language)}</small></span>
               </label>}
               {adkRecipe ? <p className='combat-note'>{t('The app does not apply this effect yet: the item is used up; resolve the effect with the GM.', language)}</p>
                  : adkHerb && !['Wirselkraut', 'Gulmond'].includes(adkHerb.key)
                  ? <p className='combat-note'>{t('The app does not apply this plant’s effect: one application is used up; resolve the effect with the GM.', language)}</p>
                  : <p className='combat-note'>{t('Elixirs take effect at the start of the next combat round (S. 272). Timed effects run until you end them.', language)}</p>}
            </div>

            <footer className='store-purchase-footer'>
               <span className='combat-note'>{t('Remaining', language)}: {entry.amount}</span>
               <div className='modal-actions'>
                  <button type='button' className='quiet-button' onClick={onClose}>{t('Cancel', language)}</button>
                  <button type='button' className='primary-button' disabled={mutation.isPending || blocked !== null}
                     title={blocked ?? undefined} onClick={() => mutation.mutate()}>
                     <Icon size={16} />{t(action, language)}
                  </button>
               </div>
            </footer>
         </section>
      </div>,
      document.body,
   )
}

// Belmart pauses diseases and may bring Belmartfieber (AdK S. 19, 303); Purpurmohn may addict (AdK S. 302)
function causeMessages(outcome: ConsumeOutcome, language: Language) {
   const messages: string[] = []
   const belmart = outcome.belmart
   if (belmart) {
      if (belmart.blocked) messages.push(t('Belmart no longer works while the hero has Belmartfieber.', language))
      else if (belmart.paused) messages.push(t('Belmart: {n} diseases pause for 24 hours (the next disease day has no symptoms).', language).replace('{n}', String(belmart.paused)))
      if (belmart.dosesThisWeek === null) messages.push(t('No in-game date is set: Belmart doses are not counted for Belmartfieber.', language))
      else if (belmart.roll !== null) messages.push((belmart.fever
         ? t('{doses} doses this week, W20: {roll}. Belmartfieber! Roll its disease check in the disease card.', language)
         : t('{doses} doses this week, W20: {roll}. No Belmartfieber.', language)).replace('{doses}', String(belmart.dosesThisWeek)).replace('{roll}', String(belmart.roll)))
   }
   const purpur = outcome.purpurmohn
   if (purpur?.rolls.length) messages.push((purpur.addicted
      ? t('Purpursucht check {rolls}: addicted. Roll the disease check in the disease card.', language)
      : t('Purpursucht check {rolls}: no 6, not addicted.', language)).replace('{rolls}', purpur.rolls.join(' / ')))
   return messages
}

function outcomeMessage(outcome: ConsumeOutcome, language: Language) {
   if (outcome.kind === 'heal') return t('Healed {amount} LeP.', language).replace('{amount}', String(outcome.amount ?? 0))
   if (outcome.kind === 'mana') return t('Restored {amount} AsP.', language).replace('{amount}', String(outcome.amount ?? 0))
   if (outcome.kind === 'antidote') return t(outcome.cured ? 'Vergiftet removed.' : 'Item used.', language)
   if (outcome.kind === 'effect') return t('Effect started.', language)
   return t('Item used.', language)
}
