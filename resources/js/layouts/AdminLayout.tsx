/// <reference path="../types/ziggy.d.ts" />
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import AdminSidebar from '@/components/admin/AdminSidebar'
import AdminHeader from '@/components/admin/AdminHeader'

const LS_COLLAPSED = 'hm_admin_sidebar_collapsed'
const LS_DARK = 'hm_admin_dark'

function readBool(key: string): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(key) === '1'
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => readBool(LS_COLLAPSED))
  const [dark, setDark] = useState(() => readBool(LS_DARK))
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    window.localStorage.setItem(LS_COLLAPSED, collapsed ? '1' : '0')
  }, [collapsed])
  useEffect(() => {
    window.localStorage.setItem(LS_DARK, dark ? '1' : '0')
  }, [dark])

  return (
    // Dark mode is scoped to the admin subtree so it never leaks to the public site.
    <div className={cn(dark && 'dark')}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <AdminSidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((v) => !v)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className={cn('flex min-h-screen flex-col transition-all duration-300', collapsed ? 'lg:ml-16' : 'lg:ml-60')}>
          <AdminHeader
            onOpenMobile={() => setMobileOpen(true)}
            dark={dark}
            onToggleDark={() => setDark((v) => !v)}
          />

          {/* Flash messages surface as toasts globally (see FlashToaster). */}
          <main className="flex-1 p-4 lg:p-6">{children}</main>
        </div>
      </div>
    </div>
  )
}
