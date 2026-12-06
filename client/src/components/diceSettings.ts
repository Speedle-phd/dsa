import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Per-browser preference. '3d' throws animated dice; 'instant' rolls without the animation (user feedback, Nov 2026: 3D rolls
// felt slow); 'manual' asks for the results of the player's own dice (user decision, Dec 2026). "Reduce motion" rules out 3D only.
export type DiceMode = '3d' | 'instant' | 'manual'

// Version 0 stored `{ quick: boolean }`; quick rolls become 'instant'.
export function migrateDiceSettings(persisted: unknown, version: number): { mode: DiceMode } {
   const state = (persisted ?? {}) as { quick?: boolean; mode?: DiceMode }
   if (version === 0) return { mode: state.quick ? 'instant' : '3d' }
   return { mode: state.mode ?? '3d' }
}

export const useDiceSettings = create<{ mode: DiceMode; setMode: (mode: DiceMode) => void }>()(
   persist((set) => ({ mode: '3d', setMode: (mode) => set({ mode }) }), { name: 'dsa5.dice', version: 1, migrate: migrateDiceSettings }),
)

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The mode that applies now: with "reduce motion" the 3D dice roll instantly.
export function diceMode(): DiceMode {
   const { mode } = useDiceSettings.getState()
   return mode === '3d' && prefersReducedMotion() ? 'instant' : mode
}

// No 3D animation (instant or manual)
export const quickRolls = () => diceMode() !== '3d'
