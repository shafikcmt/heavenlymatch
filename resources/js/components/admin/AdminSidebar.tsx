/// <reference path="../../types/ziggy.d.ts" />
import BrandMark from '@/components/BrandMark'
import { Link } from '@inertiajs/react'
import {
  LayoutDashboard, ShieldAlert, Users, FileText, CreditCard, Wallet, Gem, Ticket,
  Activity, Images, Flag, Settings, Gift, UserX, SlidersHorizontal, X, ChevronsLeft, ChevronsRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

interface Props {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export default function AdminSidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: Props) {
  const { t } = useTranslation()
  const path = typeof window !== 'undefined' ? window.location.pathname : ''

  const NAV = [
    { label: t('admin', 'nav_dashboard'),        href: route('admin.dashboard'),             match: '/admin',                icon: LayoutDashboard, exact: true },
    { label: t('admin', 'nav_users'),            href: route('admin.users.index'),           match: '/admin/users',          icon: Users },
    { label: t('admin', 'nav_activity'),         href: route('admin.activity.index'),        match: '/admin/activity',       icon: Activity },
    { label: t('admin', 'nav_biodatas'),         href: route('admin.biodatas.index'),        match: '/admin/biodatas',       icon: FileText },
    { label: t('admin', 'nav_field_control'),    href: route('admin.biodata-fields.index'),  match: '/admin/biodata-fields', icon: SlidersHorizontal },
    { label: t('admin', 'nav_payments'),         href: route('admin.payments.index'),        match: '/admin/payments',       icon: CreditCard },
    { label: t('admin', 'nav_payment_gateways'), href: route('admin.payment-gateways.index'),match: '/admin/payment-gateways', icon: Wallet },
    { label: t('admin', 'nav_membership_plans'), href: route('admin.membership-plans.index'),match: '/admin/membership-plans', icon: Gem },
    { label: t('admin', 'nav_contact_packs'),    href: route('admin.contact-packs.index'),  match: '/admin/contact-packs', icon: Ticket },
    { label: t('admin', 'nav_contact_requests'), href: route('admin.contact-requests.index'), match: '/admin/contact-requests', icon: ShieldAlert },
    { label: t('admin', 'nav_referrals'),        href: route('admin.referrals.index'),     match: '/admin/referrals',      icon: Gift },
    { label: t('admin', 'nav_gifts'),            href: route('admin.gifts.index'),          match: '/admin/gifts',          icon: Gift },
    { label: t('admin', 'nav_showcase'),         href: route('admin.showcase.index'),        match: '/admin/showcase',       icon: Images },
    { label: t('admin', 'nav_deletions'),        href: route('admin.deletion-requests.index'), match: '/admin/deletion-requests', icon: UserX },
    { label: t('admin', 'nav_reports'),          href: route('admin.reports.index'),         match: '/admin/reports',        icon: Flag },
    { label: t('admin', 'nav_settings'),         href: route('admin.settings.index'),        match: '/admin/settings',       icon: Settings },
  ]

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onCloseMobile} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-slate-900 text-slate-300 transition-all duration-300',
          collapsed ? 'w-16' : 'w-60',
          'lg:z-40 lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Logo */}
        <div className="flex h-14 items-center gap-3 border-b border-slate-800 px-4">
          <BrandMark logoClass={cn('h-8 rounded bg-white px-1.5 py-0.5', collapsed && 'max-w-[36px] object-cover object-left')} />
          <button className="ml-auto text-slate-400 lg:hidden" onClick={onCloseMobile} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-4">
          {NAV.map(({ label, href, match, icon: Icon, exact }) => {
            const active = exact ? path === match : path === match || path.startsWith(match + '/') || path === match
            return (
              <Link
                key={href}
                href={href}
                onClick={onCloseMobile}
                title={collapsed ? label : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  collapsed && 'justify-center px-0',
                  active
                    ? 'border-r-2 border-primary-600 bg-primary-600/20 text-primary-400'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                )}
              >
                <Icon size={16} className="shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Collapse toggle (desktop) */}
        <div className="hidden border-t border-slate-800 p-2 lg:block">
          <button
            onClick={onToggleCollapse}
            title={collapsed ? t('admin', 'expand_sidebar') : t('admin', 'collapse_sidebar')}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            {!collapsed && <span>{t('admin', 'collapse_sidebar')}</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
