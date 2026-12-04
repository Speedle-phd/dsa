# Archiv der Kräuter: optional rules, calendar and plant items (Phase 0)

source: Archiv der Kräuter (AdK), S. 275, 278, 284, 301; DSA5 Regelwerk, S. 10, 345, 398

## Summary

- Many AdK rules are **Fokusregeln**: optional, in levels (Stufe I, Stufe II builds on Stufe I).
  - Kräutersuche I (AdK S. 275), Kräutersuche in Regionen II (S. 278)
  - Haltbarmachung I and Haltbarkeit von Pflanzenteilen II (S. 284)
  - Sucht I (S. 301)
- The core rulebook's optional rules use the same switches since Dec 2026 (Talentgruppenprobe S. 184, Verrechnung bei Routineproben S. 185, Merkmalsproben S. 252, Patzertabelle für Zauber S. 258, Patzertabellen im Kampf S. 231–244, Weniger Regeneration S. 340).
- Without them the core rules apply, e.g. herbs keep three months (RW S. 345; AdK S. 284 "Haltbarkeit ohne Fokusregel").
- Shelf life and other durations need an in-game date. Neither book defines the calendar: the Regelwerk names the Twelve Gods (S. 10) and the Namenlose Tage (S. 398).

## Decisions

- User decisions (Nov 2026):
  - The GM switches the optional rules **per party**. A hero without a party has its own switches. Off = core rules.
  - (Dec 2026) The core rulebook's optional rules are switches too (no longer per browser); the panel groups them by book, then theme.
  - **A party calendar**: the GM sets and advances the date; a solo hero has its own date.
  - **The calendar layout**: the common Aventurian calendar, recorded as a user decision because the books don't define it. It has 12 god months of 30 days (Praios … Rahja), then 5 Namenlose Tage, 365 days a year, years in BF.
  - AdK content is entered as short de/en summaries in own words with `AdK S. …`.
- App choices, not user decisions:
  - A date is stored as a day number (0 = 1 Praios 0 BF). The client shows it as a date (`3. Peraine 1045 BF`).
  - A Stufe II rule only applies while its Stufe I and the book are on. The stored switch keeps its value, so turning the base rule back on restores it.
  - A hero in an active party uses the party's rules and date and cannot change its own (400); the switches are stored per hero for later.
  - Every switch is built since Dec 2026 (Kräutersuche in Regionen was the last). A rule of a book that is off is hidden in the panel; a Stufe II without its Stufe I is disabled with "Needs …".
  - Inventory entries of plants carry `herb { form: raw|preserved|product, obtainedDay, keepsUntilDay }`. Stacks only merge with the same state and days.

## Code

- Server:
  - `server/src/utils/bookRules.ts`: keys, requirements, `normalizeBookRules`, `effectiveBookRules`, `storedBookRules`, `applyCalendarAction` (+ test)
  - `server/src/utils/herbItem.ts`: plant item state, `sameHerbState`; used by `equipmentPurchase.ts` (+ test)
  - Models: `party.rules`, `party.calendarDay`, `stats.bookRules`, `stats.calendarDay`, `equipment[].herb`
  - `PUT /api/parties/:id/rules`, `POST /api/parties/:id/calendar`, `PUT /api/parties/:id/location` (GM only, `partyController.ts`); `GET /api/stats/book-context/:id` and `PUT /api/stats/book-settings/:id` (owner; `bookController.ts`); validation in `validations/bookValidation.ts`
- Client:
  - `client/src/features/books/`: `bookRules.ts` (keys, labels, pages, `ruleGroups` by book and theme), `aventurianCalendar.ts` (+ test), `bookApi.ts` (`useOptionalRules`), `gameWorldActions.ts`, `BookSettings.tsx` (game-world card), `DateChip.tsx` (date chip in the hero header and party heading), `OptionalRuleNotes.tsx` (read-only rule state in dialogs)
  - Shown on the party page (GM edits, members read) and on the settings page with a hero picker (`HeroBookSettingsPicker`; user request, Nov 2026). The Alchemy tab only links to it while the book is off.
