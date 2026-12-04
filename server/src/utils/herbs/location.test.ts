import { describe, expect, it } from 'vitest'
import { herbData } from './herbData'
import { foodGroups, livingLandscapes, monthKeys, poisonMushrooms, sacredPlants, wildFood } from './landscapeCatalog'
import { mushroomForRoll, normalizeLocation, wildFoodIn } from './location'

describe('Belebte Landschaften (AdK S. 213–234)', () => {
   it('six settings with unique keys', () => {
      expect(livingLandscapes.map((setting) => setting.name)).toEqual(['Gruselwald Düsterbruch', 'Märchenwald Heimighain', 'Sordulas Fenn',
         'Chard’hasak', 'Tempelgarten Sperenshag', 'Garten und Gewächshaus einer Magierakademie'])
      expect(new Set(livingLandscapes.map((setting) => setting.key)).size).toBe(6)
   })
   it('every plant of the vegetation tables is a catalog plant on the same page', () => {
      const pages = new Map(herbData.map((herb) => [herb.name, herb.page]))
      const missing = livingLandscapes.flatMap((setting) => setting.plants.filter((plant) => pages.get(plant.name) !== plant.page)
         .map((plant) => `${setting.key}: ${plant.name} S. ${plant.page}`))
      expect(missing).toEqual([])
   })
   it('table sizes: Düsterbruch 15, Heimighain 12, Fenn 17, Chard’hasak 27, Tempelgarten 13, Akademie 5 + 11 + 3', () => {
      expect(livingLandscapes.map((setting) => setting.plants.length)).toEqual([15, 12, 17, 27, 13, 19])
   })
   it('month events: Düsterbruch and Heimighain share one year (S. 216–217), the others have all 12 months and the Namenlose Tage', () => {
      const [gloom, fairy, ...others] = livingLandscapes
      const months = (setting: (typeof livingLandscapes)[number]) => Object.keys(setting.months).filter((key) => /^\d+$/.test(key)).map(Number).sort((a, b) => a - b)
      expect([...months(gloom), ...months(fairy)].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
      expect(Object.keys(gloom.months)).toContain('newMoon')
      expect(Object.keys(fairy.months)).toContain('fullMoon')
      for (const setting of others) expect(months(setting)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
      for (const setting of livingLandscapes) expect(Object.keys(setting.months).every((key) => (monthKeys as readonly string[]).includes(key))).toBe(true)
   })
})

describe('Wirkung von alltäglichen Giftpilzen (AdK S. 214)', () => {
   it('2W6 covers 2–12 once each', () => {
      expect([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((total) => mushroomForRoll(total).name)).toEqual(['Bleiche Alara', 'Bleiche Alara',
         'Ekelschwämmling', 'Ekelschwämmling', 'Falscher Pfeiferling', 'Fliegenpilz', 'Fliegenpilz', 'Hexenpilz', 'Marbotäubling', 'Mishkarasch', 'Pockenpilz'])
      expect(poisonMushrooms.map((mushroom) => mushroom.level)).toEqual([2, 1, 4, 3, 3, 4, 2, 4])
   })
   it('rejects rolls outside 2–12', () => {
      expect(() => mushroomForRoll(1)).toThrow()
      expect(() => mushroomForRoll(13)).toThrow()
   })
})

describe('Heilige Pflanzen (AdK S. 229–230)', () => {
   it('lists the Twelve first and 47 deities in all', () => {
      expect(sacredPlants.slice(0, 12).map((entry) => entry.deity)).toEqual(['Praios', 'Rondra', 'Efferd', 'Travia', 'Boron', 'Hesinde', 'Firun', 'Tsa',
         'Phex', 'Peraine', 'Ingerimm', 'Rahja'])
      expect(sacredPlants).toHaveLength(47)
      expect(sacredPlants.find((entry) => entry.deity === 'Hesinde')).toMatchObject({ tree: 'Blutulme', spice: 'Salz' })
   })
})

describe('Nahrung aus der Wildnis (AdK S. 282–283)', () => {
   it('53 plants in six groups', () => {
      expect(wildFood).toHaveLength(53)
      expect(new Set(wildFood.map((entry) => entry.group))).toEqual(new Set(foodGroups))
   })
   it('regions from the table: Apfelbaum N/M/S, Dattelpalme S/TS, Feenkäppchen only M, Pfifferling only N', () => {
      const regions = (name: string) => wildFood.find((entry) => entry.name === name)?.regions
      expect(regions('Apfelbaum')).toEqual(['north', 'middle', 'south'])
      expect(regions('Dattelpalme')).toEqual(['south', 'deepSouth'])
      expect(regions('Feenkäppchen')).toEqual(['middle'])
      expect(regions('Pfifferling')).toEqual(['north'])
      expect(wildFoodIn('north')).toHaveLength(23)
      expect(wildFoodIn('middle')).toHaveLength(19)
      expect(wildFoodIn('south')).toHaveLength(18)
      expect(wildFoodIn('deepSouth')).toHaveLength(16)
   })
})

describe('Party location', () => {
   it('keeps known values and drops unknown ones', () => {
      expect(normalizeLocation({ landscape: 'Wälder', region: 'north', setting: 'heimighain' })).toEqual({ landscape: 'Wälder', region: 'north', setting: 'heimighain', searchRegion: null, searchSubregion: null })
      expect(normalizeLocation({ landscape: 'Mondsee', region: 'west', setting: 'x' })).toEqual({ landscape: null, region: null, setting: null, searchRegion: null, searchSubregion: null })
      expect(normalizeLocation(undefined)).toEqual({ landscape: null, region: null, setting: null, searchRegion: null, searchSubregion: null })
   })
})
