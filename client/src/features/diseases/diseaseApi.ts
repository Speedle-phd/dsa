import { useQuery } from '@tanstack/react-query'
import { axiosInstance } from '@/axios/axios'
import type { Stats } from '@/features/heroes/statsApi'

// Diseases (RW S. 343–344, AdK S. 302–304) and Alltagsarzneien (AdK S. 291–294). Server: diseaseController.ts,
// utils/diseases, utils/herbs/everydayRemedies.ts; docs/dsa5/rules/herbs/diseases.md
export type Localized = { de: string; en: string }
export type DiseaseDice = '1W3' | '1W6' | '2W6' | '3W6' | number
export type DiseaseCourse = {
   damage: { dice: DiseaseDice | null; per?: 'day' | 'hour'; from?: number; every?: number; on?: Record<number, DiseaseDice> } | null
   days: number | null | { transform: '1W6' | '2W6' }
   conditions: Record<string, number>
   conditionsFrom?: number
   daily?: Record<string, number>
   text: Localized
}
export type DiseaseCure = { key: string; antidote: boolean; label: Localized; action: { kind: string } }
export type DiseaseInfo = {
   key: string; name: string; book: 'RW' | 'AdK'; page: number; group: 'core' | 'adk' | 'addiction'; level: number
   resistance: 'ZK' | 'SK' | 'lower'; incubationDays: number; magical?: boolean; onceInLife?: boolean; courseText: Localized
   full: DiseaseCourse; weak: DiseaseCourse; causes: Array<{ text: Localized; from?: number; to?: number }>; cures: DiseaseCure[]
}
export type RemedyRoute = 'touch' | 'inhale' | 'eat'
export type RiskRow = { from: number; to: number; text: Localized; disease?: string }
export type RiskTable = { route: RemedyRoute; page: number; first: RiskRow[]; second: RiskRow[] }
export type BaseRecipe = { key: string; name: string; route: RemedyRoute; page: number; recipe: Localized; effects: Localized[] }
export type DiseaseReference = { diseases: DiseaseInfo[]; baseRecipes: BaseRecipe[]; riskTables: RiskTable[] }

export type DiseaseRecord = {
   _id: string; disease: string; course: 'full' | 'weak' | null; source: 'player' | 'gm' | 'cause'
   infectedDay: number | null; outbreakDay: number | null; brokeOut: boolean; transformed: boolean
   day: number; length: number | null; pausedDays: number; lessDamage: number
   dayDice: Array<{ day: number; dice: DiseaseDice }>; appliedConditions: Record<string, number>; rechecks: number; endDay: number | null
   openDays: number | null; nextDice: DiseaseDice | null; nextPaused: boolean; outbreakDue: boolean; recheckAllowed: boolean
}
export type DiseaseEnded = { transformed: boolean; onceInLife: boolean }
export type DiseaseOutcome = {
   infected?: boolean; roll?: number; course?: 'full' | 'weak' | null
   check?: { success: boolean; target: number; resistance: number } | null
   damage?: number; day?: number; paused?: boolean; ended?: DiseaseEnded
}
type DiseaseResponse = { stats: Stats; diseases: DiseaseRecord[]; outcome: DiseaseOutcome }

export type InfectInput =
   | { mode: 'check'; disease: string; rolls: number[] }
   | { mode: 'course'; disease: string; course: 'full' | 'weak' }
   | { mode: 'pending'; disease: string }
   | { mode: 'cause'; disease: string; cause: number; roll: number }
export type DiseaseActionInput =
   | { action: 'check'; rolls: number[] }
   | { action: 'course'; course: 'full' | 'weak' }
   | { action: 'outbreak' }
   | { action: 'day'; rolls: number[] }
   | { action: 'hour'; rolls: number[] }
   | { action: 'treat'; cure: string; rolls?: number[] }

export const diseaseReferenceKey = ['disease-reference']
export async function getDiseaseReference() {
   return (await axiosInstance.get<DiseaseReference>('/api/stats/disease-reference')).data
}
export function useDiseaseReference() {
   return useQuery({ queryKey: diseaseReferenceKey, queryFn: getDiseaseReference, staleTime: Infinity, gcTime: Infinity })
}

// One query per hero, keyed by charId like ['stats', charId] (the realtime "hero" notice refetches both)
export const diseasesKey = (charId: string | undefined) => ['diseases', charId]
export function useDiseases(stats: Pick<Stats, '_id' | 'charId'> | undefined) {
   return useQuery({
      queryKey: diseasesKey(stats?.charId),
      queryFn: async () => (await axiosInstance.get<{ diseases: DiseaseRecord[] }>(`/api/stats/diseases/${stats?._id}`)).data.diseases,
      enabled: Boolean(stats?._id),
   })
}

export async function infectDisease(statsId: string, input: InfectInput) {
   return (await axiosInstance.post<DiseaseResponse>(`/api/stats/diseases/${statsId}`, input)).data
}
export async function diseaseAction(statsId: string, diseaseId: string, input: DiseaseActionInput) {
   return (await axiosInstance.post<DiseaseResponse>(`/api/stats/diseases/${statsId}/${diseaseId}`, input)).data
}
export async function removeDisease(statsId: string, diseaseId: string) {
   return (await axiosInstance.delete<DiseaseResponse>(`/api/stats/diseases/${statsId}/${diseaseId}`)).data
}
