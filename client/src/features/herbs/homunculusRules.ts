// Alrauniger Homunculus (AdK S. 241–247); mirrors server/src/utils/herbs/homunculus.ts for the creation dialog (the server decides)
export const homunculusRecipe = {
   secret: 'Berufsgeheimnis (Alrauniger Homunculus)', binding: 'Homunculusbindung', laboratory: 'Archaisches Labor' as const,
   difficulty: -4, costPerLevel: 500, alchemyMinimum: 12,
}

// source: AdK S. 244 (QS 1–6): % of the creator's talents, extra LeP and KL from the creator, AP to spend at once
export const homunculusQualities = [
   { talents: 50, health: 30, wisdom: 30, ap: 50 },
   { talents: 60, health: 30, wisdom: 30, ap: 60 },
   { talents: 70, health: 40, wisdom: 40, ap: 70 },
   { talents: 80, health: 50, wisdom: 40, ap: 80 },
   { talents: 90, health: 50, wisdom: 40, ap: 90 },
   { talents: 100, health: 50, wisdom: 50, ap: 100 },
] as const

// Dice per ingredient level (S. 244): own blood 2W6+6 LeP, a caster's blood (own: another 2W6+6), alchimica 2W6 AsP
export const creationDice = (level: number, ownCasterBlood: boolean) => ({ blood: level * (ownCasterBlood ? 2 : 1), power: level })
export const sumBlood = (rolls: readonly number[], portions: number) => rolls.reduce((sum, roll) => sum + roll, 0) + 6 * portions
