import { searchLandscapes, type SearchLandscape } from './herbTypes'
import { regionalModifier } from './searchRegions'
import { foodRegions, livingLandscapes, poisonMushrooms, wildFood, type FoodRegion } from './landscapeCatalog'

// The party's current location, set by the GM (a solo hero sets its own; user decision, Nov 2026): the landscape type
// prefills herb searches (AdK S. 260, 277), the region lists the wild food (S. 282–283), the setting is one of the six
// Belebte Landschaften (S. 213–234). Every part is optional.
// searchRegion / searchSubregion: Fokusregel II (AdK S. 278–281), a region (and subregion) of the landscape type
export type HeroLocation = {
   landscape: SearchLandscape | null; region: FoodRegion | null; setting: string | null
   searchRegion: string | null; searchSubregion: string | null
}
export const emptyLocation: HeroLocation = { landscape: null, region: null, setting: null, searchRegion: null, searchSubregion: null }

const isLandscape = (value: unknown): value is SearchLandscape => searchLandscapes.includes(value as SearchLandscape)
const isRegion = (value: unknown): value is FoodRegion => foodRegions.includes(value as FoodRegion)
export const settingKeys = livingLandscapes.map((setting) => setting.key)

// Stored values from older or foreign data are dropped instead of failing
export function normalizeLocation(value: unknown): HeroLocation {
   const input = (value ?? {}) as Partial<Record<keyof HeroLocation, unknown>>
   const landscape = isLandscape(input.landscape) ? input.landscape : null
   // A search region must belong to the landscape, a subregion to the region (dropped otherwise, e.g. after a landscape change)
   const searchRegion = landscape && typeof input.searchRegion === 'string' && regionalModifier(landscape, input.searchRegion, null) !== null ? input.searchRegion : null
   const searchSubregion = searchRegion && typeof input.searchSubregion === 'string' &&
      regionalModifier(landscape ?? '', searchRegion, input.searchSubregion) !== null ? input.searchSubregion : null
   return {
      landscape,
      region: isRegion(input.region) ? input.region : null,
      setting: typeof input.setting === 'string' && settingKeys.includes(input.setting) ? input.setting : null,
      searchRegion, searchSubregion,
   }
}

// source: Archiv der Kräuter, S. 214 (2W6 → effect of an everyday poisonous mushroom)
export function mushroomForRoll(total: number) {
   if (!Number.isInteger(total) || total < 2 || total > 12) throw new Error('A 2W6 roll is 2–12.')
   const found = poisonMushrooms.find((mushroom) => total >= mushroom.roll[0] && total <= mushroom.roll[1])
   if (!found) throw new Error(`No mushroom for ${total}.`)
   return found
}

// source: Archiv der Kräuter, S. 282–283 (wild food plants of a region)
export const wildFoodIn = (region: FoodRegion) => wildFood.filter((entry) => entry.regions.includes(region))
