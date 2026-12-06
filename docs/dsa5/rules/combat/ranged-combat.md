# Fernkampf

source: DSA5 Regelwerk, S. 241–246, 249

## Summary

- An FK attack works like an AT. The target must be within the weapon's range, not in Angriffsdistanz. A fighter in melee cannot shoot (S. 241).
- Distance bands nah/mittel/weit come from the weapon's range (e.g. `10/50/80`). Up to 1.5× the maximum is possible as an unaimed shot (S. 241).
- Defense: only dodge or an active shield parry; shots −4, thrown weapons −2 (S. 243–244).
- Each shot needs the load time (Ladezeit). Shot arrows, bolts and bullets are unusable afterwards; thrown weapons can be picked up (S. 245–246).

## Values / formulas

| Modifier | FK | TP | S. |
|---|---|---|---|
| Distance nah / mittel / weit | +2 / ±0 / −2 | +1 / 0 / −1 | 241, 245 |
| Target size winzig / klein / mittel / groß / riesig (cover counts as smaller) | −8 / −4 / 0 / +4 / +8 | | 241 |
| Target stands still / ≤ 4 Schritt / ≥ 5 Schritt | +2 / 0 / −2 | | 242 |
| Target zigzags (GS halved) | −4 extra | | 242 |
| Shooter walked ≤ 4 / ran ≥ 5 Schritt | −2 / −4 | | 242 |
| Sight 1 / 2 / 3 / 4 | −2 / −4 / −6 / only on a 1 | | 242 |
| Aiming (per action, longer action) | +2, max +4 | | 242 |
| Shooting into melee (a miss hits nobody) | −2 | | 242 |
| Mounted: stands / Schritt / Trab / Galopp | 0 / −4 / only on a 1 / −8 | | 242 |

| Defense against ranged | Modifier | S. |
|---|---|---|
| Shot (Schusswaffe) | −4 | 244 |
| Thrown weapon (Wurfwaffe) | −2 | 244 |
| Confirmed critical defense | next defense in the KR not −3 | 244 |
| Unconfirmed critical defense | next defense only −2 | 244 |

Load times (S. 245, 249): after the last load action the weapon is ready. 0 actions = 1 free action. A load time above 1 is a longer action, and a defense interrupts it (S. 228–229). Loaded crossbows only need a free action to be readied. Schnellladen: Bögen and Wurfwaffen −1 action, Armbrüste half.

## Party fight on the board (user decisions, Nov 2026)

- Distance band from the board distance in squares × the board's Schritt per square (diagonal 1, app choice) and the weapon range; beyond the maximum the app blocks the shot, because shots up to 1.5× the maximum are only unaimed area shots (S. 241) — the GM rules those by hand.
- Target movement = squares in its last own turn, shooter movement = squares this turn (S. 242, "in letzter Handlung"); into melee = target next to one of the shooter's side.
- "Im Nahkampf" (S. 241) = next to an opponent it attacked or was attacked by in this or the last KR; such a fighter cannot shoot (server-checked).
- Aiming in a party fight is one action per step (+2, max +4) and counts for the next shot only.

## Edge cases

- Geron example (S. 241) uses −1 for sight 1; the ranged sight table (S. 242) gives −2 (−1 is the melee value, S. 239). The table is right (user decision, Nov 2026).
- Optional rule "Mögliche Wiederverwendung von Geschossen" (arrows on 1, bolts/bullets on 1–2 on W6, S. 246) is not built.
- Optional Fernkampf-Patzertabelle (S. 243): ammunition is lost except on Zerrung, Ladehemmung and Zu konzentriert.

## Code

- `client/src/features/heroes/combatSituation.ts`: `rangeBands`, `rangedAttackModifiers`, `defenseModifiers`, `nextDefensePenalty`, `reloadActions` (+ `combatSituation.test.ts`).
- `client/src/features/heroes/FightPanel.tsx` (attack card, load buttons), `FightSituation.tsx` (`RangedControls`).
- `server/src/utils/ammunition.ts`: `consumeAmmunition`; `PUT /api/stats/use-ammunition/:id`.

### Decisions

- Ammunition is deducted automatically per shot from a carried (not stashed) entry; without ammunition the shot is blocked. User decision, Nov 2026.
- Crossbow Schnellladen halves round half up (S. 17). User decision, Nov 2026.
- App choice, not a user decision: reload values that are not a single number (Eisenwalder `2/10`) are tracked by hand.

## Wurfwaffen and improvised throws (researched and decided Dec 2026, built Dec 2026)

Rulebook facts (checked in the PDF, Dec 2026):
- Kampftechnik Wurfwaffen: FF, StF B; "Neben Steinen fallen vor allem alle Arten von Speeren, Wurfdolchen und -beilen unter diese Kampftechnik" (S. 245).
- Table S. 372: Schneidzahn 1W6+4, Stein 1W6 (gratis), Wurfbeil 1W6+3, Wurfdolch 1W6+1, Wurfkeule 1W6+2, Wurfring/-scheibe/-stern 1W6+1 (all LZ 1, RW 2/10/15), Wurfspeer 2W6+2 (LZ 2, RW 5/25/40). Already in the store and fight panel.
- The normal Speer/Holzspeer have melee values only (Stangenwaffen, S. 368); only the Wurfspeer has throwing values.
- Defense against thrown weapons: dodge or shield −2 (S. 243–244). "Wurfgeschosse können eingesammelt und wiederverwendet werden" (S. 246).
- No rule or values for throwing other objects in the core rulebook (whole book searched) or Archiv der Kräuter. AdK "(i)" (S. 311–312: a 19 needs a botch confirmation, defender +2) is for improvised *melee* weapons with printed values.

User decisions (grilling, Dec 2026):
1. **Improvised throw**: a fight-panel action for any equipped item that is not a Wurfwaffe (Dolch, Beil, Speer, bottle …), rolled on the Wurfwaffen FK; the **GM enters** TP, range and a modifier (default 0), with the Stein's values (1W6 · 2/10/15) as a one-click suggestion; labelled "GM decision, no book values". The (i) rules are **not** applied automatically, only shown as a note.
2. **Speer**: no assumed throwing values; thrown only via the improvised throw. Other books' values (e.g. Aventurische Rüstkammer) are added as data once the user names a source.
3. **Thrown items lie on the ground**: every throw (book or improvised) moves **one** item of the stack to a placement "Thrown (on the ground)": not carried weight, not available in fights, own group in the inventory with "Pick up" (back to the previous placement).
4. **End fight** lists items on the ground: "Pick everything up", or per item "Leave it" / "Lost" (removed from the inventory).
5. Only **equipped** items can be thrown (as all fight equipment); stones too.
6. **Party fights**: same flow; the player enters the GM's values; no board markers for items on the ground (version 1).

Implementation (Dec 2026):
- Placement `Thrown` (`groundPlacement` in `server/src/utils/containers.ts` and `client/src/features/heroes/containers.ts`, kept in sync): `resolvePlacement` returns `ground`, so the item weighs nothing, is not carried ammunition and is not a fight option. The entry keeps `thrownFrom` (its placement before the throw).
- Server rules `server/src/utils/thrownItems.ts` (+ test): `throwItem` (only `Equipped`; app choice: no containers, no armor; a larger stack shrinks in place and the piece joins a ground pile at the end, the last piece moves in place, so the fight panel's index-based weapon keys stay valid), `settleGroundItems` (`pickUp` back to `thrownFrom`, else Sonstiges when that container is gone, merged into an identical stack; `lost` removes it). Endpoints `PUT /api/stats/throw-item/:id { index, item }` and `PUT /api/stats/ground-items/:id { items: [{ index, item, action }] }`, owner only, Belastung recomputed.
- Fight panel: every throw with a Wurfwaffe calls `throw-item` before the roll (like ammunition). The card of the last piece stays open (snapshot in `FightPanel`) with "Nothing left to throw: it lies on the ground." The chip "Improvised throw" opens `ImprovisedThrowSetup.tsx`: item (`improvisedThrowItems` in `client/src/features/heroes/thrownItems.ts`), TP, range, GM modifier (a source without page), suggestion "Like a Stein" from the catalog (S. 372); the attack card notes "GM decision, no book values" and the AdK (i) rule. Values in `fight.improvised`.
- `GroundItems.tsx`: inventory group "On the ground (thrown)" (Pick up, Lost with a second click), the solo End-fight box and, for party fights, the player's "No fight is running" state on the fight page (Pick everything up, per item Pick up / Leave it / Lost). Identical piles show as one row.
- Book Wurfwaffen keep their Ladezeit 1 ("Load"/"Already loaded" before each throw), as before.
