# Magic woods and wooden tradition artefacts (Phase 8)

source: Archiv der Kräuter (AdK), S. 305–306 (Magische und magieaffine Hölzer), S. 306–308 (Traditionsartefakte aus Holz: crafting, complexity, wood table, costs), S. 309–310 (wood effects per artefact), S. 311–312 (artefact weapons); DSA5 Regelwerk, S. 275–278 (Magierstab), S. 281 (Flugsalbe), S. 26–27 (Sammelprobe)

## Summary

### Woods (S. 307–308)

| Wood | Herstellung-Probe | Price per Stein | Affinities |
|---|---|---|---|
| Ahorn | +1 | 1 S | Luft, Einfluss |
| Baum der Reisenden | −2 | 8 S | Limbus |
| Blutulme | −1 | 9 S | Kraft, Antidämonisch |
| Bosparanie | ±0 | 1.5 S | Antimagie |
| Dryadenholz | ±0 | 50 S | Humus |
| Eisenbaum | −2 | 12 S | Verwandlung |
| Geisterbuche | −2 | 5 S | Geister, Dämonen |
| Mammutbaum | −1 | 4 S | Humus |
| Mistel | −2 | 10 S | Humus, Einfluss |
| Mohagoni | ±0 | 7 S | Geister |
| Satuariensbusch | −2 | 12 S | Humus, Hexen |
| Steineiche | −1 | 5 S | Feenwesen |
| Walnussbaum | ±0 | 2 S | Einfluss |
| Weißdorn | −2 | 12 S | Einfluss, Antimagie |
| Zyklopenzeder | +1 | 5 S | Feenwesen |

### Effects on the two artefacts the app has (S. 309–310)

The effects work only while the artefact is held in at least one hand (S. 308).

| Wood | Magierstab | Fluggerät |
|---|---|---|
| Baum der Reisenden | Sphären checks +1; botch on 19–20 for Sphären | 10 % faster, +5 Stein load, +1 AsP to start flying |
| Blutulme | +3 VP | Fliegen +1 |
| Bosparanie | Antimagie −2 AsP; other magic +1 AsP; each tradition-artefact SF +1 VP except Bindung, Volumenerweiterung, Merkmalsfokus (Antimagie) | +1 AsP for all magic except Antimagie (general note) |
| Dryadenholz | +4 VP; no Ewige Flamme or Flammenschwert | — |
| Eisenbaum | Verwandlung +2; botch on 18–20 for Verwandlung; +1 TP, Bruchfaktor +3 | +1 TP, Bruchfaktor +3 (general note) |
| Geisterbuche | Dämonisch −1 AsP; every other Merkmal +1 AsP | 25 % faster |
| Mammutbaum | Elementar (Humus) −1 AsP, Elementar (Eis) +3 AsP; each tradition-artefact SF +1 VP | — |
| Mistel | — | Einfluss and Heilung −1 AsP; every other Merkmal +2 AsP |
| Mohagoni | spirit-contact checks +1 (text); Antimagie +1 AsP | the same |
| Satuariensbusch | demons can suffer Furcht (text) | the same |
| Steineiche | +1 TP, Bruchfaktor +4, fireproof (text); Flammenschwert 2 instead of 3 AsP and 6 instead of 7 VP; attracts lightning (text) | — |
| Walnussbaum | Einfluss −2 AsP; −2 VP | — |
| Weißdorn | banishing Feen +1 (text) | the same |
| Zyklopenzeder | Verwandlung and Illusion +1; Elementar −3 | the same |
| Ahorn | — | — |

The other columns (Alchimistenschale, Schelmenspielzeug, Seeleninstrument, Sippenchronik, Zauberinstrument, Zauberstecken) are in the data as reference text only.

### Making and buying (S. 306–308)

- Crafting is a Holzbearbeitung Sammelprobe with 7 attempts (the Herstellung-Probe), modified by the wood. The interval depends on the type (S. 307): staff, Hexenbesen and Wanderstab 6 hours.
- Complexity (S. 307): primitive needs only the talent, simple needs the application (usually a SF), complex also a Berufsgeheimnis. Magierstab, Hexenbesen and Wanderstab are primitive.
- Price: the wood's price per Stein. A custom-made, decorated artefact costs about 375 S + material (S. 308); the book gives no other prices.
- Weapons (S. 311–312): Hexenbesen (i) Stangenwaffen 1W6+2, KK 15, −1/−3, mittel; Wanderstab (2H) Stangenwaffen 1W6+1, GE/KK 15, 0/+2, lang; both 0.75 Stein. Improvised weapons (i): a 19 already needs a botch confirmation, the defender gets +2.

### Terms

German book terms kept in the UI (no verified English): Herstellung-Probe ("Crafting check" in English mode), Volumenpunkte (VP, "volume points"), Fluggerät, Magierstab and the artefact kinds.

## Decisions

- User decisions (Nov 2026):
  - **Scope**: wood effects for the Magierstab (Gildenmagier) and the witch's flying device (Hexenbesen, Wanderstab or any anointed item). The six other artefact kinds need traditions or SF from other books and are reference text in the Woods section.
  - **Automation**: the numbers are applied while the artefact is held: staff volume (capacity and SF volume), AsP cost suggestion and check modifier by Merkmal, botch range, Steineiche Flammenschwert cost/volume, Dryadenholz blocking Ewige Flamme/Flammenschwert, +1 TP on the weapon, flying speed/load/take-off AsP, Fliegen +1. Spirits, Feen, demons' Furcht, lightning, fire and Bruchfaktor are text.
  - **Getting one**: crafting through the existing Sammelproben (wood modifier, item added on success) and ordering (375 S + material as the default agreed price). The GM's word can set the wood of an artefact the hero already owns.
- App choices, not user decisions:
  - The wood is stored on the inventory item (`equipment.wood`); stacks of different wood stay apart (server purchase merge, client move/pick-up). Links store item name + wood (`magicSettings.staffWood`, `flyingDeviceWood`).
  - Material = price per Stein × the object's weight (0.75 Stein for staff and brooms), rounded to whole Kreuzer. The wood is paid when crafting starts; a failed Sammelprobe loses it.
  - The crafted artefact appears only on full success (10 QS); the partial success (6 QS) adds nothing. It lies under "Other".
  - Herstellung-Probe values are modifiers (+1 easier, −2 harder), as in the app's other tables.
  - "In the hand": the staff uses the existing "Staff in hand" switch and, like the foci, not while transformed (S. 277). The flying device gets its own "in hand" switch. Volume applies always (a property of the staff).
  - The general notes of a wood (e.g. Bosparanie "+1 AsP for all magic", Mohagoni "Antimagie +1 AsP", Zyklopenzeder "Elementar −3") apply to every artefact of that wood the app supports; notes that name an artefact apply only to it. Mistel's "+2 AsP for all other Merkmale" belongs to its flying-device effect.
  - Mammutbaum Humus/Eis: the app can't know an Elementar spell's element, so the spell check asks for it when such a staff is held.
  - Wood AsP changes come before the Kraftfokus (which applies after all other changes, S. 277); the suggestion never drops below 1 AsP.
  - Mammutbaum's "+1 VP for every tradition-artefact SF" also counts the Bindung des Stabes (the book excepts it only for Bosparanie).
  - Too much volume after linking a smaller staff is a warning, not a block; buying more staff SF is blocked.
  - An item's recorded wood keeps working when the book switch is turned off later; crafting, ordering and setting a wood need the book on.
  - Hexenbesen and Wanderstab are fight weapons (not sold in the store: no book price). The improvised-weapon rule is a note in the fight panel.
  - The book lists the Flöte as simple (S. 307) and complex (S. 311); it's reference only, the table shows the S. 307 value with the note.
- Not built: the GM's fight overview shows no wood TP bonus (it has no access to the herb reference); other traditions' artefacts; Volumenerweiterung (not in the app).

## Code

- Server:
  - `utils/herbs/woodCatalog.ts` (data: woods, effects, reference texts, artefact objects), `utils/herbs/woodRules.ts` (+ test): capacity, volume, casting changes, flying values, prices, `withArtefact`.
  - `controllers/woodenArtefactController.ts`, `validations/woodenArtefactValidation.ts`: `POST /api/stats/wooden-artefact/:id` with `commission`, `craft` (pays the wood, starts a Sammelprobe with `modifier` and `craft`) and `assign` (the GM's word on the linked artefact).
  - `models/extendedCheck.model.ts` `modifier`, `craft`; `controllers/extendedCheckController.ts` adds the artefact when the check is done.
  - `utils/characterEntryRules.ts`: staff volume with the wood, Dryadenholz block. `controllers/magicController.ts`: links by name + wood.
  - `models/stats.model.ts`: `equipment.wood`, `magicSettings.staffWood / flyingDeviceWood / flyingDeviceInHand`; `utils/equipmentPurchase.ts` keeps woods apart.
  - `controllers/bookController.ts`: the herb reference sends `woods`, `artefactObjects`, `artefactCraft`.
- Client:
  - `features/herbs/woodRules.ts` (+ test), `artefactWoods.ts` (`useArtefactWoods`), `WoodWorkshop.tsx` (Alchemy → Woods).
  - `features/heroes/ArcanaPanels.tsx` (staff and flying device: wood, volume, costs, take-off), `SpellProbeDialog.tsx` (AsP, check, botch, element), `checkState.ts` (Fliegen +1), `combatGear.ts` / `combatOptions.ts` (Hexenbesen, Wanderstab, +1 TP), `ExtendedChecks.tsx` (wood modifier, finished artefact), `HeroEquipment.tsx` (wood shown, stacks apart).
