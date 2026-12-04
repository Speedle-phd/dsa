# Alchimie: Elixiere, Gifte, Heilkräuter verwenden

source: DSA5 Regelwerk, S. 270–274, 342, 344–346, 379–380

## Summary

- Alchimica are bought per QS: price = rate × QS (S. 379). Ingredient level caps the QS when brewing (S. 271); brewing is in the Alchemy tab (see below).
- Elixirs take effect at the start of the next KR unless stated otherwise (S. 272).
- Gestapelte Alchimieeffekte: if several supernatural effects do the same thing, only the strongest applies (S. 272).
- Herbs: one application per person; effects do not stack within one regeneration phase unless the herb says so (S. 344). Processed herbs keep three months (S. 345).
- Weapon poisons are applied before a fight, act only on the first undefended hit that gets through RS, and stay on the weapon for at most 5 attacks; only bladed or piercing weapons (S. 342).

## Values / formulas

| Elixir | Rate / QS | Labor | Brauschwierigkeit | Effect per QS 1–6 |
| --- | --- | --- | --- | --- |
| Antidot | 65 S. | Hexenküche | −1 | neutralizes poisons up to Stufe = QS |
| Heiltrank | 60 S. | archaisches Labor | 0 | 1W3 / 1W6 / 1W6+2 / +4 / +6 / +8 LeP |
| Liebestrunk | 80 S. | Hexenküche | −1 | cumulative effects (1 h at QS 3, a day at QS 5, a week at QS 6) |
| Unsichtbarkeitselixier | 80 S. | Hexenküche | −2 | 1/3/5/10/15/20 min; transition 10 min … 15 s |
| Verwandlungselixier | 80 S. | Hexenküche | −2 | 1/2/5/10/15/20 min; 1 level Schmerz while transforming |
| Waffenbalsam | 110 S. | Alchimistenlabor | −2 | magical 5 min … 1 week; +1 TP from QS 3; unbreakable from QS 5 |
| Willenstrunk | 100 S. | Alchimistenlabor | −2 | SK +1/2/2/2/3/3 for 5/10/15/20/30/45 min |
| Zaubertrank | 100 S. | Alchimistenlabor | −2 | 1W3 / 1W6 / 1W6+2 / +4 / +6 / +8 AsP |

| Herb | Effect in the app |
| --- | --- |
| Wirselkraut | +1 LeP per application at the next LeP regeneration, max +3 per phase (S. 346) |
| Gulmond | ignore the penalties of 2 levels of Betäubung for 12 h; Betäubung IV still incapacitates (S. 345) |
| Alraune, Axordabaum, Donf, Egelschreck, Lulanie | description only (alchemy ingredient / disease cures; no disease system) |

## App behavior

- "Use" on a consumable opens a dialog (server `PUT /api/stats/consume-item/:id`, rules in `server/src/utils/consumables.ts`):
  - Heiltrank / Zaubertrank: the dice are rolled with the 3D dice, LeP/AsP are capped at the maximum, Schmerz is recomputed.
  - Antidot: removes `Vergiftet` only after the player confirms the poison level ≤ QS.
  - Timed elixirs and Gulmond create an active effect (`ActiveEffect` model). A weaker effect of the same kind is refused unless confirmed (then the item is used without a new effect); a stronger one replaces it.
  - Waffenbalsam and poisons are applied to a chosen weapon from the inventory.
- Active effects show above the hero tabs. There is no in-game clock, so the book duration is shown and the player ends the effect. Ending an Unsichtbarkeitselixier removes the `Unsichtbar` status it set.
- Applied automatically while active: SK bonus (sheet), Gulmond offset against Betäubung in check modifiers, Schmerz +1 during a Verwandlung until "Transformation finished", Waffenbalsam TP and "magical weapon" in the fight panel.
- Wirselkraut and a paid Medicus treatment are used up by the next LeP regeneration.

## Alchemy tab (Nov 2026, user decision: always shown)

- Supplies: carried elixirs, herbs and poisons with **Use** (`ItemUseDialog`: drugs of Archiv der Kräuter open `TakeDrugDialog` when the Sucht rule is on, everything else `ConsumeDialog`).
- With Archiv der Kräuter: sections Labor / Rezepte / Herbarium (`?section=` in the URL), the book's 56 alchemical recipes in the lab table, and a "Rausch und Sucht" panel (docs `herbs/recipes.md`, `herbs/drugs.md`).
- Laboratory: best lab in the inventory (Archaisches Labor < Hexenküche < Alchemistenlabor; the book also writes "Alchimistenlabor").
- Recipes: the eight core elixirs; a recipe is the matching `Berufsgeheimnis (<Elixier>)` (S. 215, 270), with a learn button.
- **Requirements** (S. 270–271): each elixir row shows the lab, cost per level and how many typical ingredients the hero owns; a disabled Brew button says why (recipe, no lab, lab two levels too low).
- **Brew dialog**:
  - "At most QS n" with that QS's effect next to the level stepper.
  - A warning when the Alchimie FW could reach a higher QS than the level.
  - Cost and purse; brewing is blocked when the ingredients cost more than the purse.
  - The typical ingredients, owned ones marked.
  - Owned typical ingredients with a quantity each; their value is taken off the cost.
  - The Alraune note (it only carries the AsP charge).
  - The result says "Rolled QS n → QS m: the ingredient level caps it" with the final effect.
- **The brew roll is binding** (user decision, Nov 2026; S. 271: a failure destroys the ingredients, one elixir per day): the check offers no "Roll again", only a Schip reroll (S. 30). Closing the check without recording records the result anyway (success adds the elixir, failure loses the ingredients and rolls the failure table). The same holds for creating a homunculus.
- **Brew** (S. 271): ingredient level 1–6 (level × rate from the purse; caps the QS), lab one level lower −3 / two lower impossible / higher +1 / +2, AsP 4/8 with an Alraune (+1/+2, Zauberer), Brauschwierigkeit; Alchimie Probe. Server `PUT brew-elixir` (`utils/alchemy.ts`, `controllers/alchemyController.ts`) checks recipe, talent, lab, Alraune, AsP and money, removes the Alraune, charges the ingredients and adds `<Elixier> (QS n)` with QS = min(QS, level). Failure: ingredients lost + failure table (1W20, +5 on a Patzer, S. 271–272).
- **Analyse** (S. 272): Alchimie Probe with half the Brauschwierigkeit (app decision: rounded toward the harder side), lab −2/±0/+1, recipe known +1; QS 2+ also reveals the quality. Nothing is consumed.

## Decisions

- **Free brewing** (REMINDER #3, user decision Nov 2026: per hero, by the GM):
  - The party GM ticks "Free brewing" in a member's GM actions; a hero without a party has the checkbox in the Alchemy tab (laboratory). A party member cannot grant it to itself (403).
  - With it, a brew costs no silver and uses up no owned ingredients, also on a failure; lab, recipe, AsP and the Alraune are still needed. The brew dialog says "Free brewing: your GM pays for the ingredients".
  - Code: `stats.freeBrewing`, `PUT /api/stats/free-brewing/:id` (`alchemyController.setFreeBrewing`, owner or party GM via `findStatsForActor`), `brewElixir` sets the ingredient cost to 0; tests `utils/alchemyController.test.ts`.
- User decisions (Nov 2026, brewing review):
  - **Owned ingredients pay their store value** (Nov 2026, replaces an earlier "Ingredients gathered (GM decision)" switch, which was removed).
    - The level cost (RW S. 271–272, e.g. Heiltrank 40 S per level) buys the whole set of ingredients; Wirselkraut is one of ten typical ones.
    - An owned typical ingredient pays its book price per application toward that cost and is used up (Wirselkraut 2 S raw / 2.2 S processed).
    - The rest is paid in silver.
    - The books have no exchange rate for owned plants (AdK S. 297 only prices ingredients per application).
  - **The brewed QS stays visible**; the book's secret GM roll (S. 271) is a note only.
- App choices, not user decisions:
  - **Typical ingredients** of the core elixirs (S. 272–274) are data (`elixirRecipes[…].ingredients`, mirrored as `alchemy.typicalIngredients` in the store). "Heilkräuter wie Einbeeren oder Wirselkraut" and "Storchen- oder Ibiseier" are split into single entries. AdK recipes split their ingredient text at commas, "oder", "und", "mit".
  - **Owned ingredients** match when a word of the entry starts with the item name ("Alraune" → "Alraunen", "Belmart" → "Belmartblätter"); names under 4 letters never match. The player picks how many applications of each to use; they are used up also on a failure (S. 271). Spoiled plants are refused.
  - **Value of an owned ingredient**: the plant's book price from the herb catalog, raw price for a raw plant, processed price otherwise. Items without a book price (minerals such as Achat, untraded plants) are listed but cannot pay.
  - **Order**: the Äquivalenzlehre saving applies to the level cost first, then the owned value is taken off. The rest is never below 0 (no refund), rounded to Heller.
  - The brew dialog starts at ingredient level min(3, the QS the FW can reach).

## Open questions

- One brew per day and the GM's secret roll are notes only.
- A poison check on a victim is a tool in the use dialog: the GM enters the target's ZK/SK, and the result is shown, not stored (`PoisonCheckTool`, RW S. 341). Drugs roll their own poison check on the hero (`herbs/drugs.md`).
- Disease progression is not simulated; poisons on a weapon are a reminder chip.

## Code

- `server/src/utils/consumables.ts` (+ test), `server/src/models/activeEffect.model.ts`, `server/src/controllers/activeEffectController.ts`
- `client/src/features/heroes/ConsumeDialog.tsx`, `ActiveEffectsStrip.tsx`, `activeEffectsApi.ts`
- Catalog data: `client/src/utils/aventurian_store.ts` (`alchemy`, `poison`, `herb`)
