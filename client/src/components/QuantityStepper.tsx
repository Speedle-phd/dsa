import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'

// A number with −/+ and optional quick choices (user feedback, Dec 2026). While typing the field may be empty or out of
// range ("2" on the way to "20"); valid numbers apply at once, the rest is corrected when leaving the field or on Enter.
export function QuantityStepper({ value, min = 1, max = 100, label, onChange, presets }: {
   value: number; min?: number; max?: number; label: string; onChange: (value: number) => void
   // Quick choices shown as chips below, e.g. [1, 5, 10, 20] for arrows
   presets?: number[]
}) {
   // 0 is a valid value (market rate); only an empty or invalid input falls back to the value nearest 0.
   const clamp = (next: number) => Math.max(min, Math.min(max, Number.isFinite(next) ? Math.trunc(next) : 0))
   const [draft, setDraft] = useState<string | null>(null)
   const type = (text: string) => {
      const cleaned = text.replace(min < 0 ? /(?!^-)[^0-9]/g : /[^0-9]/g, '')
      setDraft(cleaned)
      const next = Number(cleaned)
      if (cleaned !== '' && cleaned !== '-' && next >= min && next <= max) onChange(next)
   }
   const commit = () => {
      if (draft === null) return
      onChange(clamp(draft === '' || draft === '-' ? 0 : Number(draft)))
      setDraft(null)
   }
   const step = (delta: number) => { setDraft(null); onChange(clamp(value + delta)) }
   const stepper = <div className='dice-count-control service-stepper'>
      <button className='icon-button' type='button' aria-label={`${label} −1`} disabled={value <= min} onClick={() => step(-1)}><Minus size={16} /></button>
      <input type='text' inputMode={min < 0 ? 'text' : 'numeric'} value={draft ?? String(value)} aria-label={label}
         onFocus={(event) => event.target.select()} onChange={(event) => type(event.target.value)} onBlur={commit}
         onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'ArrowUp') { event.preventDefault(); step(1) } if (event.key === 'ArrowDown') { event.preventDefault(); step(-1) } }} />
      <button className='icon-button' type='button' aria-label={`${label} +1`} disabled={value >= max} onClick={() => step(1)}><Plus size={16} /></button>
   </div>
   if (!presets?.length) return stepper
   return <div className='quantity-field'>
      {stepper}
      <div className='quantity-presets' role='group' aria-label={label}>
         {presets.filter((preset) => preset >= min && preset <= max).map((preset) => <button key={preset} type='button'
            className={value === preset ? 'is-active' : ''} aria-pressed={value === preset} onClick={() => { setDraft(null); onChange(preset) }}>{preset}</button>)}
      </div>
   </div>
}
