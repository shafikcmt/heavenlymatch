/// <reference path="../../types/ziggy.d.ts" />
import { Link, usePage } from '@inertiajs/react'
import { Home, Search, Mail, Crown, User, FileEdit, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PageProps, AuthUser } from '@/types'
import { useTranslation } from '@/lib/i18n'

const FULL_NAV = [
  { key: 'home',    label: 'nav_home',    href: '/dashboard',        icon: Home,   exact: true },
  // Exact match: the Search tab owns only `/search`. Sibling routes that share the
  // prefix — `/search/opposite` (Islamic/General Profiles) and `/search/quick` —
  // must NOT light it up, so a loose startsWith is wrong here.
  { key: 'search',  label: 'nav_search',  href: '/search/find',      icon: Search, exact: true },
  { key: 'mailbox', label: 'nav_mailbox', href: '/inbox',            icon: Mail,   exact: false },
  { key: 'upgrade', label: 'nav_upgrade', href: '/upgrade',          icon: Crown,  exact: false },
  { key: 'profile', label: 'nav_profile', href: '/dashboard/profile',icon: User,   exact: false },
]

// Before biodata approval: focus on completing the biodata.
const ONBOARD_NAV = [
  { key: 'home',     label: 'nav_home',     href: '/dashboard',        icon: Home,     exact: true },
  { key: 'biodata',  label: 'nav_biodata',  href: '/biodata/wizard',   icon: FileEdit, exact: false },
  { key: 'profile',  label: 'nav_profile',  href: '/dashboard/profile',icon: User,     exact: false },
  { key: 'settings', label: 'nav_settings', href: '/settings',         icon: Settings, exact: false },
]

export function MobileBottomNav({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const { unread_notifications, access, auth } = usePage<PageProps>().props
  const { t } = useTranslation()
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
  const fullAccess = access ? access.can_access_matches : true
  const navItems = fullAccess ? FULL_NAV : ONBOARD_NAV

  const isActive = (href: string, exact: boolean) =>
    exact ? (currentPath === href || (href === '/search/find' && currentPath === '/search')) : currentPath.startsWith(href)

  // Index of the active tab drives the sliding underline indicator.
  const activeIndex = navItems.findIndex(n => isActive(n.href, n.exact))
  const itemWidthPct = 100 / navItems.length

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-50 flex h-16 border-t border-slate-200/70 bg-white/85 backdrop-blur-xl shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.18)] lg:hidden safe-bottom"
    >
      {/* Sliding active-tab underline (CSS transition, honours reduced motion) */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-0 h-0.5 rounded-full bg-primary-700 transition-transform duration-300 ease-out motion-reduce:transition-none',
          activeIndex < 0 && 'opacity-0',
        )}
        style={{ width: `${itemWidthPct}%`, transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` }}
      />

      {navItems.map(({ key, label, href, icon: Icon, exact }) => {
        const active = isActive(href, exact)
        const isMailbox = key === 'mailbox'
        const isProfile = key === 'profile'
        // The bottom-nav Search tab also focuses the "Search by ID" keyword input
        // on arrival (via ?focus=id). This is independent of the top-header search
        // icon, which opens the ⌘K command palette instead.
        const linkHref = href
        // Nudge dot on the Profile tab while onboarding is incomplete.
        const profileIncomplete =
          isProfile && !!auth.user && (!auth.user.biodata_complete || !auth.user.is_email_verified)
        const Wrapper = (isProfile && onOpenMenu ? 'button' : Link) as any
        const wrapperProps = isProfile && onOpenMenu
          ? { type: 'button', onClick: onOpenMenu }
          : { href: linkHref }
        return (
          <Wrapper
            key={key}
            {...wrapperProps}
            aria-label={t('common', label) || label}
            className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1"
          >
            <span className={cn('relative flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-300', active && !isProfile && 'bg-primary-50')}>
              {isProfile && auth.user ? (
                <ProfileTabAvatar user={auth.user} active={active} />
              ) : (
                <Icon
                  size={22}
                  className={cn(
                    'transition-colors',
                    active ? 'nav-pop text-primary-700 fill-primary-700' : 'text-slate-400',
                  )}
                  strokeWidth={active ? 2.5 : 1.8}
                />
              )}
              {isMailbox && unread_notifications > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  {unread_notifications > 9 ? '9+' : unread_notifications}
                </span>
              )}
              {profileIncomplete && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
              )}
            </span>
            <span
              className={cn(
                'text-[10px] font-semibold leading-none transition-colors',
                active ? 'text-primary-700' : 'text-slate-400',
              )}
            >
              {t('common', label) || key.charAt(0).toUpperCase() + key.slice(1)}
            </span>
          </Wrapper>
        )
      })}
    </nav>
  )
}

/**
 * Profile tab glyph — the user's own primary photo as a small circular avatar.
 * Falls back to the gender avatar SVG when no photo is uploaded (the same
 * fallback the top-bar account menu uses), so the image never breaks.
 */
function ProfileTabAvatar({ user, active }: { user: AuthUser; active: boolean }) {
  const src = user.photo_url ?? `/images/avatar-${user.gender === 'female' ? 'female' : 'male'}.svg`
  return (
    <span
      className={cn(
        'block h-[26px] w-[26px] overflow-hidden rounded-full ring-2 transition-colors',
        active ? 'ring-primary-700' : 'ring-slate-200',
      )}
    >
      <img src={src} alt="" className="h-full w-full object-cover" />
    </span>
  )
}
