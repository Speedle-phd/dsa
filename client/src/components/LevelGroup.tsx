import { useId } from 'react'

const numerals = ['0', 'I', 'II', 'III', 'IV']

// Four bars like a signal display: as many filled as the level (Zustände I–IV, S. 29)
function LevelBars({ level }: { level: number }) {
   return <svg className='level-bars' viewBox='0 0 20 14' width='20' height='14' aria-hidden='true' focusable='false'>
      {[0, 1, 2, 3].map((bar) => <rect key={bar} x={bar * 5 + 0.5} y={10 - bar * 3} width='4' height={4 + bar * 3} rx='1'
         className={bar < level ? 'is-filled' : ''} />)}
   </svg>
}

// One level choice 0–IV (user decision, Dec 2026: no dropdowns). Native radios stay in the DOM for keyboard and screen
// readers; the labels are the visible buttons. `marker` marks a level the app computed (e.g. Schmerz from LeP).
export function LevelGroup({ label, value, onChange, disabled, marker, markerLabel }: {
   label: string; value: number; onChange: (level: number) => void; disabled?: boolean; marker?: number; markerLabel?: string
}) {
   const name = useId()
   const severity = value >= 3 ? 'danger' : value >= 1 ? 'warning' : 'none'
   return <fieldset className='level-group' data-severity={severity} disabled={disabled}>
      <legend className='sr-only'>{label}</legend>
      {numerals.map((numeral, level) => <label key={level} className={`level-option${value === level ? ' is-checked' : ''}`}>
         <input type='radio' className='sr-only' name={name} value={level} checked={value === level} onChange={() => onChange(level)} />
         <LevelBars level={level} />
         <span className='level-numeral'>{numeral}</span>
         {marker === level && markerLabel && <small className='level-marker'>{markerLabel}</small>}
      </label>)}
   </fieldset>
}
