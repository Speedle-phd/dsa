import { describe, expect, it } from 'vitest'
import { pageItems } from './usePagination'

describe('pageItems', () => {
   it('shows every page when there are few', () => {
      expect(pageItems(1, 1)).toEqual([1])
      expect(pageItems(2, 4)).toEqual([1, 2, 3, 4])
   })
   it('keeps first, last and the neighbours, with gaps for the rest', () => {
      expect(pageItems(1, 11)).toEqual([1, 2, 'gap', 11])
      expect(pageItems(6, 11)).toEqual([1, 'gap', 5, 6, 7, 'gap', 11])
      expect(pageItems(11, 11)).toEqual([1, 'gap', 10, 11])
   })
   it('shows a single hidden page instead of a gap', () => {
      expect(pageItems(4, 11)).toEqual([1, 2, 3, 4, 5, 'gap', 11])
   })
   it('can show more neighbours', () => {
      expect(pageItems(6, 11, 2)).toEqual([1, 'gap', 4, 5, 6, 7, 8, 'gap', 11])
   })
})
