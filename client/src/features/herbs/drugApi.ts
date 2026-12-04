import { axiosInstance } from '@/axios/axios'
import type { ActiveEffect } from '@/features/heroes/activeEffectsApi'
import type { Stats } from '@/features/heroes/statsApi'

// Drugs of Archiv der Kräuter (AdK S. 301–302; server: drugController.ts)
export type DrugOutcome = {
   effect: 'full' | 'weak' | 'overdose'
   check: { success: boolean; target: number; resistance: number } | null
   level: number
   addicted: boolean
   addictionCheck: { kind: 'roll'; from: number; to: number } | { kind: 'selfControl'; modifier: number } | null
   // a special addiction that became a disease (Ilaris-, Mibelsucht, AdK S. 302): its key
   disease?: string | null
}
export type TakeDrugInput = { index: number; item: string; mode: 'checks' | 'full'; zechen?: { success: boolean; quality: number }; poisonRolls?: number[] }

export async function takeDrug(statsId: string, input: TakeDrugInput) {
   return (await axiosInstance.post<{ stats: Stats; effects: ActiveEffect[]; outcome: DrugOutcome }>(`/api/stats/take-drug/${statsId}`, input)).data
}
export async function rollAddictionCheck(statsId: string, input: { drug: string; roll?: number; selfControl?: boolean }) {
   return (await axiosInstance.post<{ stats: Stats; addicted: boolean; disease: string | null }>(`/api/stats/addiction-check/${statsId}`, input)).data
}

// Mirrors server/src/utils/herbs/drugs.ts inWithdrawal: an addict whose next dose is late (S. 302)
export const inWithdrawal = (record: Stats['addictions'][number], today: number | null) =>
   record.addicted && today !== null && record.nextDoseBy !== null && today > record.nextDoseBy

// "Name (QS n)" → the recipe name
export const drugName = (item: string) => item.replace(/ \(QS [1-6]\)$/, '')
