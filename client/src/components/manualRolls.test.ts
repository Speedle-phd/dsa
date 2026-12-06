import { afterEach, describe, expect, it, vi } from 'vitest'
import { migrateDiceSettings, useDiceSettings } from './diceSettings'
import { throwColoredDice } from './diceEngine'
import { answerManualRoll, parseDieValue, requestManualRoll, useManualRolls } from './manualRolls'

// diceMode() asks the browser for "reduce motion"; the tests run in Node without it
vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })

const waiting = () => useManualRolls.getState().queue

afterEach(() => {
   for (const roll of waiting()) answerManualRoll(roll.id, null)
   useDiceSettings.setState({ mode: '3d' })
})

describe('Own dice: typed results', () => {
   it('accepts whole numbers from 1 to the die’s sides', () => {
      expect(parseDieValue('20', 20)).toBe(20)
      expect(parseDieValue(' 1 ', 20)).toBe(1)
      expect(parseDieValue('3', 3)).toBe(3)
   })
   it('rejects empty, out-of-range and non-integer input', () => {
      for (const text of ['', '0', '21', '-1', '2.5', '1e1', 'abc']) expect(parseDieValue(text, 20)).toBeNull()
      expect(parseDieValue('4', 3)).toBeNull()
   })
})

describe('Own dice: queue', () => {
   it('answers rolls one at a time and counts the run ("2 of 3")', async () => {
      const first = requestManualRoll(20, ['red', 'blue', 'green'], { title: 'Klettern' })
      const second = requestManualRoll(6, ['gold'])
      expect(waiting().map((roll) => roll.sides)).toEqual([20, 6])
      answerManualRoll(waiting()[0].id, [3, 14, 20])
      expect(await first).toEqual([3, 14, 20])
      expect(useManualRolls.getState().answered).toBe(1)
      answerManualRoll(waiting()[0].id, null)
      expect(await second).toBeNull()
      expect(useManualRolls.getState()).toMatchObject({ queue: [], answered: 0 })
   })
})

describe('Dice engine with own dice', () => {
   it('returns the entered values, also for a W3 (no W6 detour)', async () => {
      useDiceSettings.setState({ mode: 'manual' })
      const rolled = throwColoredDice(3, ['gold', 'gold'], { title: 'Schaden' })
      expect(waiting()[0]).toMatchObject({ sides: 3, colors: ['gold', 'gold'], label: { title: 'Schaden' } })
      answerManualRoll(waiting()[0].id, [1, 3])
      expect(await rolled).toEqual([1, 3])
   })
   it('"Let the app roll" gives random values on the die', async () => {
      useDiceSettings.setState({ mode: 'manual' })
      const rolled = throwColoredDice(20, ['red', 'blue'])
      answerManualRoll(waiting()[0].id, null)
      const values = await rolled
      expect(values).toHaveLength(2)
      for (const value of values) expect(value >= 1 && value <= 20).toBe(true)
   })
   it('asks nothing for zero dice', async () => {
      useDiceSettings.setState({ mode: 'manual' })
      expect(await throwColoredDice(6, [])).toEqual([])
      expect(waiting()).toEqual([])
   })
})

describe('Dice setting', () => {
   it('keeps quick rolls from before the three modes as "instant"', () => {
      expect(migrateDiceSettings({ quick: true }, 0)).toEqual({ mode: 'instant' })
      expect(migrateDiceSettings({ quick: false }, 0)).toEqual({ mode: '3d' })
      expect(migrateDiceSettings(undefined, 0)).toEqual({ mode: '3d' })
      expect(migrateDiceSettings({ mode: 'manual' }, 1)).toEqual({ mode: 'manual' })
   })
})
