import { describe, expect, it } from 'vitest'
import { poisonCheck } from './poisonRules'

describe('Giftprobe (RW S. 341)', () => {
   it('attributes 10 + level minus the resistance, FW = level', () => {
      expect(poisonCheck(5, 3, [14, 12, 12])).toEqual({ success: true, target: 12 })
      expect(poisonCheck(5, 3, [16, 15, 12])?.success).toBe(false)
   })
   it('Doppel-1 and Doppel-20 decide regardless of the points', () => {
      expect(poisonCheck(1, 20, [1, 1, 20])?.success).toBe(true)
      expect(poisonCheck(6, 0, [20, 20, 1])?.success).toBe(false)
   })
})
