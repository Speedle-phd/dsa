import type { FamiliarTrick } from '@/utils/companionCatalog'
import type { OwnedCompanion } from '@/utils/companionRules'

// Der Alraunige Homunculus (docs/dsa5/rules/herbs/plant-creatures.md): creation as an alchemical brew, values derived from the
// creator by QS, abilities bought with its AP, upkeep by blood baths.
// source: Archiv der Kräuter, S. 241–247

export const homunculusSpecies = 'Alrauniger Homunculus'

// source: AdK S. 244 (recipe), S. 246 (Homunculusbindung)
export const homunculusRecipe = {
   secret: 'Berufsgeheimnis (Alrauniger Homunculus)', secretAP: 20, alchemyMinimum: 12,
   binding: 'Homunculusbindung', bindingAP: 30,
   laboratory: 'Archaisches Labor' as const, difficulty: -4, costPerLevel: 500, page: 244,
}

// source: AdK S. 244 (QS 1–6): share of the creator's talents, extra LeP and KL from the creator, AP to spend at once
export const homunculusQualities: Array<{ talents: number; health: number; wisdom: number; ap: number }> = [
   { talents: 50, health: 30, wisdom: 30, ap: 50 },
   { talents: 60, health: 30, wisdom: 30, ap: 60 },
   { talents: 70, health: 40, wisdom: 40, ap: 70 },
   { talents: 80, health: 50, wisdom: 40, ap: 80 },
   { talents: 90, health: 50, wisdom: 40, ap: 90 },
   { talents: 100, health: 50, wisdom: 50, ap: 100 },
]
// The talents it takes from its creator (S. 244); Alchimie adds to a base of 1 (S. 245)
export const creatorTalents = ['alchimie', 'heilkundeGift', 'lebensmittelbearbeitung', 'magiekunde', 'malenUndZeichnen', 'pflanzenkunde', 'rechnen', 'willenskraft'] as const

// source: AdK S. 246–247 (Homunculusfähigkeiten; bought with its AP, counted like familiar tricks)
const ability = (key: string, cost: string, duration: string, property: string, ap: number, page: number, de: string, en: string): FamiliarTrick =>
   ({ key, species: [homunculusSpecies], cost, duration, property, ap, page, effect: { de, en } })
export const homunculusAbilities: FamiliarTrick[] = [
   ability('Alraunenbeere', '1 AsP und 6 LeP pro Beere', 'sofort', 'Verwandlung', 12, 246, 'Lässt in 8 Stunden eine Beere wachsen (höchstens 2, je 8 Stunden); jede Beere hebt die QS eines Rezepts oder Elixiers um 1 (max. QS 6).',
      'Grows a berry in 8 hours (at most 2, 8 hours each); each berry raises the QS of a recipe or elixir by 1 (max QS 6).'),
   ability('Alraunenschrei', 'alle AsP, mindestens 8', 'sofort', 'Verwandlung', 25, 246, 'Wandelt alle AsP in einen Schrei: alle Wesen im Umkreis von 3 Schritt erleiden 2W6+2 SP (1 Aktion).',
      'Turns all AsP into a scream: every being within 3 paces suffers 2D6+2 SP (1 action).'),
   ability('Elixierspeicher', '2 AsP pro Woche', 'aufrechterhaltend', 'Verwandlung', 12, 247, 'Speichert 1 Anwendung eines flüssigen Hilfsmittels, Gifts, Rauschmittels oder Elixiers haltbar im Körper; Aufnahme und Abgabe je 4 Aktionen oder als Spuckangriff.',
      'Stores 1 application of a liquid remedy, poison, drug or elixir in its body without decay; taking in and releasing take 4 actions each, or as a spit attack.'),
   ability('Giftabsorption', 'Giftstufe × 2 AsP', 'sofort', 'Heilung', 12, 247, 'Heilt durch Berührung den Status Vergiftet und neutralisiert das Gift sofort (1 Aktion).',
      'Heals the status Vergiftet by touch and neutralises the poison at once (1 action).'),
   ability('Heilendes Raunen', '1 AsP', 'sofort', 'Heilung', 10, 247, 'Lässt eine verwelkte (nicht übernatürliche) Pflanze wieder für Rezepte nutzbar werden (4 Aktionen).',
      'Makes a withered (not supernatural) plant usable for recipes again (4 actions).'),
   ability('Ingredienz erspüren', '1 AsP pro 30 Minuten', 'aufrechterhaltend', 'Hellsicht', 10, 247, 'Spürt die Richtung einer Ingredienz im Umkreis von sieben Meilen (4 Aktionen).',
      'Senses the direction of an ingredient within seven miles (4 actions).'),
]

// The ingredient-level cost in blood and power (S. 244): per level own blood 2W6+6 LeP, a caster's blood (or own: another
// 2W6+6 LeP) and alchimica worth 2W6 AsP. `ownCasterBlood`: the creator gives the caster's blood too.
export function creationDice(level: number, ownCasterBlood: boolean) {
   return { blood: level * (ownCasterBlood ? 2 : 1), power: level }
}
// Sum of 2W6+6 per blood portion / 2W6 per power portion from the rolled W6 (two per portion); null on invalid rolls
export function creationCost(level: number, ownCasterBlood: boolean, bloodRolls: readonly number[], powerRolls: readonly number[]) {
   const dice = creationDice(level, ownCasterBlood)
   const valid = (rolls: readonly number[], portions: number) => rolls.length === portions * 2 && rolls.every((roll) => Number.isInteger(roll) && roll >= 1 && roll <= 6)
   if (!valid(bloodRolls, dice.blood) || !valid(powerRolls, dice.power)) return null
   const sum = (rolls: readonly number[]) => rolls.reduce((total, roll) => total + roll, 0)
   return { health: sum(bloodRolls) + 6 * dice.blood, power: sum(powerRolls) }
}

export type HomunculusState = { quality: number; lastBathDay: number | null; rebellious: boolean }
type Creator = {
   talents: ReadonlyArray<{ key: string; value: number | null }>
   wisdom: number
   healthMax: number
   // SK Grundwert (S. 245): species value + (MU + KL + IN) / 6 without advantages (app choice)
   soulPowerBase: number
}

// The homunculus a successful creation brings forth (S. 244–245). App choice: percentages are rounded down.
export function homunculusFromCreator(creator: Creator, quality: number, name: string, today: number | null, rebellious = false): OwnedCompanion & { homunculus: HomunculusState } {
   const share = homunculusQualities[Math.max(1, Math.min(6, quality)) - 1]
   const percent = (value: number, rate: number) => Math.floor(value * rate / 100)
   const creatorValue = (key: string) => creator.talents.find((talent) => talent.key === key)?.value ?? 0
   const derived = creatorTalents.map((key) => ({ key, value: (key === 'alchimie' ? 1 : 0) + percent(creatorValue(key), share.talents), note: '' }))
   const fixed = [['einschuechtern', 3], ['koerperbeherrschung', 2], ['kraftakt', 3], ['selbstbeherrschung', 8], ['sinnesschaerfe', 7], ['verbergen', 9], ['zechen', 12]] as const
   const health = 7 + percent(creator.healthMax, share.health)
   return {
      name, species: homunculusSpecies, familiar: false,
      attributes: { courage: 12, wisdom: 6 + percent(creator.wisdom, share.wisdom), intuition: 13, charisma: 11, fingerDexterity: 10, dexterity: 9, constitution: 8, strength: 6 },
      health: { max: health, current: health },
      mana: { base: 15, current: 15 },
      initiative: 11, defense: 5, soulPower: creator.soulPowerBase, toughness: 2, speed: '5', armor: 1, actions: 1,
      attacks: [{ name: 'Raufen', attack: 10, damage: '1W3', reach: 'kurz' }, { name: 'Spucken (FK)', attack: 18, damage: 'Blut, Alraune; selbst 1W3 SP', reach: '1/3/5' }],
      talents: [...derived, ...fixed.map(([key, value]) => ({ key, value, note: '' }))],
      traits: 'Immunität gegen alle Gifte und Krankheiten (außer Pflanzenkrankheiten), Krankheitsresistenz II',
      abilities: '',
      special: 'Regeneriert nur im Blut des Erschaffers; verfällt ohne wöchentliches Blutbad (1W3 LeP pro Woche); vergeht beim Tod des Erschaffers; immun gegen Heilungszauber; Magiesinn 200 Schritt; Genius: alchimistische Berufsgeheimnisse ohne AP (AdK S. 245–246).',
      tricks: [], experience: { total: share.ap, spent: 0 }, loyalty: null,
      notes: rebellious ? 'Patzer bei der Erschaffung: verweigert jeden Gehorsam und versucht zu fliehen (AdK S. 245).' : '',
      homunculus: { quality, lastBathDay: today, rebellious },
   }
}

// Full weeks without a blood bath (S. 246: 1W3 LeP per full week); null without a calendar or a recorded bath
export const weeksWithoutBath = (state: Pick<HomunculusState, 'lastBathDay'>, today: number | null) =>
   state.lastBathDay === null || today === null ? null : Math.max(0, Math.floor((today - state.lastBathDay) / 7))
