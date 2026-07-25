import { Link } from '@inertiajs/react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { buttonVariants } from '@/components/ui/Button'
import {
  EmptySearchArt, EmptyInboxArt, EmptyHeartArt, EmptyBellArt, ClockReviewArt, ProfileOutlineArt,
} from '@/components/ui/illustrations'

export interface EmptyStateAction {
  label: string
  href?: string
  onClick?: () => void
}

export interface EmptyStateProps {
  /** Custom SVG illustration. Falls back to `icon`, then nothing. */
  illustration?: React.ReactNode
  icon?: LucideIcon
  title: string
  description?: string
  primaryAction?: EmptyStateAction
  secondaryAction?: EmptyStateAction
  /** Extra content between text and actions (e.g. a progress ring). */
  children?: React.ReactNode
  size?: 'sm' | 'md'
  className?: string
}

function Action({ action, variant }: { action: EmptyStateAction; variant: 'primary' | 'secondary' }) {
  const cls = cn(buttonVariants({ variant }), 'w-full')
  if (action.href) {
    return <Link href={action.href} className={cls}>{action.label}</Link>
  }
  return <button type="button" onClick={action.onClick} className={cls}>{action.label}</button>
}

/** Configurable empty-state block. Prefer the named presets below where they fit. */
export function EmptyState({
  illustration, icon: Icon, title, description, primaryAction, secondaryAction, children, size = 'md', className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 text-center', size === 'md' ? 'py-16' : 'py-10', className)}>
      {illustration ? (
        <div className="mb-5">{illustration}</div>
      ) : Icon ? (
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
          <Icon size={36} strokeWidth={1.5} className="text-slate-300 dark:text-slate-500" />
        </div>
      ) : null}

      <h3 className="mb-2 text-base font-semibold text-slate-700 dark:text-slate-200">{title}</h3>
      {description && <p className="mb-6 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>}

      {children && <div className="mb-6">{children}</div>}

      {(primaryAction || secondaryAction) && (
        <div className="flex w-full max-w-xs flex-col gap-2">
          {primaryAction && <Action action={primaryAction} variant="primary" />}
          {secondaryAction && <Action action={secondaryAction} variant="secondary" />}
        </div>
      )}
    </div>
  )
}

// ── Progress ring (used by the "profile incomplete" preset) ──────────────────
export function ProgressRing({ percentage, size = 88 }: { percentage: number; size?: number }) {
  const stroke = 8
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (Math.min(100, Math.max(0, percentage)) / 100) * c
  return (
    <div className="relative inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-slate-100 dark:stroke-slate-800" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className="stroke-primary-600 transition-[stroke-dashoffset] duration-700"
          strokeDasharray={c} strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-900 dark:text-white">
        {Math.round(percentage)}%
      </span>
    </div>
  )
}

// ── Presets ──────────────────────────────────────────────────────────────────

export function NoSearchResults({ onReset }: { onReset?: () => void }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      illustration={<EmptySearchArt />}
      title={t('common', 'empty_no_results_title')}
      description={t('common', 'empty_no_results_desc')}
      primaryAction={onReset ? { label: t('common', 'empty_no_results_reset'), onClick: onReset } : undefined}
    />
  )
}

export function NoMessages({ browseHref }: { browseHref: string }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      illustration={<EmptyInboxArt />}
      title={t('common', 'empty_no_messages_title')}
      primaryAction={{ label: t('common', 'empty_no_messages_cta'), href: browseHref }}
    />
  )
}

export function NoFavorites({ discoverHref }: { discoverHref: string }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      illustration={<EmptyHeartArt />}
      title={t('common', 'empty_no_favorites_title')}
      primaryAction={{ label: t('common', 'empty_no_favorites_cta'), href: discoverHref }}
    />
  )
}

export function NoNotifications() {
  const { t } = useTranslation()
  return <EmptyState illustration={<EmptyBellArt />} title={t('common', 'empty_no_notifications_title')} />
}

export function PaymentPending({ statusHref }: { statusHref?: string }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      illustration={<ClockReviewArt />}
      title={t('common', 'empty_payment_pending_title')}
      description={t('common', 'empty_payment_pending_desc')}
      primaryAction={statusHref ? { label: t('common', 'view_status'), href: statusHref } : undefined}
    />
  )
}

export function ProfileIncomplete({ percentage, completeHref }: { percentage: number; completeHref: string }) {
  const { t } = useTranslation()
  return (
    <EmptyState
      illustration={<ProfileOutlineArt />}
      title={t('common', 'empty_profile_incomplete_title')}
      primaryAction={{ label: t('common', 'empty_profile_incomplete_cta'), href: completeHref }}
    >
      <ProgressRing percentage={percentage} />
    </EmptyState>
  )
}
