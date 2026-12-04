import { purchaseEquipment, type EquipmentPurchaseEntry, type EquipmentPurse } from '@/utils/equipmentPurchase'
import { stowPlacement } from '@/utils/containers'
import { artefactObjects, commissionSurcharge, woodCatalog, type ArtefactRole, type Wood, type WoodRoleEffect } from './woodCatalog'

// Rules for wooden tradition artefacts (docs/dsa5/rules/herbs/wooden-artefacts.md)

export const findWood = (key: string | null | undefined): Wood | null => woodCatalog.find((wood) => wood.key === key) ?? null
export const findArtefactObject = (key: string) => artefactObjects.find((object) => object.key === key) ?? null
export const woodEffect = (wood: string | null | undefined, role: ArtefactRole): WoodRoleEffect => findWood(wood)?.effects[role] ?? {}

// source: Archiv der Kräuter, S. 309–310 (Volumenpunkte: Blutulme +3, Dryadenholz +4, Walnussbaum −2); Regelwerk S. 276 (18)
export function staffCapacityFor(base: number, wood: string | null | undefined) {
   return base + (woodEffect(wood, 'staff').volume ?? 0)
}

// Volume of the owned staff SF (S. 276) with the wood's changes: Steineiche Flammenschwert 6 instead of 7 (S. 310),
// Bosparanie/Mammutbaum +1 per tradition-artefact SF except the listed ones (S. 309). `owned` are catalog names with
// their parameter (e.g. "Merkmalsfokus (Antimagie)").
export function staffVolumeWithWood(owned: readonly string[], volumes: Record<string, number>, wood: string | null | undefined) {
   const effect = woodEffect(wood, 'staff')
   return owned.reduce((sum, name) => {
      const key = name.replace(/ \(.*\)$/, '')
      if (!(key in volumes)) return sum
      const base = effect.staffSpellVolume?.[key] ?? volumes[key]
      const extra = effect.abilityVolume && !effect.abilityVolume.except.includes(name) ? effect.abilityVolume.extra : 0
      return sum + base + extra
   }, 0)
}

// AsP and check changes for one spell of a Merkmal (S. 309–310). `element` names the element of an Elementar spell
// (only Mammutbaum asks for it); the casting AsP never drop below 1 here, the caller applies its own minimum.
export function woodCasting(effect: WoodRoleEffect, property: string, element: string | null = null) {
   const elemental = element ? `${property} (${element})` : null
   const asp = (elemental !== null ? effect.asp?.[elemental] : undefined) ?? effect.asp?.[property] ?? effect.asp?.other ?? 0
   return { asp, check: effect.check?.[property] ?? 0, botchFrom: effect.botchFrom?.[property] ?? 20 }
}

// source: Regelwerk S. 281 (Flugsalbe: 50 Meilen/h, 25 Stein besides the witch, 1 AsP to take off); AdK S. 309 (wood changes)
export const flyingBase = { speed: 50, load: 25, takeOffAsp: 1 }
export function flyingValues(wood: string | null | undefined) {
   const effect = woodEffect(wood, 'flying')
   return {
      speed: flyingBase.speed * (100 + (effect.speedPercent ?? 0)) / 100,
      load: flyingBase.load + (effect.extraLoad ?? 0),
      takeOffAsp: flyingBase.takeOffAsp + (effect.takeOffAsp ?? 0),
      flyingCheck: effect.flyingCheck ?? 0,
   }
}

// source: Archiv der Kräuter, S. 308 (price per Stein of wood; a commissioned artefact about 375 S + material)
// App choice: the material is the price per Stein × the object's weight, rounded to whole Kreuzer.
export const materialPrice = (wood: Wood, weight: number) => Math.round(wood.pricePerStone * weight * 100) / 100
export const commissionPrice = (wood: Wood, weight: number) => commissionSurcharge + materialPrice(wood, weight)

// A crafted (price 0) or commissioned artefact enters the inventory under "Other" with its wood; null = unknown object or
// not affordable. Staffs and brooms are weapons (AdK S. 311–312).
export function withArtefact(purse: EquipmentPurse, equipment: EquipmentPurchaseEntry[], object: string, wood: string, price: number) {
   const found = findArtefactObject(object)
   if (!found) return null
   const result = purchaseEquipment(purse, equipment, { item: found.key, category: 'Melee_Weapons', unitWeight: found.weight, amount: 1,
      carriedOn: stowPlacement, unitPriceSilbertaler: price, wood })
   return result.ok ? result : null
}
