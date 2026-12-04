import { z } from 'zod'
import { diseases } from '@/utils/diseases/diseaseCatalog'

const diseaseKey = z.enum(diseases.map((disease) => disease.key) as [string, ...string[]])
const checkRolls = z.array(z.number().int().min(1).max(20)).length(3)
const damageRolls = z.array(z.number().int().min(1).max(6)).max(3)

// Infecting a hero (RW S. 343): the player rolls the disease check, a course is chosen (the GM decides), the check is
// left to the player (GM infection), or a W20 cause chance is rolled first
export const infectSchema = z.discriminatedUnion('mode', [
   z.object({ mode: z.literal('check'), disease: diseaseKey, rolls: checkRolls }),
   z.object({ mode: z.literal('course'), disease: diseaseKey, course: z.enum(['full', 'weak']) }),
   z.object({ mode: z.literal('pending'), disease: diseaseKey }),
   z.object({ mode: z.literal('cause'), disease: diseaseKey, cause: z.number().int().min(0).max(5), roll: z.number().int().min(1).max(20) }),
])

export const diseaseActionSchema = z.discriminatedUnion('action', [
   z.object({ action: z.literal('check'), rolls: checkRolls }),
   z.object({ action: z.literal('course'), course: z.enum(['full', 'weak']) }),
   z.object({ action: z.literal('outbreak') }),
   z.object({ action: z.literal('day'), rolls: damageRolls.default([]) }),
   z.object({ action: z.literal('hour'), rolls: damageRolls.default([]) }),
   z.object({ action: z.literal('treat'), cure: z.string().trim().min(1).max(40), rolls: checkRolls.optional() }),
])
