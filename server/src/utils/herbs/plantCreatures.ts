import type { BestiaryCreature, Localized } from '@/utils/bestiaryCatalog'
import type { CompanionAttributes, CompanionTalent } from '@/utils/companionCatalog'

// Pflanzenwesen of Archiv der Kräuter (docs/dsa5/rules/herbs/plant-creatures.md). Values from the stat blocks; texts are
// short paraphrases (user decision, Nov 2026: summaries in our own words).
// source: Archiv der Kräuter, S. 236–240, 248–258

const attrs = (courage: number, wisdom: number, intuition: number, charisma: number,
   fingerDexterity: number, dexterity: number, constitution: number, strength: number): CompanionAttributes =>
   ({ courage, wisdom, intuition, charisma, fingerDexterity, dexterity, constitution, strength })
const talents = (values: Record<string, number | null>, notes: Record<string, string> = {}): CompanionTalent[] =>
   Object.entries(values).map(([key, value]) => ({ key, value, note: notes[key] ?? '' }))
const facts = (one: Localized, two: Localized, three: Localized) => [{ qs: 1 as const, ...one }, { qs: 2 as const, ...two }, { qs: 3 as const, ...three }]
// Schmerz +1 at each listed LeP value (the stat block's "Schmerz +1 bei")
const pain = (...thresholds: number[]): Array<[number, number]> => thresholds.map((value) => [value, 1])
const automatic = 'Gelingt automatisch.'
const never: Localized = { de: 'Flieht nicht.', en: 'Never flees.' }
const noLoot = null

const fire: { name: string } & Localized = { name: 'Empfindlichkeit gegenüber Feuer', de: 'Schaden durch Feuer wird verdoppelt.', en: 'Fire damage is doubled.' }
const treeDisguise: { name: string } & Localized = { name: 'Tarnung', de: 'Reglos im Wald kaum von Bäumen zu unterscheiden: Verbergen (sich Verstecken) +3.',
   en: 'Standing still in a forest it is hard to tell from a tree: Verbergen (sich Verstecken) +3.' }

const waldschratTalents = talents({ einschuechtern: 9, klettern: 4, koerperbeherrschung: 2, kraftakt: 13, menschenkenntnis: 1, schwimmen: 10,
   selbstbeherrschung: 12, sinnesschaerfe: 7, ueberreden: 2, verbergen: 7, willenskraft: 9 })
const waldschratShared = {
   kind: 'plant' as const, page: 240, companionSpecies: null, size: 'riesig', typus: 'Pflanze, humanoid oder nicht humanoid', animalWisdom: false,
   armor: 4, actions: 1, talents: waldschratTalents, spells: [],
   traits: 'Zauberer (nur manche Arten) / Angst vor Feuer III',
   abilities: 'Tradition (Waldschrate) (nur zaubernde Arten), Mächtiger Schlag (Hieb), Schildspalter (Hieb, Tritt), Wuchtschlag I (Hieb, Tritt)',
   count: '1 oder 1W6+1 (Waldschrat-Thing)',
   loot: { de: 'Holz (1 bis 30 Silbertaler, je nach Art)', en: 'Wood (1 to 30 Silbertaler, depending on the kind)' }, hunt: null,
   behaviour: { de: 'Eigentlich friedfertig; wer ihren Wald zerstört, erlebt sie sehr aggressiv. Warten als Baum getarnt, bis ein Gegner nahe ist, und zertrampeln ihn.',
      en: 'Peaceful by nature, but very aggressive towards anyone who destroys their forest. They wait disguised as trees until a foe is close, then trample it.' },
   flight: { de: 'Bei Verlust von 50 % der LeP.', en: 'After losing 50 % of its LeP.' },
   invocation: null, summonedBy: null, extraServices: [],
   knowledge: { talent: 'pflanzenkunde' as const, application: '', facts: facts(
      { de: 'Reglos wirken Waldschrate wie Bäume.', en: 'Standing still, Waldschrate look like trees.' },
      { de: 'Holzeinschlag und Feuer im Wald provozieren sie.', en: 'Logging and fire in the forest provoke them.' },
      { de: 'Sie sind geistig träge und brauchen Zeit für Entscheidungen.', en: 'They are slow-witted and take time to decide.' }) },
   special: [
      fire, treeDisguise,
      { name: 'Zauberkraft', de: 'Nur Ginkgo-, Lärchen-, Ahorn-, Eschen- und Ulmenschrate zaubern. Ginkgo und Lärche: BANNBALADIN 9, BLICK IN DIE GEDANKEN 10. Ahorn: lenkt das Wachstum gewöhnlicher Pflanzen im Umkreis von 50 Schritt (doppelt so schnell, nie im Kampf). Ulme: HUMOFAXIUS 14 (Strahl frei gewählt innerhalb von 25 Schritt).',
         en: 'Only Ginkgo, larch, maple, ash and elm schrats cast spells. Ginkgo and larch: BANNBALADIN 9, BLICK IN DIE GEDANKEN 10. Maple: steers the growth of ordinary plants within 50 paces (twice as fast, never in combat). Elm: HUMOFAXIUS 14 (beam placed freely within 25 paces).' },
      { name: 'Eschenschrat', de: 'Lässt in 5 KR Wurzeln bis 25 Schritt unterirdisch wachsen und saugt Lebewesen 1W3+3 LeP pro KR ab; entdecken mit Sinnesschärfe (Hinterhalt entdecken) −2, lösen mit Kraftakt (Ziehen & Zerren), ein Erfolg kostet 1W3 SP.',
         en: 'Grows roots underground up to 25 paces within 5 KR and drains 1D3+3 LeP per KR from living beings; spotted with Sinnesschärfe (Hinterhalt entdecken) −2, pulled out with Kraftakt (Ziehen & Zerren), a success costs 1D3 SP.' },
      { name: 'HUMOFAXIUS', de: 'MU/KL/CH, 8 AsP, 2 Aktionen, 16 Schritt, Elementar: Humusstrahl 2W6+QS TP (Fernkampf, ausweichbar), bei 1–3 auf 1W6 Fixiert durch Ranken für 5 KR (befreien: Körperbeherrschung (Entwinden) −QS/2). Nur Waldschrate (AdK S. 240).',
         en: 'MU/KL/CH, 8 AsP, 2 actions, 16 paces, Elementar: humus beam 2D6+QS TP (ranged, can be dodged), on 1–3 on 1D6 Fixiert by tendrils for 5 KR (escape: Körperbeherrschung (Entwinden) −QS/2). Waldschrate only (AdK p. 240).' },
      { name: 'Tradition (Waldschrate)', de: 'Keine Geste, keine Formel; Modifikationen halb so schwer; Humus-Elementarzauber +1; Leiteigenschaft IN; nur für Waldschrate (AdK S. 239).',
         en: 'No gesture, no formula; modifications half as hard; Humus Elementar spells +1; key attribute IN; Waldschrate only (AdK p. 239).' },
      { name: 'Arten', de: 'Flink: Fichte, Birke, Espe, Eibe. Stämmig: Ginkgo, Lärche, Ahorn, Ulme, Esche. Tanne, Kiefer, Eiche, Buche, Linde, Tulpenbaum und Mahagoni entsprechen dem Waldschrat des Aventurischen Almanachs (S. 167, nicht im Repo).',
         en: 'Nimble: spruce, birch, aspen, yew. Sturdy: Ginkgo, larch, maple, elm, ash. Fir, pine, oak, beech, lime, tulip tree and mahogany match the Waldschrat of the Aventurischer Almanach (p. 167, not in the repo).' },
   ],
}

const demonRules: { name: string } & Localized = { name: 'Dämonen-Regeln', de: 'Es gelten die allgemeinen Dämonen-Regeln (Regelwerk S. 355).', en: 'The general demon rules apply (core rules p. 355).' }

const creatures: Array<Omit<BestiaryCreature, 'book'>> = [
   {
      ...waldschratShared, key: 'Flinker Waldschrat',
      attributes: attrs(12, 11, 10, 10, 13, 14, 27, 27), health: 200, mana: null, initiative: 14, defense: 7, dodge: null, soulPower: 1, toughness: 8, speed: '13',
      attacks: [{ name: 'Hieb', attack: 16, damage: '2W6+2', reach: 'lang' }, { name: 'Tritt', attack: 12, damage: '3W6+6', reach: 'mittel' }],
      painTable: pain(150, 100, 50, 5),
   },
   {
      ...waldschratShared, key: 'Stämmiger Waldschrat',
      attributes: attrs(14, 12, 12, 12, 10, 9, 33, 33), health: 300, mana: 40, initiative: 10, defense: 6, dodge: null, soulPower: 2, toughness: 11, speed: '10',
      attacks: [{ name: 'Hieb', attack: 13, damage: '2W6+5', reach: 'lang' }, { name: 'Tritt', attack: 12, damage: '3W6+6', reach: 'mittel' }],
      painTable: pain(225, 150, 75, 5),
   },
   {
      key: 'Marwold', kind: 'supernatural', page: 249, companionSpecies: null, size: 'riesig', typus: 'Übernatürliches Wesen, nicht humanoid', animalWisdom: false,
      attributes: attrs(15, 10, 11, 11, 11, 11, 28, 28), health: 160, mana: null, initiative: 12, defense: 6, dodge: null, soulPower: 1, toughness: 10,
      speed: '0', armor: 4, actions: 1,
      attacks: [{ name: 'Hieb', attack: 14, damage: '2W6+4', reach: 'lang' }, { name: 'Tritt', attack: 12, damage: '3W6+6', reach: 'mittel' }],
      talents: talents({ einschuechtern: 12, klettern: 4, koerperbeherrschung: 2, kraftakt: 11, menschenkenntnis: 3, schwimmen: 9, selbstbeherrschung: 12,
         sinnesschaerfe: 7, ueberreden: 2, verbergen: 7, willenskraft: 7 }),
      spells: [], traits: 'Angst vor Feuer III',
      abilities: 'Mächtiger Schlag (Hieb), Schildspalter (Hieb, Tritt), Wuchtschlag I (Hieb, Tritt), Zu Fall bringen (Hieb, Tritt)',
      count: '1 oder 1W6+1 (Baumgruppe)', loot: { de: 'Holz (1 bis 30 Silbertaler, je nach Art)', en: 'Wood (1 to 30 Silbertaler, depending on the kind)' }, hunt: null,
      behaviour: { de: 'Ein von Geistern oder Dämonen beseelter Baum voller Zorn auf alles Lebende; greift mit Ästen und Wurzeln an, was in Reichweite kommt.',
         en: 'A tree possessed by spirits or demons, full of rage at all that lives; it strikes at anything within reach with branches and roots.' },
      flight: { de: 'Kann nicht fliehen (unbeweglich).', en: 'Cannot flee (immobile).' },
      special: [fire, treeDisguise,
         { name: 'Laufender Marwold', de: 'Seltene Varianten bewegen sich wie Waldschrate, aber sehr langsam (GS 4).', en: 'Rare variants walk like Waldschrate, but very slowly (GS 4).' }],
      painTable: pain(120, 80, 40, 5), invocation: null, summonedBy: null, extraServices: [],
      knowledge: { talent: 'pflanzenkunde', application: '', facts: facts(
         { de: 'Baumungeheuer, leicht mit Bäumen oder Waldschraten zu verwechseln; vor allem in Nostria, Andergast und den Schattenlanden.',
            en: 'Tree monsters, easily mistaken for trees or Waldschrate; mostly in Nostria, Andergast and the Shadowlands.' },
         { de: 'Feuerempfindlich und unbeweglich, daher mit Feuer schnell zu besiegen.', en: 'Sensitive to fire and immobile, so fire defeats them quickly.' },
         { de: 'Von einem außersphärischen Wesen belebte Bäume; ob Fee, Dämon oder anderes, ist unklar.', en: 'Trees animated by an otherworldly being; whether fey, demon or something else is unclear.' }) },
   },
   {
      key: 'Arkhobal', kind: 'demon', page: 250, companionSpecies: null, size: 'groß/riesig', typus: 'Dämon (mehr als 5 Hörner, Agrimoth), nicht humanoid', animalWisdom: false,
      attributes: attrs(24, 14, 14, 14, 14, 10, 40, 30), health: 50, mana: 30, initiative: 11, defense: 5, dodge: null, soulPower: 7, toughness: 7,
      speed: '0', armor: 5, actions: 1,
      attacks: [{ name: 'Äste und Würgelianen', attack: 12, damage: '2W6', reach: 'lang' }],
      talents: talents({ einschuechtern: 10, kraftakt: 13, menschenkenntnis: 4, selbstbeherrschung: 13, sinnesschaerfe: 7, verbergen: 10, willenskraft: null },
         { willenskraft: automatic }),
      spells: [{ name: 'Horriphobus', value: 12, probe: '24/14/14' }, { name: 'Pandaemonium', value: 12, probe: '24/14/30' }],
      traits: 'keine', abilities: 'Klammergriff, Tentakelschwung, Zu Fall bringen (Äste und Würgelianen)', count: '1', loot: noLoot, hunt: null,
      behaviour: { de: 'Greift Nahende mit seinen Ästen an. Verseucht Boden, Pflanzen und Tiere (Schwarze Wälder).', en: 'Strikes at anyone approaching with its branches. Corrupts soil, plants and animals (black forests).' },
      flight: never,
      special: [
         { name: 'Wachstum', de: 'Je 10 Jahre +50 LeP, +10 AsP, +1 TP (max. +10), +1 RS (max. +7); je 25 Jahre +1 Aktion (max. 4); ab 50 Jahren riesig. Solange groß, sind seine Attacken mit allen Waffen parierbar.',
            en: 'Per 10 years +50 LeP, +10 AsP, +1 TP (max +10), +1 RS (max +7); per 25 years +1 action (max 4); from 50 years huge. While large, its attacks can be parried with any weapon.' },
         { name: 'Ast abschlagen', de: 'Angekündigter Angriff auf einen Ast mit scharfer Klinge: 7 SP innerhalb einer KR.', en: 'An announced attack on a branch with a sharp blade: 7 SP within one KR.' },
         { name: 'Dämonenharz', de: 'Jeder LeP-Verlust durch scharfe Waffen verspritzt Harz: Ausweichen oder Schild-PA, sonst 1 Stufe Paralyse (höchstens 2 durch Harz). Bei Berührung 1W20: auf 1–6 droht Guruk-Phaor (AdK S. 303).',
            en: 'Every LeP loss from sharp weapons sprays resin: dodge or parry with a shield, else 1 level of Paralyse (at most 2 from resin). On contact roll 1D20: on 1–6 Guruk-Phaor threatens (AdK p. 303).' },
         { name: 'Empfindlichkeit', de: 'Besonders empfindlich gegen geweihte/gesegnete Objekte und Waffen des Ingerimm.', en: 'Especially sensitive to objects and weapons consecrated or blessed by Ingerimm.' },
         { name: 'Regeneration', de: 'Regeneriert 1W6 LeP pro KR.', en: 'Regenerates 1D6 LeP per KR.' },
         { name: 'Verseuchung (Dienst)', de: 'Pervertiert Boden, Pflanzen und Tiere im Umkreis von 30 Schritt.', en: 'Corrupts soil, plants and animals within 30 paces.' },
         { name: 'Beschwörung', de: 'Siebengehörnt: das Regelwerk kennt kein Ritual für ihn (Invocatio Maior ruft bis fünf Hörner).', en: 'Seven-horned: the core rules have no ritual for it (Invocatio Maior calls up to five horns).' },
         demonRules,
      ],
      painTable: null, invocation: -5, summonedBy: null, extraServices: [],
      knowledge: { talent: 'sphaerenkunde', application: 'Sphärenwesen', facts: facts(
         { de: 'Ein mächtiger, wachsender Dämonenbaum.', en: 'A mighty, growing demon tree.' },
         { de: 'Ein siebengehörnter Diener Agrimoths oder Asfaloths.', en: 'A seven-horned servant of Agrimoth or Asfaloth.' },
         { de: 'Sein Harz ist giftig und verwandelt Menschen in Baumwesen.', en: 'Its resin is poisonous and turns people into tree creatures.' }) },
   },
   {
      key: 'Kah-Thurak-Arfai', kind: 'demon', page: 252, companionSpecies: null, size: 'groß', typus: 'Dämon (gehörnter, Agrimoth), humanoid', animalWisdom: false,
      attributes: attrs(22, 10, 15, 12, 13, 17, 18, 23), health: 200, mana: null, initiative: 22, defense: 11, dodge: null, soulPower: 7, toughness: 7,
      speed: '5/15', armor: 10, actions: 3,
      attacks: [{ name: 'Krallen', attack: 19, damage: '2W6+8', reach: 'mittel' }, { name: 'Schwanz', attack: 16, damage: '1W6+6', reach: 'lang' }],
      talents: talents({ einschuechtern: 16, klettern: 6, koerperbeherrschung: 8, kraftakt: 10, schwimmen: 0, selbstbeherrschung: null, sinnesschaerfe: 8,
         verbergen: 7, willenskraft: null }, { selbstbeherrschung: automatic, willenskraft: automatic, verbergen: 'Nachts getarnt: Entdecken −2.' }),
      spells: [], traits: 'Dunkelsicht II',
      abilities: 'Finte I–III, Kampfreflexe I+II, Mächtiger Schlag (Krallen, Schwanz), Schwanzschwung (Schwanz), Verbessertes Ausweichen I+II, Wuchtschlag I–III (Schwanz)',
      count: '1', loot: noLoot, hunt: null,
      behaviour: { de: 'Eine Tötungsmaschine: täuscht mit Finten und zerfetzt mit den Krallen; bringt Gegner gern mit dem Schwanz zu Fall. Nimmt es mit zwei, drei Gegnern zugleich auf.',
         en: 'A killing machine: feints, then tears with its claws; likes to trip foes with its tail. Takes on two or three foes at once.' },
      flight: never,
      special: [
         { name: 'Dämonische Regeneration', de: 'Erhält 2W6 LeP pro KR zurück (nicht am Tag).', en: 'Regains 2D6 LeP per KR (not by day).' },
         { name: 'Nachtdämon', de: 'Am Tag halbieren sich INI, AT, VW, TP und RS; tagsüber ruht er in einer Jaguarlilie.', en: 'By day INI, AT, VW, TP and RS are halved; by day it rests in a jaguar lily.' },
         { name: 'Tarnung', de: 'Nachts: Sinnesschärfe (Hinterhalt entdecken oder Wahrnehmen) −2, um ihn zu entdecken.', en: 'At night: Sinnesschärfe (Hinterhalt entdecken or Wahrnehmen) −2 to spot it.' },
         { name: 'Unsichtbarer Schrecken', de: 'Einmal pro Nacht für 10 KR Status Unsichtbar (freie Aktion).', en: 'Once per night the status Unsichtbar for 10 KR (free action).' },
         { name: 'Keine Empfindlichkeit', de: 'Anders als viele Dämonen nicht empfindlich gegen Geweihtes der Gegengötter.', en: 'Unlike many demons, not sensitive to consecrated items of the opposing gods.' },
         demonRules,
      ],
      painTable: null, invocation: -5, summonedBy: 'Invocatio Maior', extraServices: [],
      knowledge: { talent: 'sphaerenkunde', application: 'Sphärenwesen', facts: facts(
         { de: 'Der Nachtdämon soll eine einzigartige Wesenheit sein.', en: 'The night demon is said to be a unique entity.' },
         { de: 'Nachts hat ihn noch niemand besiegt; am Tag ist er schwächer, aber noch tödlich.', en: 'No one has beaten it at night; by day it is weaker but still deadly.' },
         { de: 'Tagsüber verbirgt er sich in einer Blume.', en: 'By day it hides in a flower.' }) },
   },
   {
      key: 'Sumpfranze', kind: 'animal', page: 253, companionSpecies: null, size: 'mittel', typus: 'Tier, humanoid', animalWisdom: true,
      attributes: attrs(11, 15, 13, 13, 15, 15, 16, 14), health: 32, mana: null, initiative: 14, defense: null, dodge: 8, soulPower: -1, toughness: 0,
      speed: '8', armor: 1, actions: 1,
      attacks: [{ name: 'Biss', attack: 12, damage: '1W6+2', reach: 'kurz' }, { name: 'Krallen', attack: 14, damage: '1W6+1', reach: 'kurz' },
         { name: 'Stein (FK, LZ 1)', attack: 14, damage: '1W6', reach: '5/10/20' }],
      talents: talents({ klettern: 7, koerperbeherrschung: 10, kraftakt: 5, schwimmen: 7, selbstbeherrschung: 5, sinnesschaerfe: 7, verbergen: 6,
         einschuechtern: 6, willenskraft: 4 }),
      spells: [], traits: 'Dunkelsicht I', abilities: 'Haltegriff (Waffenlos), Präziser Schuss/Wurf I (Stein)', count: '1 oder 2W6+2 (Rotte)',
      loot: { de: '25 Rationen Fleisch (ungenießbar)', en: '25 rations of meat (inedible)' }, hunt: null,
      behaviour: { de: 'Allein greift sie selten Menschengroße an; in der Rotte werfen sie zuerst Steine und täuschen Angriffe vor, nach 1W6+1 KR folgt der Nahkampf.',
         en: 'Alone it rarely attacks anything human-sized; in a pack they first throw stones and fake attacks, after 1D6+1 KR they close in.' },
      flight: { de: 'Bei Verlust von 50 % der LeP oder 2 Stufen Schmerz; flieht die Hälfte der Rotte oder ist tot, flieht der Rest.',
         en: 'After losing 50 % of its LeP or at 2 levels of Schmerz; when half the pack has fled or died, the rest flees.' },
      special: [
         { name: 'Meute', de: 'Gegen einen gemeinsamen Gegner +1 AT pro Sumpfranze in der Überzahl (max. +4).', en: 'Against a shared foe +1 AT per Sumpfranze in superior numbers (max +4).' },
         { name: 'Scheinangriff', de: 'Vergleichsprobe Einschüchtern gegen Willenskraft (Einschüchtern widerstehen): Gewinnt die Meute, erhalten die Gegner 1 Stufe Verwirrung für 1W6 KR.',
            en: 'Einschüchtern against Willenskraft (Einschüchtern widerstehen): if the pack wins, the foes get 1 level of Verwirrung for 1D6 KR.' },
      ],
      // App choice: no table printed, so the hero rule (RW S. 34: ¾, ½, ¼ of the LeP and 5 LeP)
      painTable: pain(24, 16, 8, 5), invocation: null, summonedBy: null, extraServices: [],
      knowledge: { talent: 'tierkunde', application: 'Ungeheuer', facts: facts(
         { de: 'Allein feige (flieht vor Menschen: Einschüchtern gegen Willenskraft), in Gruppen gefährlich.', en: 'Cowardly alone (flees from humans: Einschüchtern against Willenskraft), dangerous in groups.' },
         { de: 'Sie täuschen Angriffe vor, um abzulenken.', en: 'They fake attacks to distract.' },
         { de: 'Legenden: verwandelte Menschen; wer sich am Morgendornstrauch sticht, wird zur Sumpfranze.', en: 'Legends: transformed people; whoever is pricked by a Morgendorn bush turns into one.' }) },
   },
   {
      key: 'Astralgeist', kind: 'elemental', page: 254, companionSpecies: null, size: 'winzig', typus: 'Elementar (Magie), nicht humanoid', animalWisdom: false,
      attributes: attrs(14, 8, 10, 10, 10, 14, 9, 8), health: 15, mana: null, initiative: 14, defense: 8, dodge: null, soulPower: 2, toughness: 0,
      speed: '9', armor: 0, actions: 1,
      attacks: [{ name: 'Astralblitz', attack: 16, damage: '2W6', reach: 'kurz' }],
      talents: talents({ fliegen: 7, klettern: 4, koerperbeherrschung: 10, kraftakt: 1, selbstbeherrschung: 4, schwimmen: 4, sinnesschaerfe: 5, verbergen: 8,
         einschuechtern: 2, menschenkenntnis: 0, ueberreden: 5, willenskraft: 10 }),
      spells: [], traits: 'keine / Schlechte Eigenschaft (Neugier)', abilities: '', count: '1', loot: noLoot, hunt: null,
      behaviour: { de: 'Versteckt sich, ist aber neugierig auf Magie; gezwungen greift er frontal an und kämpft bis zum Ende.',
         en: 'Hides, but is curious about magic; when forced it attacks head-on and fights to the end.' },
      flight: never,
      special: [
         { name: 'Nicht rufbar', de: 'Astralgeister können nicht gerufen werden; sie bilden sich spontan an magischen Orten.', en: 'Astral spirits cannot be called; they form on their own at magical places.' },
         { name: 'Astraler Einfluss', de: 'Verschluckt (z. B. mit Kairan): jeden Tag zum Mondzenit 1W20 auf die AsP-Tabelle (1: +4W6 AsP, Verwirrung III … 20: −4W6 AsP, 3 permanent) und ein zweiter W20: 15–20 = Handlungsunfähig bis zum nächsten Zenit. Entfernen: Antimagie oder bannende Karmalfähigkeit, erschwert um seine SK.',
            en: 'Swallowed (e.g. with Kairan): each day at moon zenith roll 1D20 on the AsP table (1: +4D6 AsP, Verwirrung III … 20: −4D6 AsP, 3 permanent) and a second D20: 15–20 = Handlungsunfähig until the next zenith. Removal: antimagic or a banishing karmic ability, harder by its SK.' },
         { name: 'Elementar-Regeln', de: 'Es gelten die allgemeinen Elementar-Regeln (Regelwerk S. 358).', en: 'The general elemental rules apply (core rules p. 358).' },
      ],
      painTable: null, invocation: null, summonedBy: null, extraServices: [],
      knowledge: { talent: 'sphaerenkunde', application: 'Sphärenwesen', facts: facts(
         { de: 'Bilden sich manchmal an astral aufgeladenen Orten.', en: 'Sometimes form at astrally charged places.' },
         { de: 'Am häufigsten in Kairanhalmen magischer Seen; bei Vollmond lugen sie heraus.', en: 'Most often in Kairan stalks of magical lakes; at full moon they peek out.' },
         { de: 'Wer einen bewohnten Kairanhalm verarbeitet, kann den Geist verschlucken: Zauberer werden zerstreut bis apathisch.', en: 'Whoever processes an inhabited Kairan stalk may swallow the spirit: casters become absent-minded to apathetic.' }) },
   },
   {
      key: 'Dryade', kind: 'fairy', page: 255, companionSpecies: null, size: 'mittel', typus: 'Fee, humanoid', animalWisdom: false,
      attributes: attrs(13, 13, 15, 16, 14, 13, 11, 11), health: 24, mana: 100, initiative: 13, defense: null, dodge: 7, soulPower: 4, toughness: 0,
      speed: '8', armor: 0, actions: 1,
      attacks: [{ name: 'Waffenlos', attack: 8, damage: '1W6', reach: 'kurz', parry: 5 }],
      talents: talents({ betoeren: 15, einschuechtern: 4, handel: 2, klettern: 14, koerperbeherrschung: 12, kraftakt: 3, menschenkenntnis: 3, schwimmen: 6,
         selbstbeherrschung: 3, sinnesschaerfe: 7, ueberreden: 7, verbergen: 10, willenskraft: 6 }),
      spells: [{ name: 'Bannbaladin', value: 15, probe: '13/15/16' }, { name: 'Salander', value: 14, probe: '13/15/11' }, { name: 'Satuarias Herrlichkeit', value: 16, probe: '13/15/11' }],
      traits: 'Gutaussehend II', abilities: 'keine (weitere Zauber in der Tradition der Feen)', count: '1',
      loot: { de: 'Keine; Feenkörper lösen sich nach dem Tod auf.', en: 'None; fey bodies dissolve after death.' }, hunt: null,
      behaviour: { de: 'Meidet den Kampf, zaubert oder zieht sich in ihren Baum oder zu nahen Waldschraten zurück.', en: 'Avoids fighting, casts spells or retreats into her tree or to nearby Waldschrate.' },
      flight: { de: 'Zieht sich zurück, sobald es konfrontativ wird.', en: 'Withdraws as soon as things turn confrontational.' },
      special: [
         { name: 'Baumbindung', de: 'Jeder Tag außerhalb ihrer Feenwelt oder ihres Baums kostet 1 LeP; dann regeneriert sie keine LeP.', en: 'Each day outside her fey world or her tree costs 1 LeP; meanwhile she regenerates no LeP.' },
         { name: 'Baumverlust', de: 'Erleidet ihr Baum mindestens 5 SP, erhält sie 1 Stufe Schmerz (kumulativ).', en: 'If her tree takes at least 5 SP, she gains 1 level of Schmerz (cumulative).' },
         { name: 'Feen-Regeln', de: 'Es gelten die Regeln für Feen (AdK S. 255, siehe unten).', en: 'The rules of fey apply (AdK p. 255, see below).' },
      ],
      painTable: pain(18, 12, 6, 5), invocation: null, summonedBy: null, extraServices: [],
      knowledge: { talent: 'sphaerenkunde', application: 'Sphärenwesen', facts: facts(
         { de: 'Feenwesen, die Bäume bewohnen; sie verführen Menschen und bringen sie in die Feenwelt.', en: 'Fey who dwell in trees; they seduce people and take them into the fey world.' },
         { de: 'Nicht jede verführt, doch ihre Schönheit raubt vielen den Verstand.', en: 'Not every one seduces, but their beauty drives many out of their minds.' },
         { de: 'Ihr Baum ist meist auch ein Tor zu einer Feenwelt.', en: 'Her tree is usually also a gate to a fey world.' }) },
   },
   {
      key: 'Pflanzenchimäre', kind: 'plant', page: 257, companionSpecies: null, size: 'mittel', typus: 'Pflanze, Chimäre, nicht humanoid', animalWisdom: true,
      attributes: attrs(20, 8, 11, 12, 7, 10, 11, 13), health: 60, mana: null, initiative: 11, defense: 1, dodge: null, soulPower: 3, toughness: 2,
      speed: '0', armor: 1, actions: 1,
      attacks: [{ name: 'Ranke/Wurzel', attack: 11, damage: '1W6+1', reach: 'mittel' }],
      talents: talents({ einschuechtern: 7, kraftakt: 10, selbstbeherrschung: null, sinnesschaerfe: 6, verbergen: 2, willenskraft: null },
         { selbstbeherrschung: automatic, willenskraft: automatic }),
      spells: [], traits: 'keine', abilities: 'Klammergriff (Ranke/Wurzel)', count: '1',
      loot: { de: 'Je 1 Anwendung der verschmolzenen Pflanzen.', en: '1 application of each fused plant.' }, hunt: null,
      behaviour: { de: 'Verhält sich wie ihre Pflanzen, mit unheimlichen Zuckungen; berührt, schlägt sie reflexartig auf jeden in Reichweite ein, den Erschaffer nur, wenn er ihr schadet.',
         en: 'Behaves like its plants, with eerie twitches; when touched it lashes out at anyone in reach, at its creator only if he harms it.' },
      flight: { de: 'Kann sich nicht von der Stelle bewegen.', en: 'Cannot move from its spot.' },
      special: [
         { name: 'Erschaffung', de: 'Mit Zurbarans Pflanzentinktur (AdK S. 172); für deren Wirkungsdauer (1 Tag pro QS) ein Chimären-Wesen mit dem Merkmal Dämonisch. Je Dosis 1 Verbesserung ihres Typs (Gift-, Heil- oder Nutzpflanzen), höchstens 3, jede nur einmal.',
            en: 'Made with Zurbarans Pflanzentinktur (AdK p. 172); for its duration (1 day per QS) a chimera with the trait Dämonisch. One improvement of its type (poison, healing or useful plants) per dose, at most 3, each only once.' },
         { name: 'Ranke abschlagen', de: 'Angekündigter Angriff mit scharfer Klinge: 6 SP innerhalb einer KR.', en: 'An announced attack with a sharp blade: 6 SP within one KR.' },
         { name: 'Pflanzliche Physiologie', de: 'Immun gegen die meisten Zustände und Status und gegen Sichtmodifikatoren; magische Wahrnehmung 200 Schritt. Im Zweifel entscheidet die Spielleitung.',
            en: 'Immune to most conditions and statuses and to sight modifiers; magical perception 200 paces. The GM decides in doubt.' },
         { name: 'Klammergriff', de: 'Auch gegen Gegner gleicher Größenkategorie (siehe Spezialmanöver).', en: 'Also against foes of the same size category (see special manoeuvres).' },
      ],
      painTable: null, invocation: null, summonedBy: null, extraServices: [],
      knowledge: { talent: 'magiekunde', application: 'Magische Wesen', facts: facts(
         { de: 'Offenbar aus verschiedenen Pflanzen; zuckt manchmal, als wäre sie beseelt.', en: 'Apparently made of different plants; sometimes twitches as if alive.' },
         { de: 'Eine Chimäre: angegriffen wehrt sie sich, so harmlos sie aussieht.', en: 'A chimera: when attacked it fights back, however harmless it looks.' },
         { de: 'Mit Zurbarans Pflanzentinktur hergestellt; die Verschmelzung hält nicht lange.', en: 'Made with Zurbarans Pflanzentinktur; the fusion does not last long.' }) },
   },
]
export const plantCreatures: BestiaryCreature[] = creatures.map((creature) => ({ ...creature, book: 'AdK' }))

// Improvements of a Pflanzenchimäre (AdK S. 256–258): one per dose of Zurbarans Pflanzentinktur, at most 3, each once; `types`
// = the chimera types that may take it. `change` is what the app applies to an imported NPC; the rest is text.
export type ChimeraType = 'gift' | 'heil' | 'nutz'
export const chimeraImprovements: Array<{ key: string; name: string; types: ChimeraType[]; change?: { attack?: { name: string; attack: number; damage: string; reach: string };
   ability?: string; speed?: string; talent?: { key: string; value: number } } } & Localized> = [
   { key: 'brutal', name: 'Brutale Pflanzenchimäre', types: ['gift', 'heil', 'nutz'], change: { attack: { name: 'Biss', attack: 14, damage: '1W6+3', reach: 'kurz' }, ability: 'Wuchtschlag I' },
      de: 'Maul aus hartem Holz: Biss AT 14, 1W6+3 TP; dazu Wuchtschlag I.', en: 'A maw of hard wood: bite AT 14, 1D6+3 TP; plus Wuchtschlag I.' },
   { key: 'giftig', name: 'Giftige Pflanzenchimäre', types: ['gift'],
      de: 'Bei 1–10 auf 1W20 überträgt sie das Berührungsgift einer Komponente; (QS der Tinktur) Anwendungen, nicht gewinnbar.', en: 'On 1–10 on 1D20 it transfers the contact poison of a component; (QS of the tincture) applications, cannot be extracted.' },
   { key: 'hoerig', name: 'Hörige Pflanzenchimäre', types: ['gift', 'heil', 'nutz'],
      de: 'Gehorcht Befehlen des Erschaffers: angreifen, Angriffe lassen, an einen wahrnehmbaren Ort gehen, Sonderregeln nutzen.', en: 'Obeys its creator: attack, stop attacking, move to a place it perceives, use its special rules.' },
   { key: 'langlebig', name: 'Langlebige Pflanzenchimäre', types: ['gift', 'heil', 'nutz'],
      de: 'Lebt 1 Monat statt 1 Tag pro QS der Tinktur, verliert aber jede Gift-, Heil- und Nutzwirkung; keine weiteren Verbesserungen.', en: 'Lives 1 month instead of 1 day per QS of the tincture, but loses every poison, healing and useful effect; no further improvements.' },
   { key: 'laufend', name: 'Laufende Pflanzenchimäre', types: ['gift', 'heil', 'nutz'], change: { speed: '6' },
      de: 'Bewegt sich mit Ranken und Wurzeln (GS 6), nur auf Befehl oder wenn Licht und Nährstoffe missfallen.', en: 'Moves on tendrils and roots (GS 6), only on command or when light and nutrients displease it.' },
   { key: 'natuerlich', name: 'Natürliche Wirkung', types: ['gift', 'heil', 'nutz'],
      de: 'Behält die Wirkungen ihrer Komponenten (je wie 1 Anwendung); Unverträgliches hebt sich nach Meisterentscheid auf.', en: 'Keeps the effects of its components (each as 1 application); incompatible ones cancel out at the GM’s discretion.' },
   { key: 'bastler', name: 'Pflanzenchimäre des Bastlers', types: ['nutz'],
      de: '(QS der Tinktur) Anwendungen ihrer Komponenten erntbar, je 10 LeP; sie und Rezepte daraus verfallen mit der Tinktur.', en: '(QS of the tincture) applications of its components can be harvested, 10 LeP each; they and recipes made with them decay with the tincture.' },
   { key: 'giftmischer', name: 'Pflanzenchimäre des Giftmischers', types: ['gift'],
      de: '(QS der Tinktur) Anwendungen ihrer Komponenten erntbar, je 10 LeP; sie und Rezepte daraus verfallen mit der Tinktur.', en: '(QS of the tincture) applications of its components can be harvested, 10 LeP each; they and recipes made with them decay with the tincture.' },
   { key: 'heiler', name: 'Pflanzenchimäre des Heilers', types: ['heil'],
      de: 'Wie Bastler, für Heilpflanzen; Heilmittel daraus bewirken nach Meisterentscheid für 1 Tag kuriose dämonische Veränderungen.', en: 'As the tinkerer’s, for healing plants; remedies made from it cause odd demonic changes for 1 day at the GM’s discretion.' },
   { key: 'regeneration', name: 'Regenerationsfähige Pflanzenchimäre', types: ['gift', 'heil', 'nutz'],
      de: 'Je Liter Flüssigkeit oder flüssiges Rezept, mit dem sie gegossen wird: nach 1 Stunde 1W6 LeP (nicht die durch Ernte verlorenen).', en: 'Per litre of liquid or liquid recipe she is watered with: 1D6 LeP after 1 hour (not those lost to harvesting).' },
   { key: 'unauffaellig', name: 'Unauffällige Pflanzenchimäre', types: ['gift', 'heil', 'nutz'], change: { talent: { key: 'verbergen', value: 10 } },
      de: 'Verrät sich nicht und passt ihre Form an (Verbergen 10); erkennen nur per Vergleichsprobe Verbergen gegen Sinnesschärfe −3.', en: 'Gives nothing away and adapts its shape (Verbergen 10); spotted only by Verbergen against Sinnesschärfe −3.' },
]

// Special manoeuvres of creatures in Archiv der Kräuter (AdK S. 251–252)
export const plantManeuvers: Array<{ name: string; page: number; book: 'AdK' } & Localized> = [
   { name: 'Klammergriff', page: 251, book: 'AdK', de: 'AT −4 mit Fangarm, Ranke o. Ä. Unverteidigt: das Opfer ist festgehalten (Fixiert, Eingeengt); ab der nächsten KR ohne AT SP in Höhe der TP. Nur gegen kleinere Größenkategorien. Lösen: Vergleichsprobe Kraftakt (Ziehen & Zerren); Loslassen ist eine freie Aktion, ein Angehobener stürzt (Liegend, außer Körperbeherrschung (Kampfmanöver)).',
      en: 'AT −4 with a tentacle, tendril or similar. Undefended: the victim is held (Fixiert, Eingeengt); from the next KR SP equal to the TP without an attack. Only against smaller size categories. Escape: Kraftakt (Ziehen & Zerren) Vergleichsprobe; letting go is a free action, a lifted victim falls (Liegend, unless Körperbeherrschung (Kampfmanöver)).' },
   { name: 'Schwanz-/Tentakelschwung', page: 252, book: 'AdK', de: 'Mindestens eine Größenkategorie größer: fegt mehrere Gegner neben/hinter (Schwanz) bzw. vor (Tentakel) sich um; AT −2 pro Ziel, nur Ausweichen möglich; misslingt es, Liegend und 1W3 SP.',
      en: 'At least one size category larger: sweeps several foes beside/behind (tail) or in front (tentacles) off their feet; AT −2 per target, only dodging possible; on a failure Liegend and 1D3 SP.' },
]

// Rules of fey (AdK S. 255)
export const fairyRules: { page: number; book: 'AdK'; rules: Localized[] } = { page: 255, book: 'AdK', rules: [
   { de: 'Zustände und Schmerz wirken normal; körperlich auf Dere und verletzlich.', en: 'Conditions and Schmerz apply normally; physically present on Dere and vulnerable.' },
   { de: 'Profane, geweihte und magische Waffen: normale TP.', en: 'Mundane, consecrated and magical weapons: normal TP.' },
   { de: 'Zauber und Liturgien wirken mal stärker, mal schwächer (Meisterentscheid); immun gegen Illusion.', en: 'Spells and liturgies work stronger or weaker (GM’s call); immune to Illusion.' },
   { de: 'Zauber von Derebewohnern auf Feen wirken bei 1–3 auf 1W6 anders als beabsichtigt, oft umgekehrt (nicht Antimagie).', en: 'Spells of Dere-dwellers on fey go astray on 1–3 on 1D6, often reversed (not Antimagie).' },
   { de: 'Immun gegen Gifte und Krankheiten; ziehen meist Nutzen aus Liturgien; regenerieren normal, in ihrer Feenwelt 5W6 LeP und AsP pro Phase.', en: 'Immune to poisons and diseases; usually benefit from liturgies; regenerate normally, in their fey world 5D6 LeP and AsP per phase.' },
   { de: 'Getötet bleibt eine Leiche oder Feenstaub; manchmal kehrt die Seele in ihre Globule zurück.', en: 'When killed, a body or fey dust remains; sometimes the soul returns to its globule.' },
] }
