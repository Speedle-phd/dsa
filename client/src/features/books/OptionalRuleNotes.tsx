import { Check, Minus } from 'lucide-react'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { useBookContext } from './bookApi'
import { bookRuleInfo, type BookRuleKey } from './bookRules'

// Where a dialog used to have its own optional-rule toggle: the rule's state, read-only (user decision, Nov 2026: the GM
// decides per party, a solo hero in its settings)
export function OptionalRuleNotes({ statsId, rules }: { statsId: string; rules: BookRuleKey[] }) {
   const language = useLanguageStore((state) => state.language)
   const context = useBookContext(statsId).data
   if (!context) return null
   const where = context.party ? t('Set by the GM of {party}.', language).replace('{party}', context.party.name) : t('Change it in the settings under “Game world”.', language)
   return <p className='optional-rule-notes'>
      <span>{t('Optional rules', language)}:</span>
      {rules.map((key) => {
         const on = context.rules[key]
         const info = bookRuleInfo[key]
         return <span key={key} className={on ? 'optional-rule-chip is-on' : 'optional-rule-chip'}>
            {on ? <Check size={13} aria-hidden='true' /> : <Minus size={13} aria-hidden='true' />}
            <span lang='de'>{info.label}</span> <small>{info.page ? `${t('S.', language)} ${info.page}` : ''} · {t(on ? 'on' : 'off', language)}</small>
         </span>
      })}
      <small>{where}</small>
   </p>
}
