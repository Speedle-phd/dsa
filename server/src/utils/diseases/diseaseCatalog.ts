import type { ConditionLevels } from '@/utils/herbs/drugs'

// Diseases of the core rules and Archiv der Kräuter (docs/dsa5/rules/herbs/diseases.md). Values from the stat blocks;
// summaries in our own words (user decision, Nov 2026).
// source: DSA5 Regelwerk, S. 343–344; Archiv der Kräuter, S. 302 (Sucht diseases), S. 303–304

export type Localized = { de: string; en: string }
export type DiseaseDice = '1W3' | '1W6' | '2W6' | '3W6' | number

// Damage of one course: `dice` every `every` days from day `from` (default 1); `on` overrides single days.
// `per: 'hour'` = damage per hour (rolled with a "1 hour" button, not with the day)
export type DiseaseDamage = { dice: DiseaseDice | null; per?: 'day' | 'hour'; from?: number; every?: number; on?: Record<number, DiseaseDice> }

export type DiseaseCourse = {
   damage: DiseaseDamage | null
   // days of the course; null = permanent or until cured; 'transform' = Guruk-Phaor (days rolled at the check)
   days: number | null | { transform: '1W6' | '2W6' }
   // condition levels added on day `conditionsFrom` (default 1) and removed at the end; `daily` levels are added every day
   conditions: ConditionLevels
   conditionsFrom?: number
   daily?: ConditionLevels
   // what the app does not apply (Schmerz, levels per n hours, LE max loss, …)
   text: Localized
}

// What a treatment or antidote button does to the record
export type DiseaseCureAction =
   | { kind: 'shorten'; days: number }
   | { kind: 'lessDamage'; amount: number }
   | { kind: 'dayDice'; day: number; dice: DiseaseDice }
   | { kind: 'step' } // full course → weaker course, weaker course → cured (Lulanie, Xordai)
   | { kind: 'cure' }
   | { kind: 'halve' }
   | { kind: 'recheck' } // Lungenpilz with Gulmond tea
   | { kind: 'info' }

export type DiseaseCure = { key: string; antidote: boolean; label: Localized; action: DiseaseCureAction }
export type DiseaseCause = { text: Localized; from?: number; to?: number }

export type Disease = {
   key: string
   name: string
   book: 'RW' | 'AdK'
   page: number
   group: 'core' | 'adk' | 'addiction'
   level: number
   resistance: 'ZK' | 'SK' | 'lower'
   incubationDays: number
   magical?: boolean
   onceInLife?: boolean
   courseText: Localized
   full: DiseaseCourse
   weak: DiseaseCourse
   causes: DiseaseCause[]
   cures: DiseaseCure[]
}

const none: ConditionLevels = {}
const lulanie = (label: Localized): DiseaseCure => ({ key: 'antidote', antidote: true, label, action: { kind: 'step' } })

export const diseases: Disease[] = [
   {
      key: 'flinkerDifar', name: 'Flinker Difar', book: 'RW', page: 343, group: 'core', level: 1, resistance: 'ZK', incubationDays: 1,
      courseText: { de: 'Durchfall (Darmfraisch) mit Mattigkeit.', en: 'Diarrhoea (Darmfraisch) with lethargy.' },
      full: { damage: { dice: '1W3' }, days: 4, conditions: { Betäubung: 1 }, text: { de: 'Mattigkeit: 1 Stufe Betäubung.', en: 'Lethargy: 1 level of Betäubung.' } },
      weak: { damage: { dice: 1 }, days: 2, conditions: none, text: { de: '', en: '' } },
      causes: [
         { text: { de: 'verdorbene Lebensmittel', en: 'spoiled food' }, from: 1, to: 16 },
         { text: { de: 'dauerhaft mangelnde Hygiene', en: 'lasting poor hygiene' }, from: 1, to: 1 },
         { text: { de: 'Nähe eines Kranken', en: 'being near a sick person' }, from: 1, to: 5 },
      ],
      cures: [{ key: 'rest', antidote: false, label: { de: 'Bettruhe, Hausmittel, viel trinken (1 Tag kürzer)', en: 'Bed rest, home remedies, plenty of fluids (1 day shorter)' }, action: { kind: 'shorten', days: 1 } }],
   },
   {
      key: 'lutanas', name: 'Lutanas', book: 'RW', page: 343, group: 'core', level: 3, resistance: 'SK', incubationDays: 2,
      courseText: { de: 'Starke Beklemmung, Atemnot und Angstzustände.', en: 'Severe tightness of the chest, shortness of breath and anxiety.' },
      full: { damage: { dice: '1W6' }, days: 7, conditions: { Furcht: 1 }, text: { de: 'Alle 6 Stunden 1 weitere Stufe Furcht (von Hand).', en: 'Another level of Furcht every 6 hours (by hand).' } },
      weak: { damage: { dice: 1 }, days: 3, conditions: { Furcht: 1 }, text: { de: '', en: '' } },
      causes: [{ text: { de: 'Biss eines Erkrankten', en: 'bite of a sick person' }, from: 1, to: 6 }],
      cures: [
         { key: 'soul', antidote: false, label: { de: 'Seelische Betreuung: Heilkunde Seele −3, je QS 1 Stufe Furcht weniger', en: 'Care of the soul: Heilkunde Seele −3, Furcht −1 per QS' }, action: { kind: 'info' } },
         lulanie({ de: 'Blütenstaub einer Lulanie als Trank', en: 'Lulanie pollen as a drink' }),
      ],
   },
   {
      key: 'rascherWahn', name: 'Rascher Wahn', book: 'RW', page: 343, group: 'core', level: 5, resistance: 'SK', incubationDays: 3,
      courseText: { de: 'Am 1. Tag unkontrolliertes Zucken und Zornanfälle, am 2. Tag Raserei und danach Koma.', en: 'Day 1 uncontrolled twitching and fits of rage, day 2 frenzy followed by a coma.' },
      full: { damage: { dice: '1W3' }, days: 7, conditions: { Paralyse: 1 }, text: {
         de: 'Tag 1: Willenskraft gegen Rachsucht und Jähzorn −5. Ab Tag 2: Schlechte Eigenschaft Jähzorn und Nachteil Blutrausch (wer Jähzorn schon hat: −2 zusätzlich), Koma (1 Stufe Betäubung je 3 Stunden).',
         en: 'Day 1: Willenskraft against Rachsucht and Jähzorn −5. From day 2: bad trait Jähzorn and the disadvantage Blutrausch (with Jähzorn already: another −2), coma (1 level of Betäubung per 3 hours).' } },
      weak: { damage: { dice: 1 }, days: 3, conditions: { Paralyse: 1 }, text: { de: 'Willenskraft gegen Rachsucht und Jähzorn misslingt automatisch.', en: 'Willenskraft checks against Rachsucht and Jähzorn fail automatically.' } },
      causes: [
         { text: { de: 'Tempelfrevel', en: 'sacrilege in a temple' }, from: 1, to: 1 },
         { text: { de: 'Tempelfrevel an Hesinde', en: 'sacrilege against Hesinde' }, from: 1, to: 4 },
      ],
      cures: [
         { key: 'prayer', antidote: false, label: { de: 'Fürbitten (besonders Hesinde), Fixierung', en: 'Prayers (Hesinde above all), restraining the patient' }, action: { kind: 'info' } },
         lulanie({ de: 'Blütenstaub einer Lulanie als Trank', en: 'Lulanie pollen as a drink' }),
      ],
   },
   {
      key: 'sumpffieber', name: 'Sumpffieber', book: 'RW', page: 344, group: 'core', level: 3, resistance: 'ZK', incubationDays: 1, onceInLife: true,
      courseText: { de: 'Wahn und Panik, dann Halbschlaf und Fieberschübe, die am 3. Tag ihren Höhepunkt erreichen; meist bewusstlos. Auch Brabaker Schweiß.', en: 'Delusions and panic, then half-sleep and bouts of fever peaking on day 3; mostly unconscious. Also called Brabaker Schweiß.' },
      full: { damage: { dice: null, on: { 1: '1W6', 2: '2W6', 3: '3W6', 4: '2W6', 5: '1W6' } }, days: 5, conditions: none,
         text: { de: '1 Stufe Betäubung je 3 Stunden (von Hand); am 1. Tag können Ängste ausbrechen.', en: '1 level of Betäubung per 3 hours (by hand); fears may break out on day 1.' } },
      // No weaker damage: the disease just ends earlier (RW S. 344)
      weak: { damage: { dice: null, on: { 1: '1W6', 2: '2W6', 3: '3W6' } }, days: 3, conditions: none,
         text: { de: '1 Stufe Betäubung je 3 Stunden (von Hand).', en: '1 level of Betäubung per 3 hours (by hand).' } },
      causes: [
         { text: { de: 'Bisse von Sumpfgeziefer', en: 'bites of swamp vermin' }, from: 1, to: 1 },
         { text: { de: 'Moskitostiche', en: 'mosquito bites' }, from: 1, to: 1 },
         { text: { de: 'Pflege eines Erkrankten', en: 'nursing a sick person' }, from: 1, to: 1 },
      ],
      cures: [
         { key: 'rest', antidote: false, label: { de: 'Bettruhe und Fieberfürsorge (1 SP pro Tag weniger)', en: 'Bed rest and fever care (1 SP less per day)' }, action: { kind: 'lessDamage', amount: 1 } },
         { key: 'antidote', antidote: true, label: { de: 'Donfstängel zerkauen (Dauer −2 Tage)', en: 'Chewing Donf stems (duration −2 days)' }, action: { kind: 'shorten', days: 2 } },
      ],
   },
   {
      key: 'zorganpocken', name: 'Zorganpocken', book: 'RW', page: 344, group: 'core', level: 5, resistance: 'ZK', incubationDays: 13, onceInLife: true,
      courseText: { de: 'Erbsengroße helle Pocken, dann rot und eitrig mit Fieber, Übelkeit und Schwäche; am 13. Tag brechen sie mit starkem Fieber auf und heilen zu Narben.', en: 'Pale pea-sized pocks, then red and festering with fever, nausea and weakness; on day 13 they burst with a high fever and heal into scars.' },
      full: { damage: { dice: '1W6', from: 3, on: { 13: '2W6' } }, days: 13, conditions: { Betäubung: 3 }, conditionsFrom: 3,
         text: { de: 'Narben senken das Aussehen um eine Stufe (schwerer Verlauf). Gilt als Fluch des Namenlosen.', en: 'Scars lower the appearance by one step (full course). Held to be a curse of the Nameless One.' } },
      weak: { damage: { dice: '1W6', from: 3 }, days: 5, conditions: { Betäubung: 2 }, conditionsFrom: 3, text: { de: 'Gilt als Fluch des Namenlosen.', en: 'Held to be a curse of the Nameless One.' } },
      causes: [
         { text: { de: 'Kontakt mit einem Kranken', en: 'contact with a sick person' }, from: 1, to: 2 },
         { text: { de: 'Pflege eines Kranken', en: 'nursing a sick person' }, from: 1, to: 10 },
      ],
      cures: [
         { key: 'rest', antidote: false, label: { de: 'Bettruhe und Fieberfürsorge (1 SP pro Tag weniger)', en: 'Bed rest and fever care (1 SP less per day)' }, action: { kind: 'lessDamage', amount: 1 } },
         { key: 'gulmond', antidote: false, label: { de: 'Gulmondtee (am 13. Tag nur 1W6 SP)', en: 'Gulmond tea (only 1W6 SP on day 13)' }, action: { kind: 'dayDice', day: 13, dice: '1W6' } },
         { key: 'antidote', antidote: true, label: { de: 'Pocken mit Xordaiabsud bestreichen', en: 'Coating the pocks with Xordai brew' }, action: { kind: 'step' } },
      ],
   },
   {
      key: 'belmartfieber', name: 'Belmartfieber', book: 'AdK', page: 303, group: 'adk', level: 3, resistance: 'ZK', incubationDays: 0,
      courseText: { de: 'Heftiges Fieber und Gliederschmerzen zusätzlich zu einer anderen Krankheit; Folge von zu viel Belmart.', en: 'High fever and aching limbs on top of another disease; the result of too much Belmart.' },
      full: { damage: { dice: '1W6' }, days: null, conditions: { Verwirrung: 2 }, text: { de: '1 Stufe Schmerz.', en: '1 level of Schmerz.' } },
      weak: { damage: { dice: '1W3' }, days: null, conditions: none, text: { de: '1 Stufe Schmerz.', en: '1 level of Schmerz.' } },
      causes: [{ text: { de: 'mehr als 1 Anwendung Belmart pro Woche: 1W20 unter der Zahl der Anwendungen dieser Woche', en: 'more than 1 dose of Belmart a week: 1D20 below the number of doses this week' } }],
      cures: [],
   },
   {
      key: 'gurukPhaor', name: 'Guruk-Phaor', book: 'AdK', page: 303, group: 'adk', level: 6, resistance: 'lower', incubationDays: 0, magical: true,
      courseText: { de: 'Der Held verwandelt sich in einen Menschenbaum und erhält am Ende den Status Baumartig (nicht Krank). Magische, komplexe Krankheit.', en: 'The hero turns into a human tree and gets the status Baumartig at the end (not Krank). A magical, complex disease.' },
      full: { damage: null, days: { transform: '1W6' }, conditions: none, text: { de: 'Verwandlung in 1W6 Tagen.', en: 'Transformation within 1D6 days.' } },
      weak: { damage: null, days: { transform: '2W6' }, conditions: none, text: { de: 'Verwandlung in 2W6 Tagen.', en: 'Transformation within 2D6 days.' } },
      causes: [{ text: { de: 'Dämonenharz des Arkhobal', en: 'demon resin of the Arkhobal' }, from: 1, to: 6 }],
      cures: [{ key: 'antidote', antidote: true, label: { de: 'Blütenblätter einer Alveranie (Wissen nur mit Berufsgeheimnis)', en: 'Alveranie petals (known only with a Berufsgeheimnis)' }, action: { kind: 'cure' } }],
   },
   {
      key: 'lungenpilz', name: 'Lungenpilz', book: 'AdK', page: 304, group: 'adk', level: 4, resistance: 'ZK', incubationDays: 1,
      courseText: { de: 'Pilzsporen in der Lunge behindern schmerzhaft die Atmung und schwächen die Konstitution. Auch Tiere erkranken.', en: 'Spores in the lungs painfully hinder breathing and weaken the body. Animals catch it too.' },
      full: { damage: null, days: null, conditions: { Paralyse: 2 }, text: { de: 'LE-Maximum sinkt um 2W6 LeP (von Hand).', en: 'LE maximum drops by 2D6 LeP (by hand).' } },
      weak: { damage: null, days: 7, conditions: { Paralyse: 1 }, text: { de: 'LE-Maximum sinkt um 1W6 LeP (von Hand).', en: 'LE maximum drops by 1D6 LeP (by hand).' } },
      causes: [{ text: { de: 'Sporen des reifen Orkland-Bovisten einatmen', en: 'inhaling spores of the ripe Orkland puffball' }, from: 13, to: 18 }],
      cures: [
         { key: 'vapours', antidote: false, label: { de: 'Ätherische Dämpfe inhalieren (1 Stunde keine Paralyse)', en: 'Inhaling essential vapours (no Paralyse for 1 hour)' }, action: { kind: 'info' } },
         { key: 'antidote', antidote: true, label: { de: 'Täglich Gulmondtee: alle 3 Tage neue Krankheitsprobe (ZK +1 je Wiederholung)', en: 'Gulmond tea daily: a new disease check every 3 days (ZK +1 per repeat)' }, action: { kind: 'recheck' } },
      ],
   },
   {
      key: 'mordpilzbefall', name: 'Mordpilzbefall', book: 'AdK', page: 304, group: 'adk', level: 5, resistance: 'ZK', incubationDays: 1,
      courseText: { de: 'Ein gelblich-weißes Geflecht überzieht den Körper und zersetzt ihn langsam zu Humus; nur starke Kälte hält es auf.', en: 'A yellowish-white mycelium spreads over the body and slowly turns it into humus; only severe cold stops it.' },
      full: { damage: { dice: '1W3', per: 'hour' }, days: null, conditions: { Verwirrung: 1 }, text: { de: 'Alle 4 Stunden 1 Stufe Schmerz.', en: '1 level of Schmerz every 4 hours.' } },
      weak: { damage: { dice: 1, per: 'hour' }, days: null, conditions: { Verwirrung: 1 }, text: { de: '', en: '' } },
      causes: [
         { text: { de: 'Kontakt mit Mordpilzsporen', en: 'contact with Mordpilz spores' }, from: 1, to: 4 },
         { text: { de: 'Mordpilzsporen einatmen', en: 'inhaling Mordpilz spores' }, from: 1, to: 8 },
      ],
      cures: [
         { key: 'compress', antidote: false, label: { de: 'Essigumschläge mit Chonchinis-Paste (−1 SP pro Stunde für 8 Stunden)', en: 'Vinegar compresses with Chonchinis paste (−1 SP per hour for 8 hours)' }, action: { kind: 'info' } },
         { key: 'cold', antidote: false, label: { de: 'Unterkühlung II: kein Schaden, solange sie anhält', en: 'Unterkühlung II: no damage while it lasts' }, action: { kind: 'info' } },
         { key: 'antidote', antidote: true, label: { de: '24 Stunden auf Unterkühlung III oder mehr: die Sporen sterben', en: '24 hours at Unterkühlung III or more: the spores die' }, action: { kind: 'cure' } },
      ],
   },
   {
      key: 'pilzflechte', name: 'Pilzflechte', book: 'AdK', page: 304, group: 'adk', level: 2, resistance: 'ZK', incubationDays: 1,
      courseText: { de: 'Unter der Haut wächst eine grünlich schimmernde Flechte und juckt. Auch Tiere erkranken.', en: 'A greenish shimmering lichen grows under the skin and itches. Animals catch it too.' },
      full: { damage: { dice: 1 }, days: 14, conditions: { Verwirrung: 1 }, text: { de: 'Verwirrung durch Jucken.', en: 'Verwirrung from itching.' } },
      weak: { damage: { dice: 1, every: 2 }, days: 14, conditions: none, text: { de: '', en: '' } },
      causes: [{ text: { de: 'Kontakt mit Sporen des reifen Orkland-Bovisten', en: 'contact with spores of the ripe Orkland puffball' }, from: 1, to: 12 }],
      cures: [{ key: 'cold', antidote: false, label: { de: 'Hautstelle unterkühlen (halbe Dauer)', en: 'Chilling the skin (half the duration)' }, action: { kind: 'halve' } }],
   },
   {
      key: 'ilarisSucht', name: 'Ilaris-Sucht', book: 'AdK', page: 302, group: 'addiction', level: 6, resistance: 'SK', incubationDays: 1,
      courseText: { de: 'Träume mit ketzerischen Inhalten wider die Götter; entsteht aus der Abhängigkeit von Feuerschlick.', en: 'Dreams of heresy against the gods; caused by an addiction to Feuerschlick.' },
      full: { damage: null, days: null, conditions: none, text: { de: 'Kein Schaden.', en: 'No damage.' } },
      weak: { damage: null, days: 23, conditions: none, text: { de: 'Kein Schaden.', en: 'No damage.' } },
      causes: [{ text: { de: 'Abhängigkeit von Feuerschlick', en: 'addiction to Feuerschlick' } }],
      cures: [{ key: 'conversion', antidote: false, label: { de: 'Bekehrung durch Geweihte', en: 'Conversion by priests' }, action: { kind: 'info' } }],
   },
   {
      key: 'mibelsucht', name: 'Mibelsucht', book: 'AdK', page: 302, group: 'addiction', level: 3, resistance: 'ZK', incubationDays: 0,
      courseText: { de: 'Zunehmend apathisch bis zur Handlungsunfähigkeit, wie in den eigenen Gedanken gefangen; entsteht aus der Abhängigkeit von Mibel-Absud.', en: 'Ever more apathetic until unable to act, as if trapped in one’s own thoughts; caused by an addiction to Mibel-Absud.' },
      full: { damage: null, days: null, conditions: none, daily: { Paralyse: 2 }, text: { de: 'Die Stufen bauen sich 1 Minute nach einer Anwendung Mibel-Absud ab.', en: 'The levels wear off 1 minute after a dose of Mibel-Absud.' } },
      weak: { damage: null, days: 14, conditions: none, daily: { Paralyse: 1 }, text: { de: 'Die Stufen bauen sich 1 Minute nach einer Anwendung Mibel-Absud ab.', en: 'The levels wear off 1 minute after a dose of Mibel-Absud.' } },
      causes: [{ text: { de: 'Abhängigkeit von Mibelrohr (Mibel-Absud)', en: 'addiction to Mibelrohr (Mibel-Absud)' } }],
      cures: [{ key: 'prayer', antidote: false, label: { de: 'Fürbitten durch Geweihte, besonders der Hesinde', en: 'Prayers by priests, of Hesinde above all' }, action: { kind: 'info' } }],
   },
   {
      key: 'purpursucht', name: 'Purpursucht', book: 'AdK', page: 302, group: 'addiction', level: 5, resistance: 'SK', incubationDays: 1,
      courseText: { de: 'Glaubensverfall bis zum Verfluchen der eigenen Gottheit; für einen neuen Rausch würde die Süchtige stehlen und Freunde verraten. Geweihte des Namenlosen sind immun.', en: 'Loss of faith up to cursing one’s own god; for another high the addict would steal and betray friends. Priests of the Nameless One are immune.' },
      full: { damage: null, days: null, conditions: none, text: {
         de: 'Einmal täglich Leere und heftige Schmerzen: Schmerz II für 1 Stunde. Purpurmohn wirkt nicht mehr wie sonst: je Anwendung 1 Stufe Betäubung und 1 Stufe Paralyse für 3 Stunden. 1 Anwendung alle 2 Tage nötig.',
         en: 'Once a day emptiness and violent pain: Schmerz II for 1 hour. Purpurmohn no longer works as usual: each dose gives 1 level of Betäubung and Paralyse for 3 hours. Needs 1 dose every 2 days.' } },
      weak: { damage: null, days: 13, conditions: none, text: {
         de: 'Einmal täglich Schmerz I für 30 Minuten. Purpurmohn: je Anwendung 1 Stufe Betäubung und 1 Stufe Paralyse für 3 Stunden.',
         en: 'Once a day Schmerz I for 30 minutes. Purpurmohn: each dose gives 1 level of Betäubung and Paralyse for 3 hours.' } },
      causes: [{ text: { de: 'je Anwendung Purpurmohn (bisherige Anwendungen) × W6: eine 6 macht süchtig', en: 'each dose of Purpurmohn: (earlier doses) × D6, any 6 means addiction' } }],
      cures: [{ key: 'conversion', antidote: false, label: { de: 'Bekehrung durch Geweihte', en: 'Conversion by priests' }, action: { kind: 'info' } }],
   },
]

export const diseaseByKey = (key: string) => diseases.find((disease) => disease.key === key) ?? null
