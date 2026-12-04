# Archiv der Kräuter: Rauschmittel, Sucht and poisons (Phase 5)

source: Archiv der Kräuter (AdK), S. 154–158, 175–178 (drug recipes), S. 301–303 (Sucht, Fokusregel I); DSA5 Regelwerk, S. 341–342 (Gifte)

## Summary

- **Drugs work like poisons** (S. 301), with a few differences:
  - After each dose the player rolls **Zechen** (Vermeidung von Betäubung durch Rauschmittel).
    - Its QS raise the resistance for the poison check by 1 each.
    - A failed Zechen check lowers it by 1.
  - Then the **poison check** (RW S. 341): three attributes of 10 + level, FW = level, minus the victim's ZK or SK. If the poison check succeeds, the full effect applies; if it fails, the weaker one.
  - The hero may skip both checks and take the full effect.
  - Drugs never cause the status Vergiftet (regeneration stays normal).
  - Side effects apply with the full and the weaker effect.
  - **Overdose** is another dose while the drug still works: no poison check, the overdose effect applies.
- **Berauscht** (new condition):
  - Levels I–III: Zechen −1 per level.
  - At IV it becomes 1 level of Betäubung and 4 levels are removed; the rest stays. Book example: Mirhiban, 3 + 2 levels gives Betäubung I and Berauscht I.
  - It wears off by 1 level per 2 hours without new drugs.
  - More than 4 Betäubung from drugs doubles the time to lose each level above 4. This is shown as text, not tracked.
- **Addiction** (S. 301–302):
  - Each drug's "Sucht" line says when the check is due and how it is rolled:
    - a range on 1W20, on every n-th dose or from the 2nd dose in a month
    - a Selbstbeherrschung check, harder by the number of earlier doses (Schwarzer Wein)
    - overuse (Einbeerentrank: 2 doses on one day and more than 3 in a week; an overdose also addicts)
  - Addicts only get the weaker effect and the side effects, and need doses at intervals (e.g. 1 per 1W3 days).
  - Without a dose: withdrawal, all attributes −2 for 1W6 + level days, then −1 for level days.
  - Addiction counts as a complex disease. Special addictions (Ilaris-, Mibel-, Purpursucht) are described as diseases on S. 302.
- **Procurement and legality** (S. 302–303):
  - Illegal drugs need Gassenwissen, harder by half the level, the first time in a town; a failure wastes 6 hours.
  - Table of legality, where sold and the price per dose (S. 303).
- **Poisons** (RW S. 341–342): the GM rolls the poison check against the victim's ZK or SK. Weapon poisons go on a bladed or piercing weapon and work on the first undefended hit, for at most 5 attacks.

## Decisions

- User decisions (Nov 2026):
  - **Zechen modifies the drug's own resistance**: ZK, or SK for drugs resisted with Seelenkraft. The book only says "ZK".
  - **Conditions and timer**: taking a drug applies its condition levels and starts a running effect.
    - Conditions: Berauscht, Betäubung, Paralyse, Verwirrung, Entrückung.
    - The running effect shows the duration and the summary.
    - Attribute bonuses and other effects stay text.
  - **Berauscht**: a "2 hours passed (−1)" button, and a new in-game day ends Berauscht. The calendar has days only; the party calendar does this for every accepted member.
  - **Withdrawal is a reminder**: when the next dose is late by the calendar, the hero's addiction shows withdrawal with its duration. The attribute penalty is not applied to checks.
- App choices, not user decisions:
  - **Who rolls:**
    - The player rolls Zechen, the poison check (3 W20) and the addiction check in the app; the server computes the result from the rolls (as for all rolls).
    - The interval until an addict's next dose (e.g. 1W3 days) is rolled by the server.
  - **Data per drug:**
    - `server/src/utils/herbs/drugs.ts`: condition levels of the full and weaker effect, relief (Quinja-Schnaps, Aufputschmittel remove Betäubung I), the addiction rule and the dose interval, from the recipe pages.
    - Schleieröffner's "Betäubung I after waking" and Schwarzer Weihrauch's Entrückung count at once.
    - Statuses (Bewusstlos) and attribute changes are not applied.
  - **Overdose:** the app sees one by a running effect of the same drug. An overdose adds no conditions (its effects are in the summary); its dose counts for addiction.
  - **Alchemical drugs** have the brew's QS as their level.
  - **Book inconsistency:** Feuerschlick uses its recipe pages (1–4 / 1–3 on every dose, 1 dose per 3 days) where the Ilaris-Sucht box (S. 302) says "from the 2nd dose, every 1W3 days".
  - **Mibel-Absud** has no dose interval; Mibelsucht strikes "every day until the next dose", so the app needs a daily dose.
  - **Without a calendar,** doses are counted but not dated: the monthly and weekly rules count all doses, and withdrawal cannot be detected.
  - **Poisons:**
    - Weapon poisons of Archiv der Kräuter (Art "… Waffengift …") use the core weapon-poison flow.
    - Every poison's use dialog has a "Giftprobe gegen ein Ziel" tool: the GM gives the target's ZK or SK and the tool rolls the check and shows which effect applies. Nothing is stored; targets are usually NPCs.
  - **Gassenwissen:** half the level is rounded down (in the hero's favour, as for recipes on S. 144).
  - **Not built:**
    - drugs in the store (prices and legality are on the recipe cards)
    - the special addictions as diseases: built in Phase 6 ([diseases.md](diseases.md))
    - attribute penalties during withdrawal

## Code

- Server:
  - `server/src/utils/herbs/drugs.ts`:
    - `drugRules`, `drugAvailability`
    - `poisonCheck`, `zechenResistanceBonus`, `applyDrugConditions`
    - `addictionCheckDue`, `overused`, `addictedByRoll`, `inWithdrawal`
    - tests in `drugs.test.ts`, including the Mirhiban example
  - `controllers/drugController.ts`:
    - `POST /api/stats/take-drug/:id` (Zechen result + three W20, or `mode: 'full'`)
    - `POST /api/stats/addiction-check/:id` (only when the dose made one due: `checkPending`)
    - `soberOnNewDay` (solo calendar in `bookController`, party calendar in `partyController`)
  - `stats.addictions` (drug, doses as in-game days, addicted, nextDoseBy, checkPending)
  - Book rule switch `addiction` (needs `adk`)
  - `consumables.ts`: weapon poisons of the book
- Client:
  - `features/herbs/TakeDrugDialog.tsx` (opened by `ItemUseDialog` in `ConsumeDialog.tsx` for drugs when the switch is on)
  - `DrugStatus.tsx` (Alchemy tab: Berauscht, addictions, withdrawal)
  - `PoisonCheckTool.tsx` + `poisonRules.ts` (+ test)
  - `drugApi.ts`
  - Zechen −Berauscht in `checkState.ts`
  - "Sold in" and the Gassenwissen note on the recipe cards
