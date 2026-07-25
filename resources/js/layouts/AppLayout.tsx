/// <reference path="../types/ziggy.d.ts" />
import { usePage, Link } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import type { PageProps } from '@/types'
import { Search, Bell, Menu, Crown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import AppSidebar from '@/components/AppSidebar'
import { MobileBottomNav } from '@/components/mobile/MobileBottomNav'
import { MobileTabs, type MobileTab } from '@/components/mobile/MobileTabs'
import UserMenu from '@/components/UserMenu'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useIslamicMode } from '@/contexts/IslamicModeContext'
import { CommandPalette } from '@/components/search/CommandPalette'
import { useCommandPalette } from '@/hooks/useCommandPalette'

const LS_COLLAPSED = 'hm_sidebar_collapsed'

// Determine which tab key is active from the current path
function getActiveTab(path: string): string {
  if (path.startsWith('/matches'))             return 'matches'
  if (path.startsWith('/search/opposite'))     return 'opposite'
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
  const { auth, access, unread_notifications } = usePage<PageProps>().props
  const { t } = useTranslation()
  const { open: cmdkOpen, setOpen: setCmdkOpen, close: closeCmdk } = useCommandPalette()
  const { seedFromAccount } = useIslamicMode()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.localStorage.getItem(LS_COLLAPSED) === '1',
  )
  const [scrolled, setScrolled] = useState(false)

  // Seed the client Islamic-mode default from the user's persisted account mode.
  useEffect(() => {
    seedFromAccount(auth.user?.platform_mode === 'islamic')
  }, [auth.user?.platform_mode, seedFromAccount])

  // Persist the desktop collapse preference.
  useEffect(() => {
    window.localStorage.setItem(LS_COLLAPSED, collapsed ? '1' : '0')
  }, [collapsed])

  // Top bar gains a shadow once the page is scrolled past 10px.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [sidebarOpen])

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
  const activeTab = getActiveTab(currentPath)

  // Opposite-mode browse tab: General users get "Islamic Profiles", Islamic users
  // get "General Profiles". Inserted right after the "Just Joined" tab below.
  const oppositeTab: MobileTab = {
    key: 'opposite',
    label: auth.user?.platform_mode === 'islamic'
      ? t('common', 'general_profiles')
      : t('common', 'islamic_profiles'),
    href: '/search/opposite',
  }
  // Insert the opposite-mode tab immediately after "Just Joined" (the `search`
  // tab), keeping every other tab in its existing order.
  const matchTabs = MATCH_TABS.flatMap(tab =>
    tab.key === 'search' ? [tab, oppositeTab] : [tab],
  )

  // Matching features unlock only once the biodata is approved.
  const fullAccess = access ? access.can_access_matches : true
  const showTabs = fullAccess && TAB_PATHS.some(p => currentPath.startsWith(p))
  const showBell = fullAccess

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── Primary nav: collapsible sidebar (desktop) / drawer (mobile) ── */}
      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(v => !v)}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      {/* ── Content column (offset by the sidebar on desktop) ── */}
      <div className={cn('flex min-h-screen flex-col transition-all duration-300', collapsed ? 'lg:ml-16' : 'lg:ml-64')}>
        {/* ── Slim top bar ── */}
        <header
          className={cn(
            'sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/20 bg-white/80 px-4 backdrop-blur-xl transition-shadow duration-300 lg:px-6',
            scrolled && 'shadow-sm',
          )}
        >
          {/* Hamburger (mobile) opens the sidebar drawer */}
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label={t('common', 'menu') || 'Menu'}
            className="text-slate-600 hover:text-slate-900 lg:hidden"
          >
            <Menu size={22} />
          </button>

          {/* Logo — mobile only (desktop logo lives in the sidebar) */}
          <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600">
              <Crown size={16} className="text-white" />
            </span>
            <span className="font-bold tracking-tight text-slate-900 sm:inline">HeavenlyMatch</span>
          </Link>

          {/* Right cluster */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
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

        {/* Scrollable match tabs — only on match-list pages (mobile) */}
        {showTabs && (
          <div className="lg:hidden">
            <MobileTabs tabs={matchTabs} activeKey={activeTab} />
          </div>
        )}

        {/* Flash messages surface as toasts globally (see FlashToaster). */}

        {/* Page content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 lg:p-6 lg:pb-6">
          {children}
        </main>
      </div>

      <MobileBottomNav />

      {/* Command palette (⌘K) — only for approved users with full access */}
      {fullAccess && <CommandPalette open={cmdkOpen} onClose={closeCmdk} />}
    </div>
  )
}
