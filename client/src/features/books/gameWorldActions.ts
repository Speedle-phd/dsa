import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { partyKey, type Party } from '@/features/parties/partyApi'
import { getErrorMessage } from '@/utils/errorHandling'
import { bookContextKey, updateBookSettings, updatePartyCalendar, updatePartyLocation, updatePartyRules, type CalendarAction, type HeroLocation } from './bookApi'
import type { BookRules } from './bookRules'

// Changing the game world (date, location, optional rules): the party's by its GM, a solo hero's by its player.
// A new date can end Berauscht and break diseases out (server), so heroes and diseases are refetched.
export type GameWorldChange = { rules?: Partial<BookRules>; calendar?: CalendarAction; location?: Partial<HeroLocation> }

export function useHeroGameWorld(statsId: string) {
   const queryClient = useQueryClient()
   return useMutation({
      mutationFn: (change: GameWorldChange) => updateBookSettings(statsId, change),
      onSuccess: (next) => {
         queryClient.setQueryData(bookContextKey(statsId), next)
         void queryClient.invalidateQueries({ queryKey: ['diseases'] })
         void queryClient.invalidateQueries({ queryKey: ['stats'] })
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
}

export function usePartyGameWorld(party: Pick<Party, '_id'>) {
   const queryClient = useQueryClient()
   return useMutation({
      mutationFn: async (change: GameWorldChange) => {
         let next: Party | null = null
         if (change.rules) next = await updatePartyRules(party._id, change.rules)
         if (change.calendar) next = await updatePartyCalendar(party._id, change.calendar)
         if (change.location) next = await updatePartyLocation(party._id, change.location)
         return next
      },
      onSuccess: (next) => {
         if (next) queryClient.setQueryData(partyKey(party._id), next)
         void queryClient.invalidateQueries({ queryKey: ['book-context'] })
         void queryClient.invalidateQueries({ queryKey: ['diseases'] })
      },
      onError: (error) => toast.error(getErrorMessage(error)),
   })
}
