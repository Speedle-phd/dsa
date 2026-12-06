import { create } from 'zustand'

// What a roll is for, shown in the manual-roll prompt (already translated by the caller).
// `dice` names each die (e.g. the probe's attributes), `confirmation` marks the Bestätigungswurf after a 1 or 20 (S. 21).
export type RollLabel = { title?: string; detail?: string; dice?: readonly string[]; confirmation?: boolean }

export type ManualRoll = { id: number; sides: number; colors: readonly string[]; label?: RollLabel; resolve: (values: number[] | null) => void }

// Rolls waiting for the player's own dice, answered one at a time. `answered` counts the answered rolls of the current
// run of prompts ("2 of 3") and starts over when the queue is empty.
export const useManualRolls = create<{ queue: ManualRoll[]; answered: number }>(() => ({ queue: [], answered: 0 }))

let nextId = 1

// Resolves with the entered values, or null when the player lets the app roll.
export function requestManualRoll(sides: number, colors: readonly string[], label?: RollLabel) {
   return new Promise<number[] | null>((resolve) => {
      const roll = { id: nextId++, sides, colors, label, resolve }
      useManualRolls.setState((state) => ({ queue: [...state.queue, roll] }))
   })
}

export function answerManualRoll(id: number, values: number[] | null) {
   const roll = useManualRolls.getState().queue.find((entry) => entry.id === id)
   if (!roll) return
   useManualRolls.setState((state) => {
      const queue = state.queue.filter((entry) => entry.id !== id)
      return { queue, answered: queue.length ? state.answered + 1 : 0 }
   })
   roll.resolve(values)
}

// A typed die result: a whole number from 1 to the die's sides, otherwise null.
export function parseDieValue(text: string, sides: number) {
   const trimmed = text.trim()
   if (!/^\d+$/.test(trimmed)) return null
   const value = Number(trimmed)
   return value >= 1 && value <= sides ? value : null
}
