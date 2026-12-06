import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import { t } from '@/locales/translation'

// Eye on each row: hides it (or shows it again while hidden rows are displayed). The two icons cross-fade.
export function RowVisibilityButton({ hidden, label, onToggle, language }: {
   hidden: boolean; label: string; onToggle: () => void; language: 'de' | 'en'
}) {
   const action = t(hidden ? 'Show row' : 'Hide row', language)
   return <button type='button' className={`row-visibility-button${hidden ? ' is-hidden' : ''}`} aria-label={`${action}: ${label}`}
      title={action} aria-pressed={hidden} onClick={onToggle}>
      <Eye size={16} className='row-visibility-open' aria-hidden='true' />
      <EyeOff size={16} className='row-visibility-closed' aria-hidden='true' />
   </button>
}

// Hint under a group: "3 hidden · Show" / "Hide again"; absent when nothing is hidden
export function HiddenRowsHint({ count, open, onToggle, language }: { count: number; open: boolean; onToggle: () => void; language: 'de' | 'en' }) {
   if (!count) return null
   return <button type='button' className='hidden-rows-hint' aria-expanded={open} onClick={onToggle}>
      <EyeOff size={15} aria-hidden='true' />
      <span key={count} className='hidden-rows-count'>{t('{count} hidden', language).replace('{count}', String(count))}</span>
      <span className='hidden-rows-action'>· {t(open ? 'Hide again' : 'Show', language)}</span>
      <ChevronDown size={15} className='hidden-rows-chevron' aria-hidden='true' />
   </button>
}
