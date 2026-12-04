import { useBookContext } from '@/features/books/bookApi'
import type { Stats } from '@/features/heroes/statsApi'
import { staffFoci } from '@/features/heroes/magicRules'
import { useHerbReference, type Wood, type WoodRoleEffect } from './herbApi'
import { findWood, woodEffect } from './woodRules'

export type ArtefactWood = {
   wood: Wood | null
   // the wood's effects on this artefact (empty without a wood)
   effect: WoodRoleEffect
   // the effects on magic count only while the artefact is held (AdK S. 308)
   held: boolean
}

// The magic woods of the hero's staff and flying device (AdK S. 305–312). The herb reference loads when Archiv der Kräuter is
// on or a linked artefact has a wood. App choice: an artefact's recorded wood keeps working when the book is switched off later.
export function useArtefactWoods(stats: Stats | undefined) {
   const adk = useBookContext(stats?._id).data?.rules.adk ?? false
   const settings = stats?.magicSettings
   const linked = Boolean(settings?.staffWood || settings?.flyingDeviceWood)
   const reference = useHerbReference(adk || linked).data
   const woods = reference?.woods
   const staffWood = settings?.staffItem ? settings.staffWood : null
   const flyingWood = settings?.flyingDevice ? settings.flyingDeviceWood : null
   const staff: ArtefactWood = {
      wood: findWood(woods, staffWood), effect: woodEffect(woods, staffWood, 'staff'),
      // a transformed staff (Flammenschwert, Ewige Flamme, Seil) is not "the staff in the hand", like the foci (S. 277)
      held: stats ? staffFoci(stats).usable : false,
   }
   const flying: ArtefactWood = {
      wood: findWood(woods, flyingWood), effect: woodEffect(woods, flyingWood, 'flying'), held: settings?.flyingDeviceInHand ?? false,
   }
   return { adk, reference, woods, staff, flying }
}
