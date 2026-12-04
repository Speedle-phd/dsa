import { BadRequestError } from '@/utils/appError'
import { herbByName } from '@/utils/herbs/herbCatalog'
import { alchemicalRecipes } from '@/utils/herbs/recipeCatalog'

// source: DSA5 Regelwerk, S. 270 (three laboratory levels, also sold as Werkzeugsammlungen, S. 369)
export const laboratories = ['Archaisches Labor', 'Hexenküche', 'Alchemistenlabor'] as const
export type Laboratory = typeof laboratories[number]

// source: DSA5 Regelwerk, S. 272–274 (lab, Brauschwierigkeit, ingredient cost per level, typical ingredients). Mirrors the
// store's Alchimica data. App choice: "Heilkräuter wie Einbeeren oder Wirselkraut" and "Storchen- oder Ibiseier" are split
// into single entries so owned items can be matched.
export const elixirRecipes: Record<string, { laboratory: Laboratory; difficulty: number; costPerLevel: number; ingredients: string[] }> = {
   Antidot: { laboratory: 'Hexenküche', difficulty: -1, costPerLevel: 40, ingredients: ['Alicorn', 'Belmartblätter', 'geharzter Wein', 'Giftzahn einer Sandviper',
      'Menchalsaft', 'Schwarzer Lotus', 'Storcheneier', 'Ibiseier', 'Tulmadron', 'Turmalin', 'Zinnober'] },
   Heiltrank: { laboratory: 'Archaisches Labor', difficulty: 0, costPerLevel: 40, ingredients: ['Achat', 'Eidechsenschwänze', 'Goldstaub', 'Hämatit',
      'Einbeeren', 'Wirselkraut', 'Malachit', 'Morgentau', 'Storcheneier', 'Ibiseier'] },
   Liebestrunk: { laboratory: 'Hexenküche', difficulty: -1, costPerLevel: 55, ingredients: ['Alraunen', 'Amethyst', 'Biberklötze', 'Erdbeeren', 'Granat',
      'Hahnenkämme', 'Kekeyatonba', 'Ilmenblatt', 'Pollen des Schleichenden Todes', 'Premer Feuer', 'Rosenöl', 'Rosenquarz', 'Samthauch', 'Tabaschir', 'Walpenisknochen'] },
   Unsichtbarkeitselixier: { laboratory: 'Hexenküche', difficulty: -2, costPerLevel: 55, ingredients: ['Alraunen', 'Blut eines Unsichtbaren', 'Chamäleonschuppen',
      'Coelestin', 'Diamant', 'Geisterflug', 'Kristallglas', 'Meteoreisen', 'rauchendes Braunöl', 'Späne eines misslungenen Magierstabes', 'Spinnennetze',
      'Wasser aus Nebeltau', 'Wermut'] },
   Verwandlungselixier: { laboratory: 'Hexenküche', difficulty: -2, costPerLevel: 55, ingredients: ['Achat', 'Alkohol', 'Blüten des Morgendornstrauches',
      'Ei oder Embryo des jeweiligen Tieres', 'Herzblut von Werkreaturen', 'Kairanrohr', 'Lapislazuli', 'Mäusemilch', 'Neunaugenblut', 'Quecksilber', 'Smaragd'] },
   Waffenbalsam: { laboratory: 'Alchemistenlabor', difficulty: -2, costPerLevel: 65, ingredients: ['Asche von Greifenfedern', 'Bärenfett', 'Brabaker Vitriol',
      'Horuschenkerne', 'Silberstaub', 'Smaragd', 'Schuppen eines Höhlendrachen', 'Topas', 'Wasser aus einem fließenden Gewässer'] },
   Willenstrunk: { laboratory: 'Alchemistenlabor', difficulty: -2, costPerLevel: 55, ingredients: ['Amethyst', 'Bosparanienholz', 'Diamant', 'Kokosnuss',
      'Feuerschlick', 'Granit', 'Greifenfedern', 'Haare aus einem Zwergenbart', 'Magnetit', 'Quecksilber', 'Thonnys', 'Unauer Salzlake'] },
   Zaubertrank: { laboratory: 'Alchemistenlabor', difficulty: -2, costPerLevel: 55, ingredients: ['Alicorn', 'Alraunen', 'Diamantstaub', 'Blut magischer Wesen',
      'Drachentränen', 'Kairanrohr', 'Karfunkel', 'Meteoreisen', 'Mindoriumpulver', 'Orichalcum', 'Schnee vom 1. Hesinde', 'Thonnys', 'Topas'] },
}

type BrewRecipe = { laboratory: Laboratory; difficulty: number; costPerLevel: number; ingredients: string[] }

// An AdK recipe's "Typische Ingredienzien" text as single entries ("Alkohol, Lulanie, Wasser"; "… oder …", "… mit …")
export const splitIngredients = (text: string | null | undefined) =>
   (text ?? '').split(/,|;| oder | und | mit /).map((part) => part.trim()).filter(Boolean)

// Is an inventory item one of the typical ingredients? A word of the entry starts with the item name ("Alraune" →
// "Alraunen", "Belmart" → "Belmartblätter", "Morgendorn" → "Blüten des Morgendornstrauches"); names under 4 letters never match.
export function isTypicalIngredient(ingredients: readonly string[], item: string) {
   const name = item.trim().toLocaleLowerCase('de')
   if (name.length < 4) return false
   return ingredients.some((entry) => {
      const text = entry.toLocaleLowerCase('de')
      return text.startsWith(name) || text.split(/\s+/).some((word) => word.startsWith(name))
   })
}

// The core elixirs, plus with Archiv der Kräuter switched on its alchemical recipes (AdK S. 158–178, brewed the same way)
export function brewRecipe(elixir: string, adk: boolean): BrewRecipe | null {
   const core = elixirRecipes[elixir]
   if (core) return core
   if (!adk) return null
   const recipe = alchemicalRecipes.find((entry) => entry.key === elixir)
   return recipe?.laboratory && typeof recipe.difficulty === 'number' && recipe.costPerLevel
      ? { laboratory: recipe.laboratory, difficulty: recipe.difficulty, costPerLevel: recipe.costPerLevel, ingredients: splitIngredients(recipe.ingredients) } : null
}

export function bestLaboratory(items: readonly string[]): Laboratory | null {
   return [...laboratories].reverse().find((lab) => items.includes(lab)) ?? null
}

// source: DSA5 Regelwerk, S. 271 (one level too low −3, two levels too low impossible, higher +1 / +2)
export function laboratoryModifier(owned: Laboratory | null, needed: Laboratory) {
   if (!owned) return null
   const difference = laboratories.indexOf(owned) - laboratories.indexOf(needed)
   return difference <= -2 ? null : difference === -1 ? -3 : difference
}

// The value of one application of an owned ingredient: its book price (AdK plant pages / RW S. 345–346: raw / processed
// per application), raw for a raw plant, processed otherwise. null = no price in the books (minerals, untraded plants).
export function ingredientValue(item: string, form?: 'raw' | 'preserved' | 'product' | null) {
   const herb = herbByName(item)
   if (!herb) return null
   const { raw, processed } = herb.price
   return form === 'raw' ? raw ?? processed : processed ?? raw
}

// substitution: points of extra difficulty taken with the Alchimistische Äquivalenzlehre (AdK S. 297), each saving 10 % of the cost.
// ownedValue: the store value of the owned typical ingredients used up (user decision, Nov 2026: they pay their value
// toward the level cost; the books have no exchange rate). App choice: the Äquivalenzlehre saving applies to the level cost
// first, then the owned value is taken off; the rest is never below 0 (no refund).
export type BrewInput = { elixir: string; level: number; asp: number; laboratory: Laboratory | null; adk?: boolean; substitution?: number; ownedValue?: number }
export type BrewPlan = { modifier: number; ingredientCost: number; aspBonus: number }

// source: DSA5 Regelwerk, S. 271 (ingredient level 1–6 caps the QS; +1 per 4 AsP with an Alraune, max +2)
export function brewPlan({ elixir, level, asp, laboratory, adk = false, substitution = 0, ownedValue = 0 }: BrewInput): BrewPlan {
   const recipe = brewRecipe(elixir, adk)
   if (!recipe) throw new BadRequestError('Choose one of the known elixir recipes (S. 272–274).')
   if (!Number.isInteger(level) || level < 1 || level > 6) throw new BadRequestError('Ingredient level must be 1–6 (S. 271).')
   if (![0, 4, 8].includes(asp)) throw new BadRequestError('Charge 0, 4 or 8 AsP (S. 271).')
   const lab = laboratoryModifier(laboratory, recipe.laboratory)
   if (lab === null) throw new BadRequestError(`This elixir needs at least a ${laboratories[Math.max(0, laboratories.indexOf(recipe.laboratory) - 1)]} (S. 271).`)
   // AdK S. 297: 10 % of the ingredient cost saved per point of extra difficulty, at most 50 % (5 points)
   if (!Number.isInteger(substitution) || substitution < 0 || substitution > 5) throw new BadRequestError('The Äquivalenzlehre saves 10 % per point, at most 50 % (AdK S. 297).')
   const aspBonus = asp / 4
   const levelCost = level * recipe.costPerLevel * (10 - substitution) / 10
   // in tenths of a Kreuzer is too fine: round to Heller (0.1 S), as the purse is charged in Heller
   const ingredientCost = Math.max(0, Math.round((levelCost - ownedValue) * 10) / 10)
   return { modifier: recipe.difficulty + lab + aspBonus - substitution, ingredientCost, aspBonus }
}

// The QS of a successful brew is capped by the ingredient level (S. 271).
export const brewedQuality = (quality: number, level: number) => Math.max(1, Math.min(quality, level))

// source: DSA5 Regelwerk, S. 272 (analysis: half the Brauschwierigkeit, archaic lab −2, Hexenküche ±0, alchemist lab +1, known recipe +1).
// App decision: half the Brauschwierigkeit is rounded toward the harder side (−1 → −1, −2 → −1).
export function analysisModifier(elixir: string, laboratory: Laboratory | null, recipeKnown: boolean, adk = false) {
   const recipe = brewRecipe(elixir, adk)
   if (!recipe) throw new BadRequestError('Choose one of the known elixir recipes (S. 272–274).')
   const half = Math.floor(recipe.difficulty / 2)
   const lab = laboratory === 'Alchemistenlabor' ? 1 : laboratory === 'Hexenküche' ? 0 : -2
   return half + lab + (recipeKnown ? 1 : 0)
}
