/// <reference path="../../types/ziggy.d.ts" />
import { Link, usePage } from '@inertiajs/react'
import { Sparkles, Users, ShieldCheck, Lock, ArrowRight, Search } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import type { PageProps } from '@/types'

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
  const { auth } = usePage<PageProps>().props
  const isLoggedIn = !!auth?.user

  const profileCount = (totalApproved && totalApproved > 0 ? totalApproved : 10000).toLocaleString('en-US')
  const searchHref = isLoggedIn ? route('search.index') : route('profiles.index')

  return (
    <section className="relative flex min-h-[80vh] items-center overflow-hidden bg-surface sm:min-h-screen">
      {/* ── Animated gradient-mesh background ── */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-rose-50 via-slate-50 to-amber-50" />
      <div className="hm-mesh-layer pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true">
        <div className="absolute -left-24 top-0 h-[32rem] w-[32rem] rounded-full bg-primary-200/40 blur-3xl" />
        <div className="absolute right-0 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-200/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[30rem] w-[30rem] rounded-full bg-rose-200/30 blur-3xl" />
      </div>

      {/* ── Central content ── */}
      <div className="relative z-10 mx-auto w-full max-w-3xl px-4 py-14 text-center sm:py-24">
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
          className="hm-rise text-balance font-display text-5xl font-bold leading-[1.1] tracking-tight text-slate-900 md:text-7xl"
          style={{ animationDelay: '100ms' }}
        >
          {t('marketing', 'home_hero_title')}{' '}
          <span className="bg-gradient-to-r from-primary-600 to-rose-500 bg-clip-text text-transparent">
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
          <Link
            href={searchHref}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-900/15 bg-white px-8 py-4 text-base font-semibold text-slate-900 shadow-sm transition-all duration-normal hover:border-slate-900/30 hover:bg-slate-50 sm:w-auto"
          >
            <Search size={18} />
            {t('marketing', 'hero_search_btn')}
          </Link>
        </div>

        {/* Trust badges */}
        <div
          className="hm-rise mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-medium text-slate-600"
          style={{ animationDelay: '550ms' }}
        >
          <span className="inline-flex items-center gap-2">
            <Users size={16} className="text-primary-600" />
            {t('marketing', 'hero2_badge_profiles', { count: profileCount })}
          </span>
          <span className="hidden h-4 w-px bg-slate-300 sm:block" />
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-600" />
            {t('marketing', 'hero2_badge_verified')}
          </span>
          <span className="hidden h-4 w-px bg-slate-300 sm:block" />
          <span className="inline-flex items-center gap-2">
            <Lock size={16} className="text-primary-600" />
            {t('marketing', 'hero2_badge_privacy')}
          </span>
        </div>
      </div>
    </section>
  )
}
