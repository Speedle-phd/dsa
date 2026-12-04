import { z } from 'zod'

const objectId = z.string().regex(/^[0-9a-f]{24}$/i)
const d6 = z.array(z.number().int().min(1).max(6)).max(24)

// Creating an Alrauniger Homunculus (AdK S. 244–245): the player rolls the blood and power dice and the Alchimie check
export const createHomunculusSchema = z.object({
   name: z.string().trim().min(1).max(100),
   level: z.number().int().min(1).max(6),
   ownCasterBlood: z.boolean(),
   bloodRolls: d6,
   powerRolls: d6,
   success: z.boolean(),
   quality: z.number().int().min(0).max(6),
   botch: z.boolean().default(false),
})

// A blood bath (6 LeP of the creator, 1W6 LeP for the homunculus) and the weekly decay (1W3 LeP per full week, S. 245–246)
export const homunculusBathSchema = z.object({ companionId: objectId, roll: z.number().int().min(1).max(6) })
export const homunculusDecaySchema = z.object({ companionId: objectId, rolls: z.array(z.number().int().min(1).max(3)).min(1).max(52) })
