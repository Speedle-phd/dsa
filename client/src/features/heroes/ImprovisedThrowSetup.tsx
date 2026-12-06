import { Hand } from 'lucide-react'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { equipmentDisplayName } from '@/utils/storePricing'
import { parseDamage } from './combatRoll'
import { useFightStore, type Fight } from './fightStore'
import { steinValues, validThrowRange, type ImprovisedThrow } from './thrownItems'

// The GM's values for an improvised throw (user decision, Dec 2026): the core rules give none for objects other than
// Wurfwaffen (S. 245, 372), so the player enters what the GM says; the Stein's values are a one-click suggestion.
export function ImprovisedThrowSetup({ heroId, fight, items }: { heroId: string; fight: Fight; items: Array<{ index: number; item: string }> }) {
   const language = useLanguageStore((state) => state.language)
   const setup = fight.improvised
   if (!setup) return null
   const change = (next: Partial<ImprovisedThrow>) => useFightStore.getState().update(heroId, { improvised: { ...setup, ...next } })
   const stein = steinValues()
   // The chosen item stays listed after its last piece was thrown, so the open card keeps its name
   const listed = items.some((entry) => entry.index === setup.index && entry.item === setup.item) ? items : [...items, { index: setup.index, item: setup.item }]
   const damageInvalid = setup.damage.trim() !== '' && !parseDamage(setup.damage)
   const rangeInvalid = setup.range.trim() !== '' && !validThrowRange(setup.range)
   return <div className='fight-card improvised-throw'>
      <h4><Hand size={16} aria-hidden='true' />{t('Improvised throw', language)}</h4>
      <p className='fight-note'>{t('GM decision, no book values: the GM names TP, range and a modifier. The check is your Wurfwaffen FK.', language)}</p>
      <label className='field-group fight-situation-field'>
         <span>{t('Item', language)}</span>
         <select value={`${setup.index}`} onChange={(event) => {
            const picked = listed.find((entry) => `${entry.index}` === event.target.value)
            if (picked) change(picked)
         }}>
            {listed.map((entry) => <option key={entry.index} value={`${entry.index}`}>{equipmentDisplayName(entry.item, language)}</option>)}
         </select>
      </label>
      <div className='improvised-throw-values'>
         <label className='field-group'>
            <span>{t('TP', language)}</span>
            <input value={setup.damage} placeholder='1W6' maxLength={12} autoComplete='off' aria-invalid={damageInvalid}
               aria-describedby={damageInvalid ? 'improvised-damage-error' : undefined} onChange={(event) => change({ damage: event.target.value })} />
         </label>
         <label className='field-group'>
            <span>{t('Range', language)}</span>
            <input value={setup.range} placeholder='2/10/15' maxLength={14} autoComplete='off' aria-invalid={rangeInvalid}
               aria-describedby={rangeInvalid ? 'improvised-range-error' : undefined} onChange={(event) => change({ range: event.target.value })} />
         </label>
         <label className='field-group'>
            <span>{t('GM modifier', language)}</span>
            <input type='number' inputMode='numeric' min={-20} max={20} value={setup.modifier}
               onFocus={(event) => event.target.select()}
               onChange={(event) => change({ modifier: Math.max(-20, Math.min(20, Math.trunc(event.target.valueAsNumber) || 0)) })} />
         </label>
      </div>
      {damageInvalid && <p className='field-error' id='improvised-damage-error'>{t('TP as dice, e.g. 1W6 or 1W6+2.', language)}</p>}
      {rangeInvalid && <p className='field-error' id='improvised-range-error'>{t('Range as near/medium/far in paces, e.g. 2/10/15.', language)}</p>}
      {stein.damage && <div className='suggestion-chips' role='group' aria-label={t('Suggestions', language)}>
         <span>{t('Suggestions', language)}:</span>
         <button type='button' aria-pressed={setup.damage.trim() === stein.damage && setup.range.replace(/\s/g, '') === stein.range}
            className={setup.damage.trim() === stein.damage && setup.range.replace(/\s/g, '') === stein.range ? 'is-active' : ''}
            onClick={() => change({ damage: stein.damage, range: stein.range })}>
            {t('Like a Stein', language)}<small>{stein.damage} · {stein.range} (S. 372)</small>
         </button>
      </div>}
   </div>
}
