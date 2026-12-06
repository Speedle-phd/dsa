import { throwColoredDice } from '@/components/diceEngine'
import type { RollLabel } from '@/components/manualRolls'
import { evaluateCombatRoll, needsConfirmation, type D20Roll, type RollRules } from './combatRoll'

// source: DSA5 Regelwerk, S. 21, 231–233 (1W20 against the value; 1 or 20 needs a Bestätigungswurf with the same modifiers)
// `label` is shown when the player rolls their own dice (the target is added), also for the Bestätigungswurf.
export async function rollD20(color: string, target: number, rules: RollRules = {}, label?: RollLabel): Promise<D20Roll> {
   const shown = { ...label, detail: label?.detail ?? `≤ ${target}` }
   const [roll] = await throwColoredDice(20, [color], shown)
   const confirmation = needsConfirmation(roll, rules) ? (await throwColoredDice(20, [color], { ...shown, confirmation: true }))[0] : undefined
   return { roll, confirmation, target, ...evaluateCombatRoll(roll, target, confirmation, rules) }
}

// source: DSA5 Regelwerk, S. 169 (Waffenbegabung: the Bestätigungswurf after a critical or a botch may be rolled again; the new one counts)
export async function rerollConfirmation(result: D20Roll, color: string, rules: RollRules = {}, label?: RollLabel): Promise<D20Roll> {
   const [confirmation] = await throwColoredDice(20, [color], { ...label, detail: label?.detail ?? `≤ ${result.target}`, confirmation: true })
   return { ...result, confirmation, confirmationRerolled: true, ...evaluateCombatRoll(result.roll, result.target, confirmation, rules) }
}
