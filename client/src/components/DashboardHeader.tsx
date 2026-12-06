import { Flag, HandPlatter, LogOut, Settings, Sparkles, Store, UserRound, UsersRound, type LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LanguageToggle } from '@/components/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useLanguageStore } from '@/locales/languageStore'
import { t } from '@/locales/translation'
import { APToggle } from '@/features/heroes/AdvancementControls'
import { useHeroStore } from '@/features/heroes/heroStore'

type DashboardHeaderProps = {
   onLogout?: () => void
   heroId?: string
}

export function DashboardHeader({ onLogout, heroId }: DashboardHeaderProps) {
   const language = useLanguageStore((state) => state.language)
   // Store and services work for the hero last opened; offer them once there is one.
   const hero = useHeroStore((state) => state.hero)
   const links: Array<{ to: string; label: string; Icon: LucideIcon; end?: boolean }> = [
      { to: '/dashboard', label: t('Heroes', language), Icon: UsersRound, end: true },
      { to: '/parties', label: t('Parties', language), Icon: Flag },
      ...hero ? [
         { to: `/heroes/${hero._id}`, label: hero.name, Icon: UserRound },
         { to: '/store', label: t('Store', language), Icon: Store },
         { to: '/services', label: t('Services', language), Icon: HandPlatter },
      ] : [],
   ]
   const { headerRef, navRef, mode: navMode } = useCompactNav(`${language}|${links.map((link) => link.label).join('|')}|${heroId ?? ''}`)

   return (
      <header ref={headerRef} className={`dashboard-header${navMode === 'full' ? '' : navMode === 'tight' ? ' is-stacked is-compact' : ` is-${navMode}`}`}>
         <Link className='dashboard-brand' to='/dashboard'>
            <span className='brand-tile' aria-hidden='true'><Sparkles size={16} /></span>
            <span>{t('DSA5 Hero Sheet', language)}</span>
         </Link>
         {/* A single link (no hero opened yet) would only repeat the page: no bar then. */}
         {links.length > 1 && <nav ref={navRef} className='header-nav' aria-label={t('Main navigation', language)}>
            {links.map(({ to, label, Icon, end }) => <NavLink key={to} to={to} end={end} title={label}
               className={({ isActive }) => isActive ? 'header-nav-link is-active' : 'header-nav-link'}>
               <Icon size={16} aria-hidden='true' /><span>{label}</span>
            </NavLink>)}
         </nav>}
         <div className='header-actions'>
            {heroId && <APToggle heroId={heroId} />}
            <LanguageToggle />
            <ThemeToggle />
            <Link className='header-control' to='/settings' aria-label={t('Settings', language)} title={t('Settings', language)}>
               <Settings size={17} aria-hidden='true' />
            </Link>
            {onLogout && (
               <button
                  className='quiet-button'
                  type='button'
                  onClick={onLogout}
               >
                  <LogOut size={17} /> {t('Sign out', language)}
               </button>
            )}
         </div>
      </header>
   )
}

// The main navigation picks the first layout that fits (user report, Dec 2026: Laden/Dienstleistungen were cut off):
// 'full' = labelled links beside brand and controls; 'compact' = only the current page keeps its name, the others are
// icons (as on phones); 'stacked' = the bar gets its own row under the header with every label. Measured, not a
// breakpoint: hero name, language and the AP switch change the width needed. 'tight' = own row with icons (long hero
// names in narrow windows). Phones (≤ 760 px) keep their own CSS layout.
type NavMode = 'full' | 'compact' | 'stacked' | 'tight'
function useCompactNav(labels: string) {
   const headerRef = useRef<HTMLElement>(null)
   const navRef = useRef<HTMLElement>(null)
   const [mode, setMode] = useState<NavMode>('full')
   const widths = useRef({ full: 0, compact: 0 })
   const [measuredLabels, setMeasuredLabels] = useState(labels)
   // New labels: measure them in full again
   if (measuredLabels !== labels) { setMeasuredLabels(labels); setMode('full') }
   useLayoutEffect(() => {
      const header = headerRef.current, nav = navRef.current
      if (!header || !nav) return
      const measure = () => {
         if (window.matchMedia('(max-width: 760px)').matches) { setMode('full'); return }
         const overflowing = nav.scrollWidth > nav.clientWidth + 1
         // Room an inline bar could take: the header minus brand, controls, gaps and padding
         const style = getComputedStyle(header)
         const gap = parseFloat(style.columnGap) || 0
         const others = [...header.children].filter((child) => child !== nav)
         const room = header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
            - others.reduce((sum, child) => sum + (child as HTMLElement).offsetWidth, 0) - gap * others.length
         if (mode === 'full') {
            if (overflowing) { widths.current.full = nav.scrollWidth; setMode('compact') }
         } else if (mode === 'compact') {
            if (overflowing) { widths.current.compact = nav.scrollWidth; setMode('stacked') }
            else if (room >= widths.current.full + 4) setMode('full')
         } else if (mode === 'stacked' && overflowing) setMode('tight')
         else if (room >= widths.current.full + 4) setMode('full')
         else if (room >= widths.current.compact + 4) setMode('compact')
         // Own row: labels again once the row is wide enough for them
         else if (mode === 'tight' && nav.clientWidth >= widths.current.full + 4) setMode('stacked')
      }
      const observer = new ResizeObserver(measure)
      observer.observe(header)
      measure()
      return () => observer.disconnect()
   }, [labels, mode])
   return { headerRef, navRef, mode }
}
