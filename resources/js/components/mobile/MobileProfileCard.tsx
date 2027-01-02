/// <reference path="../../types/ziggy.d.ts" />
import RemindNote from '@/components/profile/RemindNote'
import { useInterestReminder } from '@/hooks/useInterestReminder'
import { burst } from '@/lib/confetti'
import { Link, router, usePage } from '@inertiajs/react'
import { useFavorite } from '@/hooks/useFavorite'
import ShareButton from '@/components/profile/ShareButton'
import { onMessageSent, openCompose } from '@/components/chat/ComposeModal'
import { MessageStateLabel, type MessageState } from '@/components/chat/reactions'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Star,
  CheckCircle2,
  Heart,
  MapPin,
  Briefcase,
  GraduationCap,
  Flame,
  BadgeCheck,
  X,
} from 'lucide-react'
import type { PageProps, ProfileCard as ProfileCardType } from '@/types'
import { cn, cmToFeetInches } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { toBnDigits } from '@/lib/eduOptions'
import { activeAgo } from '@/lib/activeAgo'
import { useEffect, useState } from 'react'
import { ProfileBadge } from '@/components/profile/ProfileBadge'
import { AvatarFallback } from '@/components/profile/AvatarFallback'

interface Props {
  profile: ProfileCardType
  index?: number
  pageFrom?: number
  isShortlisted?: boolean
  interestSent?: boolean
  interestReminders?: number
  interestCooldown?: string | null
  /** Premium list: tag the card as Islamic / General. */
  showModeTag?: boolean
  /** Running number of this profile in the list. */
  serial?: number
  /** Contact details viewed or interest accepted. */
  contacted?: boolean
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

export function MobileProfileCard({
  profile,
  index,
  pageFrom = 1,
  isShortlisted = false,
  interestSent = false,
  interestReminders = 0,
  interestCooldown = null,
  showModeTag = false,
  serial,
  contacted = false,
  isNew = false,
  className,
}: Props) {
  const { completion } = usePage<PageProps>().props
  const { t, locale } = useTranslation()
  const reduceMotion = useReducedMotion()


  const [shortlisted, setShortlisted]     = useState(isShortlisted)
  const [interested, setInterested]       = useState(interestSent)
  const [showGuard, setShowGuard]         = useState(false)
  const [shortlistBusy, setShortlistBusy] = useState(false)
  const [interestBusy, setInterestBusy]   = useState(false)
  const rem = useInterestReminder(profile.registration_id, interestReminders, interestCooldown)

  // "Online now" when the profile was active within the last hour (mirrors the
  // desktop ProfileCard rule).
  const isOnline = profile.last_active_at
    ? Date.now() - new Date(profile.last_active_at).getTime() < 3_600_000
    : false

  const fav = useFavorite(profile.registration_id)
  const [msgState, setMsgState] = useState<MessageState | null>(profile.message_state ?? null)
  useEffect(() => setMsgState(profile.message_state ?? null), [profile.message_state])
  useEffect(() => onMessageSent(profile.registration_id, () => setMsgState('sent')), [profile.registration_id])
  const active = activeAgo(profile.last_active_at, t)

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
    if (interested) { rem.remind(); return }
    if (interestBusy) return
    if (!completion?.can_send_interest) {
      setShowGuard(true)
      return
    }
    burst(e.currentTarget as Element)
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

  // One compact "facts" line: age · height · marital status.
  const facts = [
    profile.age != null ? `${profile.age} ${t('common', 'yrs')}` : null,
    height,
    profile.marital_status ? t('biodata', profile.marital_status) : null,
  ].filter(Boolean) as string[]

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
          // Soft floating card on the warm page background.
          'relative mx-3 mb-3 rounded-2xl bg-white p-3 shadow-card ring-1 ring-slate-100',
          profile.is_boosted && 'ring-2 ring-accent-300',
          className,
        )}
      >
        <div className="flex gap-3">
          {/* Photo — portrait crop; initials placeholder underneath when no photo. */}
          <Link href={profileUrl} className="relative h-[116px] w-[92px] shrink-0">
            <div className="absolute inset-0 overflow-hidden rounded-xl bg-slate-100">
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
            {serial != null && (
              <span className="absolute bottom-1 left-1 z-10 rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                {locale === 'bn' ? toBnDigits(serial) : serial}
              </span>
            )}
            {profile.is_boosted && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-accent-400 p-1 shadow">
                <Flame size={11} className="text-white" aria-hidden="true" />
              </span>
            )}
            {isOnline && (
              <span
                className="absolute bottom-1.5 right-1.5 h-3 w-3 rounded-full border-2 border-white bg-primary-500"
                aria-label={t('dashboard', 'online_now')}
              />
            )}
          </Link>

          {/* Info — only what helps a first decision: who, key facts, work, place. */}
          <Link href={profileUrl} className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <div className="flex items-center gap-1.5">
              <h3 className="min-w-0 truncate text-base font-semibold leading-tight text-slate-900">
                {profile.name}
              </h3>
              {profile.is_verified && (
                <BadgeCheck size={16} className="shrink-0 text-primary-600" aria-label={t('dashboard', 'badge_verified')} />
              )}
              {profile.is_premium && <Star size={14} className="shrink-0 fill-accent-400 text-accent-500" aria-hidden="true" />}
              {isNew && <ProfileBadge variant="new" label={t('dashboard', 'new_badge')} />}
              <ShareButton url={new URL(profileUrl, window.location.origin).toString()} title={`${profile.name} — HeavenlyMatch`} className="-my-1 ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#02359e] hover:bg-[#e4edfd] active:scale-95" />
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold leading-none">
              <span className="font-mono tracking-wide text-primary-700">{profile.registration_id}</span>
              {showModeTag && (
                <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', profile.platform_mode === 'islamic' ? 'bg-emerald-50 text-emerald-700' : 'bg-primary-50 text-primary-700')}>
                  {t('common', profile.platform_mode === 'islamic' ? 'mode_islamic_short' : 'mode_general_short')}
                </span>
              )}
            </p>

            <p className="mt-0.5 text-sm leading-snug text-slate-700">{facts.join(' · ')}</p>

            {work && (
              <p className="flex items-center gap-1.5 text-sm leading-snug text-slate-600">
                <work.icon size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{work.text}</span>
              </p>
            )}
            {location && (
              <p className="flex items-center gap-1.5 text-sm leading-snug text-slate-600">
                <MapPin size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{location}</span>
              </p>
            )}
          </Link>
        </div>

        {/* Actions — interest | message | shortlist | favourite. One height; only the bubble's tail hangs below. */}
        <div className="-mb-1 mt-3 flex items-start gap-2">
          {contacted ? (
            <div className="relative flex h-[38px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl bg-emerald-50 px-1 text-[13px] font-bold leading-tight text-emerald-700 ring-1 ring-emerald-200">
              {/* The tick sits on the corner, so both lines stay centred. */}
              <CheckCircle2 size={17} aria-hidden="true" className="absolute -right-1 -top-1.5 rounded-full fill-primary-600 text-white" />
              <span className="max-w-full truncate">{t('dashboard', 'contacted_label')}</span>
              {active && <span className="whitespace-nowrap text-[10.5px] font-medium">{active.text}</span>}
            </div>
          ) : (
            <button
              onClick={handleInterest}
              disabled={interestBusy || rem.busy}
              className={cn(
                'flex h-[38px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1.5 text-[13px] font-bold leading-tight transition active:scale-[0.98] motion-reduce:active:scale-100',
                interested
                  ? 'bg-teal-700 text-white hover:bg-teal-800'
                  : 'bg-love-600 text-white hover:bg-love-700',
              )}
            >
              <span className="max-w-full truncate">{interested ? rem.label : t('dashboard', 'interest_btn')}</span>
              {active && <span className="whitespace-nowrap text-[10.5px] font-medium">{active.text}</span>}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); openCompose(profile.registration_id, profile.name) }}
            title={t('dashboard', 'chat_now')}
            className="relative flex h-11 w-[92px] shrink-0 items-center justify-center px-1.5 pb-[7px] text-slate-600 transition active:scale-95"
          >
            {/* The message sign itself is the button: a speech bubble with the tick and state inside. */}
            <svg viewBox="0 0 92 44" aria-hidden="true" className="absolute inset-0 h-full w-full fill-white stroke-slate-400" strokeWidth="1.6" strokeLinejoin="round">
              <path d="M1 11A10 10 0 0 1 11 1H81A10 10 0 0 1 91 11V27A10 10 0 0 1 81 37H10L1 43Z" />
            </svg>
            <span className="relative flex max-w-full text-[13px] font-bold leading-none">
              {msgState ? <MessageStateLabel state={msgState} size={15} /> : t('dashboard', 'msg_state_none')}
            </span>
          </button>

          <button
            onClick={toggleShortlist}
            disabled={shortlistBusy}
            aria-label={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
            title={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
            className="flex h-[38px] w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition active:scale-95 disabled:opacity-60"
          >
            <Star size={18} className={cn(shortlisted && 'fill-accent-400 text-accent-500')} />
          </button>

          <button
            onClick={fav.toggle}
            disabled={fav.busy}
            aria-label={fav.fav ? t('dashboard', 'favorite_remove') : t('dashboard', 'favorite_add')}
            title={fav.fav ? t('dashboard', 'favorite_remove') : t('dashboard', 'favorite_add')}
            className="flex h-[38px] w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition active:scale-95 disabled:opacity-60"
          >
            <Heart size={18} className={cn(fav.fav && 'fill-rose-500 text-rose-500')} />
          </button>
        </div>
        {rem.notice && interested && !contacted && (
          <RemindNote rem={rem} />
        )}
      </motion.article>
    </>
  )
}
