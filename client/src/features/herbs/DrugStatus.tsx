import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Hourglass, Pill } from 'lucide-react'
import { formatAventurianDate } from '@/features/books/aventurianCalendar'
import { updateCombatSettings } from '@/features/heroes/combatApi'
import type { Stats } from '@/features/heroes/statsApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { toast } from 'sonner'
import { inWithdrawal } from './drugApi'
import type { Recipe } from './herbApi'

const roman = ['', 'I', 'II', 'III', 'IV']

// Rausch und Sucht (AdK S. 301–302): the hero's Berauscht level (−1 per 2 hours; a new in-game day ends it) and the
// drugs taken: doses, addiction, the next dose an addict needs and withdrawal when it is late (a reminder; user decision)
export function DrugStatus({ stats, recipes, today }: { stats: Stats; recipes: Recipe[]; today: number | null }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const intoxication = stats.combatConditions.Berauscht ?? 0
   const records = stats.addictions ?? []
   const sober = useMutation({
      mutationFn: () => updateCombatSettings(stats._id, { conditions: { ...stats.combatConditions, Berauscht: Math.max(0, intoxication - 1) } }),
      onSuccess: (next) => queryClient.setQueryData(['stats', stats.charId], next),
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   if (!intoxication && !records.length) return null
   return <section className='overview-section drug-status'>
      <header className='section-heading'><Pill size={19} aria-hidden='true' /><div><p className='eyebrow'>Archiv der Kräuter · AdK S. 301–302</p><h2>{t('Intoxication and addiction', language)}</h2></div></header>
      {intoxication > 0 && <div className='drug-intoxication'>
         <p><strong>{t('Berauscht', language)} {roman[intoxication] ?? intoxication}</strong> · {t('Zechen −{n}. Wears off by one level every 2 hours; a new in-game day ends it.', language).replace('{n}', String(Math.min(3, intoxication)))}</p>
         <button className='quiet-button' type='button' disabled={sober.isPending} onClick={() => sober.mutate()}>
            <Hourglass size={15} aria-hidden='true' />{t('2 hours passed (−1)', language)}</button>
      </div>}
      {records.length > 0 && <ul className='drug-records'>{records.map((record) => {
         const recipe = recipes.find((entry) => entry.key === record.drug)
         const level = typeof recipe?.poison?.level === 'number' ? recipe.poison.level : null
         const withdrawal = inWithdrawal(record, today)
         return <li key={record.drug} className={withdrawal ? 'is-withdrawal' : record.addicted ? 'is-addicted' : undefined}>
            <span><strong lang='de'>{record.drug}</strong>
               <small>{t('{count} doses recorded', language).replace('{count}', String(record.doses.length))}
                  {record.addicted && record.nextDoseBy !== null && ` · ${t('next dose by', language)} ${formatAventurianDate(record.nextDoseBy, language)}`}</small>
               {withdrawal && <small className='field-error'>{(level === null
                  ? t('Withdrawal: all attributes −2 for 1W6 + level days, then −1 for level days (S. 302).', language)
                  : t('Withdrawal: all attributes −2 for 1W6+{level} days, then −1 for {level} days (S. 302).', language).replaceAll('{level}', String(level)))}</small>}
            </span>
            <span className={record.addicted ? 'drug-badge is-addicted' : 'drug-badge'}>{t(record.addicted ? 'Addicted' : 'Not addicted', language)}</span>
         </li>
      })}</ul>}
   </section>
}
