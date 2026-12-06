import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowUpFromLine } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { getErrorMessage } from '@/utils/errorHandling'
import { equipmentDisplayName } from '@/utils/storePricing'
import { settleGroundItems, type GroundAction } from './combatApi'
import { placementLabel } from './containers'
import type { Stats } from './statsApi'
import { isOnGround } from './thrownItems'

// Items on the ground after throws (user decisions, Dec 2026; S. 246: thrown items can be picked up again).
// Inventory: pick up or mark as lost. End of a fight: pick everything up, or per item leave it or mark it lost.
export function GroundItems({ stats, mode }: { stats: Stats; mode: 'inventory' | 'fightEnd' }) {
   const language = useLanguageStore((state) => state.language)
   const queryClient = useQueryClient()
   const [left, setLeft] = useState<string[]>([])
   const [confirmLost, setConfirmLost] = useState<string | null>(null)
   const settle = useMutation({
      mutationFn: (items: GroundAction[]) => settleGroundItems(stats._id, items),
      onSuccess: (next, items) => {
         queryClient.setQueryData(['stats', stats.charId], next)
         setConfirmLost(null)
         toast.success(t(items.every((entry) => entry.action === 'lost') ? 'Removed from the inventory.' : 'Picked up.', language))
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
   // One row per kind of item and where it goes back: the last piece of a stack lands as its own entry (the server keeps
   // inventory positions stable during a fight), so identical piles are shown and settled together
   const rows: Array<{ key: string; entry: Stats['equipment'][number]; indices: number[]; amount: number }> = []
   stats.equipment.forEach((entry, index) => {
      if (!isOnGround(entry)) return
      const key = [entry.item, entry.thrownFrom, entry.condition, entry.quality, entry.wood].join('|')
      const row = rows.find((candidate) => candidate.key === key)
      if (row) { row.indices.push(index); row.amount += entry.amount }
      else rows.push({ key, entry, indices: [index], amount: entry.amount })
   })
   const shown = rows.filter((row) => !left.includes(row.key))
   if (!shown.length) return null
   const actions = (row: typeof rows[number], kind: GroundAction['action']): GroundAction[] =>
      row.indices.map((index) => ({ index, item: row.entry.item, action: kind }))
   const headingId = `ground-items-${mode}`
   return <section className='ground-items' aria-labelledby={headingId}>
      <div className='ground-items-head'>
         <h3 id={headingId}>{t(mode === 'fightEnd' ? 'Items on the ground' : 'On the ground (thrown)', language)}</h3>
         {(mode === 'fightEnd' || shown.length > 1) && <button type='button' className='quiet-button' disabled={settle.isPending}
            onClick={() => settle.mutate(shown.flatMap((row) => actions(row, 'pickUp')))}>
            <ArrowUpFromLine size={15} aria-hidden='true' />{t('Pick everything up', language)}</button>}
      </div>
      <ul className='ground-items-list'>
         {shown.map((row) => {
            const name = equipmentDisplayName(row.entry.item, language)
            return <li key={row.key}>
               <span className='ground-items-name'>
                  <strong>{row.amount > 1 && `${row.amount} × `}{name}</strong>
                  <small>{t('Back to', language)}: {placementLabel(row.entry.thrownFrom ?? 'Other', language)}</small>
               </span>
               <span className='ground-items-actions'>
                  {confirmLost === row.key ? <>
                     <span role='status'>{t('Gone for good?', language)}</span>
                     <button type='button' className='danger-button' disabled={settle.isPending}
                        onClick={() => settle.mutate(actions(row, 'lost'))}>{t('Lost', language)}</button>
                     <button type='button' className='quiet-button' onClick={() => setConfirmLost(null)}>{t('Cancel', language)}</button>
                  </> : <>
                     <button type='button' className='quiet-button' disabled={settle.isPending} aria-label={`${t('Pick up', language)}: ${name}`}
                        onClick={() => settle.mutate(actions(row, 'pickUp'))}>{t('Pick up', language)}</button>
                     {mode === 'fightEnd' && <button type='button' className='quiet-button' aria-label={`${t('Leave it', language)}: ${name}`}
                        onClick={() => setLeft((current) => [...current, row.key])}>{t('Leave it', language)}</button>}
                     <button type='button' className='quiet-button' aria-label={`${t('Lost', language)}: ${name}`}
                        onClick={() => setConfirmLost(row.key)}>{t('Lost', language)}</button>
                  </>}
               </span>
            </li>
         })}
      </ul>
      {mode === 'fightEnd' && <p className='fight-note'>{t('Items you leave stay on the ground; pick them up later in the inventory.', language)}</p>}
   </section>
}
