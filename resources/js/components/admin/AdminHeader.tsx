/// <reference path="../../types/ziggy.d.ts" />
import { Link, router, usePage } from '@inertiajs/react'
import { useState } from 'react'
import {
  Menu, Search, Bell, Moon, Sun, ChevronDown, ExternalLink, LogOut, CreditCard, FileText, Flag,
} from 'lucide-react'
import type { PageProps } from '@/types'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import LanguageSwitcher from '@/components/LanguageSwitcher'

interface Props {
  onOpenMobile: () => void
  dark: boolean
  onToggleDark: () => void
}

/** Maps the first path segment after /admin to a nav label for the breadcrumb. */
const SECTION_KEYS: Record<string, string> = {
  users: 'nav_users',
  biodatas: 'nav_biodatas',
  'biodata-fields': 'nav_field_control',
  payments: 'nav_payments',
  'payment-gateways': 'nav_payment_gateways',
  'membership-plans': 'nav_membership_plans',
  'contact-packs': 'nav_contact_packs',
  reports: 'nav_reports',
  settings: 'nav_settings',
}

export default function AdminHeader({ onOpenMobile, dark, onToggleDark }: Props) {
  const { t } = useTranslation()
  const { auth, admin_pending } = usePage<PageProps>().props
  const user = auth.user!
  const [menu, setMenu] = useState<null | 'bell' | 'profile'>(null)
  const [search, setSearch] = useState('')

  const path = typeof window !== 'undefined' ? window.location.pathname : ''
  const segment = path.replace(/^\/admin\/?/, '').split('/')[0]
  const sectionLabel = segment && SECTION_KEYS[segment] ? t('admin', SECTION_KEYS[segment]) : null

  const pendingTotal = admin_pending
    ? admin_pending.payments + admin_pending.biodatas + admin_pending.reports
    : 0

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!search.trim()) return
    router.get(route('admin.users.index'), { search: search.trim() })
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
      <button onClick={onOpenMobile} className="text-slate-500 dark:text-slate-400 lg:hidden" aria-label="Menu">
        <Menu size={20} />
      </button>

      {/* Breadcrumb */}
      <nav className="hidden items-center gap-1.5 text-sm sm:flex" aria-label="Breadcrumb">
        <Link href={route('admin.dashboard')} className="font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
          {t('admin', 'breadcrumb_home')}
        </Link>
        {sectionLabel && (
          <>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="font-semibold text-slate-900 dark:text-white">{sectionLabel}</span>
          </>
        )}
      </nav>

      {/* Search */}
      <form onSubmit={submitSearch} className="relative ml-auto hidden sm:block">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('admin', 'search_placeholder')}
          className="h-9 w-44 rounded-full border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 transition-all focus:w-60 focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
      </form>

      <div className="ml-auto flex items-center gap-1 sm:ml-0">
        {/* Dark toggle */}
        <button
          onClick={onToggleDark}
          title={t('admin', 'toggle_theme')}
          aria-label={t('admin', 'toggle_theme')}
          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications bell */}
        <div className="relative">
          <button
            onClick={() => setMenu(menu === 'bell' ? null : 'bell')}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label={t('admin', 'notifications')}
          >
            <Bell size={18} />
            {pendingTotal > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary-600 px-1 text-[10px] font-bold text-white">
                {pendingTotal > 99 ? '99+' : pendingTotal}
              </span>
            )}
          </button>
          {menu === 'bell' && (
            <Dropdown onClose={() => setMenu(null)}>
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('admin', 'notifications')}</p>
              {pendingTotal === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-slate-400">{t('admin', 'no_pending_items')}</p>
              ) : (
                <>
                  <BellItem icon={<CreditCard size={15} />} label={t('admin', 'pending_payments')} count={admin_pending?.payments ?? 0} href={route('admin.payments.index')} onClose={() => setMenu(null)} />
                  <BellItem icon={<FileText size={15} />} label={t('admin', 'pending_review')} count={admin_pending?.biodatas ?? 0} href={route('admin.biodatas.index')} onClose={() => setMenu(null)} />
                  <BellItem icon={<Flag size={15} />} label={t('admin', 'open_reports')} count={admin_pending?.reports ?? 0} href={route('admin.reports.index')} onClose={() => setMenu(null)} />
                </>
              )}
            </Dropdown>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => setMenu(menu === 'profile' ? null : 'profile')}
            className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <span className="hidden max-w-[8rem] truncate text-sm font-medium text-slate-700 dark:text-slate-200 sm:block">{user.name}</span>
            <ChevronDown size={14} className="text-slate-400" />
          </button>
          {menu === 'profile' && (
            <Dropdown onClose={() => setMenu(null)}>
              <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user.name}</p>
                <p className="truncate text-xs text-slate-400">{user.registration_id}</p>
              </div>
              <div className="px-3 py-2">
                <LanguageSwitcher className="w-full justify-center" />
              </div>
              <Link href="/" className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
                <ExternalLink size={15} /> {t('admin', 'back_to_site')}
              </Link>
              <Link href={route('admin.logout')} method="post" as="button" className="flex w-full items-center gap-2 px-3 py-2 text-sm text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10">
                <LogOut size={15} /> {t('admin', 'sign_out')}
              </Link>
            </Dropdown>
          )}
        </div>
      </div>
    </header>
  )
}

function Dropdown({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {children}
      </div>
    </>
  )
}

function BellItem({ icon, label, count, href, onClose }: { icon: React.ReactNode; label: string; count: number; href: string; onClose: () => void }) {
  return (
    <Link href={href} onClick={onClose} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
      <span className="text-slate-400">{icon}</span>
      <span className="flex-1">{label}</span>
      <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', count > 0 ? 'bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300' : 'bg-slate-100 text-slate-400 dark:bg-slate-800')}>
        {count}
      </span>
    </Link>
  )
}
