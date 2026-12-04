import { useState } from 'react'

const pageSize = 12

export function usePagination<T>(items: T[]) {
   const [requestedPage, setPage] = useState(1)
   const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
   const page = Math.min(requestedPage, totalPages)
   return { items: items.slice((page - 1) * pageSize, page * pageSize), page, totalPages, setPage }
}

// The page buttons to show: first, last, and `around` pages on each side of the current one; gaps become an ellipsis.
// A single hidden page is shown instead of an ellipsis (1 2 3 rather than 1 … 3).
export function pageItems(page: number, totalPages: number, around = 1): Array<number | 'gap'> {
   const wanted = new Set([1, totalPages])
   for (let offset = -around; offset <= around; offset += 1) wanted.add(page + offset)
   const pages = [...wanted].filter((value) => value >= 1 && value <= totalPages).sort((a, b) => a - b)
   const items: Array<number | 'gap'> = []
   for (const value of pages) {
      const previous = items.at(-1)
      if (typeof previous === 'number' && value - previous === 2) items.push(previous + 1)
      else if (typeof previous === 'number' && value - previous > 2) items.push('gap')
      items.push(value)
   }
   return items
}
