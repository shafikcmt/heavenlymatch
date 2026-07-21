/// <reference path="../types/ziggy.d.ts" />
import { usePage } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import type { PageProps } from '@/types'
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
  const { flash } = usePage<PageProps>().props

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

          {(flash.success || flash.error || flash.warning || flash.info) && (
            <div className="space-y-2 px-4 pt-4 lg:px-6">
              {flash.success && <FlashBar tone="success">✓ {flash.success}</FlashBar>}
              {flash.error && <FlashBar tone="error">✕ {flash.error}</FlashBar>}
              {flash.warning && <FlashBar tone="warning">⚠ {flash.warning}</FlashBar>}
              {flash.info && <FlashBar tone="info">ℹ {flash.info}</FlashBar>}
            </div>
          )}

          <main className="flex-1 p-4 lg:p-6">{children}</main>
        </div>
      </div>
    </div>
  )
}

function FlashBar({ tone, children }: { tone: 'success' | 'error' | 'warning' | 'info'; children: React.ReactNode }) {
  const map = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-300',
    error:   'bg-red-50 border-red-200 text-red-800 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-300',
    warning: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-300',
    info:    'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-500/10 dark:border-blue-500/20 dark:text-blue-300',
  }
  return <div className={cn('rounded-xl border px-4 py-3 text-sm', map[tone])}>{children}</div>
}
