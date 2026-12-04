import type { Localized } from '@/utils/diseases/diseaseCatalog'

// Alltagsarzneien (Archiv der Kräuter, S. 291–294; Fokusregel I, switch `everydayRemedies`): the three base recipes and
// the risk tables for touching, inhaling or eating an everyday plant. Summaries in our own words (user decision, Nov 2026).
// source: AdK S. 291–292 (Grundrezepte), S. 292–294 (Risiken und Nebenwirkungen)

export type RemedyRoute = 'touch' | 'inhale' | 'eat'
export type BaseRecipe = { key: string; name: string; route: RemedyRoute; page: number; recipe: Localized; effects: Localized[] }

export const baseRecipes: BaseRecipe[] = [
   {
      key: 'salbe', name: 'Salbe', route: 'touch', page: 291,
      recipe: { de: '2–3 Skrupel getrocknete, gemahlene Pflanzenteile (oder 1 Skrupel Absud) mit 15 Skrupeln Fett, oder 5–6 Skrupel mit 2 Flux Öl; auf Haut oder Schuppen auftragen.', en: '2–3 scruples of dried, ground plant parts (or 1 scruple of decoction) with 15 scruples of fat, or 5–6 scruples with 2 flux of oil; spread on skin or scales.' },
      effects: [
         { de: 'Eine Stufe Schmerz baut sich 10 % schneller ab.', en: 'A level of Schmerz wears off 10 % faster.' },
         { de: 'Nach LeP-Verlust durch Brennend: +1 LeP in der nächsten Regenerationsphase.', en: 'After LeP lost to Brennend: +1 LeP in the next regeneration phase.' },
         { de: '24 Stunden ZK +1 bei Krankheitsproben gegen Wundfieber.', en: 'ZK +1 for 24 hours on disease checks against Wundfieber.' },
      ],
   },
   {
      key: 'raeucherwerk', name: 'Räucherwerk', route: 'inhale', page: 291,
      recipe: { de: '1 Unze fein zerkleinerte Pflanzenteile trocknen (evtl. pressen), anzünden und einatmen; oder Blätter, Blüten und Stängel zu einem Bündel schnüren, trocknen und anzünden.', en: '1 ounce of finely chopped plant parts, dried (perhaps pressed), lit and inhaled; or leaves, flowers and stems tied into a bundle, dried and lit.' },
      effects: [
         { de: 'Eine Stufe Betäubung baut sich 10 % schneller ab.', en: 'A level of Betäubung wears off 10 % faster.' },
         { de: 'Eine halbe Stunde lang CH-Teilprobe bei Willenskraft +1.', en: 'For half an hour the CH part of Willenskraft checks is +1.' },
         { de: 'Der Rauch vertreibt 30 Minuten lang die meisten Insekten im Umkreis von 3 Schritt.', en: 'The smoke drives off most insects within 3 paces for 30 minutes.' },
      ],
   },
   {
      key: 'tee', name: 'Tee und Sud', route: 'eat', page: 292,
      recipe: { de: '2–3 Skrupel getrocknete Pflanzenteile in 1 Schank kochendes Wasser, 2–10 Minuten ziehen lassen, warm trinken; für Sud die Pflanzenteile mitsieden.', en: '2–3 scruples of dried plant parts in 1 schank of boiling water, steeped 2–10 minutes, drunk warm; for a decoction the plant parts are simmered.' },
      effects: [
         { de: 'Eine halbe Stunde lang KO-Teilprobe bei Selbstbeherrschung +1.', en: 'For half an hour the KO part of Selbstbeherrschung checks is +1.' },
         { de: 'Zauberer und Geweihte: bei einer 1 auf W20 +1 AsP/KaP in der nächsten Regenerationsphase.', en: 'Casters and priests: on a 1 on a D20, +1 AsP/KaP in the next regeneration phase.' },
         { de: 'Paralyse durch Kälteschaden baut sich nach heißem Tee in halber Zeit ab.', en: 'Paralyse from cold damage wears off in half the time after hot tea.' },
      ],
   },
]

// One half of a result: the first W20 picks from `first`, the second W20 from `second`. `disease` = the result calls
// for a disease check (diseaseCatalog key).
export type RiskRow = { from: number; to: number; text: Localized; disease?: string }
export type RiskTable = { route: RemedyRoute; page: number; first: RiskRow[]; second: RiskRow[] }

const row = (from: number, to: number, de: string, en: string, disease?: string): RiskRow => ({ from, to, text: { de, en }, ...(disease ? { disease } : {}) })

export const riskTables: RiskTable[] = [
   {
      route: 'touch', page: 292,
      first: [
         row(1, 1, 'Die ganze Haut verfärbt sich für 1 Tag (1W6: 1–2 grün, 3–4 rot, 5–6 blau; Nachteil Stigma).', 'The whole skin changes colour for 1 day (1D6: 1–2 green, 3–4 red, 5–6 blue; disadvantage Stigma).'),
         row(2, 4, '1W3+1 Stunden selig lächelnde Harmonie (Persönlichkeitsschwäche (Naiv)).', '1D3+1 hours of blissful, smiling harmony (Persönlichkeitsschwäche (Naiv)).'),
         row(5, 8, 'Die Hautstelle wird für 2W6 Stunden taub (Eingeschränkter Sinn (Tastsinn)).', 'The touched skin goes numb for 2D6 hours (Eingeschränkter Sinn (Tastsinn)).'),
         row(9, 12, 'Die Augen schwellen für 1W6 Stunden leicht zu (Sinnesschärfe −1).', 'The eyes swell slightly for 1D6 hours (Sinnesschärfe −1).'),
         row(13, 13, 'Pech verfolgt den Helden an diesem Tag (Nachteil Pechmagnet).', 'Bad luck follows the hero this day (disadvantage Pechmagnet).'),
         row(14, 17, 'Der Geruch der Pflanze haftet 1W3 Stunden am Helden.', 'The smell of the plant clings to the hero for 1D3 hours.'),
         row(18, 19, '2W6 Minuten unangenehmes Brennen (1 Stufe Schmerz).', 'An unpleasant burning for 2D6 minutes (1 level of Schmerz).'),
         row(20, 20, 'Innerhalb von 3W6 Minuten fallen alle Haare aus.', 'All hair falls out within 3D6 minutes.'),
      ],
      second: [
         row(1, 1, 'Allergie: 1W3 Tage eitrige Pusteln (Aussehen eine Stufe schlechter).', 'Allergy: festering pustules for 1D3 days (appearance one step worse).'),
         row(2, 5, '1W6+1 Stunden heftiger Juckreiz (alle Proben −1).', 'Violent itching for 1D6+1 hours (all checks −1).'),
         row(6, 10, 'Der Rachen schwillt 1 Stunde an, kaum Sprechen möglich (Nachteil Stumm).', 'The throat swells for 1 hour, barely able to speak (disadvantage Stumm).'),
         row(11, 14, 'Kribbeln bis zum Ende der nächsten Regenerationsphase (dort −1 LeP/AsP/KaP).', 'Tingling until the end of the next regeneration phase (−1 LeP/AsP/KaP in it).'),
         row(15, 16, '1W6 Stunden Kopfschmerzen (1 Stufe Betäubung).', 'A headache for 1D6 hours (1 level of Betäubung).'),
         row(17, 18, '3W6 Minuten lichtempfindliche Augen (Nachteil Lichtempfindlich).', 'Eyes sensitive to sunlight for 3D6 minutes (disadvantage Lichtempfindlich).'),
         row(19, 19, '1W6 Stunden lang: bei Magie im Umkreis von 8 Schritt jedes Mal 1W6 KR blind (Nachteil Blind).', 'For 1D6 hours: blind for 1D6 combat rounds whenever magic is worked within 8 paces (disadvantage Blind).'),
         row(20, 20, '1W3 Minuten wispernde Stimmen mit unverständlichen Warnungen.', 'Whispering voices with unintelligible warnings for 1D3 minutes.'),
      ],
   },
   {
      route: 'inhale', page: 293,
      first: [
         row(1, 1, '1W3 Tage unwiderstehlich für Nagetiere, Esel und Faultiere, die seine Nähe suchen.', 'Irresistible to rodents, donkeys and sloths for 1D3 days; they seek the hero out.'),
         row(2, 4, 'Kurz schlechter Schlaf (Nachteil Schlechte Regeneration (Lebensenergie) III).', 'Sleeps badly for a while (disadvantage Schlechte Regeneration (Lebensenergie) III).'),
         row(5, 8, 'Augen und Rachen schwellen 3W6 Minuten zu (Sinnesschärfe −1).', 'Eyes and throat swell for 3D6 minutes (Sinnesschärfe −1).'),
         row(9, 12, '2W6 Stunden heuschnupfenartige Anfälle (alle Proben −1).', 'Hay-fever-like attacks for 2D6 hours (all checks −1).'),
         row(13, 13, '1W6 Tage Nachtblindheit (Nachteil Nachtblind).', 'Night blindness for 1D6 days (disadvantage Nachtblind).'),
         row(14, 17, '1W3 Stunden lang alle paar Minuten Schleim ausspucken (alle Proben −1).', 'Spits mucus every few minutes for 1D3 hours (all checks −1).'),
         row(18, 19, 'Lethargisch (1 Stufe Betäubung, 1 Stufe Paralyse).', 'Lethargic (1 level of Betäubung, 1 level of Paralyse).'),
         row(20, 20, '1W3 Stunden Atemnot (alle Proben −2).', 'Short of breath for 1D3 hours (all checks −2).'),
      ],
      second: [
         row(1, 1, 'Auf der Stelle 1W6 Stunden bewusstlos (Status Bewusstlos).', 'Unconscious on the spot for 1D6 hours (status Bewusstlos).'),
         row(2, 5, 'Schläfrig (1 Stufe Betäubung); sucht sich einen Schlafplatz, wenn niemand es verhindert.', 'Sleepy (1 level of Betäubung); looks for a place to sleep unless stopped.'),
         row(6, 10, 'Die Muskeln gehorchen 1W3 Stunden nur widerwillig (1 Stufe Paralyse).', 'The muscles obey only reluctantly for 1D3 hours (1 level of Paralyse).'),
         row(11, 14, 'Schlafwandelt beim nächsten Schlaf (Nachteil Schlafwandler).', 'Sleepwalks the next time asleep (disadvantage Schlafwandler).'),
         row(15, 16, '1W6 Stunden ungehalten und reizbar (Schlechte Eigenschaft (Jähzorn)).', 'Irritable and short-tempered for 1D6 hours (Schlechte Eigenschaft (Jähzorn)).'),
         row(17, 18, '1W6 Stunden leicht zu manipulieren (Willenskraft −3).', 'Easy to manipulate for 1D6 hours (Willenskraft −3).'),
         row(19, 19, 'Der Rauch kann Lutanas auslösen (Krankheitsprobe).', 'The smoke may cause Lutanas (disease check).', 'lutanas'),
         row(20, 20, '1W3 Tage lang nachts je 1 Stunde ein Blick in die Geisterwelt.', 'For 1D3 days, a glimpse into the spirit world for 1 hour each night.'),
      ],
   },
   {
      route: 'eat', page: 293,
      first: [
         row(1, 1, 'Giftig (Giftstufe 2, 1W6 SP).', 'Poisonous (poison level 2, 1D6 SP).'),
         row(2, 4, '2W6 KR leichter Schwindel (1 Stufe Verwirrung).', 'Slight dizziness for 2D6 combat rounds (1 level of Verwirrung).'),
         row(5, 8, 'Der Held übergibt sich (1 Stufe Betäubung).', 'The hero throws up (1 level of Betäubung).'),
         row(9, 12, '3W6 Minuten Magenkrämpfe (1 Stufe Betäubung).', 'Stomach cramps for 3D6 minutes (1 level of Betäubung).'),
         row(13, 13, 'Übler Brechdurchfall (1 Stufe Betäubung, 1W6+1 SP).', 'Bad vomiting and diarrhoea (1 level of Betäubung, 1D6+1 SP).'),
         row(14, 17, 'Kann Flinken Difar auslösen (Krankheitsprobe).', 'May cause Flinker Difar (disease check).', 'flinkerDifar'),
         row(18, 19, 'Sieht im Dunkeln gut (Dunkelsicht I), ist bei Tageslicht aber blind (wie Nachtblind, nur bei Tag).', 'Sees well in the dark (Dunkelsicht I) but is blind in daylight (like Nachtblind, by day only).'),
         row(20, 20, 'Das Haupthaar wächst in 1W3 Stunden auf doppelte Länge.', 'The hair grows to twice its length within 1D3 hours.'),
      ],
      second: [
         row(1, 1, '24 Stunden gute Durchblutung: +1 LeP in der nächsten Regenerationsphase, aber Schnittwunden +1W3 SP.', 'Good circulation for 24 hours: +1 LeP in the next regeneration phase, but cuts bleed for +1D3 SP.'),
         row(2, 5, '1W6 Stunden taub (Nachteil Taub).', 'Deaf for 1D6 hours (disadvantage Taub).'),
         row(6, 10, '1W6 Stunden Kopfschmerzen (1 Stufe Betäubung).', 'A headache for 1D6 hours (1 level of Betäubung).'),
         row(11, 14, '1W6 Stunden sieht die Welt völlig andersfarbig aus (1 Stufe Verwirrung).', 'The world looks in quite different colours for 1D6 hours (1 level of Verwirrung).'),
         row(15, 16, '1W3 Tage anfälliger für Magie (Nachteil Zauberanfällig I).', 'More open to magic for 1D3 days (disadvantage Zauberanfällig I).'),
         row(17, 18, '1W3 Stunden leichte Angst vor Dingen oder Wesen, die er eigentlich mag (Angst vor … I).', 'Mild fear of things or beings it actually likes for 1D3 hours (Angst vor … I).'),
         row(19, 19, '1W3 Stunden Halluzination: ein kleines Feenwesen begleitet und beleidigt ihn ununterbrochen.', 'A hallucination for 1D3 hours: a small fairy follows and insults the hero without pause.'),
         row(20, 20, '2W6 Minuten ist links rechts und rechts links (Orientierung −3, 2 Stufen Verwirrung).', 'For 2D6 minutes left is right and right is left (Orientierung −3, 2 levels of Verwirrung).'),
      ],
   },
]

// The row of a table half for one W20
export const riskRow = (rows: readonly RiskRow[], roll: number) => rows.find((entry) => roll >= entry.from && roll <= entry.to) ?? null
