/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Sparkles, Users, ShieldCheck, Lock, ArrowRight } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

// ── Types ───────────────────────────────────────────────────────────────────

interface FeaturedProfile {
  id: string
  first_name: string
  gender: 'male' | 'female'
  age: number | null
  district: string | null
  occupation: string | null
  avatar_num: number
  is_verified: boolean
}

interface Props {
  /** Still accepted (Home passes it) but no longer rendered in the hero — the
   *  featured profiles surface in the dedicated slider section below instead. */
  featuredProfiles?: FeaturedProfile[]
  totalApproved?: number
}

// ── Hero ──────────────────────────────────────────────────────────────────────

export default function HeroSection({ totalApproved }: Props) {
  const { t } = useTranslation()

  // Only show a member count once it is real — never an invented number.
  const showCount = !!totalApproved && totalApproved >= 100
  const profileCount = (totalApproved ?? 0).toLocaleString('en-US')

  return (
    <section className="relative flex items-center overflow-hidden bg-surface">
      {/* ── Animated gradient-mesh background ── */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary-50 via-slate-50 to-amber-50" />
      <div className="hm-mesh-layer pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true">
        <div className="absolute -left-24 top-0 h-[32rem] w-[32rem] rounded-full bg-primary-200/40 blur-3xl" />
        <div className="absolute right-0 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-200/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[30rem] w-[30rem] rounded-full bg-primary-100/40 blur-3xl" />
      </div>

      {/* ── Central content ── */}
      <div className="relative z-10 mx-auto w-full max-w-3xl px-4 pb-24 pt-10 text-center sm:pb-28 sm:pt-16">
        {/* Eyebrow */}
        <div
          className="hm-rise mb-6 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-4 py-1.5 text-xs font-semibold text-primary-700 shadow-sm backdrop-blur-md"
          style={{ animationDelay: '0ms' }}
        >
          <Sparkles size={14} className="text-amber-500" />
          {t('marketing', 'hero2_eyebrow')}
        </div>

        {/* Headline */}
        <h1
          className="hm-rise text-balance font-display text-4xl font-bold leading-[1.2] tracking-tight text-slate-900 sm:text-5xl md:text-6xl"
          style={{ animationDelay: '100ms' }}
        >
          {t('marketing', 'home_hero_title')}{' '}
          <span className="text-primary-600">
            {t('marketing', 'home_hero_highlight')}
          </span>
        </h1>

        {/* Subheadline */}
        <p
          className="hm-rise mx-auto mt-6 max-w-xl text-balance text-lg text-slate-600 sm:text-xl"
          style={{ animationDelay: '250ms' }}
        >
          {t('marketing', 'home_trust_badge')}
        </p>

        {/* CTAs */}
        <div
          className="hm-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={{ animationDelay: '400ms' }}
        >
          <Link
            href={route('register')}
            className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-primary-600/25 transition-all duration-normal hover:scale-105 hover:bg-primary-700 active:scale-100 sm:w-auto"
          >
            {t('marketing', 'hero2_cta_create')}
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Trust badges — uniform chips that wrap tidily on small screens */}
        <div
          className="hm-rise mt-10 flex flex-wrap items-center justify-center gap-2.5"
          style={{ animationDelay: '550ms' }}
        >
          {showCount && (
            <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md">
              <Users size={15} className="text-primary-600" />
              {t('marketing', 'hero2_badge_profiles', { count: profileCount })}
            </span>
          )}
          <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md">
            <ShieldCheck size={15} className="text-emerald-600" />
            {t('marketing', 'hero2_badge_verified')}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md">
            <Lock size={15} className="text-primary-600" />
            {t('marketing', 'hero2_badge_privacy')}
          </span>
        </div>
      </div>
    </section>
  )
}
