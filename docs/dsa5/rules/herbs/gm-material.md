# GM material: location, Belebte Landschaften, wild food (Phase 9)

source: Archiv der Kräuter (AdK), S. 201–204 (Nahrung aus der Wildnis), S. 213–227 and 230–234 (Belebte Landschaften), S. 214 (alltägliche Giftpilze), S. 228–230 (Heilige Pflanzen), S. 260, 277 (landscape types of the herb search), S. 282–283 (Nahrung aus der Wildnis im Überblick)

## Summary

### Current location
- The GM sets the party's location on the party page (card "Date, location and optional rules", with Archiv der Kräuter on); a solo hero sets its own in the settings.
- Three optional parts:
  - **Landscape**: one of the 8 landscape types of the herb search (S. 260); it prefills the herb search dialog.
  - **Region**: one of the 4 regions of the wild-food table (Norden, Mittelaventurien, Süden, Tiefer Süden & Maraskan).
  - **Belebte Landschaft**: one of the six settings (GM material).
- Members see landscape and region; the setting is shown to the GM only (the party view sends `setting: null` to members).

### Belebte Landschaften (S. 213–234)

| Setting | Pages | Fits | Plants with rules |
|---|---|---|---|
| Gruselwald Düsterbruch | 213–214, months 216–217 | Wälder; Norden, Mittelaventurien | 15 |
| Märchenwald Heimighain | 215–217 | Wälder (Salamandersteine); Norden | 12 |
| Sordulas Fenn | 217–220 | Sümpfe; Schattenlande or Echsensümpfe | 17 |
| Chard'hasak | 220–223 | Grasländer (Aranien, Westküste); Süden | 27 |
| Tempelgarten Sperenshag | 223–227 | any mid-sized town | 13 |
| Garten und Gewächshaus einer Magierakademie | 230–234 | Mittel- and Nordaventurien | 5 + 11 + 3 |

- Each card: where to place it, a summary in our own words (no read-aloud text), the plants with rules (all are catalog plants, same page), everyday plants, the month events, and variants (twelve churches for the temple garden, guilds and the alchemy faculty for the academy).
- Month events: Praios … Rahja, Namenlose Tage, full moon, new moon. Düsterbruch and Heimighain share one year (each month belongs to one of them, S. 216–217); the others have every month.
- Alltägliche Giftpilze (S. 214): 2W6 table (2–3 Bleiche Alara … 12 Pockenpilz) with Giftstufe and effect; the book suggests (Giftstufe / 2) × 2W6 rolls for a given mushroom.
- Heilige Pflanzen (S. 229–230): tree, flower/mushroom/bush and spice for 47 deities (German names).

### Nahrung aus der Wildnis (S. 282–283)
- 53 wild food plants in six groups (Obst, Nüsse, Beeren, Kräuter und Gewürze, Wurzeln, Pilze) with pages and regions.
- Per region: Norden 23, Mittelaventurien 19, Süden 18, Tiefer Süden & Maraskan 16.
- The region marks come from the rendered table (the text extraction loses the columns).

## Decisions

- User decisions (Nov 2026):
  - **Settings**: full GM cards with summaries, plants, month events (the current month from the calendar), the poisonous-mushroom roll tool and the sacred-plants table.
  - **Visibility**: the party's GM (party page) and solo heroes (Alchemy tab → Landscapes); party members don't see them.
  - **Location**: the GM sets landscape and region, optionally the setting; the landscape prefills herb searches, the region lists the wild food in the Pflanzenkunde food note and in the Herbarium. Changes reach members live; a solo hero sets its own.
- App choices, not user decisions:
  - Kulturpflanzen Aventuriens (S. 205–211) is regional prose without a table; it stays in the book.
  - The calendar has no moon phases, so full and new moon are listed but never marked as current.
  - The herb search starts in the location's landscape; for a specific plant only if the plant grows there, otherwise where it is most common (as before).
  - The wild-food list appears after a successful Pflanzenkunde check (the plant-gathering talent); Fischen und Angeln and Tierkunde keep their food note only.
  - Location changes are not written to a party log (the calendar isn't either).
  - The setting does not change the landscape or region by itself; the card shows which ones fit.
  - Everyday plants and the sacred-plants table keep the German names (no verified English names); plant notes are short de/en paraphrases.

## Code

- Server:
  - `utils/herbs/landscapeCatalog.ts` (data: settings, mushrooms, sacred plants, wild food, regions), `utils/herbs/location.ts` (+ `location.test.ts`): location shape and normalisation, 2W6 lookup, food by region.
  - `models/party.model.ts` `location` (shared `locationSchema()`), `models/stats.model.ts` `location` (solo); `utils/bookContext.ts` returns the location like the calendar.
  - `PUT /api/parties/:id/location` (GM, `updatePartyLocation`, pushes the party topic); `PUT /api/stats/book-settings/:id` accepts `location`; `views/partyView.ts` hides the setting from members.
  - `GET /api/stats/landscape-reference` (settings, mushrooms, sacred plants); the herb reference adds `wildFood`, `foodRegions`, `foodRegionNames`.
- Client:
  - `features/books/BookSettings.tsx` (`LocationControl`), `bookApi.ts` (`HeroLocation`, `updatePartyLocation`).
  - `features/herbs/LandscapeGuide.tsx` (party page for the GM, Alchemy → Landscapes for solo heroes), `landscapeRules.ts` (+ test), `WildFood.tsx` (`WildFoodHere` in `TalentResultActions.tsx`, `WildFoodTable` in the Herbarium), `HerbSearchDialog.tsx` (prefill).
