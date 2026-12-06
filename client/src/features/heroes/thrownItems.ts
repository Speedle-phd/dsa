import { combatStoreItems } from './combatGear'
import type { AttackOption } from './combatOptions'
import { parseDamage } from './combatRoll'
import { groundPlacement, isContainerItem } from './containers'
import type { EquipmentEntry, Stats } from './statsApi'

// Thrown items and the improvised throw (user decisions, Dec 2026; docs/dsa5/rules/combat/ranged-combat.md →
// "Wurfwaffen and improvised throws"). The server moves the item (thrownItems.ts there); this mirrors what it accepts.

// The GM's values for one improvised throw: the core rules have none for objects other than Wurfwaffen (S. 245, 372)
export type ImprovisedThrow = { index: number; item: string; damage: string; range: string; modifier: number }

const catalogItem = (name: string) => combatStoreItems.find((item) => item.name === name)
const rangePattern = /^\d+\/\d+\/\d+$/

// Every throw with a Wurfwaffe (or an improvised one) moves the item to the ground
export const isThrow = (option: AttackOption) => option.kind === 'ranged' && option.technique === 'Wurfwaffen' && option.slot !== null

export const isOnGround = (entry: EquipmentEntry) => entry.carriedOn === groundPlacement

// Equipped items that are not a Wurfwaffe (those are thrown with their own values); no containers or armor (app choice)
export function improvisedThrowItems(equipment: readonly EquipmentEntry[]) {
   return equipment.flatMap((entry, index) => {
      const item = catalogItem(entry.item)
      return entry.carriedOn === 'Equipped' && entry.amount > 0 && !isContainerItem(entry.item) && !item?.armor &&
         item?.weapon?.combatTechnique !== 'Wurfwaffen' ? [{ index, item: entry.item }] : []
   })
}

// The Stein (S. 372) as a one-click suggestion for the GM
export function steinValues() {
   const weapon = catalogItem('Stein')?.weapon
   return { damage: weapon?.damage ?? '', range: weapon?.range ?? '' }
}

export const validThrowRange = (range: string) => rangePattern.test(range.replace(/\s/g, ''))

// The improvised throw as an attack option on the Wurfwaffen FK, with the GM's TP, range and modifier
export function improvisedThrowOption(stats: Stats, setup: ImprovisedThrow): AttackOption | null {
   const values = stats.combatValues.find((value) => value.key === 'Wurfwaffen')
   if (!values) return null
   return {
      key: `improvised-${setup.index}`, label: setup.item, technique: 'Wurfwaffen', kind: 'ranged', base: values.attack,
      damage: parseDamage(setup.damage), cramped: 0, reach: null, shield: false, unarmed: false, twoHanded: false,
      slot: { index: setup.index, item: setup.item }, range: validThrowRange(setup.range) ? setup.range.replace(/\s/g, '') : undefined,
      reload: undefined, oneHanded: false, gripAllowed: false, bigShield: false, improvised: { modifier: setup.modifier },
      notes: ['GM decision, no book values.',
         'AdK S. 311–312 (i): improvised weapons need a botch confirmation from a 19, the defender gets +2. Applied only if the GM says so.'],
   }
}
