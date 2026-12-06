import { axiosInstance } from '@/axios/axios'
export { getErrorMessage as getApiErrorMessage } from '@/utils/errorHandling'

export type HeroSex = 'male' | 'female' | 'other'
export type HeroStatus = 'active' | 'retired' | 'deceased'

export type FamilyTree = {
   parents?: string[]
   siblings?: string[]
   partner?: string | null
   children?: string[]
   notes?: string
}

export type Hero = {
   _id: string
   name: string
   title?: string
   sex: HeroSex
   age: number
   species: string
   placeOfOrigin?: string
   culture: string
   profession: string
   socialStatus: string
   height?: number
   weight?: number
   build?: string
   eyeColor?: string
   hairColor?: string
   appearance?: string
   background?: string
   biography?: string
   familyTree?: FamilyTree
   // Created with "GM approved": the rule points the GM waived (message templates like the creation's open points)
   creationApproval?: { approvedAt: string; points: Array<{ message: string; values?: Record<string, string | number> }> }
   // Talent and combat technique rows the owner folded away (catalog keys; user decision, Dec 2026)
   hiddenRows?: HiddenRows
   status: HeroStatus
}
export type HiddenRows = { talents: string[]; techniques: string[] }

export type HeroInput = Omit<Hero, '_id' | 'creationApproval' | 'hiddenRows'>

export async function getHeroes() {
   const response = await axiosInstance.get<{ chars: Hero[] }>('/api/chars')
   return response.data.chars
}

export async function getHero(id: string) {
   const response = await axiosInstance.get<{ char: Hero }>(`/api/chars/${id}`)
   return response.data.char
}

export async function createHero(hero: HeroInput) {
   const response = await axiosInstance.post<{ char: Hero }>('/api/chars', hero)
   return response.data.char
}

export async function updateHero(id: string, hero: HeroInput) {
   const response = await axiosInstance.put<{ char: Hero }>(
      `/api/chars/${id}`,
      hero,
   )
   return response.data.char
}

export async function updateHiddenRows(id: string, rows: HiddenRows) {
   return (await axiosInstance.put<{ char: Hero }>(`/api/chars/${id}/hidden-rows`, rows)).data.char
}

export async function deleteHero(id: string) {
   await axiosInstance.delete(`/api/chars/${id}`)
}
