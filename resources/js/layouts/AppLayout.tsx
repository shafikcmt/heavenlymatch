/// <reference path="../types/ziggy.d.ts" />
import { usePage } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import type { PageProps } from '@/types'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import AppSidebar from '@/components/AppSidebar'
import SmartHeader from '@/components/SmartHeader'
import { MobileBottomNav } from '@/components/mobile/MobileBottomNav'
import { MobileTabs, type MobileTab } from '@/components/mobile/MobileTabs'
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
  const { auth, access } = usePage<PageProps>().props
  const { t } = useTranslation()
  const { open: cmdkOpen, setOpen: setCmdkOpen, close: closeCmdk } = useCommandPalette()
  const { seedFromAccount } = useIslamicMode()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' && window.localStorage.getItem(LS_COLLAPSED) === '1',
  )

  // Seed the client Islamic-mode default from the user's persisted account mode.
  useEffect(() => {
    seedFromAccount(auth.user?.platform_mode === 'islamic')
  }, [auth.user?.platform_mode, seedFromAccount])

  // Persist the desktop collapse preference.
  useEffect(() => {
    window.localStorage.setItem(LS_COLLAPSED, collapsed ? '1' : '0')
  }, [collapsed])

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
        {/* ── Smart top bar ── */}
        <SmartHeader
          onOpenSidebar={() => setSidebarOpen(v => !v)}
          onOpenSearch={() => setCmdkOpen(true)}
          sidebarOpen={sidebarOpen}
          fullAccess={fullAccess}
        />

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

      <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />

      {/* Command palette (⌘K) — only for approved users with full access */}
      {fullAccess && <CommandPalette open={cmdkOpen} onClose={closeCmdk} />}
    </div>
  )
}
