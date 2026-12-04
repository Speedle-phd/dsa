# Archiv der Kräuter – Knowledge Index

> Source: `Archiv_der_Kraeuter.pdf` (Ulisses 2026; combines Aventurisches Herbarium I + II). It stays local; `*.pdf` is gitignored.
> This index points to pages; it does not reproduce the book. Cite as `AdK S. <page>` (printed page).
> Extract pages with `python scripts/dsa5_pages.py <pages> --book kraeuter [--grep <text>]`.

Plants and recipes, one row each: [alchemy/plants-index.md](alchemy/plants-index.md). Book rules, calendar and plant items in the app: [herbs/foundations.md](herbs/foundations.md); Herbarium, store and plant use: [herbs/herbarium.md](herbs/herbarium.md); Kräutersuche: [herbs/herb-search.md](herbs/herb-search.md); Haltbarkeit: [herbs/shelf-life.md](herbs/shelf-life.md); Rezepte and Äquivalenzlehre: [herbs/recipes.md](herbs/recipes.md); Rauschmittel, Sucht and poisons: [herbs/drugs.md](herbs/drugs.md).

## Chapters

The kind of each chapter:

- **Regel**: mechanics to implement.
- **Daten**: catalog values.
- **SL**: background and GM material, mostly text.

| Chapter | AdK S. | Kind | Where it would go in the app |
|---|---|---|---|
| Aufbau der Pflanzenbeschreibung | 9–10 | Schema | fields of a plant catalog (see plants-index) |
| Aventurisches Herbarium: 132 plants, one page each | 11–142 | Daten | herb items and consumables (`aventurian_store.ts`, `consumables.ts`); Pflanzenkunde results |
| Rezepte: Pflanzliche Rezepte (Pflanzenkunde check; Hilfsmittel, Rauschmittel) | 144–157 | Regel + Daten | crafting from herbs (no crafting system yet) |
| Rezepte: Alchimistische Rezepte (Elixiere, Gifte, Rauschmittel) | 158–177 | Regel + Daten | alchemy tab: extend the existing brewing (`PUT brew-elixir`, [alchemy/alchemy.md](alchemy/alchemy.md)) with the AdK elixirs |
| Landschaften Aventuriens (types and regions) | 180–200 | Daten/SL | plant search by landscape |
| Nahrung aus der Wildnis | 201–204 | Daten | built (Phase 9): regional prose behind the wild-food table (S. 282–283), [herbs/gm-material.md](herbs/gm-material.md) |
| Kulturpflanzen Aventuriens | 205–211 | Daten/SL | regional prose without a table; stays in the book (Phase 9 app choice) |
| Belebte Landschaften: Gruselwald Düsterbruch, Märchenwald Heimighain, Sordulas Fenn, Chard'hasak, Tempelgarten Sperenshag | 213–227 | SL | built (Phase 9): GM cards (summary, plants, month events with the current month), the poisonous-mushroom 2W6 tool (S. 214), [herbs/gm-material.md](herbs/gm-material.md) |
| Heilige Pflanzen | 228–230 | SL/Daten | built (Phase 9): reference table in the GM guide, [herbs/gm-material.md](herbs/gm-material.md) |
| Garten und Gewächshaus einer Magierakademie | 230–234 | SL | built (Phase 9): sixth GM card, [herbs/gm-material.md](herbs/gm-material.md) |
| Pflanzenwesen: Waldschrate | 236–240 | Daten | built (Phase 7): bestiary entries, NPC import, [herbs/plant-creatures.md](herbs/plant-creatures.md) |
| Der Alraunige Homunculus (recipe and creature) | 241–247 | Regel + Daten | built (Phase 7): creation brew in the laboratory, companion with abilities and blood upkeep |
| Dämonische Pflanzen & Daimonide, Sonderbare Symbionten, Pflanzenchimären | 248–258 | Daten | built (Phase 7): bestiary entries, chimera improvements in the NPC import, PANDAEMONIUM learnable |
| Die Landschaftstypen im Überblick | 260 | Daten | plant search |
| Die Pflanzenverbreitung (search modifier per plant and landscape) | 261–266 | Daten | plant search |
| Die Wirkungen der Pflanzen im Überblick (7 effect types) | 267–270 | Daten | catalog filter; in plants-index |
| Die Alltagspflanzen im Überblick | 270–275 | Daten | everyday plants (Alltagsarzneien) |
| **Kräutersuche** (Fokusregel I) | 275–281 | Regel | search with Pflanzenkunde: Such-/Bestimmungsschwierigkeit, time, applications by QS |
| Nahrung aus der Wildnis im Überblick | 282–283 | Daten | built (Phase 9): wild food by region in the Herbarium and the Pflanzenkunde food note, [herbs/gm-material.md](herbs/gm-material.md) |
| **Haltbarmachung** (Fokusregel I) | 284–290 | Regel | shelf life by a Pflanzenkunde check; replaces the flat "3 months" of the Regelwerk (S. 345) |
| **Alltagsarzneien** (Fokusregel I) | 291–294 | Regel + Daten | built (Phase 6, switch `everydayRemedies`): base recipes and the 2W20 side-effect tables as a roll tool, [herbs/diseases.md](herbs/diseases.md) |
| **Die Alchimistische Äquivalenzlehre** | 294–298 | Regel | substituting ingredients when brewing |
| Grundrezepte der Lebensmittelbearbeitung | 299–300 | Daten | – |
| **Sucht** (Fokusregel I for Rauschmittel) | 301–302 | Regel | built (Phase 5): drugs, addiction, withdrawal, [herbs/drugs.md](herbs/drugs.md); the Sucht diseases (S. 302) in Phase 6 |
| Legalität und Preise von Rauschmitteln | 303 | Daten | store prices, legality by region |
| **Krankheiten** | 303–304 | Regel | built (Phase 6): disease records with check, incubation, days, treatments, with the core diseases (RW S. 343–344), [herbs/diseases.md](herbs/diseases.md) |
| Magische und magieaffine Hölzer | 305–306 | Daten | built (Phase 8): 15 woods with Herstellung-Probe, price and affinities, [herbs/wooden-artefacts.md](herbs/wooden-artefacts.md) |
| **Traditionsartefakte aus Holz** | 306–312 | Regel + Daten | built (Phase 8): wood effects on the Magierstab and the witch's flying device, crafting (Sammelprobe) and ordering, other artefacts as reference, [herbs/wooden-artefacts.md](herbs/wooden-artefacts.md) |

## Already in the app (from the Regelwerk)

- Herbs:
  - Wirselkraut and Gulmond have rules.
  - Alraune, Axorda-Baum, Donf, Egelschreck and Lulanie are items only (Regelwerk S. 344–346, [alchemy/alchemy.md](alchemy/alchemy.md)).
  - AdK has full pages for all seven.
- Elixirs: Antidot, Heiltrank, Liebestrunk, Unsichtbarkeits-, Verwandlungselixier, Waffenbalsam, Willenstrunk and Zaubertrank (Regelwerk S. 272–274). The AdK plant pages refer back to them as "RW S. …".
- Talent results: Pflanzenkunde shows only the food note for Sammler (Regelwerk S. 219). Plant search, shelf life, recipes, drugs/addiction and diseases are built since (Phases 2–6, see the topic docs in `herbs/`).

## Suggested order for later work

Superseded by the approved implementation plan (Nov 2026, phases 0–9): `~/.claude/plans/can-you-come-up-atomic-fern-of-2cfd4214-a8a8-435a-b847-907d14d6eba5.md`, summarised in `HANDOFF.md` → Open ideas.

A suggestion, not a decision:

1. **Plant catalog data**: the 132 plants as data (fields of plants-index), linked to store items.
2. **Kräutersuche** (S. 275–281, with Verbreitung S. 261–266): search and identify by landscape, applications by QS.
3. **Haltbarkeit/Haltbarmachung** (S. 284–290): shelf life on herb items.
4. **Recipes** (S. 144–177, Äquivalenzlehre S. 294–298): crafting from herbs; ties into a future brewing feature.
5. **Sucht and Krankheiten** (S. 301–304): need a poison/drug/disease flow first.
6. **Homunculus** (S. 241–247) as a companion, and **wooden tradition artefacts** (S. 306–313).
7. **Pflanzenwesen** for the bestiary; Belebte Landschaften as GM material.

Each rule gets a topic doc first (`/summarize-dsa-rule`), as for the Regelwerk.
