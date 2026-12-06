import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/utils/errorHandling'
import { updateHiddenRows, type Hero, type HiddenRows } from './heroApi'

// How long a row takes to fold away before it leaves the list (matches .is-leaving in index.css)
const leaveMs = 220

// Rows the owner folds away on the Talents and Combat tabs (user decision, Dec 2026): saved per hero on the server,
// shown at once, the previous state restored if saving fails.
export function useHiddenRows(hero: Hero, kind: keyof HiddenRows) {
   const queryClient = useQueryClient()
   const key = ['heroes', hero._id]
   const [leaving, setLeaving] = useState<string[]>([])
   const current = hero.hiddenRows ?? { talents: [], techniques: [] }
   const mutation = useMutation({
      mutationFn: (rows: HiddenRows) => updateHiddenRows(hero._id, rows),
      onMutate: async (rows) => {
         const previous = queryClient.getQueryData<Hero>(key)
         if (previous) queryClient.setQueryData<Hero>(key, { ...previous, hiddenRows: rows })
         await queryClient.cancelQueries({ queryKey: key })
         return { previous }
      },
      onError: (error, _rows, context) => {
         if (context?.previous) queryClient.setQueryData(key, context.previous)
         toast.error(getErrorMessage(error))
      },
      onSuccess: (saved) => queryClient.setQueryData(key, saved),
   })
   const save = (list: string[]) => mutation.mutate({ ...current, [kind]: list })
   const isHidden = (rowKey: string) => current[kind].includes(rowKey)
   const toggle = (rowKey: string) => {
      if (isHidden(rowKey)) { save(current[kind].filter((entry) => entry !== rowKey)); return }
      // Fold the row away first, then save; with animations off at once
      const delay = document.documentElement.dataset.motion === 'off' ? 0 : leaveMs
      setLeaving((list) => [...list, rowKey])
      window.setTimeout(() => {
         save([...(queryClient.getQueryData<Hero>(key)?.hiddenRows?.[kind] ?? current[kind]), rowKey])
         setLeaving((list) => list.filter((entry) => entry !== rowKey))
      }, delay)
   }
   return { isHidden, isLeaving: (rowKey: string) => leaving.includes(rowKey), toggle, hiddenCount: (keys: string[]) => keys.filter(isHidden).length }
}
