import { describe, expect, it } from 'vitest'
import { diseaseByKey, diseases } from './diseaseCatalog'
import {
   belmartDosesThisWeek, belmartFeverByRoll, conditionsOnDay, damageOnDay, damageTotal, diseaseCheck, diseaseResistance, endDay,
   halved, infectedByRoll, initialLength, openDays, outbreakDue, purpurAddicted, recheckAllowed, shortened, stepped,
} from './diseaseRules'

const disease = (key: string) => {
   const found = diseaseByKey(key)
   if (!found) throw new Error(`missing ${key}`)
   return found
}

describe('Disease catalog (RW S. 343–344, AdK S. 302–304)', () => {
   it('has the 5 core, 5 AdK and 3 Sucht diseases with unique keys', () => {
      expect(diseases).toHaveLength(13)
      expect(new Set(diseases.map((entry) => entry.key)).size).toBe(13)
      expect(diseases.filter((entry) => entry.group === 'core').map((entry) => entry.name)).toEqual(['Flinker Difar', 'Lutanas', 'Rascher Wahn', 'Sumpffieber', 'Zorganpocken'])
      expect(diseases.filter((entry) => entry.group === 'addiction').map((entry) => entry.name)).toEqual(['Ilaris-Sucht', 'Mibelsucht', 'Purpursucht'])
      for (const entry of diseases) {
         expect(entry.level).toBeGreaterThanOrEqual(1)
         expect(entry.level).toBeLessThanOrEqual(6)
         expect(entry.book === 'RW' ? [343, 344] : [302, 303, 304]).toContain(entry.page)
      }
   })
   it('reads the stat blocks: levels, resistance, incubation', () => {
      expect(disease('lutanas')).toMatchObject({ level: 3, resistance: 'SK', incubationDays: 2 })
      expect(disease('zorganpocken')).toMatchObject({ level: 5, resistance: 'ZK', incubationDays: 13, onceInLife: true })
      expect(disease('gurukPhaor')).toMatchObject({ level: 6, resistance: 'lower', incubationDays: 0, magical: true })
      expect(disease('belmartfieber')).toMatchObject({ level: 3, incubationDays: 0 })
   })
})

describe('Krankheitsprobe (RW S. 343–344)', () => {
   it('Mirhiban, Flinker Difar: level 1, ZK −2 makes it 2 easier (13er-Werte); the check fails → the weaker course (S. 344)', () => {
      const resistance = diseaseResistance(disease('flinkerDifar'), { toughness: -2, soulPower: 0, diseaseBonus: 0 })
      const result = diseaseCheck(1, resistance, [15, 14, 13])
      expect(result).toEqual({ success: false, target: 13, course: 'weak' })
   })
   it('a successful check means the full course', () => {
      expect(diseaseCheck(3, 1, [5, 12, 13])?.course).toBe('full')
   })
   it('Krankheitsresistenz adds, Guruk-Phaor uses the lower of SK and ZK (AdK S. 303)', () => {
      expect(diseaseResistance(disease('lutanas'), { toughness: 1, soulPower: 3, diseaseBonus: 2 })).toBe(5)
      expect(diseaseResistance(disease('gurukPhaor'), { toughness: 1, soulPower: 3, diseaseBonus: 0 })).toBe(1)
   })
   it('rejects invalid rolls', () => {
      expect(diseaseCheck(1, 0, [1, 2])).toBeNull()
   })
})

describe('Disease days (RW S. 343–344, AdK S. 303–304)', () => {
   it('Sumpffieber: 1W6, 2W6, 3W6, 2W6, 1W6; the weaker course just ends after 3 days (S. 344)', () => {
      const fever = disease('sumpffieber')
      expect([1, 2, 3, 4, 5].map((day) => damageOnDay(fever.full, day))).toEqual(['1W6', '2W6', '3W6', '2W6', '1W6'])
      expect(initialLength(fever, 'weak')).toBe(3)
      expect([1, 2, 3].map((day) => damageOnDay(fever.weak, day))).toEqual(['1W6', '2W6', '3W6'])
   })
   it('Zorganpocken: from day 3 1W6, day 13 2W6, Gulmondtee makes day 13 1W6; Betäubung III from day 3', () => {
      const pox = disease('zorganpocken')
      expect(damageOnDay(pox.full, 2)).toBeNull()
      expect(damageOnDay(pox.full, 3)).toBe('1W6')
      expect(damageOnDay(pox.full, 13)).toBe('2W6')
      expect(damageOnDay(pox.full, 13, [{ day: 13, dice: '1W6' }])).toBe('1W6')
      expect(conditionsOnDay(pox.full, 1)).toEqual({})
      expect(conditionsOnDay(pox.full, 3)).toEqual({ Betäubung: 3 })
   })
   it('Pilzflechte weaker course: 1 SP every 2 days', () => {
      const lichen = disease('pilzflechte')
      expect([1, 2, 3, 4].map((day) => damageOnDay(lichen.weak, day))).toEqual([1, null, 1, null])
   })
   it('Mibelsucht adds Paralyse II every day / I in the weaker course; Mordpilz damage is per hour', () => {
      expect(conditionsOnDay(disease('mibelsucht').full, 4)).toEqual({ Paralyse: 2 })
      expect(conditionsOnDay(disease('mibelsucht').weak, 1)).toEqual({ Paralyse: 1 })
      expect(damageOnDay(disease('mordpilzbefall').full, 1)).toBeNull()
   })
   it('damage totals: dice count and sides checked, bed rest takes 1 SP off', () => {
      expect(damageTotal('2W6', [3, 4])).toBe(7)
      expect(damageTotal('2W6', [3])).toBeNull()
      expect(damageTotal('1W3', [4])).toBeNull()
      expect(damageTotal('1W6', [1], 1)).toBe(0)
      expect(damageTotal(1, [])).toBe(1)
   })
   it('opens one day click per in-game day since the outbreak; without a calendar any number', () => {
      expect(openDays({ brokeOut: true, outbreakDay: 10, processed: 0 }, 12)).toBe(3)
      expect(openDays({ brokeOut: true, outbreakDay: 10, processed: 3 }, 12)).toBe(0)
      expect(openDays({ brokeOut: true, outbreakDay: null, processed: 5 }, null)).toBeNull()
      expect(openDays({ brokeOut: false, outbreakDay: 10, processed: 0 }, 12)).toBe(0)
      expect(outbreakDue({ brokeOut: false, course: 'full', outbreakDay: 10 }, 10)).toBe(true)
      expect(outbreakDue({ brokeOut: false, course: null, outbreakDay: 10 }, 10)).toBe(false)
   })
   it('the end moves back by paused days (Belmart, AdK S. 19)', () => {
      expect(endDay({ outbreakDay: 10, length: 4, processed: 0, day: 0, pausedDays: 0 })).toBe(13)
      expect(endDay({ outbreakDay: 10, length: 4, processed: 2, day: 1, pausedDays: 0 })).toBe(14)
      expect(endDay({ outbreakDay: 10, length: 4, processed: 0, day: 0, pausedDays: 1 })).toBe(14)
      expect(endDay({ outbreakDay: 10, length: null, processed: 0, day: 0, pausedDays: 0 })).toBeNull()
   })
})

describe('Treatments and antidotes (RW S. 343–344, AdK S. 304)', () => {
   it('Bettruhe shortens Flinker Difar by 1 day, Donf Sumpffieber by 2, never below the days passed', () => {
      expect(shortened(4, 0, 1)).toBe(3)
      expect(shortened(5, 4, 2)).toBe(4)
      expect(shortened(null, 0, 2)).toBeNull()
   })
   it('cooling halves Pilzflechte (14 → 7)', () => {
      expect(halved(14, 2)).toBe(7)
      expect(halved(14, 9)).toBe(9)
   })
   it('Lulanie / Xordai: full → weak, weak → cured', () => {
      expect(stepped(disease('lutanas'), { course: 'full', day: 1 })).toEqual({ course: 'weak', length: 3 })
      expect(stepped(disease('lutanas'), { course: 'full', day: 5 })).toEqual({ course: 'weak', length: 5 })
      expect(stepped(disease('lutanas'), { course: 'weak', day: 1 })).toBe('cured')
   })
   it('Lungenpilz: a repeat every 3 days, only in the full course', () => {
      expect(recheckAllowed({ course: 'full', lastRecheckDay: 10, brokeOut: true }, 12)).toBe(false)
      expect(recheckAllowed({ course: 'full', lastRecheckDay: 10, brokeOut: true }, 13)).toBe(true)
      expect(recheckAllowed({ course: 'weak', lastRecheckDay: null, brokeOut: true }, 13)).toBe(false)
   })
})

describe('Causes (AdK S. 19, 302–303; RW S. 343)', () => {
   it('Belmartfieber: from the 2nd dose a week, 1W20 lower than the doses of this week', () => {
      expect(belmartDosesThisWeek([1, 5, 9, 10], 10)).toBe(3)
      expect(belmartFeverByRoll(3, 2)).toBe(true)
      expect(belmartFeverByRoll(3, 3)).toBe(false)
      expect(belmartFeverByRoll(1, 0)).toBe(false)
   })
   it('Purpursucht: any 6 among the W6', () => {
      expect(purpurAddicted([1, 6])).toBe(true)
      expect(purpurAddicted([5, 5, 5])).toBe(false)
      expect(purpurAddicted([])).toBe(false)
   })
   it('W20 chances: Flinker Difar from spoiled food on 1–16', () => {
      const food = disease('flinkerDifar').causes[0]
      expect(infectedByRoll(food, 16)).toBe(true)
      expect(infectedByRoll(food, 17)).toBe(false)
      expect(infectedByRoll(disease('belmartfieber').causes[0], 1)).toBe(false)
   })
})
