import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Per-browser preference (user request, Dec 2026): interface animations can be switched off in the settings.
// Off sets `data-motion='off'` on <html>, which stops every CSS transition and animation (index.css). The system
// setting "reduce motion" is honoured separately: animations then keep their fades but drop their movement.
export const useMotionSettings = create<{ animations: boolean; setAnimations: (animations: boolean) => void }>()(
   persist((set) => ({ animations: true, setAnimations: (animations) => set({ animations }) }), { name: 'dsa5.motion' }),
)

export function useAppliedMotion() {
   const animations = useMotionSettings((state) => state.animations)
   useEffect(() => {
      if (animations) delete document.documentElement.dataset.motion
      else document.documentElement.dataset.motion = 'off'
   }, [animations])
}
