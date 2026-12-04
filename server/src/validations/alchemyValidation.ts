import { z } from 'zod'

// source: DSA5 Regelwerk, S. 270–272 (recipe, ingredient level 1–6, 0/4/8 AsP, result of the Alchimie check)
export const brewElixirSchema = z.object({
   elixir: z.string().trim().min(1).max(80),
   level: z.number().int().min(1).max(6),
   asp: z.union([z.literal(0), z.literal(4), z.literal(8)]),
   success: z.boolean(),
   quality: z.number().int().min(0).max(6),
   placement: z.string().trim().min(1).max(200),
   // Alchimistische Äquivalenzlehre (AdK S. 297): points of extra difficulty, 10 % saved each
   substitution: z.number().int().min(0).max(5).default(0),
   // Owned typical ingredients used up; their store value is taken off the level cost (user decision, Nov 2026)
   ingredientItems: z.array(z.object({ index: z.number().int().min(0), item: z.string().trim().min(1).max(160), amount: z.number().int().min(1).max(99) })).max(12).default([]),
})

// Free brewing (REMINDER #3): the party GM, or the player of a hero without a party, waives the ingredient cost
export const freeBrewingSchema = z.object({ freeBrewing: z.boolean() }).strict()
