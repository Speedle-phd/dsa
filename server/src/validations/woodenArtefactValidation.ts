import { z } from 'zod'
import { artefactObjects, woodKeys } from '@/utils/herbs/woodCatalog'

// Wooden tradition artefacts (AdK S. 306–310): commission one, start crafting one, or record the wood of the linked one
const craftableObjects = artefactObjects.filter((object) => object.role).map((object) => object.key) as [string, ...string[]]
export const woodenArtefactSchema = z.discriminatedUnion('action', [
   z.object({ action: z.literal('commission'), object: z.enum(craftableObjects), wood: z.enum(woodKeys),
      // the price agreed with the maker; default 375 S + material (S. 308)
      price: z.number().min(0).max(100000).optional() }),
   z.object({ action: z.literal('craft'), object: z.enum(craftableObjects), wood: z.enum(woodKeys) }),
   z.object({ action: z.literal('assign'), role: z.enum(['staff', 'flying']), wood: z.enum(woodKeys).nullable() }),
])
export type WoodenArtefactInput = z.infer<typeof woodenArtefactSchema>
