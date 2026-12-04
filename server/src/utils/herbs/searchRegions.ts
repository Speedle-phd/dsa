import type { SearchLandscape } from './herbTypes'

// Kräutersuche in spezifischen Regionen (Fokusregel II, needs Kräutersuche): the landscape types split into regions and
// subregions with their own search modifier. Values from the tables (checked against the rendered pages).
// source: Archiv der Kräuter, S. 278–281

export type SearchArea = { name: string; modifier: number }
export type SearchRegion = SearchArea & { subregions: SearchArea[] }
export type RegionTable = { landscape: SearchLandscape; modifier: number; regions: SearchRegion[] }

const area = (name: string, modifier: number): SearchArea => ({ name, modifier })
const region = (name: string, modifier: number, ...subregions: SearchArea[]): SearchRegion => ({ name, modifier, subregions })

export const searchRegions: RegionTable[] = [
   { landscape: 'Hoher Norden', modifier: -4, regions: [
      region('Ewiges Eis', -5, area('Grimmfrostöde', -6), area('Nebel- und Eiszinnen', -5), area('nördliches Ehernes Schwert', -4),
         area('Yeti-Land und nördlich davon', -7)),
      region('Tundra', -4, area('Bäreninseln', -3), area('Küste der Grimmfrostöde', -4), area('Täler von Yetiland', -5),
         area('Tief- und Hügelländer nördlich von Oblomon, Frisund und Letta', -3)),
      region('Taiga', -3, area('Grüne Ebene und der nördliche Nornja', -3), area('Kvill- und Oblomon-Region', -3),
         area('Wälder nördlich der Salamandersteine', -2), area('Waldflecken im Alderhaag (Riva)', -2)),
   ] },
   { landscape: 'Grasländer, Heiden und Steppen', modifier: -1, regions: [
      region('Nördliches Hochland (Strauchsteppe)', 0, area('Blutzinnen', -2), area('Firunswall', -2), area('Flanken der Großen Olochtai', -1),
         area('Gjalsker Hochland', -1), area('Graue Berge', -1), area('Hjaldorberge', 0), area('nördlicher Steineichenwald', 0),
         area('Orkschädelsteppe', -2), area('Rhorwed', -1), area('Thaschberge', -2)),
      region('Nördliche Grasländer und Steppen', 0, area('Alderhaag (Riva)', 0), area('Brydia-Steppe', 0), area('Einhorngras', 1),
         area('Goblinda (Gerasim)', 1), area('Grüne Ebene', 1), area('Messergrassteppe', -1), area('Olportsteine', -2),
         area('Steppen südlich der Linie Riva–Paavi und nördlich der Linie Salza–Vallusa', 0), area('Thorwal', 0)),
      region('Mittelländische Grasländer und Steppen', 1, area('offenes Land südlich der Linie Salza–Vallusa und nördlich der Linie Neetha–Zorgan', 1),
         area('Rulat und Efferdstränen', 0), area('wilde Grasländer in Mittel- und Horasreich', 2), area('Zyklopeninseln', 1)),
      region('Südliche Grasländer und Steppen', 0, area('Aranischer Busch', 1), area('Hochland der Elburischen Küste', 1),
         area('Ilara Senke (Charypso)', -1), area('Mengbillanische Hügel', -1), area('Mhanadistan', 0), area('Savanne (Südelemitische Halbinsel)', 0),
         area('Shadif', -1), area('Yalaiad', 1)),
   ] },
   { landscape: 'Sümpfe, Marschen und Moore', modifier: -1, regions: [
      region('Nördliche Feuchtländer', 0, area('Brinasker Marschen (Enqui)', 0), area('Havener Marschen', 0), area('Hochmoore des Bornlands', -1),
         area('kleinere Moore der Thorwalregion, des Gjalsker Hochlandes, der Taiga, der Lettawälder, am Thuran-See, Tobriens', 0),
         area('Mendenische Sümpfe', 0), area('Misa-Auen', 1), area('Muhrsape (Delta des Großen Flusses)', -1), area('Nebelmoor', -2),
         area('Svelltsümpfe', 0), area('Totenmoor', -3)),
      region('Südliche Feuchtländer', -2, area('Chorhoper Marschland', -3), area('Echsensümpfe', -2), area('Ilara-Sümpfe', -3), area('Loch Harodrôl', -2),
         area('Mangrovensümpfe der Küsten Süd- und Südostaventuriens und der Inseln', -2), area('Mhanadi-Delta', -1), area('Moskitoinseln', -4),
         area('Mysobien', -2), area('Ongalobecken', -1), area('Papyrussümpfe Süd-Maraskans', -3), area('Rashduler Sümpfe', -2),
         area('Sümpfe der Südelemitischen Halbinsel', -3), area('Sumpfland von H’Rabaal', -3), area('Thalusische Sümpfe', -1)),
   ] },
   { landscape: 'Wälder', modifier: 1, regions: [
      region('Wälder des Nordens', 1, area('Bornwald', 2), area('Drachensteinwälder', 0), area('Lettawälder', 1), area('Nordwalser Höhen', 0),
         area('Südlicher Nornja', 1), area('Täler des Ehernen Schwerts', 0), area('Überwals', -1), area('Wälder an Finsterkamm, Roter und Schwarzer Sichel', 0),
         area('Wälder an Ingval und Tommel', 1), area('Wälder der Salamandersteine, Weidens und Greifenfurts', 2), area('Wälder des Bornlands', 1),
         area('Waldflecken Thorwals, des Gjalsker Hochlands, des Orklands und des Svellttals', 1)),
      region('Mittelländische Wälder (gemäßigtes und tobrisches Klima)', 2, area('Beilunker Wälder', 2), area('Bergwälder des nördlichen Raschtulswalls', 2),
         area('Dunkelwald', 2), area('Farindelwald', 3), area('Koschwälder', 3), area('Mendenische Au', 1), area('nördlicher Eisenwald', 1),
         area('Ogerbusch und andere Waldflecken zwischen Drachensteinen und Trollzacken', 1), area('Radromsbusch', 1), area('Reichsforst', 3),
         area('Transysilischer und Tobimorischer Wald', 1), area('Wälder der Trollzacken', 1), area('Wälder zwischen Albernia und Garetien', 2),
         area('Windhager Wald', 0)),
      region('Mittelländische Wälder (Yaquirisches Klima)', 0, area('Arivor und Malur', -1), area('Feenwälder der Zyklopeninseln', 2),
         area('Neethanische Wälder und des Amhallassihs', 0), area('Phecanowald', 1), area('Wälder der Goldfelsen, der Brigella und Bosquiriens', 0),
         area('Wälder und sonstige Waldflecken des Lieblichen Feldes, der Drôler Halbinsel und Almadas', 1), area('Wälder von Kuslik', -1)),
      region('Immergrüne Wälder (Südosten)', 1, area('Aranischer Busch', 2), area('Gadangwälder', 0),
         area('Hochlandwälder von Awalkim, Aschubim, dem Stierbuckel, dem Thalusmassiv und der Unauer Berge', 0), area('Khoramwälder', 0),
         area('Khunchomer Wälder', 0), area('Wälder am östlichen und südlichen Raschtulswall sowie südöstlich davon', 1),
         area('Wälder um Perricum und das Baburiner Becken', 2), area('Waldflecken Mhanadistans, der Elburischen Küste und des Yalaiads', 1)),
   ] },
   { landscape: 'Regenwälder', modifier: 0, regions: [
      region('Überhoher Regenwald', -1, area('beiderseits des Regengebirges', -1), area('Hochland von H’Rabaal', -2)),
      region('Mittelhoher Regenwald', 0, area('Großteil der Waldinseln', 0), area('Hochland von H’Rabaal', -1),
         area('Regenwald der östlichen Echsensümpfe und beiderseits des Regengebirges', 0), area('Syllanische Halbinsel', 1)),
      region('Halbhoher Regenwald', 1, area('Großteil der Waldinseln', 1), area('Hochland von H’Rabaal', 0),
         area('Regenwald der östlichen Echsensümpfe und beiderseits des Regengebirges', 1), area('Syllanische Halbinsel', 2)),
      region('Regengrüner Wald', 1, area('Wald der südelemitischen Halbinsel und größerer Waldinseln', 1)),
      region('Nebelwald', -1, area('beiderseits des Regengebirges', -1), area('Großteil der Waldinseln', 0), area('Hochland von H’Rabaal', -2),
         area('Syllanische Halbinsel', 0)),
      region('Strandwald', -1, area('Strände der meisten Waldinseln', -1), area('Strände entlang der Küsten des Festlands', 0)),
   ] },
   { landscape: 'Gebirge', modifier: -1, regions: [
      region('Nord- und Mittelaventurisches Gebirge', 0, area('Beilunker Berge', 0), area('Drachensteine', 0), area('Ehernes Schwert', -2),
         area('Eisenwald', 0), area('Finsterkamm', 0), area('Ingrakuppen', 0), area('Koschberge', 1), area('Phecanowald', 0), area('Raschtulswall', 0),
         area('Salamandersteine', 1), area('Schwarze, Rote und Gelbe Sichel', 1), area('Trollzacken', -1), area('Walberge', -1),
         area('Westseite der Goldfelsen', 0), area('Westseite der Hohen Eternen', 0), area('Windhagberge', -1)),
      region('Südliche Gebirge', -1, area('Aschubim', -1), area('Awalkim', -1), area('Berge von Jindir und Chalukistan', 0), area('Dscherim Nebachot', -2),
         area('Hohe Eternen und Eternen', 0), area('Khoramgebirge', -1), area('Mhanek-Chanebi und Unau-Berge', -1), area('Ostseite der Goldfelsen', -1),
         area('Raschtulsturm', -2), area('Stierbuckel', -1), area('Thalusmassiv', 0), area('Wal-el-Khomchra', -3)),
      region('Südliche Regengebirge', -2, area('Regengebirge oberhalb von Wolkendecke und Mittagsgewittern (2.000 bis 3.000 Schritt)', -3),
         area('Westseite der Eternen', -1)),
   ] },
   { landscape: 'Wüstenrandgebiete und Wüsten', modifier: -4, regions: [
      region('Wüstenrandgebiet', -3, area('alle Randgebiete der Khôm, insbesondere der Südrand der Amhallassih-Kuppen', -3), area('Gorische Steppe', -4),
         area('nördliches Szintotal', -2), area('oberes Mhanadistan (westlich des Erkin)', -2)),
      region('Wüste', -5, area('Gorische Wüste', -6), area('Khômwüste', -4)),
   ] },
   { landscape: 'Maraskan', modifier: -2, regions: [
      region('Insel Maraskan mit dazugehörigen Inseln', -2),
   ] },
]

// source: Archiv der Kräuter, S. 279 (the region's or, more detailed, the subregion's modifier replaces the landscape's)
export function regionalModifier(landscape: string, regionName: string | null, subregionName: string | null): number | null {
   const table = searchRegions.find((entry) => entry.landscape === landscape)
   const chosen = table?.regions.find((entry) => entry.name === regionName)
   if (!table || !chosen) return null
   if (!subregionName) return chosen.modifier
   return chosen.subregions.find((entry) => entry.name === subregionName)?.modifier ?? null
}
