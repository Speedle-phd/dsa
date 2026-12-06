import { describe, expect, it } from 'vitest'
import { carriedEquipmentWeight, resolvePlacement } from './containers'
import { canThrow, settleGroundItems, throwItem } from './thrownItems'

const entry = (item: string, amount: number, carriedOn = 'Equipped', extra: Record<string, unknown> = {}) =>
   ({ item, amount, carriedOn, weight: 1, category: 'Waffen', ...extra })

describe('Throwing an item (S. 246; user decisions Dec 2026)', () => {
   it('moves one Wurfdolch of a stack to the ground and keeps the other entries in place', () => {
      const gear = [entry('Wurfdolch', 3), entry('Seil', 1, 'Other')]
      const next = throwItem(gear, 0, 'Wurfdolch')!
      expect(next.slice(0, 2)).toEqual([entry('Wurfdolch', 2), entry('Seil', 1, 'Other')])
      expect(next[2]).toEqual(entry('Wurfdolch', 1, 'Thrown', { thrownFrom: 'Equipped' }))
   })
   it('adds the next throw to the same pile', () => {
      const once = throwItem([entry('Wurfdolch', 3)], 0, 'Wurfdolch')!
      const twice = throwItem(once, 0, 'Wurfdolch')!
      expect(twice).toEqual([entry('Wurfdolch', 1), entry('Wurfdolch', 2, 'Thrown', { thrownFrom: 'Equipped' })])
   })
   it('moves the last piece in place', () => {
      expect(throwItem([entry('Seil', 1, 'Other'), entry('Dolch', 1)], 1, 'Dolch'))
         .toEqual([entry('Seil', 1, 'Other'), entry('Dolch', 1, 'Thrown', { thrownFrom: 'Equipped' })])
   })
   it('throws only equipped items, no containers or armor, and checks the item name', () => {
      expect(throwItem([entry('Wurfdolch', 2, 'Lederrucksack')], 0, 'Wurfdolch')).toBeNull()
      expect(throwItem([entry('Wurfdolch', 2)], 0, 'Dolch')).toBeNull()
      expect(throwItem([entry('Wurfdolch', 2)], 3, 'Wurfdolch')).toBeNull()
      expect(canThrow(entry('Lederrucksack', 1))).toBe(false)
      expect(canThrow(entry('Lederrüstung', 1))).toBe(false)
      expect(canThrow(entry('Stein', 1))).toBe(true)
   })
   it('items on the ground are not carried and weigh nothing', () => {
      const next = throwItem([entry('Wurfspeer', 2)], 0, 'Wurfspeer')!
      expect(resolvePlacement(next[1].carriedOn, next)).toBe('ground')
      expect(carriedEquipmentWeight(next)).toBe(1)
   })
})

describe('Items on the ground', () => {
   it('picks an item up into its previous stack', () => {
      const gear = [entry('Wurfdolch', 1), entry('Wurfdolch', 2, 'Thrown', { thrownFrom: 'Equipped' })]
      expect(settleGroundItems(gear, [{ index: 1, item: 'Wurfdolch', action: 'pickUp' }])).toEqual([entry('Wurfdolch', 3)])
   })
   it('merges several piles of the same item into one stack (the last piece lands as its own entry)', () => {
      const pile = entry('Wurfdolch', 1, 'Thrown', { thrownFrom: 'Equipped' })
      expect(settleGroundItems([pile, entry('Seil', 1, 'Other'), pile], [{ index: 0, item: 'Wurfdolch', action: 'pickUp' }, { index: 2, item: 'Wurfdolch', action: 'pickUp' }]))
         .toEqual([entry('Seil', 1, 'Other'), entry('Wurfdolch', 2)])
   })
   it('puts it back into a container that still exists, else under Sonstiges', () => {
      const thrown = entry('Dolch', 1, 'Thrown', { thrownFrom: 'Dolchscheide' })
      expect(settleGroundItems([entry('Dolchscheide', 1), thrown], [{ index: 1, item: 'Dolch', action: 'pickUp' }])?.[1].carriedOn).toBe('Dolchscheide')
      expect(settleGroundItems([thrown], [{ index: 0, item: 'Dolch', action: 'pickUp' }])).toEqual([entry('Dolch', 1, 'Other')])
   })
   it('removes lost items and leaves the rest', () => {
      const gear = [entry('Stein', 2, 'Thrown', { thrownFrom: 'Equipped' }), entry('Dolch', 1, 'Thrown', { thrownFrom: 'Equipped' })]
      expect(settleGroundItems(gear, [{ index: 0, item: 'Stein', action: 'lost' }])).toEqual([gear[1]])
   })
   it('refuses items that are not on the ground or are named twice', () => {
      const gear = [entry('Dolch', 1), entry('Stein', 1, 'Thrown', { thrownFrom: 'Equipped' })]
      expect(settleGroundItems(gear, [{ index: 0, item: 'Dolch', action: 'pickUp' }])).toBeNull()
      expect(settleGroundItems(gear, [{ index: 1, item: 'Stein', action: 'pickUp' }, { index: 1, item: 'Stein', action: 'lost' }])).toBeNull()
   })
})
