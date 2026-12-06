# Heldenerschaffung (15 Schritte)

source: DSA5 Regelwerk, S. 37–57

## Summary

- Creation is paid from an AP-Konto whose size depends on the Erfahrungsgrad (S. 38–39).
- The balance may go negative during creation. At the end it must be ≥ 0 and ≤ 10 (S. 38, 56).
- Vorteile max 80 AP, Nachteile max 80 AP, for every EG (S. 39, 46).
- Every hero starts with 3 Schips, attributes at 8 and Kampftechniken at 6 (S. 39, 43, 45).

## Values / formulas

| #   | Schritt            | What happens                                                              | AP                                                             | Page           |
| --- | ------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------- |
| 1   | Heldenkonzept      | pick a concept; Zauberer/Geweihter need the matching Vorteil              | –                                                              | 38             |
| 2   | Erfahrungsgrad     | sets AP-Konto and caps                                                    | –                                                              | 38–39          |
| 3   | Spezies            | LE/SK/ZK/GS Grundwerte, attribute modifiers                               | 0/18/0/61                                                      | 40, 87–94      |
| 4   | Kultur             | Muttersprache (Sprache III) and Ortskenntnis free; optional Kulturpaket   | 0 or package cost                                              | 40–42, 95–126  |
| 5   | Eigenschaften      | buy points above 8; stay within max value and max sum                     | E column                                                       | 43–44          |
| 6   | Profession         | optional Professionspaket (talents, Kampftechniken, SF, spells/liturgies) | package cost                                                   | 44–45, 127–160 |
| 7   | Vor-/Nachteile     | ≤ 80 AP each                                                              | see [advantages-disadvantages.md](advantages-disadvantages.md) | 46–49          |
| 8   | Steigerungen       | activate and raise skills per Kostentabelle                               | A–D                                                            | 50             |
| 9   | Kampftechniken     | calculate AT/PA/FK                                                        | B–D                                                            | 51             |
| 10  | Sonderfertigkeiten | prerequisites + AP (incl. Tradition for casters/priests)                  | per SF                                                         | 51–55          |
| 11  | Letzte Anpassungen | balance the account, keep ≤ 10 AP                                         | –                                                              | 56             |
| 12  | Basiswerte         | LeP, AsP, KaP, SK, ZK, AW, INI, GS                                        | –                                                              | 56–57          |
| 13  | Ausrüstung         | buy equipment                                                             | –                                                              | 363–382        |
| 14  | Startalter         | –                                                                         | –                                                              | –              |
| 15  | Name               | –                                                                         | –                                                              | –              |

Eigenschaftspakete (S. 43–44): the packages cost 540 AP (sum 100, no value above 14), 555 AP (one 15) or 570 AP (two 15s).

Caster/priest caps (S. 45):

- Active spells ≤ the EG limit. Fremdzauber (from another tradition) ≤ the EG limit (0–6, see [experience.md](experience.md)).
- Priests may only take general liturgies and those of their own church.
- Priests of the Zwölfgötter must buy the Zwölf Segnungen during creation.

Traditions (S. 53–54), AP: Elfen 125, Gildenmagier 155, Hexen 135; Boron 130, Hesinde 130, Peraine 110, Phex 150, Praios 130, Rondra 150.

## Edge cases

- Professionspakete are built for EG Erfahren. Other EGs may adjust them, but must respect the EG caps (S. 45).
- Uncommon Kulturen/Professionen or untypical Vor-/Nachteile need the Spielleiter's approval (S. 40–41, 44).
- Zukauf of LeP/AsP/KaP is not allowed during creation (S. 56).

## More rules (S. 40–59)

- Attributes start at 8; species modifiers change only the maximum (S. 43, 88). Kulturpaket and Professionspaket are bought as a whole; package prerequisites (Zauberer/Geweihter, Tradition, required advantages) are paid separately (S. 44–45, 128).
- Professions may be modified: lowering a package value saves its AP, raising costs AP within the EG caps (S. 45, "Professionen modifizieren").
- Start money 750 Silbertaler (optional ±200 S per EG step from Erfahren), start age by species and EG (free or rolled), birth date roll, name from the culture's suggestions (S. 58–59). Background prompts without rules (S. 60–61).
- Species: [species.md](species.md). Cultures: [cultures.md](cultures.md).

## Implemented guided creation (Nov 2026)

- Dashboard "Create hero" starts a server-side draft (`CreationDraft` model); "Quick create" keeps the old free-text form. Unfinished drafts are listed on the dashboard.
- Page `/create/:draftId` (`pages/HeroCreation.tsx`, steps in `client/src/features/creation/`): sticky header with the AP balance (green 0–10, amber above, red below 0), chips for Vorteile/Nachteile x/80, attribute sum and spells, and a breadcrumb of nine sections (done ✓, open GM approval ?, rule problem !). On phones the breadcrumb is a "Step n/9" menu.
- Sections: Erfahrungsgrad, Spezies (+ maximum choice), Kultur (mother tongue, Ortskenntnis, script, package), Eigenschaften, Profession (own name for now), Vor-/Nachteile, Fertigkeiten (talents, combat techniques, spells and Zaubertricks for casters), Sonderfertigkeiten & Sprachen, Abschluss (name, sex, age roll, background, base values with breakdown, open points, "Create hero").
- The server recomputes everything on every save (`utils/creation/creationLedger.ts`): costs per section, caps, violations, GM-approval warnings, derived values. "Finish" refuses while anything is open and writes the hero: `experience.base` = EG AP, disadvantage AP as `disadvantageCredit` + `entryCredits`, purchases as `entryPurchases`, all talents active (FW 0, S. 25), species base values, 750 S.
- Endpoints: `GET /api/creation/reference`, `GET/POST /api/creation/drafts`, `GET/PUT/DELETE /api/creation/drafts/:id`, `POST /api/creation/drafts/:id/finish`.

### Decisions

- Species recommendations (S. 91, 94), Dec 2026 (user request: improve the step): the advantages step lists them in their own card, each added with one click (subject and Stufe filled) or skipped with a "GM agrees" box. An entry the book recommends for the species needs no further GM approval (Dunkelsicht's "only if automatic or recommended", the Tulmadron immunity). App choice, not a user decision: a higher level meets a recommended level (Dunkelsicht II counts for Dunkelsicht I); the higher level itself still needs the GM.
- User decision, Nov 2026: **"GM approved" on the Finish step.** With the box ticked, the hero can be created despite rule points (maximums, requirements, attribute sum, the 80 AP limits, unapproved unusual choices, missing choices).
   - Still blocking: the AP account (negative or more than 10 AP left, S. 38, 56). App choice: species, culture and name are still required, and entries unknown to the catalog cannot be turned into a hero.
   - The ledger returns `blocking` (what stops "Create hero") and `waived`; unapproved unusual choices read "Unusual choice: …" once waived. The hero keeps the waived points (`char.creationApproval`), shown in the Chronicle as "Created with GM approval".
   - Code: `creationLedger.waivable`, `draft.gmApproved`, `creationController.finishCreationDraft`; tests in `creationLedger.test.ts`.
- User decisions, Nov 2026: server-side draft; all species, cultures and professions in phases (own profession from the start); a liturgy catalog for priests; culture bonuses and profession values add up (archetype Allacaya: Fährtensuchen 7 + 1 = 8), every value stays editable and lowering refunds (S. 45), EG caps apply to the total.
- App choices, not user decisions:
   - FW cap during creation = the lower of the EG maximum and highest check attribute + 2 (S. 39); the same for spells (spell maximum) and combat techniques (Leiteigenschaft + 2).
   - The EG limit "Zauber bzw. Liturgien" (S. 39) counts Zaubersprüche and Rituale only. Hexenflüche and Elfenlieder do not count, like Zaubertricks. The profession packages list them under Sonderfertigkeiten, not under Zauber ("Flüche für insgesamt N AP", S. 148–149; Freundschaftslied, S. 145). User decision, Nov 2026: S. 281 ("in allen Belangen wie Spruchzauber") could also be read the other way.
   - GM approvals (unusual culture, entries with an approval note, skipped "dringend empfohlen" species entries) are checkboxes; an unchecked one blocks "Finish".
   - The 80 AP advantage limit is enforced only during creation (S. 39, 46), not on purchases afterwards.
   - Finish without a database transaction (the app runs without a replica set): if the stats cannot be saved, the new character is deleted again.
   - Start age default = the table's base value when no age is entered; start money always 750 S (the optional EG rule is not applied).
- Professions (Phases 2–3, Nov 2026): all 16 worldly and 9 caster professions with variants, see [professions.md](professions.md). The package price is charged as a whole; package values are the base (lowering refunds); choice slots (combat techniques, Zaubertricks, specialization application) are open points until chosen; package SF and combat SF are granted, their attribute prerequisites and the package's required advantages/SF/disadvantages/species are checked; a variant's culture/sex limit is a rule problem, an unusual profession for the culture a GM approval.
- App choices, not user decisions (professions):
   - The language budget ("Sprachen (und Schriften) für insgesamt N AP") pays the languages (and scripts, incl. the culture's script) the hero buys, up to N AP; unused budget is not refunded. The witches' curse budget works the same for Hexenflüche.
   - Package spells and package Zaubertricks are recorded with `paidAP` 0 on the hero (part of the profession price); raising a package spell records only the extra cost.
   - Package combat SF go to `combatSpecialAbilities` without `combatAbilityPurchases` (no refund on removal).
   - Entries the hero already has (granted by species, culture or profession — e.g. Rabenhexe: Flugsalbe, Vertrautenbindung; elf: Zauberer — the mother tongue, the culture script, or chosen before) are hidden in the pickers and flagged by the server as "already part of the hero or chosen twice", which blocks Finish. Entries with a specification (Ortskenntnis, Begabung …) count as duplicates only with the same specification.
   - Talents: all are active from FW 0 (S. 25); package talents start at their package value; raising costs only the S. 50 steps, lowering a package value refunds. Finish writes all 59 talents as numbers.
   - The Fertigkeitsspezialisierung is stored as `Fertigkeitsspezialisierung (<talent key>: <application>)`, the catalog's format.
- Priests (Phase 4, Nov 2026): 6 priest professions with variants, liturgy rows and Segnungen in the Skills step, see [../karma/liturgies.md](../karma/liturgies.md). The EG limit for "Zauber/Liturgien" (S. 39) is counted separately for spells and for liturgies (app choice). Priests of the Twelve must have Die Zwölf Segnungen (S. 324); the package includes them.
- Combat special abilities (Nov 2026): bought in the "Special abilities & languages" step besides the package ones (S. 51–55). Each level is its own entry ("Finte II" needs "Finte I"); attribute and talent prerequisites (S. 54–55) are checked on the final values. Finish records them as purchases, so removing one on the hero page refunds its AP.
- Archetypes (Phase 5, Nov 2026): the twelve example heroes (S. 62–85) start a filled Erfahren draft ("From an archetype" on the hero list, `utils/creation/archetypeCatalog.ts`). The printed values are taken as they are and checked like any draft:
   - Allacaya balances to 0 AP and her derived values match the book (LeP 28, AsP 35, SK 2, ZK 0, AW 8, INI 13, GS 8, Schips 2).
   - Remaining AP: Allacaya 0, Korgrimm −71, Thallian +27, Irinja 0, Belima −2, Orestas +18, Elwene −26, Selim −9, Nevinia −10, Wulfgrimm +10, Ylwa −27, Gonzalo 0. Allowed is 0 to +10 (S. 38, 56).
   - Allacaya, Irinja and Gonzalo balance; Wulfgrimm is within the limit but blocked by Wettervorhersage. The others do not add up in print. Their attributes, combat techniques and all 59 talents match the stat blocks, and the species, culture package and profession prices behind them match the book (spot-checked for Korgrimm: Zwerg 61, Erzzwerge 34, Krieger 216). Examples: Wulfgrimm's Menschenkenntnis 0 is below his package 2, and his Wettervorhersage needs Wildnisleben 4 with 3 printed. The player resolves the rest in the wizard.
   - Fixed Nov 2026: Stoffbearbeitung was missing from five archetypes (Thallian, Elwene, Selim, Gonzalo 1; Wulfgrimm 8), so the wizard lowered it to 0 and refunded the AP.
   - Not printed and left open: the application of the Fertigkeitsspezialisierung, GM approvals. Mohisch (Orestas) is missing from the language catalog. Elwene has no choice technique at 10 (S. 159): the first option is chosen and lowered to 6.
   - Equipment and money of the archetypes are not copied; start money is the usual 750 S.
- Not yet: looks tables.
- Start money (Dec 2026, user report): 750 S (S. 58) + 250 S per Reich level (S. 168) − 250 S per Arm level (S. 170), never below 0; Arm III gets no money and a worn Kleidungspaket (Unfrei) (`startTables.ts` `creationMoney`, shown on the Finish step, tests).

## Open questions

- The worked example has two arithmetic slips (S. 46): Louisa 560 − 225 printed as 329; Chris's step 7 printed as 3 AP. Tests follow the arithmetic.
