import { armorIndex } from './armorEquipment'
import { basePlacements, groundPlacement, isContainer } from './containers'

// Thrown items (user decisions, Dec 2026; docs/dsa5/rules/combat/ranged-combat.md → "Wurfwaffen and improvised throws"):
// every throw, with a Wurfwaffe or improvised, moves one item of the equipped stack to the ground. "Wurfgeschosse können
// eingesammelt und wiederverwendet werden" (S. 246): picked up, the item goes back to where it was, or it is lost.
// source: DSA5 Regelwerk, S. 246

type Entry = {
   item: string; amount: number; carriedOn: string; thrownFrom?: string | null
   category?: string; condition?: string | null; quality?: number | null; wood?: string | null
}
export type GroundAction = 'pickUp' | 'lost'

const sameStack = (a: Entry, b: Entry) => a.item === b.item && a.category === b.category && (a.condition ?? null) === (b.condition ?? null) &&
   (a.quality ?? null) === (b.quality ?? null) && (a.wood ?? null) === (b.wood ?? null)

// Only equipped items can be thrown (as all fight gear). App choices: no containers (their contents would have to follow)
// and no armor.
export function canThrow(entry: Entry) {
   return entry.carriedOn === 'Equipped' && entry.amount > 0 && !isContainer(entry.item) && armorIndex(entry.item) < 0
}

// One item of the stack at `index` lands on the ground. The other entries keep their positions (the fight panel keys its
// weapons by inventory index): a larger stack shrinks in place and the thrown piece joins or starts a ground stack at the end;
// the last piece moves in place.
export function throwItem<T extends Entry>(equipment: readonly T[], index: number, item: string): T[] | null {
   const entry = equipment[index]
   if (!entry || entry.item !== item || !canThrow(entry)) return null
   const thrown = { ...entry, amount: 1, carriedOn: groundPlacement, thrownFrom: entry.carriedOn }
   if (entry.amount === 1) return equipment.map((other, slot) => slot === index ? thrown : other)
   const pile = equipment.findIndex((other) => other.carriedOn === groundPlacement && other.thrownFrom === entry.carriedOn && sameStack(other, entry))
   const next = equipment.map((other, slot) => slot === index ? { ...other, amount: other.amount - 1 }
      : slot === pile ? { ...other, amount: other.amount + 1 } : other)
   return pile >= 0 ? next : [...next, thrown]
}

// Where a picked-up item goes: back to its placement if that still exists, else Sonstiges (a container that is gone).
function pickUpPlacement(entry: Entry, equipment: readonly Entry[]) {
   const from = entry.thrownFrom
   if (!from || from === groundPlacement) return 'Other'
   if ((basePlacements as readonly string[]).includes(from)) return from
   if (isContainer(from)) return equipment.some((other) => other.item === from && other.amount > 0 && other.carriedOn !== groundPlacement) ? from : 'Other'
   return 'Other'
}

// Picks up or loses items on the ground. Picked-up items merge into an identical stack at their placement.
// Returns null when a target is not an item on the ground.
export function settleGroundItems<T extends Entry>(equipment: readonly T[], targets: readonly { index: number; item: string; action: GroundAction }[]): T[] | null {
   const actions = new Map<number, GroundAction>()
   for (const target of targets) {
      const entry = equipment[target.index]
      if (!entry || entry.item !== target.item || entry.carriedOn !== groundPlacement || actions.has(target.index)) return null
      actions.set(target.index, target.action)
   }
   const next: T[] = equipment.filter((_, slot) => !actions.has(slot))
   for (const [slot, action] of actions) {
      if (action === 'lost') continue
      const { thrownFrom: _from, ...entry } = equipment[slot]
      const placed = { ...entry, carriedOn: pickUpPlacement(equipment[slot], equipment) } as T
      const stack = next.findIndex((other) => other.carriedOn === placed.carriedOn && sameStack(other, placed))
      if (stack >= 0) next[stack] = { ...next[stack], amount: next[stack].amount + placed.amount }
      else next.push(placed)
   }
   return next
}
