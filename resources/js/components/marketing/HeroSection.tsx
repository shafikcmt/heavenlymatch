/// <reference path="../../types/ziggy.d.ts" />
import { useEffect, useRef } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { Sparkles, Users, ShieldCheck, Lock, ArrowRight, Search, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'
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
  featuredProfiles?: FeaturedProfile[]
  totalApproved?: number
}

interface FloatCard {
  name: string
  age: number
  location: string
  score: number
  gender: 'male' | 'female'
  verified: boolean
}

// ── Static fallback cards (used when no featured profiles exist yet) ──────────

const SAMPLE_CARDS: FloatCard[] = [
  { name: 'Ayesha',  age: 24, location: 'Dhaka',      score: 96, gender: 'female', verified: true },
  { name: 'Imran',   age: 28, location: 'Chattogram', score: 93, gender: 'male',   verified: true },
  { name: 'Fatima',  age: 25, location: 'Sylhet',     score: 91, gender: 'female', verified: false },
  { name: 'Rahim',   age: 30, location: 'Khulna',     score: 89, gender: 'male',   verified: true },
]

// Deterministic compatibility scores so the arc always reads high → low.
const SCORES = [96, 93, 91, 89]

// Per-card placement: mobile shows 1 (bottom-right), tablet 2, desktop 4 in an arc.
const CARD_LAYOUT = [
  { vis: 'hidden lg:block', pos: 'left-[5%] top-[15%]',   rot: '-rotate-6', float: '-0.5s' },
  { vis: 'hidden lg:block', pos: 'right-[6%] top-[13%]',  rot: 'rotate-3',  float: '-2.5s' },
  { vis: 'hidden sm:block', pos: 'left-[7%] bottom-[14%]', rot: 'rotate-2', float: '-1.5s' },
  {
    vis: 'block',
    pos: 'right-[4%] bottom-[9%] sm:right-[7%] sm:bottom-[12%] lg:right-[8%] lg:bottom-[15%]',
    rot: '-rotate-3',
    float: '-3.5s',
  },
] as const

// ── Floating glass profile card ───────────────────────────────────────────────

function GlassCard({ card, matchLabel }: { card: FloatCard; matchLabel: string }) {
  return (
    <div className="w-40 sm:w-44 overflow-hidden rounded-2xl border border-white/40 bg-white/60 shadow-glass backdrop-blur-md">
      {/* Blurred photo (Islamic-mode privacy) */}
      <div className="relative h-24 sm:h-28 overflow-hidden bg-gradient-to-br from-primary-100 to-amber-100">
        <img
          src={`/images/marketing/profile-placeholder-${card.gender}.svg`}
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-110 object-cover blur-md"
          onError={e => {
            ;(e.target as HTMLImageElement).src = `/images/avatar-${card.gender}.svg`
          }}
        />
        <span className="absolute right-2 top-2 flex items-center gap-0.5 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-primary-700 shadow-sm backdrop-blur">
          <Heart size={9} className="fill-primary-600 text-primary-600" />
          {card.score}
        </span>
      </div>

      {/* Meta */}
      <div className="p-2.5">
        <div className="flex items-center gap-1">
          <p className="truncate text-sm font-semibold text-slate-900">
            {card.name}
            {card.age ? `, ${card.age}` : ''}
          </p>
          {card.verified && <ShieldCheck size={12} className="shrink-0 text-emerald-500" />}
        </div>
        <p className="truncate text-xs text-slate-500">{card.location}</p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-200/70">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary-500 to-amber-400"
            style={{ width: `${card.score}%` }}
          />
        </div>
        <p className="mt-1 text-[10px] font-medium text-primary-600">
          {matchLabel}
        </p>
      </div>
    </div>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────

export default function HeroSection({ featuredProfiles = [], totalApproved }: Props) {
  const { t } = useTranslation()
  const { auth } = usePage<PageProps>().props
  const isLoggedIn = !!auth?.user
  const parallaxRef = useRef<HTMLDivElement>(null)

  // Build the four floating cards from real featured profiles, falling back to
  // the sample set so the hero never looks empty on a fresh install.
  const cards: FloatCard[] =
    featuredProfiles.length > 0
      ? featuredProfiles.slice(0, 4).map((p, i) => ({
          name: p.first_name,
          age: p.age ?? 0,
          location: p.district ?? '—',
          score: SCORES[i] ?? 90,
          gender: p.gender,
          verified: p.is_verified,
        }))
      : SAMPLE_CARDS

  // Subtle pointer parallax on the cards layer — desktop / fine-pointer only,
  // written straight to the DOM (no React re-render) for smoothness.
  useEffect(() => {
    const el = parallaxRef.current
    if (!el) return
    if (!window.matchMedia('(pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * 18
        const y = (e.clientY / window.innerHeight - 0.5) * 18
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      })
    }
    window.addEventListener('mousemove', onMove)
    return () => {
      window.removeEventListener('mousemove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  const profileCount = (totalApproved && totalApproved > 0 ? totalApproved : 10000).toLocaleString('en-US')

  const searchHref = isLoggedIn ? route('search.index') : route('profiles.index')

  return (
    <section className="relative flex min-h-screen items-center overflow-hidden bg-surface">
      {/* ── Animated gradient-mesh background ── */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-rose-50 via-slate-50 to-amber-50" />
      <div className="hm-mesh-layer pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true">
        <div className="absolute -left-24 top-0 h-[32rem] w-[32rem] rounded-full bg-primary-200/40 blur-3xl" />
        <div className="absolute right-0 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-200/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[30rem] w-[30rem] rounded-full bg-rose-200/30 blur-3xl" />
      </div>

      {/* ── Floating profile cards (parallax layer) ── */}
      <div ref={parallaxRef} className="absolute inset-0 z-0 transition-transform duration-300 ease-out" aria-hidden="true">
        {CARD_LAYOUT.map((layout, i) => {
          const card = cards[i % cards.length]!
          return (
            <div
              key={i}
              className={cn('hm-rise absolute', layout.vis, layout.pos)}
              style={{ animationDelay: `${500 + i * 120}ms` }}
            >
              <div className="hm-float" style={{ animationDelay: layout.float }}>
                <div className={layout.rot}>
                  <GlassCard card={card} matchLabel={t('marketing', 'hero2_card_match', { score: card.score })} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Central content ── */}
      <div className="relative z-10 mx-auto w-full max-w-3xl px-4 py-24 text-center">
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
          className="hm-rise font-display text-5xl font-bold leading-[1.1] tracking-tight text-slate-900 md:text-7xl"
          style={{ animationDelay: '100ms' }}
        >
          {t('marketing', 'home_hero_title')}{' '}
          <span className="bg-gradient-to-r from-primary-600 to-rose-500 bg-clip-text text-transparent">
            {t('marketing', 'home_hero_highlight')}
          </span>
        </h1>

        {/* Subheadline */}
        <p
          className="hm-rise mx-auto mt-6 max-w-xl text-lg text-slate-600 sm:text-xl"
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
