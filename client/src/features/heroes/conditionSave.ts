import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/utils/errorHandling'
import { updateCombatSettings, type CombatSettingsInput } from './combatApi'
import type { Stats } from './statsApi'

// Quick changes of Zustände, Status and the manual Schmerz change (gameplay panel; user decision, Dec 2026): shown at
// once, saved without a button, the previous value restored with an error message if saving fails.
export function useConditionSave(charId: string, statsId: string | undefined) {
   const queryClient = useQueryClient()
   const key = ['stats', charId]
   return useMutation({
      mutationFn: (values: CombatSettingsInput) => updateCombatSettings(statsId ?? '', values),
      onMutate: async (values) => {
         // Show the new value in the same frame as the click, then stop a running refetch from overwriting it
         const previous = queryClient.getQueryData<Stats>(key)
         if (previous) queryClient.setQueryData(key, optimistic(previous, values))
         await queryClient.cancelQueries({ queryKey: key })
         return { previous }
      },
      onError: (error, _values, context) => {
         if (context?.previous) queryClient.setQueryData(key, context.previous)
         toast.error(getErrorMessage(error))
      },
      onSuccess: (stats) => queryClient.setQueryData(key, stats),
   })
}

function optimistic(stats: Stats, values: CombatSettingsInput): Stats {
   const next = { ...stats }
   if (values.conditions) next.combatConditions = values.conditions
   if (values.statuses) next.statuses = values.statuses
   if (values.painModifier) {
      const pain = stats.checkModifiers.pain
      const total = Math.min(4, Math.max(0, pain.lep + pain.triggered + values.painModifier.delta))
      next.painModifier = values.painModifier
      next.checkModifiers = { ...stats.checkModifiers, pain: { ...pain, manual: values.painModifier.delta, note: values.painModifier.note, total } }
   }
   return next
}
