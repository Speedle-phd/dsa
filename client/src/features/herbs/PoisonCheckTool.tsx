import { Dices } from 'lucide-react'
import { useId, useState } from 'react'
import { throwColoredDice } from '@/components/diceEngine'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { poisonCheck } from './poisonRules'

// Poisoning someone else (RW S. 341): the poison's check against the target's ZK or SK, which the GM gives. It shows
// which effect applies; nothing is stored (the target is usually an NPC).
export function PoisonCheckTool({ level, resistance, full, weak }: { level: number; resistance: 'ZK' | 'SK'; full?: string; weak?: string }) {
   const language = useLanguageStore((state) => state.language)
   const inputId = useId()
   const [value, setValue] = useState(0)
   const [result, setResult] = useState<{ rolls: number[]; success: boolean; target: number } | null>(null)
   async function roll() {
      const rolls = await throwColoredDice(20, ['#2f6f4f', '#2f6f4f', '#2f6f4f'], { title: t('Poison check against a target (RW S. 341)', language),
         detail: t('Level {level}: three checks on {target}, FW {level}.', language).replaceAll('{level}', String(level)).replace('{target}', String(10 + level - value)) })
      const check = poisonCheck(level, value, rolls)
      if (check) setResult({ rolls, ...check })
   }
   return <fieldset className='poison-check-tool'>
      <legend>{t('Poison check against a target (RW S. 341)', language)}</legend>
      <div className='poison-check-row'>
         <label htmlFor={inputId}>{t("Target's {resistance}", language).replace('{resistance}', resistance)}</label>
         <input id={inputId} type='number' min={0} max={20} value={value} onChange={(event) => { setValue(Math.max(0, Math.min(20, Math.trunc(event.target.valueAsNumber) || 0))); setResult(null) }} />
         <button className='quiet-button' type='button' onClick={() => void roll()}><Dices size={15} aria-hidden='true' />{t('Roll the poison check', language)}</button>
      </div>
      <small>{t('Level {level}: three checks on {target}, FW {level}.', language).replaceAll('{level}', String(level)).replace('{target}', String(10 + level - value))}</small>
      {result && <p role='status' className={result.success ? 'field-error' : 'probe-asp-spent'}>
         {result.rolls.join(' / ')}: <strong>{t(result.success ? 'Full effect' : 'Weaker effect', language)}</strong>
         {(result.success ? full : weak) ? ` – ${result.success ? full : weak}` : ''}</p>}
   </fieldset>
}
