/// <reference path="../../types/ziggy.d.ts" />
import { Link, router, usePage } from '@inertiajs/react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Star,
  CheckCircle2,
  MessageSquare,
  Cake,
  Ruler,
  UserCheck,
  MapPin,
  Briefcase,
  GraduationCap,
  Flame,
  BadgeCheck,
  Eye,
  EyeOff,
  X,
} from 'lucide-react'
import type { PageProps, ProfileCard as ProfileCardType } from '@/types'
import { cn, cmToFeetInches } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { useState } from 'react'
import { ProfileBadge } from '@/components/profile/ProfileBadge'
import { AvatarFallback } from '@/components/profile/AvatarFallback'

interface Props {
  profile: ProfileCardType
  index?: number
  pageFrom?: number
  isShortlisted?: boolean
  interestSent?: boolean
  isNew?: boolean
  className?: string
}

function CompletionGuard({ nextStepUrl, onClose }: { nextStepUrl: string; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-900">{t('dashboard', 'interest_block_title')}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-slate-600 mb-5">{t('dashboard', 'interest_block_body')}</p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            {t('dashboard', 'interest_block_dismiss')}
          </button>
          <Link
            href={nextStepUrl}
            className="flex-1 rounded-xl bg-primary-700 py-2.5 text-sm font-semibold text-white text-center hover:bg-primary-800"
          >
            {t('dashboard', 'interest_block_cta')}
          </Link>
        </div>
      </div>
    </div>
  )
}

/** One item on the age/height/marital meta line: a small icon plus its value. */
function MetaItem({ icon: Icon, children }: { icon: typeof Cake; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1 whitespace-nowrap">
      <Icon size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
      {children}
    </span>
  )
}

export function MobileProfileCard({
  profile,
  index,
  pageFrom = 1,
  isShortlisted = false,
  interestSent = false,
  isNew = false,
  className,
}: Props) {
  const { completion, auth } = usePage<PageProps>().props
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()

  // Per-viewer "seen" indicator: only for logged-in users, and only when the
  // endpoint provided the flag (guests / endpoints without it render nothing).
  const showSeenIcon = !!auth?.user && typeof profile.is_viewed_by_me === 'boolean'

  const [shortlisted, setShortlisted]     = useState(isShortlisted)
  const [interested, setInterested]       = useState(interestSent)
  const [showGuard, setShowGuard]         = useState(false)
  const [shortlistBusy, setShortlistBusy] = useState(false)
  const [interestBusy, setInterestBusy]   = useState(false)

  const serialNumber = index !== undefined ? pageFrom + index : null

  // "Online now" when the profile was active within the last hour (mirrors the
  // desktop ProfileCard rule).
  const isOnline = profile.last_active_at
    ? Date.now() - new Date(profile.last_active_at).getTime() < 3_600_000
    : false

  const toggleShortlist = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (shortlistBusy) return
    setShortlisted(v => !v)
    setShortlistBusy(true)
    router.post(
      route('shortlist.toggle'),
      { target_id: profile.registration_id },
      {
        preserveState: true,
        preserveScroll: true,
        onError: () => setShortlisted(v => !v),
        onFinish: () => setShortlistBusy(false),
      },
    )
  }

  const handleInterest = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (interested || interestBusy) return
    if (!completion?.can_send_interest) {
      setShowGuard(true)
      return
    }
    setInterested(true)
    setInterestBusy(true)
    router.post(
      route('interests.store'),
      { receiver_id: profile.registration_id },
      {
        preserveState: true,
        preserveScroll: true,
        onError: () => setInterested(false),
        onFinish: () => setInterestBusy(false),
      },
    )
  }

  // Line 2 — age · height · marital status (each rendered with its own icon).
  const height = profile.height_cm ? cmToFeetInches(profile.height_cm) : null

  // Line 3 — home district + country only (no division / full address). When the
  // member resides outside Bangladesh, show that country instead.
  const country =
    profile.residing_country && profile.residing_country !== 'Bangladesh'
      ? profile.residing_country
      : 'Bangladesh'
  const location = [profile.district, country].filter(Boolean).join(', ')

  // Line 4 — prefer occupation, fall back to highest qualification.
  const work = profile.occupation
    ? { icon: Briefcase, text: profile.occupation }
    : profile.highest_qualification
      ? { icon: GraduationCap, text: t('biodata', `qual_${profile.highest_qualification}`) }
      : null

  const profileUrl = route('profile.show', { registrationId: profile.registration_id })

  return (
    <>
      {showGuard && completion && (
        <CompletionGuard nextStepUrl={completion.next_step_url} onClose={() => setShowGuard(false)} />
      )}

      <motion.article
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className={cn(
          // Full-bleed row: no side border/rounding/margin — a hairline bottom
          // divider separates cards instead of a gap. Horizontal padding lives on
          // the children (photo sits flush-left, text/footer are padded).
          'relative border-b border-slate-100 bg-white py-3',
          // Left accent bar signals boosted / featured without extra text.
          profile.is_boosted && 'border-l-2 border-l-orange-400',
          !profile.is_boosted && profile.is_featured && 'border-l-2 border-l-violet-500',
          className,
        )}
      >
        {/* Top: photo (flush-left) + info block. `items-stretch` makes the photo
            column match the info column's height exactly, whatever the line count. */}
        <div className="flex items-stretch gap-3 pr-4">
        {/* Photo — fixed width, height stretches to the info block (min-h floor keeps
            it from getting too thin). Any aspect ratio is cropped via object-cover. */}
        <Link href={profileUrl} className="relative w-[100px] min-h-[96px] shrink-0 self-stretch">
          <div className="absolute inset-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
            {/* Initials placeholder sits underneath — shown when there is no photo
                or the photo fails to load (the img hides itself onError). */}
            <AvatarFallback
              name={profile.name}
              seed={profile.registration_id}
              className="absolute inset-0"
              letterClassName="text-4xl"
            />
            {profile.has_photo && profile.photo_url && (
              <img
                src={profile.photo_url}
                alt={profile.name}
                className={cn('absolute inset-0 h-full w-full object-cover', profile.blurred && 'blur-md')}
                draggable={false}
                onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            )}
          </div>

          {/* Boosted flame — icon only, no text */}
          {profile.is_boosted && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-orange-500 p-1 shadow">
              <Flame size={11} className="text-white" aria-hidden="true" />
            </span>
          )}

          {/* Serial number */}
          {serialNumber !== null && (
            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-primary-600 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white shadow">
              #{String(serialNumber).padStart(2, '0')}
            </span>
          )}

          {/* Online-status dot — soft pulse when active */}
          {isOnline && (
            <span
              className="absolute bottom-1.5 right-1.5 flex h-3 w-3 items-center justify-center"
              aria-label={t('dashboard', 'online_now')}
            >
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </span>
          )}
        </Link>

        {/* Info column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Text block links to the profile */}
          <Link href={profileUrl} className="block min-w-0">
            {/* Line 1 — name (registration id) */}
            <div className="flex items-center gap-1.5">
              <h3 className="min-w-0 truncate text-[15px] font-bold leading-tight text-slate-900">
                {profile.name}
                <span className="ml-1 font-mono text-[11px] font-normal text-slate-400">
                  ({profile.registration_id})
                </span>
              </h3>
              {profile.is_verified && <BadgeCheck size={14} className="shrink-0 text-sky-500" aria-hidden="true" />}
              {profile.is_premium && <Star size={13} className="shrink-0 fill-amber-400 text-amber-500" aria-hidden="true" />}
            </div>

            {/* Badge row (new) */}
            {isNew && (
              <div className="mt-1">
                <ProfileBadge variant="new" label={t('dashboard', 'new_badge')} />
              </div>
            )}

            {/* Line 2 — age · height */}
            <div className="mt-1 flex items-center gap-2 overflow-hidden text-xs leading-snug text-slate-600">
              {profile.age != null && (
                <MetaItem icon={Cake}>{`${profile.age} ${t('common', 'yrs')}`}</MetaItem>
              )}
              {height && <MetaItem icon={Ruler}>{height}</MetaItem>}
            </div>

            {/* Line 3 — marital status (own line) */}
            {profile.marital_status && (
              <p className="mt-1 flex items-center gap-1 text-xs leading-snug text-slate-600">
                <UserCheck size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{t('biodata', profile.marital_status)}</span>
              </p>
            )}

            {/* Line 4 — location (district + country only) */}
            {location && (
              <p className="mt-1 flex items-center gap-1 text-xs leading-snug text-slate-500">
                <MapPin size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{location}</span>
              </p>
            )}

            {/* Line 5 — occupation or qualification */}
            {work && (
              <p className="mt-1 flex items-center gap-1 text-xs leading-snug text-slate-500">
                <work.icon size={12} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{work.text}</span>
              </p>
            )}
          </Link>
          </div>

        {/* Seen indicator (right-side gap) — read-only, not clickable. Open eye =
            already viewed by me; closed eye = not viewed yet. */}
        {showSeenIcon && (
          <span
            className="mt-0.5 shrink-0 self-start"
            title={t('dashboard', profile.is_viewed_by_me ? 'viewed_by_me' : 'not_viewed_by_me')}
            aria-label={t('dashboard', profile.is_viewed_by_me ? 'viewed_by_me' : 'not_viewed_by_me')}
          >
            {profile.is_viewed_by_me
              ? <Eye size={16} className="text-primary-500" aria-hidden="true" />
              : <EyeOff size={16} className="text-slate-400" aria-hidden="true" />}
          </span>
        )}
        </div>

        {/* Action row — full-width footer: 3 equal icon+label columns. No button
            chrome; only the icon carries the accent colour, label stays neutral. */}
        <div className="mt-3 grid grid-cols-3 border-t border-slate-100 px-4 pt-2.5">
          <button
            onClick={toggleShortlist}
            disabled={shortlistBusy}
            aria-label={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
            className="flex min-h-9 items-center justify-center gap-1.5 px-1 text-[11px] font-medium text-slate-700 transition-transform active:scale-95 disabled:opacity-60 motion-reduce:active:scale-100"
          >
            <Star size={15} className={cn('shrink-0 text-primary-600', shortlisted && 'fill-primary-600')} />
            <span className="truncate">
              {shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
            </span>
          </button>

          <Link
            href={profileUrl}
            aria-label={t('dashboard', 'chat_now')}
            className="flex min-h-9 items-center justify-center gap-1.5 px-1 text-[11px] font-medium text-slate-700 transition-transform active:scale-95 motion-reduce:active:scale-100"
          >
            <MessageSquare size={15} className="shrink-0 text-primary-600" />
            <span className="truncate">{t('dashboard', 'chat_now')}</span>
          </Link>

          <button
            onClick={handleInterest}
            disabled={interested || interestBusy}
            aria-label={t('dashboard', 'interest_btn')}
            className={cn(
              'flex min-h-9 items-center justify-center gap-1.5 px-1 text-[11px] font-medium transition-transform active:scale-95 disabled:opacity-70 motion-reduce:active:scale-100',
              interested ? 'text-emerald-700' : 'text-slate-700',
            )}
          >
            <CheckCircle2
              size={15}
              className={cn('shrink-0', interested ? 'fill-emerald-500 text-emerald-600' : 'text-primary-600')}
            />
            <span className="truncate">
              {interested ? t('dashboard', 'interest_sent_label') : t('dashboard', 'interest_btn')}
            </span>
          </button>
        </div>
      </motion.article>
    </>
  )
}
