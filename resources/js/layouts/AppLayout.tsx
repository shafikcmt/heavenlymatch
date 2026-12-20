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
import ComposeModal from '@/components/chat/ComposeModal'
import { useCommandPalette } from '@/hooks/useCommandPalette'

const LS_COLLAPSED = 'hm_sidebar_collapsed'

// Determine which tab key is active from the current path
function getActiveTab(path: string): string {
  if (path.startsWith('/matches'))             return 'matches'
  if (path.startsWith('/search/islamic'))      return 'islamic'
  if (path.startsWith('/search/premium'))      return 'premium'
  if (path.startsWith('/search'))              return 'general'
  if (path.startsWith('/shortlist'))           return 'shortlist'
  if (path.startsWith('/favorites'))           return 'favorites'
  if (path.startsWith('/interests/received'))  return 'mutual'
  if (path.startsWith('/profile/who-viewed'))  return 'viewed'
  if (path.startsWith('/contacts/mine'))       return 'contactsMine'
  if (path.startsWith('/contacts/viewers'))    return 'contactsViewers'
  if (path.startsWith('/dashboard'))           return 'dashboard'
  return 'dashboard'
}

// Pages that show the match tabs row
const TAB_PATHS = ['/dashboard', '/matches', '/search', '/shortlist', '/favorites', '/interests/received', '/profile/who-viewed', '/contacts']

import NavSkeleton from '@/components/NavSkeleton'
import { useSwipeTabs } from '@/hooks/useSwipeTabs'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { auth, access } = usePage<PageProps>().props
  const newCounts = (usePage().props as { new_profile_counts?: { general: number; islamic: number } | null }).new_profile_counts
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

  // Category tabs (General / Islamic) sit right after Dashboard; the "New" badge on
  // cards replaces the old standalone "Just Joined" tab.
  const categoryTabs: MobileTab[] = [
    { key: 'general', label: t('common', 'general_profiles'), href: '/search/general', badge: newCounts?.general },
    { key: 'islamic', label: t('common', 'islamic_profiles'), href: '/search/islamic', badge: newCounts?.islamic },
    { key: 'premium', label: t('dashboard', 'premium_members_title'), href: '/search/premium' },
  ]
  // Labels come from the language files so the whole row follows the active locale.
  const matchTabs: MobileTab[] = [
    { key: 'dashboard', label: t('common', 'dashboard'),     href: '/dashboard' },
    ...categoryTabs,
    { key: 'matches',   label: t('common', 'matches'),       href: '/matches' },
    { key: 'shortlist', label: t('common', 'shortlist'),     href: '/shortlist' },
    { key: 'favorites', label: t('common', 'tab_favorites'), href: '/favorites' },
  ]
  // Opened from the menu: the Contact History pages show only their own two tabs.
  const contactTabs: MobileTab[] = [
    { key: 'contactsMine',    label: t('common', 'tab_contacts_mine'),    href: '/contacts/mine' },
    { key: 'contactsViewers', label: t('common', 'tab_contacts_viewers'), href: '/contacts/viewers' },
  ]
  const inContactHistory = currentPath.startsWith('/contacts')

  // Matching features unlock only once the biodata is approved.
  const fullAccess = access ? access.can_access_matches : true
  const showTabs = fullAccess && currentPath !== '/search/find' && TAB_PATHS.some(p => currentPath.startsWith(p))

  const swipeTabs = inContactHistory ? contactTabs : matchTabs
  useSwipeTabs(swipeTabs.map(t => t.href), swipeTabs.findIndex(t => t.key === activeTab), showTabs)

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
            <MobileTabs tabs={inContactHistory ? contactTabs : matchTabs} activeKey={activeTab} />
          </div>
        )}

        {/* Flash messages surface as toasts globally (see FlashToaster). */}

        {/* Page content */}
        <main className="relative mx-auto w-full max-w-7xl flex-1 p-4 pb-24 lg:p-6 lg:pb-6">
          <NavSkeleton />
          {children}
        </main>
      </div>

      <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />

      {/* Command palette (⌘K) — only for approved users with full access */}
      {fullAccess && <CommandPalette open={cmdkOpen} onClose={closeCmdk} />}
      {fullAccess && <ComposeModal />}
    </div>
  )
}
