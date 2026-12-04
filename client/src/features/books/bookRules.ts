// Optional rules the GM switches per party (a hero without a party has its own switches): the core rulebook's optional
// rules and the expansion books' rules. Keep the keys in sync with server/src/utils/bookRules.ts; the server sends the
// rules already resolved (a book's rules need the book, Stufe II needs Stufe I).
export const bookRuleKeys = ['adk', 'herbSearch', 'herbSearchRegions', 'shelfLife', 'shelfLifeParts', 'addiction', 'everydayRemedies',
   'talentGroupProbe', 'routineTrade', 'propertyProbes', 'spellPatzer', 'combatPatzer', 'reducedRegeneration'] as const
export type BookRuleKey = (typeof bookRuleKeys)[number]
export type BookRules = Record<BookRuleKey, boolean>
export const noOptionalRules = Object.fromEntries(bookRuleKeys.map((key) => [key, false])) as BookRules

export type RuleBook = 'core' | 'adk'
export type RuleInfo = {
   // German rule name (book term), English hint
   label: string; hint: string
   book: RuleBook; page: string | null
   // Fokusregel Stufe of Archiv der Kräuter
   level: 1 | 2 | null
   requires: BookRuleKey | null
}

export const bookRuleInfo: Record<BookRuleKey, RuleInfo> = {
   adk: { label: 'Archiv der Kräuter', hint: 'Herbarium, recipes, woods and GM material in the Alchemy tab; the book’s plants in the store; plant knowledge after Pflanzenkunde.', book: 'adk', page: null, level: null, requires: null },
   herbSearch: { label: 'Kräutersuche', hint: 'Search herbs with Pflanzenkunde and Sinnesschärfe by landscape.', book: 'adk', page: '275', level: 1, requires: 'adk' },
   herbSearchRegions: { label: 'Kräutersuche in Regionen', hint: 'The search modifier of a region or subregion replaces the landscape’s.', book: 'adk', page: '278–281', level: 2, requires: 'herbSearch' },
   shelfLife: { label: 'Haltbarmachung', hint: 'Shelf life by a Pflanzenkunde check instead of a flat three months.', book: 'adk', page: '284', level: 1, requires: 'adk' },
   shelfLifeParts: { label: 'Haltbarkeit von Pflanzenteilen', hint: 'Shelf life per plant part and method, without a check.', book: 'adk', page: '284', level: 2, requires: 'shelfLife' },
   addiction: { label: 'Sucht', hint: 'Drugs: Zechen check, Berauscht, overdose and addiction.', book: 'adk', page: '301', level: 1, requires: 'adk' },
   everydayRemedies: { label: 'Alltagsarzneien', hint: 'Base recipes of everyday plants and the side-effect tables for touching, inhaling or eating a plant.', book: 'adk', page: '291', level: 1, requires: 'adk' },
   talentGroupProbe: { label: 'Talentgruppenprobe', hint: 'One probe per talent group instead of each talent’s own.', book: 'core', page: '184', level: null, requires: null },
   routineTrade: { label: 'Verrechnung bei Routineproben', hint: 'Routine checks with attributes below 13: +3 FW needed per missing point.', book: 'core', page: '185', level: null, requires: null },
   propertyProbes: { label: 'Merkmalsproben', hint: 'Spell checks use the attributes of the spell’s Merkmal.', book: 'core', page: '252', level: null, requires: null },
   spellPatzer: { label: 'Patzertabelle für Zauber', hint: 'A spell botch rolls 2W6 on the botch table.', book: 'core', page: '258', level: null, requires: null },
   combatPatzer: { label: 'Patzertabellen im Kampf', hint: '2W6 tables instead of 1W6+2 SP for a combat botch.', book: 'core', page: '231–244', level: null, requires: null },
   reducedRegeneration: { label: 'Weniger Regeneration', hint: 'LeP regenerate with 1W3 and without bonus points.', book: 'core', page: '340', level: null, requires: null },
}

// The panel's structure (user decision, Nov 2026): by book, then theme. A book with a switch of its own (`bookSwitch`)
// shows its themes only while it is on.
export const ruleGroups: Array<{ book: RuleBook; title: string; bookSwitch: BookRuleKey | null; themes: Array<{ title: string; rules: BookRuleKey[] }> }> = [
   { book: 'core', title: 'DSA5 Rulebook', bookSwitch: null, themes: [
      { title: 'Checks and talents', rules: ['talentGroupProbe', 'routineTrade'] },
      { title: 'Magic', rules: ['propertyProbes', 'spellPatzer'] },
      { title: 'Combat', rules: ['combatPatzer'] },
      { title: 'Regeneration', rules: ['reducedRegeneration'] },
   ] },
   { book: 'adk', title: 'Archiv der Kräuter', bookSwitch: 'adk', themes: [
      { title: 'Herb search', rules: ['herbSearch', 'herbSearchRegions'] },
      { title: 'Shelf life', rules: ['shelfLife', 'shelfLifeParts'] },
      { title: 'Drugs', rules: ['addiction'] },
      { title: 'Everyday remedies', rules: ['everydayRemedies'] },
   ] },
]
