import type { Request, Response } from 'express'
import { ExtendedCheck } from '@/models/extendedCheck.model'
import { BadRequestError, UnauthorizedError } from '@/utils/appError'
import { bookContext } from '@/utils/bookContext'
import { purseFromKreuzer, purseToKreuzer } from '@/utils/equipmentPurchase'
import { artefactCraftAttempts, artefactCraftTalent } from '@/utils/herbs/woodCatalog'
import { commissionPrice, findArtefactObject, findWood, materialPrice, withArtefact } from '@/utils/herbs/woodRules'
import { findStatsForUser, saveStats } from '@/utils/statsPersistence'
import { woodenArtefactSchema } from '@/validations/woodenArtefactValidation'
import { buildStatResponse } from '@/views/statsView'

// Wooden tradition artefacts of Archiv der Kräuter (docs/dsa5/rules/herbs/wooden-artefacts.md)
export async function woodenArtefact(req: Request, res: Response) {
   if (!req.user) throw new UnauthorizedError('User not authenticated')
   const stat = await findStatsForUser(req.params.id, req.user._id)
   if (!(await bookContext(stat)).rules.adk) throw new BadRequestError('Archiv der Kräuter is not switched on for this hero.')
   const input = woodenArtefactSchema.parse(req.body)

   if (input.action === 'assign') {
      // The GM's word: the linked staff / flying device is made of this wood. One piece of a stack gets the wood.
      const staff = input.role === 'staff'
      const name = staff ? stat.magicSettings.staffItem : stat.magicSettings.flyingDevice
      const current = (staff ? stat.magicSettings.staffWood : stat.magicSettings.flyingDeviceWood) ?? null
      if (!name) throw new BadRequestError('Link the artefact to an inventory item first.')
      const equipment = stat.toObject().equipment
      const index = equipment.findIndex((entry) => entry.item === name && (entry.wood ?? null) === current && entry.amount > 0)
      if (index < 0) throw new BadRequestError('The linked artefact is no longer in the inventory.')
      const { wood: _old, ...plain } = equipment[index]
      const piece = { ...plain, amount: 1, ...(input.wood ? { wood: input.wood } : {}) }
      const next = equipment[index].amount > 1
         ? [...equipment.map((entry, at) => at === index ? { ...entry, amount: entry.amount - 1 } : entry), piece]
         : equipment.map((entry, at) => at === index ? piece : entry)
      stat.equipment = next as typeof stat.equipment
      if (staff) {
         stat.magicSettings.staffWood = input.wood
         // source: Archiv der Kräuter, S. 309 (Dryadenholz cannot carry Ewige Flamme or Flammenschwert)
         if (input.wood === 'Dryadenholz' && ['Ewige Flamme', 'Flammenschwert'].includes(stat.magicSettings.staffActive ?? '')) stat.magicSettings.staffActive = null
      } else stat.magicSettings.flyingDeviceWood = input.wood
      await saveStats(stat)
      res.json(buildStatResponse(stat))
      return
   }

   const object = findArtefactObject(input.object)
   const wood = findWood(input.wood)
   if (!object || !wood) throw new BadRequestError('Unknown artefact or wood.')

   if (input.action === 'commission') {
      // source: Archiv der Kräuter, S. 308 (custom-made: about 375 S + material; the buyer may agree another price)
      const added = withArtefact(stat.purse, stat.toObject().equipment, object.key, wood.key, input.price ?? commissionPrice(wood, object.weight))
      if (!added) throw new BadRequestError('Not enough money for this artefact.')
      stat.purse = added.purse
      stat.equipment = added.equipment as typeof stat.equipment
      await saveStats(stat)
      res.json(buildStatResponse(stat))
      return
   }

   // source: Archiv der Kräuter, S. 306–307 (Holzbearbeitung Sammelprobe, 7 attempts, interval by type, check modified by the wood)
   // App choice: the wood is paid when the work starts.
   const cost = Math.round(materialPrice(wood, object.weight) * 100)
   const available = purseToKreuzer(stat.purse)
   if (available === null || cost > available) throw new BadRequestError('Not enough money for the wood.')
   stat.purse = purseFromKreuzer(available - cost)
   await ExtendedCheck.create({
      userId: req.user._id, statsId: stat._id, name: `${object.key} (${wood.key})`, skill: { kind: 'talent', key: artefactCraftTalent },
      interval: `${object.intervalHours} h`, maxAttempts: artefactCraftAttempts, attempts: [], collected: 0, penalty: 0, status: 'open',
      modifier: wood.craftModifier, craft: { object: object.key, wood: wood.key },
   })
   await saveStats(stat)
   res.json(buildStatResponse(stat))
}
