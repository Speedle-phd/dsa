import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { pageItems } from './usePagination'

// Pages under a list: round previous/next buttons and numbered pages (the current one filled, gaps as an ellipsis).
// Phones show "3 / 11" between the arrows instead of the numbers. A page change scrolls back to the top of the surrounding section,
// so the new page starts at its first entry (instant with reduced motion).
export function Pagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange: (page: number) => void }) {
   const language = useLanguageStore((state) => state.language)
   const navRef = useRef<HTMLElement>(null)
   if (totalPages <= 1) return null
   function go(next: number) {
      if (next === page) return
      onPageChange(next)
      const section = navRef.current?.closest('section') ?? navRef.current?.parentElement
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => section?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }))
   }
   const label = (value: number) => t('Page {page}', language).replace('{page}', String(value))
   return <nav ref={navRef} className='catalog-pagination' aria-label={t('Pages', language)}>
      <button className='pagination-step' type='button' disabled={page === 1} onClick={() => go(page - 1)} aria-label={t('Previous', language)}>
         <ChevronLeft size={18} aria-hidden='true' /><span className='pagination-step-text'>{t('Previous', language)}</span></button>
      <ol className='pagination-pages'>
         {pageItems(page, totalPages).map((item, index) => item === 'gap'
            ? <li key={`gap-${index}`} className='pagination-gap' aria-hidden='true'>…</li>
            : <li key={item}>
               <button type='button' className='pagination-page' aria-current={item === page ? 'page' : undefined} aria-label={label(item)}
                  onClick={() => go(item)}>{item}</button></li>)}
      </ol>
      <span className='pagination-compact' aria-hidden='true'>{page} / {totalPages}</span>
      <span className='sr-only' aria-live='polite'>{t('Page {page} of {total}', language).replace('{page}', String(page)).replace('{total}', String(totalPages))}</span>
      <button className='pagination-step' type='button' disabled={page === totalPages} onClick={() => go(page + 1)} aria-label={t('Next', language)}>
         <span className='pagination-step-text'>{t('Next', language)}</span><ChevronRight size={18} aria-hidden='true' /></button>
   </nav>
}
