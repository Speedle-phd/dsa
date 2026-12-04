import { describe, expect, it } from 'vitest'
import {
   addictedByRoll, addictionCheckDue, applyDrugConditions, drugRules, inWithdrawal, overused, poisonCheck, zechenResistanceBonus,
} from './drugs'
import { recipes } from './recipeCatalog'

describe('drugs (AdK S. 301–303)', () => {
   it('covers every drug recipe and nothing else', () => {
      const drugs = recipes.filter((recipe) => recipe.kind === 'rauschmittel' || recipe.kind === 'alchimistischesRauschmittel').map((recipe) => recipe.key).sort()
      expect(Object.keys(drugRules).sort()).toEqual(drugs)
   })

   it('Berauscht IV turns into Betäubung (book example: Mirhiban, 3 + 2 levels)', () => {
      expect(applyDrugConditions({ Berauscht: 3 }, { Berauscht: 2 })).toEqual({ Berauscht: 1, Betäubung: 1 })
      expect(applyDrugConditions({}, { Berauscht: 4 })).toEqual({ Berauscht: 0, Betäubung: 1 })
      // relief first, never below 0; conditions stop at IV
      expect(applyDrugConditions({ Betäubung: 0 }, { Berauscht: 2 }, { Betäubung: 1 })).toEqual({ Betäubung: 0, Berauscht: 2 })
      expect(applyDrugConditions({ Betäubung: 4 }, { Betäubung: 2 })).toEqual({ Betäubung: 4 })
   })

   it('poison check: attributes 10 + level, FW = level, minus the resistance (RW S. 341)', () => {
      // level 5, ZK 3: targets 12, FW 5 → 14/12/12 spends 2: success (full effect)
      expect(poisonCheck(5, 3, [14, 12, 12])).toEqual({ success: true, target: 12 })
      // 16/15/12 spends 7 > 5: failure (weaker effect)
      expect(poisonCheck(5, 3, [16, 15, 12])?.success).toBe(false)
      // Doppel-1 / Doppel-20
      expect(poisonCheck(1, 20, [1, 1, 20])?.success).toBe(true)
      expect(poisonCheck(6, 0, [20, 20, 1])?.success).toBe(false)
      expect(poisonCheck(3, 2, [0, 5, 5])).toBeNull()
   })

   it('Zechen: QS add to the resistance, a failure costs 1', () => {
      expect(zechenResistanceBonus({ success: true, quality: 3 })).toBe(3)
      expect(zechenResistanceBonus({ success: false, quality: 0 })).toBe(-1)
   })

   it('addiction checks fall due as printed', () => {
      // Cheriacha: every 5th dose
      expect(addictionCheckDue(drugRules.Cheriacha.addiction, [1, 2, 3, 4], 10)).toBe(false)
      expect(addictionCheckDue(drugRules.Cheriacha.addiction, [1, 2, 3, 4, 5], 10)).toBe(true)
      // Mibel-Absud: from the 2nd dose in the same month (months of 30 days)
      expect(addictionCheckDue(drugRules['Mibel-Absud'].addiction, [5], 5)).toBe(false)
      expect(addictionCheckDue(drugRules['Mibel-Absud'].addiction, [5, 20], 20)).toBe(true)
      expect(addictionCheckDue(drugRules['Mibel-Absud'].addiction, [5, 40], 40)).toBe(false)
      // Boronwein: 16–20 on 1W20
      const boron = drugRules.Boronwein.addiction
      expect(boron.kind === 'roll' && [addictedByRoll(boron, 15), addictedByRoll(boron, 16)]).toEqual([false, true])
   })

   it('Einbeerentrank: 2 doses on one day and more than 3 in a week', () => {
      expect(overused([10, 11, 12, 12], 12)).toBe(true)
      expect(overused([10, 12, 12], 12)).toBe(false)
      expect(overused([1, 2, 3, 12, 12], 12)).toBe(false)
   })

   it('withdrawal once the next dose is late', () => {
      const record = { drug: 'Rahjasine', doses: [10], addicted: true, nextDoseBy: 12 }
      expect(inWithdrawal(record, 12)).toBe(false)
      expect(inWithdrawal(record, 13)).toBe(true)
      expect(inWithdrawal({ ...record, addicted: false }, 13)).toBe(false)
   })
})
