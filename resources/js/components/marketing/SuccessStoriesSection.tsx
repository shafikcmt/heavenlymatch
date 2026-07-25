/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Lock, Heart, Quote } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'

// ── Types ───────────────────────────────────────────────────────────────────

export interface SuccessStory {
  id: number
  couple_names: string
  quote: string
  image_url: string
  married_date: string
  is_islamic_mode: boolean
}

interface Props {
  /** Real stories from the server; falls back to the localized sample set. */
  stories?: SuccessStory[]
  /** Admin-uploaded success image — used for the first card when present. */
  featuredImageUrl?: string | null
}

const PLACEHOLDER = '/images/marketing/success-couple-placeholder.svg'

// Localized sample stories (quotes reuse the existing testimonial keys). Couple
// names + dates are proper nouns, kept as data. Shown until real stories exist.
const FALLBACK = [
  { id: 1, couple: 'Farhan & Ayesha', date: 'Feb 2024', quoteKey: 'testimonial_1_text', islamic: false },
  { id: 2, couple: 'Imran & Sadia',   date: 'Nov 2023', quoteKey: 'testimonial_2_text', islamic: true },
  { id: 3, couple: 'Rezaul & Fatima', date: 'Jun 2024', quoteKey: 'testimonial_3_text', islamic: false },
  { id: 4, couple: 'Tanvir & Nusrat', date: 'Mar 2023', quoteKey: 'testimonial_4_text', islamic: true },
  { id: 5, couple: 'Kamal & Rumana',  date: 'Sep 2024', quoteKey: 'testimonial_5_text', islamic: false },
  { id: 6, couple: 'Sabbir & Maisha', date: 'Jan 2024', quoteKey: 'happily_quote_6',    islamic: false },
] as const

// ── Card ──────────────────────────────────────────────────────────────────────

function StoryCard({ story, marriedLabel }: { story: SuccessStory; marriedLabel: string }) {
  // No real photo → a small warm badge stands in for the couple (keeps the card
  // compact instead of blowing up the rings/heart illustration).
  const hasPhoto = story.image_url && story.image_url !== PLACEHOLDER

  return (
    <figure className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-all duration-normal hover:-translate-y-1 hover:shadow-card-hover">
      <div className="mb-3 flex items-center gap-3">
        {hasPhoto ? (
          <img
            src={story.image_url}
            alt={story.couple_names}
            loading="lazy"
            className={cn(
              'h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm',
              story.is_islamic_mode && 'blur-sm',
            )}
            onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-100 to-amber-100 ring-2 ring-white">
            <Heart size={18} className="fill-rose-400 text-rose-500" />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{story.couple_names}</p>
          <p className="text-xs text-slate-400">{marriedLabel}</p>
        </div>

        {story.is_islamic_mode && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <Lock size={9} />
            Islamic mode
          </span>
        )}
      </div>

      <blockquote className="relative flex-1">
        <Quote size={16} className="mb-1 text-primary-200" aria-hidden />
        <p className="font-display text-sm italic leading-relaxed text-slate-600 line-clamp-4">
          {story.quote}
        </p>
      </blockquote>
    </figure>
  )
}

// ── Section ─────────────────────────────────────────────────────────────────

export default function SuccessStoriesSection({ stories, featuredImageUrl }: Props) {
  const { t } = useTranslation()

  const resolved: SuccessStory[] =
    stories && stories.length > 0
      ? stories
      : FALLBACK.map((s, i) => ({
          id: s.id,
          couple_names: s.couple,
          quote: t('marketing', s.quoteKey),
          image_url: i === 0 && featuredImageUrl ? featuredImageUrl : PLACEHOLDER,
          married_date: s.date,
          is_islamic_mode: s.islamic,
        }))

  return (
    <section className="bg-slate-50 px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t('marketing', 'happily_title')}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
            {t('marketing', 'happily_subtitle')}
          </p>
        </div>

        {/* Equal-height grid — 1 / 2 / 3 / 4 columns */}
        <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {resolved.map(story => (
            <StoryCard
              key={story.id}
              story={story}
              marriedLabel={t('marketing', 'married_on', { date: story.married_date })}
            />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href={route('register')}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary-600 px-8 text-sm font-semibold text-white shadow-lg shadow-primary-600/25 transition-all duration-normal hover:scale-105 hover:bg-primary-700 active:scale-100"
          >
            {t('marketing', 'success_cta')} →
          </Link>
        </div>
      </div>
    </section>
  )
}
