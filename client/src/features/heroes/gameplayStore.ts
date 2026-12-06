import { useEffect } from 'react'
import { create } from 'zustand'

// The hero the gameplay panel works on (user decision, Dec 2026): the own hero page sets it, and the party page for the
// own hero there. Without a target the panel's button is hidden.
export const useGameplayTarget = create<{ charId: string | null; setCharId: (charId: string | null) => void }>()((set) => ({
   charId: null, setCharId: (charId) => set({ charId }),
}))

export function useGameplayHero(charId: string | null | undefined) {
   const setCharId = useGameplayTarget((state) => state.setCharId)
   useEffect(() => {
      if (!charId) return
      setCharId(charId)
      return () => setCharId(null)
   }, [charId, setCharId])
}
