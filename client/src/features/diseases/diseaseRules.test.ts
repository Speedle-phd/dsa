import { describe, expect, it } from 'vitest'
import { damageSummary, diceToThrow, diseaseAllowed, rangeLabel, riskRow } from './diseaseRules'
import type { DiseaseCourse } from './diseaseApi'

const words = { perDay: 'per day', perHour: 'per hour', everyDays: 'every {n} days', fromDay: 'from day {n}', day: 'day {n}', none: 'none' }
const course = (damage: DiseaseCourse['damage']): DiseaseCourse => ({ damage, days: 5, conditions: {}, text: { de: '', en: '' } })

describe('Disease helpers (RW S. 343–344, AdK S. 292–304)', () => {
   it('dice to throw: 2W6 → two W6, fixed SP need none', () => {
      expect(diceToThrow('2W6')).toEqual({ count: 2, sides: 6 })
      expect(diceToThrow('1W3')).toEqual({ count: 1, sides: 3 })
      expect(diceToThrow(1)).toBeNull()
      expect(diceToThrow(null)).toBeNull()
   })
   it('availability follows the book rules: core always, AdK with adk, Sucht with addiction', () => {
      expect(diseaseAllowed({ group: 'core' }, undefined)).toBe(true)
      expect(diseaseAllowed({ group: 'adk' }, { adk: false } as never)).toBe(false)
      expect(diseaseAllowed({ group: 'addiction' }, { adk: true, addiction: true } as never)).toBe(true)
   })
   it('risk table rows and range labels (2 × 1W20, S. 292)', () => {
      const rows = [{ from: 1, to: 1, text: { de: 'a', en: 'a' } }, { from: 2, to: 20, text: { de: 'b', en: 'b' } }]
      expect(riskRow(rows, 1)?.text.en).toBe('a')
      expect(riskRow(rows, 20)?.text.en).toBe('b')
      expect(riskRow(rows, 21)).toBeNull()
      expect(rangeLabel(2, 4)).toBe('2–4')
      expect(rangeLabel(13, 13)).toBe('13')
   })
   it('damage in words: Zorganpocken full course and Sumpffieber days (RW S. 344)', () => {
      expect(damageSummary(course({ dice: '1W6', from: 3, on: { 13: '2W6' } }), words)).toBe('1W6 SP per day from day 3; day 13: 2W6 SP')
      expect(damageSummary(course({ dice: null, on: { 1: '1W6', 2: '2W6' } }), words)).toBe('day 1: 1W6 SP; day 2: 2W6 SP')
      expect(damageSummary(course({ dice: 1, every: 2 }), words)).toBe('1 SP every 2 days')
      expect(damageSummary(course({ dice: '1W3', per: 'hour' }), words)).toBe('1W3 SP per hour')
      expect(damageSummary(course(null), words)).toBe('none')
   })
})
