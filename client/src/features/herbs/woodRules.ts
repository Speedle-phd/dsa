import type { ArtefactRole, HerbReference, Wood, WoodRoleEffect } from './herbApi'
import type { Stats } from '@/features/heroes/statsApi'

// Client mirror of server/src/utils/herbs/woodRules.ts (wooden tradition artefacts, AdK S. 305–312); data from the herb reference

export const findWood = (woods: readonly Wood[] | undefined, key: string | null | undefined) => woods?.find((wood) => wood.key === key) ?? null
export const woodEffect = (woods: readonly Wood[] | undefined, key: string | null | undefined, role: ArtefactRole): WoodRoleEffect =>
   findWood(woods, key)?.effects[role] ?? {}

// source: Archiv der Kräuter, S. 309–310 (Volumenpunkte of the staff); Regelwerk S. 276 (18)
export const staffCapacityFor = (base: number, effect: WoodRoleEffect) => base + (effect.volume ?? 0)

// Volume of the owned staff SF with the wood's changes (Steineiche Flammenschwert 6, Bosparanie/Mammutbaum +1 per SF, S. 309–310)
export function staffVolumeWithWood(owned: readonly string[], volumes: Record<string, number>, effect: WoodRoleEffect) {
   return owned.reduce((sum, name) => {
      const key = name.replace(/ \(.*\)$/, '')
      if (!(key in volumes)) return sum
      const extra = effect.abilityVolume && !effect.abilityVolume.except.includes(name) ? effect.abilityVolume.extra : 0
      return sum + (effect.staffSpellVolume?.[key] ?? volumes[key]) + extra
   }, 0)
}

// AsP and check changes for a spell of one Merkmal (S. 309–310); `element` only matters for Mammutbaum (Humus / Eis)
export function woodCasting(effect: WoodRoleEffect, property: string, element: string | null = null) {
   const elemental = element ? `${property} (${element})` : null
   const asp = (elemental !== null ? effect.asp?.[elemental] : undefined) ?? effect.asp?.[property] ?? effect.asp?.other ?? 0
   return { asp, check: effect.check?.[property] ?? 0, botchFrom: effect.botchFrom?.[property] ?? 20 }
}
// The elements a wood treats differently ("Elementar (Humus)" → "Humus")
export const woodElements = (effect: WoodRoleEffect) =>
   Object.keys(effect.asp ?? {}).filter((key) => key.startsWith('Elementar (')).map((key) => key.slice('Elementar ('.length, -1))

// source: Regelwerk S. 281 (Flugsalbe: 50 Meilen/h, 25 Stein, 1 AsP to take off); AdK S. 309 (wood changes)
export const flyingBase = { speed: 50, load: 25, takeOffAsp: 1 }
export function flyingValues(effect: WoodRoleEffect) {
   return {
      speed: flyingBase.speed * (100 + (effect.speedPercent ?? 0)) / 100,
      load: flyingBase.load + (effect.extraLoad ?? 0),
      takeOffAsp: flyingBase.takeOffAsp + (effect.takeOffAsp ?? 0),
      flyingCheck: effect.flyingCheck ?? 0,
   }
}

// source: Archiv der Kräuter, S. 308 (price per Stein × weight; commissioned about 375 S + material), rounded to whole Kreuzer
export const materialPrice = (wood: Wood, weight: number) => Math.round(wood.pricePerStone * weight * 100) / 100
export const commissionPrice = (wood: Wood, weight: number, surcharge: number) => surcharge + materialPrice(wood, weight)

// source: Archiv der Kräuter, S. 309–310 (Eisenbaum +1 TP on any artefact, Steineiche +1 TP on a staff). The role comes from the
// object (Magierstab, Hexenbesen, Wanderstab) or from the hero's link (another item anointed as flying device).
export function woodDamage(reference: Pick<HerbReference, 'woods' | 'artefactObjects'>, settings: Stats['magicSettings'],
   item: string, wood: string | undefined) {
   if (!wood) return 0
   const role = reference.artefactObjects.find((object) => object.key === item)?.role
      ?? (item === settings.staffItem && wood === settings.staffWood ? 'staff'
         : item === settings.flyingDevice && wood === settings.flyingDeviceWood ? 'flying' : null)
   return role ? woodEffect(reference.woods, wood, role).damage ?? 0 : 0
}
