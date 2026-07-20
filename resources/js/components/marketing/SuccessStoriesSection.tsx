/// <reference path="../../types/ziggy.d.ts" />
import { Link } from '@inertiajs/react'
import { Lock } from 'lucide-react'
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

// Gentle height variation so the multi-column layout reads as a masonry.
const ASPECTS = ['aspect-[3/4]', 'aspect-[4/5]', 'aspect-[3/4]', 'aspect-[5/6]', 'aspect-[3/4]', 'aspect-[4/5]']

// ── Card ──────────────────────────────────────────────────────────────────────

function StoryCard({ story, aspect, marriedLabel }: { story: SuccessStory; aspect: string; marriedLabel: string }) {
  return (
    <figure className="group mb-5 break-inside-avoid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all duration-normal hover:shadow-card-hover">
      <div className={cn('relative overflow-hidden', aspect)}>
        <img
          src={story.image_url || PLACEHOLDER}
          alt={story.couple_names}
          loading="lazy"
          className={cn(
            'h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105',
            story.is_islamic_mode && 'scale-110 blur-md group-hover:scale-125',
          )}
          onError={e => {
            ;(e.target as HTMLImageElement).src = PLACEHOLDER
          }}
        />

        {/* Bottom-up scrim — lightens on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent transition-colors duration-normal group-hover:from-slate-900/60" />

        {/* Islamic-mode privacy pill */}
        {story.is_islamic_mode && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur">
            <Lock size={9} />
            Islamic mode
          </span>
        )}

        {/* Quote — slides up slightly on hover */}
        <blockquote className="absolute inset-x-0 bottom-0 p-4">
          <p className="translate-y-1 font-display text-sm italic leading-snug text-white transition-transform duration-normal ease-spring group-hover:translate-y-0">
            &ldquo;{story.quote}&rdquo;
          </p>
        </blockquote>
      </div>

      <figcaption className="p-4">
        <p className="font-semibold text-slate-900">{story.couple_names}</p>
        <p className="mt-0.5 text-xs text-slate-500">{marriedLabel}</p>
      </figcaption>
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
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {t('marketing', 'happily_title')}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-slate-500">
            {t('marketing', 'happily_subtitle')}
          </p>
        </div>

        {/* Masonry — 1 / 2 / 3 columns */}
        <div className="gap-5 sm:columns-2 lg:columns-3">
          {resolved.map((story, i) => (
            <StoryCard
              key={story.id}
              story={story}
              aspect={ASPECTS[i % ASPECTS.length]!}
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
