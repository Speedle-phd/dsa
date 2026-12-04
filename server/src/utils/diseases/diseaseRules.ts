import type { Dice } from '@/utils/consumables'
import { poisonCheck, type ConditionLevels } from '@/utils/herbs/drugs'
import type { Disease, DiseaseCourse, DiseaseDice } from './diseaseCatalog'

// Disease progression for one hero (docs/dsa5/rules/herbs/diseases.md). Pure functions; the controller stores the record.
// source: DSA5 Regelwerk, S. 343–344; Archiv der Kräuter, S. 302–304, S. 19 (Belmart)

export type Course = 'full' | 'weak'

// The hero's record of one disease. Days are in-game day numbers (null without a calendar). `day` counts the disease
// days applied since the outbreak, `processed` every "day" click (paused Belmart days included).
export type DiseaseRecord = {
   disease: string
   course: Course | null
   infectedDay: number | null
   outbreakDay: number | null
   brokeOut: boolean
   day: number
   processed: number
   pausedDays: number
   length: number | null
   lessDamage: number
   dayDice: Array<{ day: number; dice: DiseaseDice }>
   appliedConditions: ConditionLevels
   rechecks: number
   lastRecheckDay: number | null
   // Guruk-Phaor has run its course: the hero is Baumartig (AdK S. 304) until magic or divine help ends the record
   transformed: boolean
}

// Disease check (RW S. 343): like the poison check (RW S. 341), three attributes of 10 + level, FW = level, modified by
// the victim's resistance. Success = the full course, failure = the weaker one.
export function diseaseCheck(level: number, resistance: number, rolls: readonly number[]) {
   const result = poisonCheck(level, resistance, rolls)
   return result ? { ...result, course: (result.success ? 'full' : 'weak') as Course } : null
}

// ZK or SK as the disease says (Guruk-Phaor: the lower one, AdK S. 303), plus Krankheitsresistenz / −anfällig (RW S. 167, 172)
export function diseaseResistance(disease: Pick<Disease, 'resistance'>, values: { toughness: number; soulPower: number; diseaseBonus: number }) {
   const base = disease.resistance === 'ZK' ? values.toughness : disease.resistance === 'SK' ? values.soulPower : Math.min(values.toughness, values.soulPower)
   return base + values.diseaseBonus
}

export const courseOf = (disease: Disease, course: Course): DiseaseCourse => course === 'full' ? disease.full : disease.weak

// The course length in days; Guruk-Phaor's transformation days are rolled (1W6 / 2W6, AdK S. 303)
export function initialLength(disease: Disease, course: Course, transformDays?: number) {
   const days = courseOf(disease, course).days
   if (days === null || typeof days === 'number') return days
   return transformDays ?? null
}

export function diceSpec(dice: DiseaseDice): Dice | null {
   if (typeof dice === 'number') return null
   const [count, sides] = dice.split('W').map(Number)
   return { count, sides, bonus: 0 }
}

// The damage dice of a disease day (1-based), or null: `on` days first, then `dice` every `every` days from `from`;
// a treatment can set a day's dice (Gulmondtee on Zorganpocken, day 13)
export function damageOnDay(course: DiseaseCourse, day: number, overrides: ReadonlyArray<{ day: number; dice: DiseaseDice }> = []): DiseaseDice | null {
   const damage = course.damage
   if (!damage || damage.per === 'hour') return null
   const override = overrides.find((entry) => entry.day === day)
   if (override) return override.dice
   if (damage.on?.[day] !== undefined) return damage.on[day]
   if (damage.dice === null) return null
   const from = damage.from ?? 1
   if (day < from || (day - from) % (damage.every ?? 1) !== 0) return null
   return damage.dice
}

// SP of a roll: fixed numbers need no dice; bed rest lowers the SP (never below 0)
export function damageTotal(dice: DiseaseDice, rolls: readonly number[], lessDamage = 0) {
   let total: number
   if (typeof dice === 'number') total = dice
   else {
      const spec = diceSpec(dice)
      if (!spec || rolls.length !== spec.count || rolls.some((roll) => !Number.isInteger(roll) || roll < 1 || roll > spec.sides)) return null
      total = rolls.reduce((sum, roll) => sum + roll, 0)
   }
   return Math.max(0, total - lessDamage)
}

// Conditions that start on this day: the course's levels on `conditionsFrom` (default day 1) plus the daily levels
export function conditionsOnDay(course: DiseaseCourse, day: number): ConditionLevels {
   const result: ConditionLevels = {}
   const add = (levels: ConditionLevels | undefined) => {
      for (const [key, value] of Object.entries(levels ?? {}) as Array<[keyof ConditionLevels, number]>) result[key] = (result[key] ?? 0) + value
   }
   if (day === (course.conditionsFrom ?? 1)) add(course.conditions)
   add(course.daily)
   return result
}

// Day clicks still open: with a calendar one per in-game day since the outbreak (app choice), without one unlimited
export function openDays(record: Pick<DiseaseRecord, 'brokeOut' | 'outbreakDay' | 'processed'>, today: number | null) {
   if (!record.brokeOut) return 0
   if (today === null || record.outbreakDay === null) return null
   return Math.max(0, today - record.outbreakDay + 1 - record.processed)
}

export const outbreakDue = (record: Pick<DiseaseRecord, 'brokeOut' | 'course' | 'outbreakDay'>, today: number | null) =>
   !record.brokeOut && record.course !== null && record.outbreakDay !== null && today !== null && today >= record.outbreakDay

export const isOver = (record: Pick<DiseaseRecord, 'length' | 'day'>) => record.length !== null && record.day >= record.length

// The in-game day the disease ends (its last day), when known
export function endDay(record: Pick<DiseaseRecord, 'outbreakDay' | 'length' | 'processed' | 'day' | 'pausedDays'>) {
   if (record.outbreakDay === null || record.length === null) return null
   return record.outbreakDay + (record.processed - record.day) + record.pausedDays + record.length - 1
}

// Treatments: shorter (Bettruhe Flinker Difar −1, Donf −2), halved (Pilzflechte, rounded up), the weaker course
// (Lulanie, Xordai: full → weak, weak → cured), each never below the days already passed
export function shortened(length: number | null, day: number, days: number) {
   return length === null ? null : Math.max(day, length - days)
}
export function halved(length: number | null, day: number) {
   return length === null ? null : Math.max(day, Math.ceil(length / 2))
}
export function stepped(disease: Disease, record: Pick<DiseaseRecord, 'course' | 'day'>): { course: Course; length: number | null } | 'cured' {
   if (record.course !== 'full') return 'cured'
   const length = initialLength(disease, 'weak')
   return { course: 'weak', length: length === null ? null : Math.max(record.day, length) }
}

// Lungenpilz with Gulmond tea every day (AdK S. 304): the disease check may be repeated every three days, the ZK rising by
// 1 for each repeat after the first; a failed check means the weaker course, which ends within a week (7 days, app choice)
export function recheckAllowed(record: Pick<DiseaseRecord, 'course' | 'lastRecheckDay' | 'brokeOut'>, today: number | null) {
   if (record.course !== 'full' || !record.brokeOut) return false
   return today === null || record.lastRecheckDay === null || today - record.lastRecheckDay >= 3
}
// The ZK bonus of a repeat: 0 for the first, +1 for each earlier repeat
export const recheckBonus = (earlierRechecks: number) => Math.max(0, earlierRechecks)

// Belmart (AdK S. 19, 303): from the 2nd dose in the same week a 1W20 lower than the doses of this week means Belmartfieber
export const belmartDosesThisWeek = (doses: ReadonlyArray<number | null>, today: number) =>
   doses.filter((day) => day !== null && day > today - 7 && day <= today).length
export const belmartFeverByRoll = (dosesThisWeek: number, roll: number) => dosesThisWeek >= 2 && roll < dosesThisWeek

// Purpursucht (AdK S. 302): (earlier doses) × W6, any 6 makes one addicted
export const purpurAddicted = (rolls: readonly number[]) => rolls.some((roll) => roll === 6)

// A W20 cause chance ("1–16 auf W20")
export const infectedByRoll = (cause: { from?: number; to?: number }, roll: number) =>
   cause.from !== undefined && cause.to !== undefined && roll >= cause.from && roll <= cause.to
