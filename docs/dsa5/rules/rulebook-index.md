# DSA5 Regelwerk – Copilot Knowledge Index

> Source: uploaded DSA5 rulebook PDF, 4th revised edition.
> This index is deliberately concise and points to source pages instead of reproducing the rulebook.
> Page numbers are printed pages (`S. …`). Extract text with `python scripts/dsa5_pages.py <pages> [--grep <text>]`.

## Topic docs

Check here first. Add new docs with the `/summarize-dsa-rule` prompt.

| Topic                                                                      | Doc                                                                            | Pages             |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------- |
| Eigenschaften, Eigenschaftsprobe                                           | [character/attributes.md](character/attributes.md)                             | 17–21, 39, 43     |
| Abgeleitete Werte (LeP, AsP, KaP, SK, ZK, AW, INI, GS), Spezies-Grundwerte | [character/derived-values.md](character/derived-values.md)                     | 28–29, 40, 56–57  |
| Zustände, Status, Schicksalspunkte                                         | [character/conditions.md](character/conditions.md)                             | 29–36             |
| Regeneration (LeP/AsP/KaP), Heilkunde-Behandlung                           | [character/regeneration.md](character/regeneration.md)                         | 339–340, 256      |
| Erfahrungsgrade, Kostentabelle A–E                                         | [character/experience.md](character/experience.md)                             | 25, 38–39, 45, 50 |
| Heldenerschaffung (15 Schritte), Archetypen                                | [character/character-creation.md](character/character-creation.md)             | 37–85             |
| Spezies (Werte, Maxima, automatische Vorteile)                              | [character/species.md](character/species.md)                                   | 40, 87–94         |
| Kulturen (Kulturpakete, Muttersprache, Schrift)                             | [character/cultures.md](character/cultures.md)                                 | 40–42, 95–126     |
| Professionen (Pakete, Varianten, Voraussetzungen)                          | [character/professions.md](character/professions.md)                           | 44–45, 127–160    |
| Vor- und Nachteile (AP-Übersicht)                                          | [character/advantages-disadvantages.md](character/advantages-disadvantages.md) | 46–49             |
| Fertigkeitsprobe, QS, Probenarten                                          | [skills/skill-checks.md](skills/skill-checks.md)                               | 21–28             |
| Talentkatalog (Probe, BE, Steigerungsfaktor)                               | [skills/talents.md](skills/talents.md)                                         | 183–213           |
| Sonderfertigkeiten (allgemein, magisch, karmal)                            | [skills/special-abilities.md](skills/special-abilities.md)                     | 51–55             |
| Kampftechniken, AT/PA/FK, Kampf-SF                                         | [combat/combat-techniques.md](combat/combat-techniques.md)                     | 50–56, 234–236    |
| Kampfablauf (INI, Aktionen, Verteidigung, Schaden, Situation, Manöver)      | [combat/combat-basics.md](combat/combat-basics.md)                             | 226–240, 246–250  |
| Fernkampf (Reichweite, Größe, Bewegung, Sicht, Ladezeit, Munition)          | [combat/ranged-combat.md](combat/ranged-combat.md)                             | 241–246, 249      |
| Währungen, Gewichte, Maße                                                  | [equipment/currency.md](equipment/currency.md)                                 | 364               |
| Ausrüstung kaufen                                                          | [equipment/purchasing.md](equipment/purchasing.md)                             | 363–381           |
| Dienstleistungen (Medicus, Schmiede, Gasthaus, Reise) | [equipment/services.md](equipment/services.md) | 381–382 |
| Alchimie: Elixiere, Gifte, Heilkräuter verwenden; Brauen und Analyse (Alchimie-Tab) | [alchemy/alchemy.md](alchemy/alchemy.md) | 270–274, 342–346 |
| Zauber & Rituale, Modifikationen, Traditionen (Stab, Hexe, Elfenlieder), Artefakte, permanente AsP, Zaubertricks und Magiebogen | [magic/spells-and-rituals.md](magic/spells-and-rituals.md) | 251–304, 413 |
| Götterwirken: Liturgien, Zeremonien, Segnungen, KaP-Kosten, Liturgieprobe | [karma/liturgies.md](karma/liturgies.md) | 154–159, 305–336 |
| Begleiter, Tiere, Vertrautentiere und Vertrautentricks                       | [creatures/companions.md](creatures/companions.md)                               | 34, 278–280, 354–362 |
| Bestiarium: Wesen, Dämonen/Elementare, Beschwörung, Spezialmanöver               | [creatures/bestiary.md](creatures/bestiary.md)                                   | 262–265, 353–362 |
| NSC: Werteblock-Import, Generator, NSC-Manöver, Schmerz und Aktionen im Kampf     | [creatures/npcs.md](creatures/npcs.md)                                           | 34, 36, 247–250, 354 |
| Schicksalspunkte (Schips), Eigenschaftsprobe                                 | [character/fate-points.md](character/fate-points.md)                             | 20–21, 29–31, 220–222 |
| Krankheiten: Krankheitsprobe, Inkubation, Verlauf, Behandlung (with the AdK diseases and Alltagsarzneien) | [herbs/diseases.md](herbs/diseases.md) | 343–344, AdK 291–294, 302–304 |
| GM material of Archiv der Kräuter: party location (landscape, region, setting), Belebte Landschaften, poisonous mushrooms, sacred plants, wild food | [herbs/gm-material.md](herbs/gm-material.md) | AdK 201–204, 213–234, 282–283 |
| Magische Hölzer and wooden tradition artefacts (wood of the Magierstab and the flying device, crafting, ordering) | [herbs/wooden-artefacts.md](herbs/wooden-artefacts.md) | 275–281, AdK 305–312 |
| Archiv der Kräuter (expansion): chapter map, 132 plants, recipes, Kräutersuche, Haltbarmachung, Sucht, Krankheiten, Holz-Artefakte | [archiv-der-kraeuter-index.md](archiv-der-kraeuter-index.md), [alchemy/plants-index.md](alchemy/plants-index.md) | AdK 9–313 (`--book kraeuter`) |

Not yet covered: Waffen/Rüstungstabellen, Reiterkampf, Illusions-/Verwandlungsregeln (S. 258–259, nur Text), Brauen von Giften/Kräutern, Gifte als Ablauf (only the poison-check tool), Mirakel, Heilung (Stabilisieren, Heilmagie).

## Primary rule sections

### Grundregeln — S. 15–36

- Proben
- Eigenschaftsprobe
- Angriff und Verteidigung
- Fertigkeiten
- Fertigkeitsprobe
- Probenarten
- Abgeleitete Werte
- Schicksalspunkte
- Zustände
- Status

### Heldenerschaffung — S. 37–86

- Fünfzehn Schritte bis zum eigenen Held
- Heldenhintergrund
- Archetypen

### Spezies — S. 87–94

- Menschen
- Elfen
- Halbelfen
- Zwerge

### Kulturen — S. 95–126

- Kulturen der Menschen
- Kulturen der Elfen
- Kulturen der Zwerge

### Professionen — S. 127–160

- Weltliche Professionen
- Zaubererprofessionen
- Geweihtenprofessionen

### Vorteile und Nachteile — S. 161–182

- Allgemeine Regeln
- Vorteile
- Nachteile

### Talente — S. 183–224

- Einsatz von Talenten
- Talentbeschreibungen
- Körper
- Gesellschaft
- Natur
- Wissen
- Handwerk
- Allgemeine Sonderfertigkeiten
- Schicksalspunkte-Sonderfertigkeiten
- Sprachen und Schriften

### Kampf — S. 225–250

- Nah- und Fernkampf
- Nahkampf
- Spezielle Nahkampfregeln
- Reiterkampf
- Fernkampf
- Spezielle Fernkampfregeln
- Kampfsonderfertigkeiten

### Magie — S. 251–304

- Spruchzauberei
- Ritualzauberei
- Beschwörungen
- Artefaktzauberei
- Spezielle Magieregeln
- Alchimie
- Magier
- Hexen
- Elfen
- Zauberformeln
- Zaubertricks
- Zaubersprüche
- Rituale

### Götterwirken — S. 305–336

- Liturgiewirken
- Zeremonien
- Spezielle Karmaregeln
- Geweihte Objekte
- Geweihtentraditionen
- Allgemeine karmale Sonderfertigkeiten
- Liturgien
- Segnungen

### Detailregeln — S. 337–352

- Sozialer Stand
- Regeneration
- Heilung
- Schadensquellen
- Hitze und Kälte
- Sichtstörungen
- Tragkraft und Stemmen
- Strategische Bewegung
- Hoch- und Weitsprung
- Strukturschaden
- Erfahrung
- Lernmethoden

### Bestiarium — S. 353–362

- Kreaturenbeschreibung
- Dämonen
- Elementare
- Tiere
- Vertrautentiere

### Ausrüstung — S. 363–382

- Währungen, Gewichte, Maße
- Ausrüstungspaket
- Dienstleistungen
- Aventurisches Gasthaus

### Spieltipps — S. 383–391

- Tipps für Meister
- Tipps für Spieler
- Checkliste Spielabend
- Abenteuer vorbereiten und leiten

### Anhang — S. 392–408

- Optionalregeln
- Abkürzungen
- Tabellen
- Index

## Development-oriented lookup

| If you are implementing...   | Start here                                         |
| ---------------------------- | -------------------------------------------------- |
| Character creation           | Heldenerschaffung, S. 37–86                        |
| Attributes / derived values  | Grundregeln, S. 15–36; Heldenerschaffung, S. 37–86 |
| Skills / talents             | Talente, S. 183–224                                |
| Combat                       | Kampf, S. 225–250                                  |
| Spells / magic               | Magie, S. 251–304                                  |
| Divine abilities / liturgies | Götterwirken, S. 305–336                           |
| Healing / regeneration       | Detailregeln, S. 337–352                           |
| Experience / advancement     | Detailregeln, S. 337–352                           |
| Creatures                    | Bestiarium, S. 353–362                             |
| Equipment / currency         | Ausrüstung, S. 363–382                             |

## Source handling

The uploaded source identifies itself as the 4th revised edition and states that the work is copyrighted by Ulisses Spiele GmbH. This project therefore uses this file as a reference source rather than copying the complete rulebook into the repository.

## Rule implementation convention

Keep rule data (tables) separate from logic and cite the source on one line:

```ts
// source: DSA5 Regelwerk, S. <page>
export const aLevelUpCosts = {
   /* … */
} as Record<string, number>
```

This lets `/review-dsa-rule` check every implementation against the rulebook.
