/// <reference path="../types/ziggy.d.ts" />
import { Link, router, usePage } from '@inertiajs/react'
import {
  Home, Search, Heart, HeartHandshake, MessageCircle, Star, Sparkles, Crown,
  FileEdit, TrendingUp, ChevronsLeft, ChevronsRight, X, Users,
  User, UserCog, Phone, PhoneIncoming, Shield, Ban, XCircle, Lock, EyeOff, Trash2, LogOut,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PageProps } from '@/types'
import { useTranslation } from '@/lib/i18n'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import IslamicModeToggle from '@/components/islamic/IslamicModeToggle'
import { Crown as CrownIcon, Star as StarIcon } from 'lucide-react'

interface Props {
  /** Desktop-only: collapse the rail to icons. Ignored by the mobile drawer. */
  collapsed: boolean
  onToggleCollapse: () => void
  /** Mobile drawer open state. */
  mobileOpen: boolean
  onCloseMobile: () => void
}

interface SidebarItem {
  label: string
  href: string
  icon: LucideIcon
}

/**
 * Primary navigation rail. On desktop (lg+) it's a fixed sidebar that can
 * collapse to an icon-only rail (persisted by the parent). On mobile it's a
 * slide-in drawer (full width, always labelled — the collapsed preference does
 * NOT apply here). Notifications intentionally live in the top-bar bell, not
 * here.
 */
export default function AppSidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }: Props) {
  const { auth, access, completion } = usePage<PageProps>().props
  const { t } = useTranslation()
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''

  // ── Access gating (identical to the previous AppLayout logic) ──
  // Matching features unlock only once the biodata is approved. Before that,
  // incomplete-biodata users see just Dashboard + a biodata prompt.
  const fullAccess = access ? access.can_access_matches : true
  const biodataItem: SidebarItem = {
    label: access && !access.has_biodata ? t('dashboard', 'complete_biodata') : t('common', 'edit_biodata'),
    href: '/biodata/wizard',
    icon: FileEdit,
  }
  const navItems: SidebarItem[] = fullAccess
    ? [
        { label: t('common', 'dashboard'), href: '/dashboard',          icon: Home },
        { label: t('common', 'matches'),   href: '/matches',            icon: Sparkles },
        { label: t('common', 'search'),    href: '/search/find',        icon: Search },
        { label: t('common', 'interests'), href: '/interests/received', icon: HeartHandshake },
        { label: t('common', 'inbox'),     href: '/inbox',              icon: MessageCircle },
        { label: t('common', 'shortlist'), href: '/shortlist',          icon: Star },
        { label: t('common', 'tab_favorites'), href: '/favorites',          icon: Heart },
        { label: t('common', 'general_profiles'), href: '/search/general', icon: Users },
        { label: t('common', 'islamic_profiles'), href: '/search/islamic', icon: Users },
        { label: t('common', 'tab_contacts_mine'),    href: '/contacts/mine',    icon: Phone },
        { label: t('common', 'tab_contacts_viewers'), href: '/contacts/viewers', icon: PhoneIncoming },
      ]
    : [
        { label: t('common', 'dashboard'), href: '/dashboard', icon: Home },
        biodataItem,
      ]

  // Mobile-only account menu (same categories as Settings, one tap each).
  const user = auth.user
  const avatarSrc = user?.photo_url ?? `/images/avatar-${user?.gender === 'female' ? 'female' : 'male'}.svg`
  const accountItems: SidebarItem[] = [
    { label: t('common', 'my_profile'),       href: '/dashboard/profile',     icon: User },
    { label: t('common', 'tab_contacts_mine'),    href: '/contacts/mine',    icon: Phone },
    { label: t('common', 'tab_contacts_viewers'), href: '/contacts/viewers', icon: PhoneIncoming },
    { label: t('settings', 'menu_account'),   href: '/settings/account',      icon: UserCog },
    { label: t('settings', 'menu_privacy'),   href: '/settings/privacy',      icon: Shield },
    { label: t('settings', 'menu_blocked'),   href: '/settings/blocked',      icon: Ban },
    { label: t('settings', 'menu_ignored'),   href: '/settings/ignored',      icon: XCircle },
    { label: t('settings', 'menu_password'),  href: '/settings/password',     icon: Lock },
    { label: t('settings', 'menu_visibility'),href: '/settings/visibility',   icon: EyeOff },
    { label: t('settings', 'menu_delete'),    href: '/settings/delete',       icon: Trash2 },
  ]

  const isActive = (href: string) => {
    // Keep the generic Search item from also lighting up on /search/opposite,
    // which has its own dedicated nav entry.
    if (href === '/search/find') {
      return currentPath === '/search/find' || currentPath === '/search' || (currentPath.startsWith('/search/') && !/^\/search\/(general|islamic|opposite)/.test(currentPath))
    }
    return currentPath === href || currentPath.startsWith(href + '/')
  }

  return (
    <>
      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onCloseMobile} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-all duration-300',
          'lg:z-40 lg:translate-x-0',
          collapsed ? 'lg:w-16' : 'lg:w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Logo / brand */}
        <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-4">
          <Link href="/dashboard" onClick={onCloseMobile} className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-600 shadow-sm shadow-primary-600/30">
              <Crown size={16} className="text-white" />
            </span>
            <span className={cn('font-bold tracking-tight text-slate-900', collapsed && 'lg:hidden')}>
              HeavenlyMatch
            </span>
          </Link>
          {/* Mobile drawer close */}
          <button
            onClick={onCloseMobile}
            aria-label={t('common', 'close') || 'Close'}
            className="ml-auto rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mobile: who am I (tap → my profile) */}
        {user && (
          <Link href="/dashboard/profile" onClick={onCloseMobile} className="flex items-center gap-3 border-b border-slate-100 bg-primary-50/50 px-4 py-3 lg:hidden">
            <img src={avatarSrc} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-white" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-900">{user.name}</span>
              <span className="block truncate font-mono text-xs text-slate-500">{user.registration_id}</span>
            </span>
          </Link>
        )}

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 pb-20 lg:pb-4">
          {/* Primary links already live in the top tabs + bottom bar on phones → desktop only */}
          <div className="hidden space-y-1 lg:block">
          {navItems.map(({ label, href, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Link
                key={href}
                href={href}
                onClick={onCloseMobile}
                title={collapsed ? label : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl border-l-2 px-3 py-2.5 text-sm font-medium transition-colors',
                  collapsed && 'lg:justify-center lg:px-0',
                  active
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <Icon size={18} className={cn('shrink-0', active ? 'text-primary-700' : 'text-slate-400')} />
                <span className={cn(collapsed && 'lg:hidden')}>{label}</span>
              </Link>
            )
          })}
          </div>

          {/* Account categories — mobile drawer only */}
          <div className="lg:hidden">
            <p className="mb-1 mt-1 px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t('common', 'my_profile')}</p>
            {accountItems.map(({ label, href, icon: Icon }) => {
              const active = currentPath === href
              const danger = href.endsWith('/delete')
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onCloseMobile}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border-l-2 px-3 py-2.5 text-sm font-medium transition-colors',
                    active ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-transparent hover:bg-slate-100',
                    danger ? 'text-red-600' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  <Icon size={18} className={cn('shrink-0', danger ? 'text-red-400' : active ? 'text-primary-700' : 'text-slate-400')} />
                  <span>{label}</span>
                </Link>
              )
            })}
            <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">
              {user?.membership_status === 'active' ? (
                <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-amber-700">
                  <StarIcon size={18} className="fill-amber-400 text-amber-500" />
                  {t('common', 'menu_plan_premium')}
                </div>
              ) : (
                <Link href="/upgrade" onClick={onCloseMobile} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50">
                  <CrownIcon size={18} className="text-amber-500" />
                  {user?.membership_status === 'expired' ? t('common', 'menu_renews') : t('common', 'menu_upgrade')}
                </Link>
              )}
              <div className="flex items-center justify-between gap-3 px-3 py-1.5">
                <span className="text-sm text-slate-600">{t('islamic', 'mode_label')}</span>
                <IslamicModeToggle showLabel={false} />
              </div>
              <div className="flex items-center justify-between px-3 py-1.5">
                <LanguageSwitcher />
              </div>
            </div>
            <button
              type="button"
              onClick={() => { onCloseMobile(); router.post('/logout') }}
              className="flex w-full items-center gap-3 rounded-xl border-l-2 border-transparent px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut size={18} className="shrink-0 text-slate-400" />
              <span>{t('settings', 'menu_logout')}</span>
            </button>
          </div>
        </nav>

        {/* Footer: completion nudge + collapse toggle */}
        <div className="border-t border-slate-100 p-3">
          {completion && completion.percentage < 100 && (
            <Link
              href={completion.next_step_url}
              onClick={onCloseMobile}
              className={cn(
                'mb-2 block rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 transition-colors hover:bg-amber-100',
                collapsed && 'lg:hidden',
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs font-medium text-amber-800">
                  <TrendingUp size={11} /> {t('dashboard', 'profile_pct', { n: completion.percentage })}
                </span>
                <span className="text-xs text-amber-600">{t('dashboard', 'profile_complete_cta')}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-amber-200">
                <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${completion.percentage}%` }} />
              </div>
            </Link>
          )}

          {/* Collapse toggle — desktop only */}
          <button
            onClick={onToggleCollapse}
            title={collapsed ? t('common', 'expand') || 'Expand' : t('common', 'collapse') || 'Collapse'}
            className={cn(
              'hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:flex',
              collapsed && 'lg:justify-center lg:px-0',
            )}
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            <span className={cn(collapsed && 'lg:hidden')}>{t('common', 'collapse') || 'Collapse'}</span>
          </button>
        </div>
      </aside>
    </>
  )
}
