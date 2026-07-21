/// <reference path="../types/ziggy.d.ts" />
import { usePage, Link } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import type { PageProps } from '@/types'
import {
  Home, Search, Heart, MessageCircle, Star, Bell,
  Menu, X, Sparkles, Crown, TrendingUp, FileEdit, Settings, LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { MobileBottomNav } from '@/components/mobile/MobileBottomNav'
import { MobileTabs, type MobileTab } from '@/components/mobile/MobileTabs'
import UserMenu from '@/components/UserMenu'
import IslamicModeToggle from '@/components/islamic/IslamicModeToggle'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useIslamicMode } from '@/contexts/IslamicModeContext'
import { CommandPalette } from '@/components/search/CommandPalette'
import { useCommandPalette } from '@/hooks/useCommandPalette'
import { SlidingNav, type SlidingNavItem } from '@/components/SlidingNav'

// Determine which tab key is active from the current path
function getActiveTab(path: string): string {
  if (path.startsWith('/matches'))             return 'matches'
  if (path.startsWith('/search'))              return 'search'
  if (path.startsWith('/shortlist'))           return 'shortlist'
  if (path.startsWith('/interests/received'))  return 'mutual'
  if (path.startsWith('/profile/who-viewed'))  return 'viewed'
  if (path.startsWith('/dashboard'))           return 'dashboard'
  return 'dashboard'
}

const MATCH_TABS: MobileTab[] = [
  { key: 'dashboard', label: 'Dashboard',       href: '/dashboard' },
  { key: 'search',    label: 'Just Joined',     href: '/search?sort=newest' },
  { key: 'matches',   label: 'Matches',         href: '/matches' },
  { key: 'shortlist', label: 'Shortlisted',     href: '/shortlist' },
  { key: 'mutual',    label: 'Mutual',          href: '/interests/received' },
  { key: 'viewed',    label: 'Viewed My Profile', href: '/profile/who-viewed' },
]

// Pages that show the match tabs row
const TAB_PATHS = ['/dashboard', '/matches', '/search', '/shortlist', '/interests/received', '/profile/who-viewed']

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { auth, flash, completion, access, unread_notifications } = usePage<PageProps>().props
  const { t } = useTranslation()
  const { open: cmdkOpen, setOpen: setCmdkOpen, close: closeCmdk } = useCommandPalette()
  const { seedFromAccount } = useIslamicMode()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  // Seed the client Islamic-mode default from the user's persisted account mode.
  // An explicit header toggle (localStorage) still takes precedence over this.
  useEffect(() => {
    seedFromAccount(auth.user?.platform_mode === 'islamic')
  }, [auth.user?.platform_mode, seedFromAccount])

  // Header gains a shadow once the page is scrolled past 10px.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Lock body scroll while the full-screen mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
  const activeTab = getActiveTab(currentPath)

  // Matching features unlock only once the biodata is approved.
  const fullAccess = access ? access.can_access_matches : true
  // Match-list tabs + notification bell are only meaningful for approved users.
  const showTabs = fullAccess && TAB_PATHS.some(p => currentPath.startsWith(p))
  const showBell = fullAccess

  // Conditional nav: before approval show only Dashboard + Biodata
  const biodataItem = {
    label: access && !access.has_biodata ? t('dashboard', 'complete_biodata') : t('common', 'edit_biodata'),
    href: '/biodata/wizard',
    icon: FileEdit,
  }
  const navItems = fullAccess
    ? [
        { label: t('common', 'dashboard'),     href: '/dashboard',          icon: Home },
        { label: t('common', 'matches'),       href: '/matches',            icon: Sparkles },
        { label: t('common', 'search'),        href: '/search',             icon: Search },
        { label: t('common', 'interests'),     href: '/interests/received', icon: Heart },
        { label: t('common', 'inbox'),         href: '/inbox',              icon: MessageCircle },
        { label: t('common', 'shortlist'),     href: '/shortlist',          icon: Star },
        { label: t('common', 'notifications'), href: '/notifications',      icon: Bell },
      ]
    : [
        { label: t('common', 'dashboard'), href: '/dashboard', icon: Home },
        biodataItem,
      ]

  const isActive = (href: string) => currentPath === href || currentPath.startsWith(href + '/')

  const slidingItems: SlidingNavItem[] = navItems.map(({ label, href }) => ({
    label,
    href,
    active: isActive(href),
    badge: href === '/notifications' && unread_notifications > 0 ? unread_notifications : undefined,
  }))

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── Glassmorphism header ── */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b border-white/20 bg-white/80 backdrop-blur-xl transition-shadow duration-300',
          scrolled && 'shadow-sm',
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 lg:px-6">
          {/* Hamburger (mobile) */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label={t('common', 'menu') || 'Menu'}
            className="text-slate-600 hover:text-slate-900 lg:hidden"
          >
            <Menu size={22} />
          </button>

          {/* Logo — rose accent */}
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600 shadow-sm shadow-primary-600/30">
              <Crown size={16} className="text-white" />
            </span>
            <span className="hidden font-bold tracking-tight text-slate-900 sm:inline">HeavenlyMatch</span>
          </Link>

          {/* Center nav — sliding pill */}
          <nav className="mx-auto hidden lg:block">
            <SlidingNav items={slidingItems} />
          </nav>

          {/* Right cluster */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:ml-0">
            {fullAccess && (
              <button
                type="button"
                onClick={() => setCmdkOpen(true)}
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
                onClick={() => setCmdkOpen(true)}
                aria-label={t('dashboard', 'cmdk_placeholder')}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100 xl:hidden"
              >
                <Search size={20} />
              </button>
            )}

            <div className="hidden sm:block"><LanguageSwitcher /></div>
            <div className="hidden sm:block"><IslamicModeToggle showLabel={false} /></div>

            {showBell && (
              <Link
                href="/notifications"
                aria-label={t('common', 'notifications')}
                className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <Bell size={20} />
                {unread_notifications > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unread_notifications > 9 ? '9+' : unread_notifications}
                  </span>
                )}
              </Link>
            )}

            <div className="hidden h-6 w-px bg-slate-200 sm:block" />
            <UserMenu />
          </div>
        </div>

        {/* Scrollable match tabs — only on match-list pages (mobile) */}
        {showTabs && (
          <div className="lg:hidden">
            <MobileTabs tabs={MATCH_TABS} activeKey={activeTab} />
          </div>
        )}
      </header>

      {/* ── Full-screen mobile menu ── */}
      {menuOpen && (
        <MobileMenu
          navItems={navItems}
          isActive={isActive}
          unread={unread_notifications}
          completion={completion}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {/* Flash messages */}
      {(flash.success || flash.error || flash.warning || flash.info) && (
        <div className="mx-auto max-w-7xl space-y-2 px-4 pt-4 lg:px-6">
          {flash.success && <FlashBar tone="success">✓ {flash.success}</FlashBar>}
          {flash.error && <FlashBar tone="error">✕ {flash.error}</FlashBar>}
          {flash.warning && <FlashBar tone="warning">⚠ {flash.warning}</FlashBar>}
          {flash.info && <FlashBar tone="info">ℹ {flash.info}</FlashBar>}
        </div>
      )}

      {/* Page content */}
      <main className="mx-auto max-w-7xl flex-1 p-4 pb-24 lg:p-6 lg:pb-6">
        {children}
      </main>

      <MobileBottomNav />

      {/* Command palette (⌘K) — only for approved users with full access */}
      {fullAccess && <CommandPalette open={cmdkOpen} onClose={closeCmdk} />}
    </div>
  )
}

interface NavItem {
  label: string
  href: string
  icon: typeof Home
}

function MobileMenu({
  navItems, isActive, unread, completion, onClose,
}: {
  navItems: NavItem[]
  isActive: (href: string) => boolean
  unread: number
  completion: PageProps['completion']
  onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white/95 backdrop-blur-xl lg:hidden">
      {/* Overlay header */}
      <div className="flex h-16 items-center gap-2 px-4">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600">
          <Crown size={16} className="text-white" />
        </span>
        <span className="font-bold tracking-tight text-slate-900">HeavenlyMatch</span>
        <button onClick={onClose} aria-label={t('common', 'close') || 'Close'} className="ml-auto rounded-full p-2 text-slate-500 hover:bg-slate-100">
          <X size={22} />
        </button>
      </div>

      {/* Staggered nav links */}
      <nav className="flex-1 overflow-y-auto px-4 py-2">
        {navItems.map(({ label, href, icon: Icon }, i) => {
          const active = isActive(href)
          const badge = href === '/notifications' && unread > 0 ? unread : 0
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              style={{ animationDelay: `${i * 45}ms`, animationFillMode: 'backwards' }}
              className={cn(
                'animate-fade-in mb-1 flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-semibold transition-colors',
                active ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-100',
              )}
            >
              <Icon size={20} className={active ? 'text-primary-700' : 'text-slate-400'} />
              {label}
              {badge > 0 && (
                <span className="ml-auto flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </Link>
          )
        })}

        {/* Completion nudge */}
        {completion && completion.percentage < 100 && (
          <Link
            href={completion.next_step_url}
            onClick={onClose}
            style={{ animationDelay: `${navItems.length * 45}ms`, animationFillMode: 'backwards' }}
            className="animate-fade-in mt-2 block rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3"
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1 text-sm font-medium text-amber-800">
                <TrendingUp size={12} /> {t('dashboard', 'profile_pct', { n: completion.percentage })}
              </span>
              <span className="text-xs text-amber-600">{t('dashboard', 'profile_complete_cta')}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-amber-200">
              <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${completion.percentage}%` }} />
            </div>
          </Link>
        )}
      </nav>

      {/* Overlay footer — preferences + account */}
      <div className="space-y-3 border-t border-slate-100 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">{t('common', 'language')}</span>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">{t('common', 'mode')}</span>
          <IslamicModeToggle />
        </div>
        <div className="flex gap-2 pt-1">
          <Link href="/settings" onClick={onClose} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <Settings size={16} /> {t('common', 'settings')}
          </Link>
          <Link href={route('logout')} method="post" as="button" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-50 py-2.5 text-sm font-semibold text-primary-600 hover:bg-primary-100">
            <LogOut size={16} /> {t('common', 'logout')}
          </Link>
        </div>
      </div>
    </div>
  )
}

function FlashBar({ tone, children }: { tone: 'success' | 'error' | 'warning' | 'info'; children: React.ReactNode }) {
  const map = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info:    'bg-blue-50 border-blue-200 text-blue-800',
  }
  return <div className={cn('rounded-xl border px-4 py-3 text-sm', map[tone])}>{children}</div>
}
