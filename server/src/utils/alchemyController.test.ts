import type { Request, Response } from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Stats } from '../models/stats.model'
import * as persistence from './statsPersistence'
import * as books from './bookContext'
import { brewElixir, setFreeBrewing } from '../controllers/alchemyController'
import { defaultBookRules } from './bookRules'
import { emptyLocation } from './herbs/location'
import { mockStatsLookup } from './testing/mockStatsLookup'

function request(body: Record<string, unknown>) {
   return { params: { id: '507f1f77bcf86cd799439010' }, user: { _id: '507f1f77bcf86cd799439011' }, body } as unknown as Request
}
function setup({ party = false } = {}) {
   const stat = new Stats({
      _id: '507f1f77bcf86cd799439010', userId: '507f1f77bcf86cd799439011', charId: '507f1f77bcf86cd799439012',
      generalSpecialAbilities: ['Berufsgeheimnis (Heiltrank)'],
      equipment: [{ item: 'Archaisches Labor', amount: 1, weight: 0, carriedOn: 'Stash', category: 'Tools' }],
      purse: { dukaten: 0, silbertaler: 50, heller: 0, kreuzer: 0 },
      createdAt: new Date(), updatedAt: new Date(),
   })
   mockStatsLookup(stat)
   vi.spyOn(books, 'bookContext').mockResolvedValue({ source: party ? 'party' : 'hero', party: party ? { _id: 'p', name: 'P' } : null,
      rules: defaultBookRules, calendarDay: null, location: emptyLocation } as never)
   vi.spyOn(persistence, 'saveStats').mockImplementation(async (doc) => { await doc.validate() })
   const res = { json: vi.fn() } as unknown as Response
   return { stat, res }
}
// The purse is normalised (10 S = 1 D), so compare its value in Silbertaler
const silver = (purse: { dukaten: number; silbertaler: number; heller: number; kreuzer: number }) =>
   purse.dukaten * 10 + purse.silbertaler + purse.heller / 10 + purse.kreuzer / 100
const brew = { elixir: 'Heiltrank', level: 1, asp: 0, success: true, quality: 1, placement: 'Other', substitution: 0, ingredientItems: [] }

describe('Free brewing (REMINDER #3; RW S. 271 ingredient cost)', () => {
   beforeEach(() => vi.restoreAllMocks())

   it('without it, a level-1 Heiltrank costs 40 S', async () => {
      const { stat, res } = setup()
      await brewElixir(request(brew), res)
      expect(silver(stat.purse)).toBe(10)
      expect(stat.equipment.some((entry) => entry.item === 'Heiltrank (QS 1)')).toBe(true)
   })
   it('with it, the elixir costs nothing; also a failed brew', async () => {
      const { stat, res } = setup()
      stat.freeBrewing = true
      await brewElixir(request(brew), res)
      await brewElixir(request({ ...brew, success: false, quality: 0 }), res)
      expect(silver(stat.purse)).toBe(50)
      expect(stat.equipment.some((entry) => entry.item === 'Heiltrank (QS 1)')).toBe(true)
   })
   it('with it, owned ingredients are not used up', async () => {
      const { stat, res } = setup()
      stat.freeBrewing = true
      await expect(brewElixir(request({ ...brew, ingredientItems: [{ index: 0, item: 'Archaisches Labor', amount: 1 }] }), res))
         .rejects.toThrow('Free brewing: no ingredients are paid or used up.')
   })
   it('a hero without a party switches it itself; a party member cannot', async () => {
      const solo = setup()
      await setFreeBrewing(request({ freeBrewing: true }), solo.res)
      expect(solo.stat.freeBrewing).toBe(true)
      vi.restoreAllMocks()
      const member = setup({ party: true })
      await expect(setFreeBrewing(request({ freeBrewing: true }), member.res)).rejects.toThrow('In a party, the GM decides about free brewing.')
      expect(member.stat.freeBrewing).toBe(false)
   })
   it('the party GM switches it for a member', async () => {
      const { stat, res } = setup({ party: true })
      vi.spyOn(persistence, 'findStatsForActor').mockResolvedValue({ stat, actor: 'gm' } as never)
      await setFreeBrewing(request({ freeBrewing: true }), res)
      expect(stat.freeBrewing).toBe(true)
   })
})
