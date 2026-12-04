import type { BookRules } from '@/features/books/bookRules'
import type { DiseaseCourse, DiseaseDice, DiseaseInfo, RemedyRoute, RiskRow } from './diseaseApi'

export const routeLabels: Record<RemedyRoute, string> = { touch: 'Touching', inhale: 'Inhaling', eat: 'Eating' }

// Mirrors diseaseController.ts diseaseAllowed: core diseases always, AdK with `adk`, Sucht diseases with `addiction`
export const diseaseAllowed = (disease: Pick<DiseaseInfo, 'group'>, rules: BookRules | undefined) =>
   disease.group === 'core' || (disease.group === 'adk' ? Boolean(rules?.adk) : Boolean(rules?.addiction))

// Dice to throw for a damage value ('2W6' → 2 × W6); a fixed number needs none
export function diceToThrow(dice: DiseaseDice | null): { count: number; sides: number } | null {
   if (dice === null || typeof dice === 'number') return null
   const [count, sides] = dice.split('W').map(Number)
   return { count, sides }
}

// The row of a risk table half for one W20 (AdK S. 292–294)
export const riskRow = (rows: readonly RiskRow[], roll: number) => rows.find((entry) => roll >= entry.from && roll <= entry.to) ?? null

export const rangeLabel = (from: number, to: number) => from === to ? String(from) : `${from}–${to}`

// The course's damage in words, e.g. "1W6 SP per day from day 3; day 13: 2W6 SP"
export function damageSummary(course: DiseaseCourse, words: { perDay: string; perHour: string; everyDays: string; fromDay: string; day: string; none: string }) {
   const damage = course.damage
   if (!damage) return words.none
   const parts: string[] = []
   if (damage.dice !== null) {
      const per = damage.per === 'hour' ? words.perHour : damage.every ? words.everyDays.replace('{n}', String(damage.every)) : words.perDay
      parts.push(`${damage.dice} SP ${per}${damage.from ? ` ${words.fromDay.replace('{n}', String(damage.from))}` : ''}`)
   }
   for (const [day, dice] of Object.entries(damage.on ?? {})) parts.push(`${words.day.replace('{n}', day)}: ${dice} SP`)
   return parts.join('; ')
}
