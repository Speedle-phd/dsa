import type { Localized } from './herbTypes'

// Magische und magieaffine Hölzer and wooden tradition artefacts of Archiv der Kräuter
// (docs/dsa5/rules/herbs/wooden-artefacts.md). Values from the tables; texts are short paraphrases.
// source: Archiv der Kräuter, S. 305–312

export const woodKeys = ['Ahorn', 'Baum der Reisenden', 'Blutulme', 'Bosparanie', 'Dryadenholz', 'Eisenbaum', 'Geisterbuche', 'Mammutbaum',
   'Mistel', 'Mohagoni', 'Satuariensbusch', 'Steineiche', 'Walnussbaum', 'Weißdorn', 'Zyklopenzeder'] as const
export type WoodKey = (typeof woodKeys)[number]

// The artefact columns of the effect table (S. 309–310)
export const artefactKinds = ['alchimistenschale', 'fluggeraet', 'schelmenspielzeug', 'seeleninstrument', 'sippenchronik', 'zauberinstrument',
   'magierstab', 'zauberstecken'] as const
export type ArtefactKind = (typeof artefactKinds)[number]
// The two artefacts the app has: the Gildenmagier staff and the witch's flying device (user decision, Nov 2026)
export type ArtefactRole = 'staff' | 'flying'

// What a wood does to an artefact the app supports, while it is held (S. 308). Keys of `asp`, `check` and `botchFrom` are
// Merkmale; 'Elementar (Humus)' / 'Elementar (Eis)' name one element; `other` = every Merkmal not listed.
export type WoodRoleEffect = {
   asp?: Partial<Record<string, number>>
   check?: Partial<Record<string, number>>
   // a die of this value or higher counts as a 20 for the botch (S. 309: "Patzer bei 19–20")
   botchFrom?: Partial<Record<string, number>>
   // staff only: volume points of the staff (VP) and extra VP of each tradition-artefact SF, except the listed ones
   volume?: number
   abilityVolume?: { extra: number; except: string[] }
   blockedSpells?: string[]
   staffSpellCost?: Record<string, number>
   staffSpellVolume?: Record<string, number>
   // weapon damage of the artefact
   damage?: number
   // flying device: speed in percent, load in Stein, AsP to take off, Fliegen checks
   speedPercent?: number
   extraLoad?: number
   takeOffAsp?: number
   flyingCheck?: number
   // effects the app only shows
   notes?: Localized[]
}

export type Wood = {
   key: WoodKey
   page: number
   properties: Localized
   affinities: string[]
   // modifier of the Herstellung-Probe (Holzbearbeitung), positive = easier
   craftModifier: number
   pricePerStone: number
   effects: Partial<Record<ArtefactRole, WoodRoleEffect>>
   // the whole row of S. 309–310 for the reference table, including artefacts the app does not have
   reference: Partial<Record<ArtefactKind, Localized>>
   note?: Localized
}

const text = (de: string, en: string): Localized => ({ de, en })
const spirits = text('Proben, um magisch mit Geistern in Kontakt zu treten, +1.', 'Checks to contact spirits by magic +1.')
const demonsFear = text('Dämonen können durch die Magie des Zauberers Furcht erleiden.', 'Demons can suffer Furcht from the caster\'s magic.')
const banishFey = text('Proben, um Feen magisch zu bannen, +1.', 'Checks to banish Feen by magic +1.')
const changeIllusion = text('Proben der Merkmale Verwandlung und Illusion +1.', 'Checks of the Merkmale Verwandlung and Illusion +1.')
const bloodElm = text('+3 Volumenpunkte.', '+3 volume points.')
const influence = text('Merkmal Einfluss −2 AsP.', 'Merkmal Einfluss −2 AsP.')
const antimagic = text('Merkmal Antimagie −2 AsP.', 'Merkmal Antimagie −2 AsP.')

// source: Archiv der Kräuter, S. 307–308 (Eigenschaften magieaffiner und magischer Hölzer), S. 309–310 (effects on artefacts)
export const woodCatalog: Wood[] = [
   { key: 'Ahorn', page: 305, properties: text('hell gelb-braun, elastisch, feinporig, nicht wetterfest', 'light yellow-brown, elastic, fine-pored, not weatherproof'),
      affinities: ['Luft', 'Einfluss'], craftModifier: 1, pricePerStone: 1, effects: {},
      reference: {
         seeleninstrument: text('Musizieren +1 FP (Elfenlieder).', 'Musizieren +1 FP (elven songs).'),
         zauberinstrument: text('+4 Volumenpunkte, nur für Merkmal Einfluss.', '+4 volume points, Merkmal Einfluss only.'),
      } },
   { key: 'Baum der Reisenden', page: 306, properties: text('mittelbraun, leicht, faserig, wetterfest', 'mid-brown, light, fibrous, weatherproof'),
      affinities: ['Limbus'], craftModifier: -2, pricePerStone: 8,
      effects: {
         staff: { check: { Sphären: 1 }, botchFrom: { Sphären: 19 } },
         flying: { speedPercent: 10, extraLoad: 5, takeOffAsp: 1 },
      },
      reference: {
         fluggeraet: text('10 % schneller, 5 Stein mehr Last.', '10 % faster, 5 Stein more load.'),
         schelmenspielzeug: text('+2 Volumenpunkte, Schelmenstreiche wirken doppelt so lange.', '+2 volume points, pranks last twice as long.'),
         magierstab: text('Proben Merkmal Sphären +1.', 'Checks of Merkmal Sphären +1.'),
      },
      note: text('Fluggerät: +1 AsP, um Fliegen zu aktivieren. Schelmenspielzeug: +2 AsP für jegliche Magie. Magierstab: Patzer bei Merkmal Sphären schon bei 19–20.',
         'Flying device: +1 AsP to start flying. Jester toy: +2 AsP for all magic. Staff: botch on 19–20 for Merkmal Sphären.') },
   { key: 'Blutulme', page: 305, properties: text('rot, resistent gegen dämonisches Wirken', 'red, resists demonic influence'),
      affinities: ['Kraft', 'Antidämonisch'], craftModifier: -1, pricePerStone: 9,
      effects: { staff: { volume: 3 }, flying: { flyingCheck: 1 } },
      reference: {
         alchimistenschale: bloodElm, fluggeraet: text('Proben auf Fliegen +1.', 'Fliegen checks +1.'), schelmenspielzeug: bloodElm,
         seeleninstrument: text('Elfenlieder wirken doppelt so lange.', 'Elven songs last twice as long.'),
         sippenchronik: bloodElm, zauberinstrument: bloodElm, magierstab: bloodElm,
         zauberstecken: text('Steckenzauber halten 48 statt 24 Stunden.', 'Wand spells last 48 instead of 24 hours.'),
      } },
   { key: 'Bosparanie', page: 306, properties: text('rot-braun, hart, verlässlich, formbar', 'red-brown, hard, reliable, workable'),
      affinities: ['Antimagie'], craftModifier: 0, pricePerStone: 1.5,
      effects: {
         staff: { asp: { Antimagie: -2, other: 1 }, abilityVolume: { extra: 1, except: ['Bindung des Stabes', 'Volumenerweiterung', 'Merkmalsfokus (Antimagie)'] } },
         flying: { asp: { Antimagie: 0, other: 1 } },
      },
      reference: { zauberinstrument: antimagic, magierstab: antimagic },
      note: text('Traditionsartefakt-SF kosten je 1 Volumenpunkt mehr (außer Bindung, Volumenerweiterung und Merkmal Antimagie); +1 AsP für jegliche Magie außer Antimagie.',
         'Tradition-artefact SF cost 1 volume point more each (except binding, Volumenerweiterung and Merkmal Antimagie); +1 AsP for all magic except Antimagie.') },
   { key: 'Dryadenholz', page: 307, properties: text('je nach Heimatbaum der Dryade', 'depends on the dryad\'s home tree'),
      affinities: ['Humus'], craftModifier: 0, pricePerStone: 50,
      effects: { staff: { volume: 4, blockedSpells: ['Ewige Flamme', 'Flammenschwert'] } },
      reference: { magierstab: text('+4 Volumenpunkte.', '+4 volume points.') },
      note: text('Ewige Flamme und Flammenschwert können nicht auf einen Stab aus Dryadenholz gelegt werden.',
         'Ewige Flamme and Flammenschwert cannot be put on a staff of dryad wood.') },
   { key: 'Eisenbaum', page: 306, properties: text('mittel- bis dunkelbraun, sehr hart, witterungsbeständig', 'mid to dark brown, very hard, weather-resistant'),
      affinities: ['Verwandlung'], craftModifier: -2, pricePerStone: 12,
      effects: {
         staff: { check: { Verwandlung: 2 }, botchFrom: { Verwandlung: 18 }, damage: 1, notes: [text('Bruchfaktor +3.', 'Breakage factor +3.')] },
         flying: { damage: 1, notes: [text('Bruchfaktor +3.', 'Breakage factor +3.')] },
      },
      reference: {
         alchimistenschale: text('Aufladen mit AsP 1 AsP billiger.', 'Charging with AsP costs 1 AsP less.'),
         magierstab: text('Proben Merkmal Verwandlung +2.', 'Checks of Merkmal Verwandlung +2.'),
      },
      note: text('Außerdem +1 TP und Bruchfaktor +3. Alchimistenschale: +2 AsP bei magischen Anwendungen. Magierstab: Patzer bei Merkmal Verwandlung schon bei 18–20.',
         'Also +1 TP and breakage factor +3. Alchemist\'s bowl: +2 AsP for magical uses. Staff: botch on 18–20 for Merkmal Verwandlung.') },
   { key: 'Geisterbuche', page: 305, properties: text('helles Holz, dunkle Rinde, krumm, knotig', 'pale wood, dark bark, crooked, knotty'),
      affinities: ['Geister', 'Dämonen'], craftModifier: -2, pricePerStone: 5,
      effects: { staff: { asp: { Dämonisch: -1, other: 1 } }, flying: { speedPercent: 25 } },
      reference: {
         fluggeraet: text('25 % schneller.', '25 % faster.'),
         magierstab: text('Merkmal Dämonisch −1 AsP.', 'Merkmal Dämonisch −1 AsP.'),
      },
      note: text('Magierstab: +1 AsP für alle Merkmale außer Dämonisch.', 'Staff: +1 AsP for every Merkmal except Dämonisch.') },
   { key: 'Mammutbaum', page: 305, properties: text('rot, gerade, streifig', 'red, straight, striped'),
      affinities: ['Humus'], craftModifier: -1, pricePerStone: 4,
      effects: { staff: { asp: { 'Elementar (Humus)': -1, 'Elementar (Eis)': 3 }, abilityVolume: { extra: 1, except: [] } } },
      reference: {
         seeleninstrument: text('Musizieren +1 erleichtert (Elfenlieder).', 'Musizieren +1 (elven songs).'),
         sippenchronik: text('+2 Volumenpunkte.', '+2 volume points.'),
         magierstab: text('Merkmal Elementar (Humus) −1 AsP.', 'Merkmal Elementar (Humus) −1 AsP.'),
      },
      note: text('Magierstab: +3 AsP für Merkmal Elementar (Eis), alle Traditionsartefakt-SF kosten 1 Volumenpunkt mehr. Sippenchronik: +1 AsP. Seeleninstrument: Patzer schon bei 19–20.',
         'Staff: +3 AsP for Merkmal Elementar (Eis), every tradition-artefact SF costs 1 volume point more. Clan chronicle: +1 AsP. Soul instrument: botch on 19–20.') },
   { key: 'Mistel', page: 305, properties: text('grünlich-weiß bis hellbraun, verzweigt', 'greenish white to light brown, branched'),
      affinities: ['Humus', 'Einfluss'], craftModifier: -2, pricePerStone: 10,
      effects: { flying: { asp: { Einfluss: -1, Heilung: -1, other: 2 } } },
      reference: { fluggeraet: text('Merkmale Einfluss und Heilung −1 AsP.', 'Merkmale Einfluss and Heilung −1 AsP.') },
      note: text('Außerdem +2 AsP für alle anderen Merkmale.', 'Also +2 AsP for every other Merkmal.') },
   { key: 'Mohagoni', page: 305, properties: text('dunkel rotbraun mit Goldglanz, weich, witterungsfest', 'dark red-brown with a golden sheen, soft, weatherproof'),
      affinities: ['Geister'], craftModifier: 0, pricePerStone: 7,
      effects: { staff: { asp: { Antimagie: 1 }, notes: [spirits] }, flying: { asp: { Antimagie: 1 }, notes: [spirits] } },
      reference: { fluggeraet: spirits, magierstab: spirits },
      note: text('Außerdem +1 AsP für Merkmal Antimagie.', 'Also +1 AsP for Merkmal Antimagie.') },
   { key: 'Satuariensbusch', page: 306, properties: text('mittelbraun, schmal, verzweigt, dornig', 'mid-brown, slim, branched, thorny'),
      affinities: ['Humus', 'Hexen'], craftModifier: -2, pricePerStone: 12,
      effects: { staff: { notes: [demonsFear] }, flying: { notes: [demonsFear] } },
      reference: { fluggeraet: demonsFear, magierstab: demonsFear, zauberstecken: demonsFear } },
   { key: 'Steineiche', page: 306, properties: text('hell, hart, robust, witterungsbeständig', 'light, hard, sturdy, weather-resistant'),
      affinities: ['Feenwesen'], craftModifier: -1, pricePerStone: 5,
      effects: {
         staff: { damage: 1, staffSpellCost: { Flammenschwert: 2 }, staffSpellVolume: { Flammenschwert: 6 },
            notes: [text('Bruchfaktor +4, durch Feuer unzerstörbar.', 'Breakage factor +4, fire cannot destroy it.'),
               text('Zieht Blitze an (+3 TP für den Träger).', 'Attracts lightning (+3 TP for the bearer).')] },
      },
      reference: { magierstab: text('+1 TP, Bruchfaktor +4, durch Feuer unzerstörbar.', '+1 TP, breakage factor +4, fire cannot destroy it.') },
      note: text('Außerdem kostet der Stabzauber Flammenschwert beim Aktivieren 2 statt 3 AsP und belegt 6 statt 7 Volumenpunkte; zieht Blitze an (+3 TP für den Träger).',
         'Also the staff spell Flammenschwert costs 2 instead of 3 AsP to activate and takes 6 instead of 7 volume points; attracts lightning (+3 TP for the bearer).') },
   { key: 'Walnussbaum', page: 306, properties: text('dunkelbraun, stark gemasert, empfindlich', 'dark brown, strongly grained, delicate'),
      affinities: ['Einfluss'], craftModifier: 0, pricePerStone: 2,
      effects: { staff: { asp: { Einfluss: -2 }, volume: -2 } },
      reference: { sippenchronik: influence, zauberinstrument: influence, magierstab: influence },
      note: text('−2 Volumenpunkte.', '−2 volume points.') },
   { key: 'Weißdorn', page: 306, properties: text('blassbraun, schmal, verzweigt, dornig', 'pale brown, slim, branched, thorny'),
      affinities: ['Einfluss', 'Antimagie'], craftModifier: -2, pricePerStone: 12,
      effects: { staff: { notes: [banishFey] }, flying: { notes: [banishFey] } },
      reference: { fluggeraet: banishFey, schelmenspielzeug: banishFey, magierstab: banishFey } },
   { key: 'Zyklopenzeder', page: 305, properties: text('gelblich-weiß bis rötlich-braun, witterungsfest', 'yellowish white to reddish brown, weatherproof'),
      affinities: ['Feenwesen'], craftModifier: 1, pricePerStone: 5,
      effects: {
         staff: { check: { Verwandlung: 1, Illusion: 1, Elementar: -3 } },
         flying: { check: { Verwandlung: 1, Illusion: 1, Elementar: -3 } },
      },
      reference: { fluggeraet: changeIllusion, magierstab: changeIllusion, zauberstecken: changeIllusion },
      note: text('Außerdem Proben Merkmal Elementar −3.', 'Also checks of Merkmal Elementar −3.') },
]

export type ArtefactComplexity = 'primitiv' | 'einfach' | 'komplex'
export type ArtefactObject = {
   key: string
   kind: ArtefactKind
   // Herstellung-Probe interval in hours (S. 307)
   intervalHours: number
   complexity: ArtefactComplexity
   // AP of the Berufsgeheimnis a complex object needs (S. 307)
   secretAp?: number
   application: string
   weight: number
   page: number
   // the artefact the app supports; only these can be crafted or commissioned here
   role?: ArtefactRole
}

// source: Archiv der Kräuter, S. 307 (Traditionsartefakttypen, Intervall und Komplexität), S. 311–312 (weights)
// The Flöte is "einfach" on S. 307 and "komplex" on S. 311; the type table is listed (reference only).
export const artefactObjects: ArtefactObject[] = [
   { key: 'Alchimistenschale', kind: 'alchimistenschale', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.5, page: 311 },
   { key: 'Hexenbesen', kind: 'fluggeraet', intervalHours: 6, complexity: 'primitiv', application: 'Zimmermannsarbeiten', weight: 0.75, page: 311, role: 'flying' },
   { key: 'Wanderstab (2H)', kind: 'fluggeraet', intervalHours: 6, complexity: 'primitiv', application: 'Zimmermannsarbeiten', weight: 0.75, page: 311, role: 'flying' },
   { key: 'Flöte', kind: 'seeleninstrument', intervalHours: 6, complexity: 'einfach', application: 'Instrumente bauen', weight: 0.25, page: 311 },
   { key: 'Handharfe', kind: 'seeleninstrument', intervalHours: 8, complexity: 'komplex', secretAp: 1, application: 'Instrumente bauen', weight: 1, page: 311 },
   { key: 'Fidel', kind: 'zauberinstrument', intervalHours: 10, complexity: 'komplex', secretAp: 1, application: 'Instrumente bauen', weight: 1, page: 311 },
   { key: 'Laute', kind: 'zauberinstrument', intervalHours: 8, complexity: 'komplex', secretAp: 1, application: 'Instrumente bauen', weight: 2, page: 311 },
   { key: 'Magierstab, kurz', kind: 'magierstab', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.75, page: 312, role: 'staff' },
   { key: 'Magierstab, mittel', kind: 'magierstab', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.75, page: 312, role: 'staff' },
   { key: 'Magierstab, lang (2H)', kind: 'magierstab', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.75, page: 312, role: 'staff' },
   { key: 'Holzpuppe', kind: 'schelmenspielzeug', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.25, page: 312 },
   { key: 'Steckenpferd', kind: 'schelmenspielzeug', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 1, page: 312 },
   { key: 'Sippenchronik', kind: 'sippenchronik', intervalHours: 6, complexity: 'komplex', secretAp: 2, application: 'Buchherstellung', weight: 1.5, page: 312 },
   { key: 'Zauberstecken, kurz', kind: 'zauberstecken', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.75, page: 312 },
   { key: 'Zauberstecken, mittel', kind: 'zauberstecken', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.75, page: 312 },
   { key: 'Zauberstecken, lang (2H)', kind: 'zauberstecken', intervalHours: 6, complexity: 'primitiv', application: 'Tischlerarbeiten', weight: 0.75, page: 312 },
]

// source: Archiv der Kräuter, S. 306 (Herstellung-Probe: Holzbearbeitung Sammelprobe with 7 attempts)
export const artefactCraftAttempts = 7
export const artefactCraftTalent = 'holzbearbeitung'
// source: Archiv der Kräuter, S. 308 (a custom-made, decorated tradition artefact: about 375 S + material)
export const commissionSurcharge = 375
