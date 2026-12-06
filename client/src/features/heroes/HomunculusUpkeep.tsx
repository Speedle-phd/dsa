import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Droplet, Hourglass } from 'lucide-react'
import { toast } from 'sonner'
import { throwColoredDice } from '@/components/diceEngine'
import { formatAventurianDate } from '@/features/books/aventurianCalendar'
import { useBookContext } from '@/features/books/bookApi'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { companionsKey, homunculusBath, homunculusDecay, weeksWithoutBath, type Companion } from './companionApi'
import type { Stats } from './statsApi'

const bloodColor = '#9b2c2c'

// Upkeep of an Alrauniger Homunculus (AdK S. 245–246): it regenerates only in its creator's blood (6 LeP of the creator,
// 1W6 LeP for it in 6 hours) and loses 1W3 LeP per full week without a bath (a reminder from the calendar; user decision).
export function HomunculusUpkeep({ stats, companion }: { stats: Stats; companion: Companion & { homunculus: NonNullable<Companion['homunculus']> } }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const today = useBookContext(stats._id).data?.calendarDay ?? null
   const weeks = weeksWithoutBath(companion.homunculus.lastBathDay, today)
   const bath = useMutation({
      mutationFn: async () => homunculusBath(stats._id, companion.id, (await throwColoredDice(6, [bloodColor], { title: `${companion.name} · ${t('Blood and decay', language)}`, detail: `1W6 ${t('LeP', language)}` }))[0]),
      onSuccess: (result) => {
         queryClient.setQueryData(['stats', stats.charId], result.stats)
         queryClient.setQueryData(companionsKey(stats._id), result.companions)
         toast.success(t('Blood bath: the creator loses 6 LeP; the homunculus regenerates.', language))
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   const decay = useMutation({
      mutationFn: async (count: number) => homunculusDecay(stats._id, companion.id, await throwColoredDice(3, Array.from({ length: count }, () => bloodColor),
         { title: `${companion.name} · ${t('Blood and decay', language)}`, detail: `−${count}W3 ${t('LeP', language)}` })),
      onSuccess: (result) => {
         queryClient.setQueryData(companionsKey(stats._id), result.companions)
         toast.warning(t('Decay: the homunculus loses {n} LeP.', language).replace('{n}', String(result.loss)))
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   const busy = bath.isPending || decay.isPending
   return <section className='companion-block homunculus-upkeep'>
      <h4>{t('Blood and decay', language)} <small>AdK {t('S.', language)} 245–246</small></h4>
      <p className='combat-note'>{companion.homunculus.lastBathDay === null
         ? t('No blood bath recorded yet.', language)
         : t('Last blood bath: {date}.', language).replace('{date}', formatAventurianDate(companion.homunculus.lastBathDay, language))}
         {' '}{t('It regenerates only in its creator’s blood and needs a bath every week.', language)}
         {' '}{t('A bath costs the creator 6 LeP and gives it 1W6 LeP.', language)}</p>
      {weeks !== null && weeks > 0 && <p className='field-error'>{t('{n} full weeks without a blood bath: it loses 1W3 LeP per week.', language).replace('{n}', String(weeks))}</p>}
      {today === null && <p className='combat-note'>{t('No in-game date is set: the weekly decay cannot be tracked.', language)}</p>}
      <div className='disease-actions'>
         <button className='quiet-button' type='button' disabled={busy} onClick={() => bath.mutate()}
            aria-label={`${t('Blood bath (creator −6 LeP, +1W6 LeP)', language)}: ${companion.name}`}>
            <Droplet size={15} aria-hidden='true' />{t('Blood bath', language)}</button>
         {weeks !== null && weeks > 0 && <button className='quiet-button' type='button' disabled={busy} onClick={() => decay.mutate(weeks)}>
            <Hourglass size={15} aria-hidden='true' />{t('Roll the decay ({n} × 1W3)', language).replace('{n}', String(weeks))}</button>}
      </div>
   </section>
}
