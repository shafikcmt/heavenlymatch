/// <reference path="../types/ziggy.d.ts" />
import { Link, usePage } from '@inertiajs/react'
import { useEffect, useRef, useState } from 'react'
import { Search, Bell, Menu, X, Crown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import type { PageProps } from '@/types'
import UserMenu from '@/components/UserMenu'
import LanguageSwitcher from '@/components/LanguageSwitcher'

interface SmartHeaderProps {
  /** Opens the mobile sidebar drawer (hamburger). */
  onOpenSidebar: () => void
  /** Opens the ⌘K command palette. */
  onOpenSearch: () => void
  /** Whether the mobile sidebar drawer is currently open (drives the ☰→✕ morph). */
  sidebarOpen: boolean
  /** Full match access unlocks search + notifications (biodata approved). */
  fullAccess: boolean
}

/**
 * SmartHeader — the app-shell top bar.
 *
 * Reconciled with the "Ethereal Modern" system: rose `primary-*` tokens, the
 * Inter/Playfair fonts, Lucide icons and CSS-only motion (no Framer Motion).
 * All auth/access guards, route links and i18n calls are preserved from the
 * previous inline AppLayout header.
 *
 * "Smart" touches: on desktop (where the logo lives in the sidebar) the left
 * slot shows a time-of-day greeting; the hamburger morphs ☰→✕; the bell pulses
 * when unread; and the bar hides on scroll-down / reveals on scroll-up (gaining
 * a shadow past 50px). All motion is CSS-only and reduced-motion safe. On mobile
 * it keeps the compact brand mark so the bar never overflows at 375px.
 */
export default function SmartHeader({ onOpenSidebar, onOpenSearch, sidebarOpen, fullAccess }: SmartHeaderProps) {
  const { auth, unread_notifications } = usePage<PageProps>().props
  const { t } = useTranslation()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  // Smart scroll: shadow past 50px, hide when scrolling down (past 80px), reveal
  // on scroll up. Threshold keeps the bar from flickering near the top.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 50)
      if (y > lastY.current && y > 80) setHidden(true)
      else if (y < lastY.current) setHidden(false)
      lastY.current = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Never hide the bar while the drawer is open (its ✕ trigger must stay reachable).
  const isHidden = hidden && !sidebarOpen
  const showBell = fullAccess
  const firstName = auth.user?.name?.trim().split(/\s+/)[0] ?? ''
  const greeting = t('common', greetingKey())

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/20 bg-white/80 px-4 backdrop-blur-xl transition-[transform,box-shadow] duration-300 motion-reduce:transition-none lg:px-6',
        scrolled && 'shadow-md',
        isHidden && '-translate-y-full',
      )}
    >
      {/* Hamburger (mobile) opens the sidebar drawer — morphs ☰ ↔ ✕ */}
      <button
        onClick={onOpenSidebar}
        aria-label={t('common', 'menu')}
        aria-expanded={sidebarOpen}
        className="relative h-[22px] w-[22px] text-slate-600 hover:text-slate-900 lg:hidden"
      >
        <Menu
          size={22}
          className={cn(
            'absolute inset-0 transition-all duration-200 motion-reduce:transition-none',
            sidebarOpen ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100',
          )}
        />
        <X
          size={22}
          className={cn(
            'absolute inset-0 transition-all duration-200 motion-reduce:transition-none',
            sidebarOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0',
          )}
        />
      </button>

      {/* Logo — mobile only (desktop logo lives in the sidebar) */}
      <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600">
          <Crown size={16} className="text-white" />
        </span>
        <span className="font-bold tracking-tight text-slate-900 sm:inline">HeavenlyMatch</span>
      </Link>

      {/* Greeting — desktop only (fills the empty left slot beside the sidebar) */}
      {firstName && (
        <div className="hidden min-w-0 lg:block">
          <p className="truncate font-display text-lg leading-tight text-slate-900">
            {greeting}, <span className="text-primary-600">{firstName}</span>
          </p>
          <p className="truncate text-xs text-slate-400">{t('common', 'greeting_sub')}</p>
        </div>
      )}

      {/* Right cluster */}
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {fullAccess && (
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t('dashboard', 'cmdk_placeholder')}
            className="hidden items-center gap-2 rounded-full bg-slate-100/80 px-4 py-2 text-sm text-slate-500 transition-all hover:bg-slate-200 xl:flex"
          >
            <Search size={16} className="shrink-0" />
            <span className="truncate">{t('dashboard', 'cmdk_trigger')}</span>
            <kbd className="ml-2 shrink-0 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">⌘K</kbd>
          </button>
        )}
        {fullAccess && (
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t('dashboard', 'cmdk_placeholder')}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 xl:hidden"
          >
            <Search size={20} />
          </button>
        )}

        {showBell && (
          <Link
            href="/notifications"
            aria-label={t('common', 'notifications')}
            className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <Bell size={20} />
            {unread_notifications > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center">
                {/* Pulse ring on new notifications (honours reduced motion) */}
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75 motion-reduce:hidden" />
                <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unread_notifications > 9 ? '9+' : unread_notifications}
                </span>
              </span>
            )}
          </Link>
        )}

        {/* Language + account menu live in the top bar on desktop only.
            On mobile these move to the Profile tab (bottom nav → Profile),
            keeping the top bar uncluttered. */}
        <div className="hidden lg:block">
          <LanguageSwitcher />
        </div>
        <div className="hidden h-6 w-px bg-slate-200 lg:block" />
        <div className="hidden lg:block">
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

/** Pick the greeting lang key from the local time of day. */
function greetingKey(): string {
  const h = new Date().getHours()
  if (h < 12) return 'greeting_morning'
  if (h < 17) return 'greeting_afternoon'
  return 'greeting_evening'
}
