// Rauschmittel and Sucht (Archiv der Kräuter, S. 301–303; Fokusregel I, switch `addiction`). Drugs work like poisons
// (RW S. 341): Zechen first, then the poison check; the hero may skip both and take the full effect.
// source: AdK S. 154–158 (Pflanzliche Rauschmittel), S. 175–178 (Alchimistische Rauschmittel), S. 301–302 (rules)

export const drugConditions = ['Berauscht', 'Betäubung', 'Paralyse', 'Verwirrung', 'Entrückung', 'Furcht'] as const
export type DrugCondition = (typeof drugConditions)[number]
export type ConditionLevels = Partial<Record<DrugCondition, number>>

// When the addiction check is due and how it is rolled (each drug's "Sucht" line):
// roll: addicted on `from`–`to` on 1W20, due on every `every`-th dose (or from the 2nd dose in a month, Mibel-Absud);
// selfControl: Selbstbeherrschung, harder by the number of earlier doses (Schwarzer Wein);
// overuse: addicted after 2+ doses on one day and more than 3 in a week (Einbeerentrank)
export type AddictionRule =
   | { kind: 'roll'; from: number; to: number; every?: number; fromSecondInMonth?: boolean }
   | { kind: 'selfControl' }
   | { kind: 'overuse' }

// An addict needs `doses` doses every `days` days (a number or dice such as "1W3") to avoid withdrawal (S. 302)
export type DoseNeed = { doses: number; days: number | '1W3' | '1W6' }

export type DrugRule = {
   // Conditions of the full effect / the weaker effect; relief = levels the drug removes (Quinja-Schnaps, Aufputschmittel)
   full: ConditionLevels
   weak: ConditionLevels
   relief?: ConditionLevels
   // The drug prints one effect only (no weaker one): the weaker effect is the same, relief included
   single?: boolean
   addiction: AddictionRule
   need: DoseNeed
}

const every = (from: number, to: number, nth = 1): AddictionRule => ({ kind: 'roll', from, to, every: nth })

// Condition levels named in the full / weaker effect; everything else (attribute bonuses, statuses, skill modifiers)
// stays in the summary. App choices: Schleieröffner's "Betäubung I after waking" and Weihrauch's Entrückung count at once;
// Feuerschlick uses its recipe page values (S. 176–177) where the Ilaris-Sucht box (S. 302) differs.
export const drugRules: Record<string, DrugRule> = {
   Beruhigungsmittel: { full: {}, weak: {}, addiction: every(1, 2), need: { doses: 1, days: 3 } },
   Boronwein: { full: { Betäubung: 2 }, weak: { Betäubung: 1, Berauscht: 1 }, addiction: every(16, 20), need: { doses: 1, days: '1W3' } },
   Cheriacha: { full: { Berauscht: 2 }, weak: { Berauscht: 1 }, addiction: every(1, 2, 5), need: { doses: 1, days: '1W6' } },
   'Dornrosenöl': { full: {}, weak: {}, addiction: every(1, 5), need: { doses: 1, days: '1W3' } },
   Einbeerentrank: { full: {}, weak: {}, addiction: { kind: 'overuse' }, need: { doses: 1, days: '1W6' } },
   'Ilmenblatt-Rauchpäckchen': { full: { Berauscht: 1 }, weak: { Berauscht: 1 }, addiction: every(1, 1, 10), need: { doses: 1, days: '1W6' } },
   Lotoswein: { full: { Verwirrung: 1, Betäubung: 1 }, weak: { Betäubung: 1 }, addiction: every(1, 2, 5), need: { doses: 2, days: '1W6' } },
   'Marbos Odem': { full: { Betäubung: 2 }, weak: { Betäubung: 1 }, addiction: every(1, 5), need: { doses: 1, days: 2 } },
   // Mibelsucht (S. 302) strikes every day without a dose (app reading of "jeden Tag … bis zur nächsten Anwendung")
   'Mibel-Absud': { full: {}, weak: {}, addiction: { kind: 'roll', from: 1, to: 15, fromSecondInMonth: true }, need: { doses: 1, days: 1 } },
   'Moarana-Liebessaft': { full: { Berauscht: 1 }, weak: { Berauscht: 1 }, addiction: every(1, 2), need: { doses: 1, days: '1W3' } },
   'Quinja-Schnaps': { full: { Berauscht: 2 }, weak: { Berauscht: 1 }, relief: { Betäubung: 1 }, addiction: every(1, 5, 4), need: { doses: 1, days: '1W3' } },
   Rahjasine: { full: { Berauscht: 2 }, weak: { Berauscht: 1 }, addiction: every(1, 2), need: { doses: 1, days: 2 } },
   Samthauch: { full: { Berauscht: 2 }, weak: { Berauscht: 1 }, addiction: every(1, 2), need: { doses: 1, days: 3 } },
   'Schleieröffner': { full: {}, weak: { Betäubung: 1 }, addiction: every(1, 1), need: { doses: 1, days: '1W3' } },
   'Schwarzer Pfeffer': { full: { Betäubung: 1 }, weak: {}, addiction: every(1, 1, 10), need: { doses: 1, days: '1W3' } },
   'Schwarzer Weihrauch': { full: { Entrückung: 1 }, weak: { Betäubung: 2, Entrückung: 1 }, addiction: every(1, 3), need: { doses: 1, days: '1W3' } },
   'Schwarzer Wein': { full: { Betäubung: 1 }, weak: { Betäubung: 1 }, addiction: { kind: 'selfControl' }, need: { doses: 1, days: '1W3' } },
   Aufputschmittel: { full: {}, weak: {}, relief: { Betäubung: 1 }, single: true, addiction: every(1, 4), need: { doses: 1, days: 3 } },
   Drachentrunk: { full: {}, weak: {}, addiction: every(1, 2, 3), need: { doses: 2, days: '1W3' } },
   'Dreh-Öl': { full: {}, weak: {}, addiction: every(1, 5), need: { doses: 1, days: '1W6' } },
   'Feuerschlick-Essenz': { full: {}, weak: {}, addiction: every(1, 4), need: { doses: 1, days: 3 } },
   'Feuerschlick-Pulver': { full: {}, weak: {}, addiction: every(1, 3), need: { doses: 1, days: 3 } },
   Katzenaugensalbe: { full: {}, weak: {}, addiction: every(1, 2), need: { doses: 1, days: 3 } },
   Regenbogenstaub: { full: {}, weak: {}, addiction: every(1, 5), need: { doses: 1, days: 3 } },
}

export const drugRuleFor = (name: string) => drugRules[name] ?? null

// Where a drug is sold (AdK S. 303, "erhältlich in"; seen from Middle and Northern Aventuria). Regenbogenstaub is not listed.
export const drugAvailability: Record<string, string> = {
   Aufputschmittel: 'fast ganz Aventurien', Beruhigungsmittel: 'fast ganz Aventurien', Boronwein: 'Südaventurien, Gareth',
   Cheriacha: 'ganz Südaventurien', 'Dornrosenöl': 'Aranien', Einbeerentrank: 'ganz Nord- und Mittelaventurien',
   'Feuerschlick-Essenz': 'Aranien', 'Feuerschlick-Pulver': 'Aranien', 'Ilmenblatt-Rauchpäckchen': 'fast überall',
   Katzenaugensalbe: 'fast ganz Aventurien', Lotoswein: 'nur bei al’anfanischen Borongeweihten', 'Marbos Odem': 'Südaventurien',
   'Mibel-Absud': 'bei Alchimisten', 'Moarana-Liebessaft': 'Horasreich, Meridiana', 'Quinja-Schnaps': 'Südaventurien',
   Rahjasine: 'Bornland, Tobrien', Samthauch: 'Südaventurien', 'Schleieröffner': 'fast ganz Aventurien',
   'Schwarzer Pfeffer': 'in allen größeren Städten', 'Schwarzer Weihrauch': 'fast ganz Aventurien',
   'Schwarzer Wein': 'Aranien, sonst vereinzelt nahe Kulten', Drachentrunk: 'an Akademien, bei Alchimisten', 'Dreh-Öl': 'bei Druiden und Hexen',
}

// source: DSA5 Regelwerk, S. 341 (Giftprobe: three attributes of 10 + level, FW = level, modified by ZK or SK of the
// victim); AdK S. 301 (Zechen QS add to the resistance, a failed Zechen costs 1; user decision, Nov 2026: Zechen modifies
// the drug's own resistance, ZK or SK). A successful poison check means the full effect.
export function poisonCheck(level: number, resistance: number, rolls: readonly number[]) {
   if (rolls.length !== 3 || rolls.some((roll) => !Number.isInteger(roll) || roll < 1 || roll > 20)) return null
   const target = 10 + level - resistance
   const spent = rolls.reduce((sum, roll) => sum + Math.max(0, roll - target), 0)
   const ones = rolls.filter((roll) => roll === 1).length
   const twenties = rolls.filter((roll) => roll === 20).length
   // Doppel-1 succeeds and Doppel-20 fails regardless of the remaining points (RW S. 24)
   const success = twenties >= 2 ? false : ones >= 2 ? true : level - spent >= 0
   return { success, target }
}

export const zechenResistanceBonus = (zechen: { success: boolean; quality: number }) => zechen.success ? Math.max(1, zechen.quality) : -1

// Adds condition levels and applies Berauscht IV (S. 301): every 4 levels of Berauscht become 1 level of Betäubung,
// the rest stays (3 + 2 = 5 → Betäubung +1, Berauscht 1). Relief removes levels first (it never goes below 0).
export function applyDrugConditions(current: Record<string, number>, add: ConditionLevels, relief: ConditionLevels = {}) {
   const next: Record<string, number> = { ...current }
   for (const [condition, levels] of Object.entries(relief)) next[condition] = Math.max(0, (next[condition] ?? 0) - (levels ?? 0))
   for (const [condition, levels] of Object.entries(add)) next[condition] = (next[condition] ?? 0) + (levels ?? 0)
   const intoxication = next.Berauscht ?? 0
   if (intoxication >= 4) {
      next.Betäubung = (next.Betäubung ?? 0) + Math.floor(intoxication / 4)
      next.Berauscht = intoxication % 4
   }
   // Conditions stop at IV (RW S. 31)
   for (const condition of drugConditions) if (next[condition] !== undefined) next[condition] = Math.min(4, next[condition])
   return next
}

// The hero's record of one drug: doses as in-game days (null without a calendar), the addiction and the next dose due
export type AddictionRecord = { drug: string; doses: Array<number | null>; addicted: boolean; nextDoseBy: number | null; checkPending?: boolean }

const sameMonth = (a: number, b: number) => Math.floor(a / 30) === Math.floor(b / 30) && Math.floor(a / 365) === Math.floor(b / 365)

// Is the addiction check due for this dose (the dose is already counted in `doses`)?
export function addictionCheckDue(rule: AddictionRule, doses: ReadonlyArray<number | null>, today: number | null) {
   if (rule.kind === 'selfControl') return true
   if (rule.kind === 'overuse') return false
   if (rule.fromSecondInMonth) {
      if (today === null) return doses.length >= 2
      return doses.filter((day) => day !== null && sameMonth(day, today)).length >= 2
   }
   return doses.length % (rule.every ?? 1) === 0
}

// Einbeerentrank (S. 155): 2 or more doses on one day and more than 3 in a week make one addicted (no roll)
export function overused(doses: ReadonlyArray<number | null>, today: number | null) {
   if (today === null) return false
   const sameDay = doses.filter((day) => day === today).length
   const week = doses.filter((day) => day !== null && day > today - 7 && day <= today).length
   return sameDay >= 2 && week > 3
}

export const addictedByRoll = (rule: Extract<AddictionRule, { kind: 'roll' }>, roll: number) => roll >= rule.from && roll <= rule.to

// Withdrawal (S. 302): 1W6 + level days with all attributes −2, then `level` days with −1. Due when the next dose is late.
export const inWithdrawal = (record: AddictionRecord, today: number | null) =>
   record.addicted && today !== null && record.nextDoseBy !== null && today > record.nextDoseBy
