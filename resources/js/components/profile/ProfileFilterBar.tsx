/// <reference path="../../types/ziggy.d.ts" />
import { router, useForm } from '@inertiajs/react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { ChevronDown, Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BangladeshAddressPicker } from '@/components/forms/BangladeshAddressPicker'

export interface ProfileFilters {
  age_min?: string; age_max?: string
  height_cm_min?: string; height_cm_max?: string
  division?: string; district?: string; residing_country?: string
  marital_status?: string; occupation_category?: string; education?: string
  religion?: string; sect?: string
  income_min?: string; income_max?: string
  keyword?: string; id?: string; sort?: string
}

interface Props {
  /** Server-provided current filter values used to seed the form. */
  filters: ProfileFilters
  /** Ziggy route name the form submits/clears to (e.g. 'search.index', 'matches.index'). */
  routeName: string
  /** Notifies the parent while a filter request is in flight (drives its skeleton). */
  onLoadingChange?: (loading: boolean) => void
  /** When set, the Apply button shows a live match count ('' = default list, or general|islamic|premium). */
  countMode?: string
}

type TFn = (ns: string, key: string, vars?: Record<string, string | number>) => string
type SetData = {
  <K extends keyof ProfileFilters>(key: K, value: ProfileFilters[K]): void
  (fn: (prev: ProfileFilters) => ProfileFilters): void
}
type Opt = { value: string; label: string }

const bn = (n: number | string, locale: string) => (locale === 'bn' ? String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]!) : String(n))

/** Height choices every inch from 4'0" to 7'0" (stored in cm, like the database). */
function heightOptions(locale: string): Opt[] {
  const out: Opt[] = []
  for (let inch = 48; inch <= 84; inch++) {
    const ft = Math.floor(inch / 12), inn = inch % 12
    out.push({ value: String(Math.round(inch * 2.54)), label: `${bn(ft, locale)}′ ${bn(inn, locale)}″` })
  }
  return out
}
const cmLabel = (cm: string | undefined, locale: string) => {
  if (!cm) return ''
  const inch = Math.round(Number(cm) / 2.54)
  return `${bn(Math.floor(inch / 12), locale)}′ ${bn(inch % 12, locale)}″`
}

function groupOptions(t: TFn) {
  return {
    marital_status: [
      { value: 'never_married', label: t('biodata', 'never_married') },
      { value: 'divorced', label: t('biodata', 'divorced') },
      { value: 'widowed', label: t('biodata', 'widowed') },
    ] as Opt[],
    education: [
      { value: 'hsc', label: t('biodata', 'qual_hsc') },
      { value: 'graduation', label: t('biodata', 'qual_graduation') },
      { value: 'post_graduation', label: t('biodata', 'qual_post_graduation') },
      { value: 'phd', label: t('biodata', 'qual_phd') },
    ] as Opt[],
    occupation_category: [
      { value: 'business', label: t('biodata', 'occ_business') },
      { value: 'service_govt', label: t('biodata', 'occ_service_govt') },
      { value: 'service_private', label: t('biodata', 'occ_service_private') },
      { value: 'medical', label: t('biodata', 'occ_medical') },
      { value: 'engineering', label: t('biodata', 'occ_engineering') },
      { value: 'it', label: t('biodata', 'occ_it') },
      { value: 'abroad_job', label: t('biodata', 'occ_abroad_job') },
    ] as Opt[],
    religion: [
      { value: 'Islam', label: 'Islam' }, { value: 'Hindu', label: 'Hindu' }, { value: 'Other', label: 'Other' },
    ] as Opt[],
    sect: [
      { value: 'sunni', label: 'Sunni' }, { value: 'hanafi', label: 'Hanafi' }, { value: 'shafi', label: "Shafi'i" },
      { value: 'maliki', label: 'Maliki' }, { value: 'hanbali', label: 'Hanbali' }, { value: 'ahle_hadis', label: 'Ahle Hadis' },
    ] as Opt[],
    residing_country: ['Bangladesh', 'UK', 'USA', 'Canada', 'Australia', 'UAE', 'Qatar', 'Saudi Arabia'].map(v => ({ value: v, label: v })) as Opt[],
  }
}

/** One removable chip per active filter, shown at the top of the sheet. */
function buildChips(data: ProfileFilters, setData: SetData, t: TFn) {
  const locale = document.documentElement.lang === 'en' ? 'en' : 'bn'
  const o = groupOptions(t)
  const chips: { key: string; label: string; clear: () => void }[] = []
  const pick = (k: keyof typeof o) => {
    const v = (data as Record<string, string | undefined>)[k]
    if (v) chips.push({ key: k, label: o[k].find(x => x.value === v)?.label ?? v, clear: () => setData(k as keyof ProfileFilters, '' as never) })
  }
  pick('marital_status')
  if (data.age_min || data.age_max) {
    chips.push({ key: 'age', label: `${data.age_min && data.age_max ? `${bn(data.age_min, locale)}–${bn(data.age_max, locale)}` : data.age_min ? `${bn(data.age_min, locale)}+` : `≤ ${bn(data.age_max!, locale)}`} ${locale === 'bn' ? 'বছর' : 'yrs'}`,
      clear: () => setData(p => ({ ...p, age_min: '', age_max: '' })) })
  }
  if (data.height_cm_min || data.height_cm_max) {
    chips.push({ key: 'height', label: `${cmLabel(data.height_cm_min, locale) || '…'} – ${cmLabel(data.height_cm_max, locale) || '…'}`,
      clear: () => setData(p => ({ ...p, height_cm_min: '', height_cm_max: '' })) })
  }
  if (data.division || data.district) {
    chips.push({ key: 'place', label: [data.district, data.division].filter(Boolean)[0]!,
      clear: () => setData(p => ({ ...p, division: '', district: '' })) })
  }
  pick('education'); pick('occupation_category'); pick('religion'); pick('sect'); pick('residing_country')
  return chips
}

const chipCls = (on: boolean) => cn(
  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors active:scale-95',
  on ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300',
)

function ChipGroup({ value, options, onChange }: { value: string; options: Opt[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o.value} type="button" onClick={() => onChange(value === o.value ? '' : o.value)} className={chipCls(value === o.value)}>
          {value === o.value && '✓ '}{o.label}
        </button>
      ))}
    </div>
  )
}

function RangeSelects({ from, to, onFrom, onTo, options, suffix }: {
  from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void; options: Opt[]; suffix?: string
}) {
  const { t } = useTranslation()
  const cls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500'
  return (
    <div className="flex items-center gap-2">
      <select value={from} onChange={e => onFrom(e.target.value)} className={cls}>
        <option value="">{t('common', 'filter_min')}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}{suffix ?? ''}</option>)}
      </select>
      <span className="shrink-0 text-xs text-slate-400">–</span>
      <select value={to} onChange={e => onTo(e.target.value)} className={cls}>
        <option value="">{t('common', 'filter_max')}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}{suffix ?? ''}</option>)}
      </select>
    </div>
  )
}

/** Collapsible group: the header shows what is chosen, so the sheet stays short. */
function Group({ title, summary, defaultOpen, children }: { title: string; summary?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(!!defaultOpen || !!summary)
  return (
    <div className="border-t border-slate-100 py-1">
      <button type="button" onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between py-3 text-left">
        <span className="text-[15px] font-semibold text-slate-900">{title}</span>
        <span className="flex min-w-0 items-center gap-2">
          {!open && summary && <span className="max-w-[160px] truncate text-xs font-medium text-primary-700">{summary}</span>}
          <ChevronDown size={18} className={cn('shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
        </span>
      </button>
      {open && <div className="pb-4">{children}</div>}
    </div>
  )
}

function FilterFields({ data, setData }: { data: ProfileFilters; setData: SetData }) {
  const { t, locale } = useTranslation()
  const o = groupOptions(t as TFn)
  const ages: Opt[] = Array.from({ length: 63 }, (_, i) => ({ value: String(18 + i), label: bn(18 + i, locale) }))
  const heights = heightOptions(locale)
  const label = (k: keyof typeof o, v?: string) => o[k].find(x => x.value === v)?.label ?? ''
  const field = (k: keyof ProfileFilters) => (data[k] as string | undefined) ?? ''
  const set = (k: keyof ProfileFilters) => (v: string) => setData(k, v as never)

  return (
    <div>
      <p className="mb-2 text-[15px] font-semibold text-slate-900">{t('dashboard', 'filter_marital_status')}</p>
      <ChipGroup value={field('marital_status')} options={o.marital_status} onChange={set('marital_status')} />

      <p className="mb-2 mt-5 text-[15px] font-semibold text-slate-900">{t('dashboard', 'filter_age_range')}</p>
      <RangeSelects from={field('age_min')} to={field('age_max')} onFrom={set('age_min')} onTo={set('age_max')} options={ages} suffix={locale === 'bn' ? ' বছর' : ''} />

      <p className="mb-2 mt-5 text-[15px] font-semibold text-slate-900">{t('dashboard', 'height_range')}</p>
      <RangeSelects from={field('height_cm_min')} to={field('height_cm_max')} onFrom={set('height_cm_min')} onTo={set('height_cm_max')} options={heights} />

      <div className="mt-5">
        <BangladeshAddressPicker
          value={{ division: data.division ?? undefined, district: data.district ?? undefined }}
          onChange={val => setData(prev => ({ ...prev, division: val.division ?? '', district: val.district ?? '' }))}
          mode="filter"
          showUpazila={false}
        />
      </div>

      <div className="mt-4">
        <Group title={t('dashboard', 'filter_education')} summary={label('education', data.education)}>
          <ChipGroup value={field('education')} options={o.education} onChange={set('education')} />
        </Group>
        <Group title={t('dashboard', 'filter_profession')} summary={label('occupation_category', data.occupation_category)}>
          <ChipGroup value={field('occupation_category')} options={o.occupation_category} onChange={set('occupation_category')} />
        </Group>
        <Group title={t('dashboard', 'filter_religion')} summary={[label('religion', data.religion), label('sect', data.sect)].filter(Boolean).join(', ')}>
          <ChipGroup value={field('religion')} options={o.religion} onChange={set('religion')} />
          <p className="mb-2 mt-4 text-[13px] font-medium text-slate-600">{t('dashboard', 'filter_sect')}</p>
          <ChipGroup value={field('sect')} options={o.sect} onChange={set('sect')} />
        </Group>
        <Group title={t('dashboard', 'filter_country')} summary={data.residing_country}>
          <ChipGroup value={field('residing_country')} options={o.residing_country} onChange={set('residing_country')} />
        </Group>
      </div>
    </div>
  )
}

/**
 * Shared search + advanced-filter form for profile listing pages. Self-contained:
 * owns its own useForm and submits to `routeName`, so the host page only renders
 * results. The filter toggle sits on its own row below the search bar.
 */
export function ProfileFilterBar({ filters, routeName, onLoadingChange, countMode }: Props) {
  const { t, locale } = useTranslation()

  const hasFilterValues = Object.entries(filters)
    .some(([k, v]) => k !== 'sort' && k !== 'keyword' && k !== 'id' && v != null && v !== '')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(hasFilterValues)

  const openAdvancedFilters = () => setShowAdvancedFilters(true)

  const keywordRef = useRef<HTMLInputElement>(null)

  const { data, setData, get, processing } = useForm<ProfileFilters>({
    age_min: filters.age_min ?? '',
    age_max: filters.age_max ?? '',
    height_cm_min: filters.height_cm_min ?? '',
    height_cm_max: filters.height_cm_max ?? '',
    division: filters.division ?? '',
    district: filters.district ?? '',
    residing_country: filters.residing_country ?? '',
    marital_status: filters.marital_status ?? '',
    occupation_category: filters.occupation_category ?? '',
    education: filters.education ?? '',
    religion: filters.religion ?? '',
    sect: filters.sect ?? '',
    income_min: filters.income_min ?? '',
    income_max: filters.income_max ?? '',
    keyword: filters.keyword ?? '',
    id: filters.id ?? '',
    sort: filters.sort ?? 'newest',
  })

  // Advanced-filters bottom sheet: keep it mounted through the 300ms close
  // animation (so it can slide back down), and lock body scroll + honour Escape
  // while it's open.
  const [sheetMounted, setSheetMounted] = useState(showAdvancedFilters)
  const [sheetIn, setSheetIn] = useState(showAdvancedFilters)
  useEffect(() => {
    if (showAdvancedFilters) {
      setSheetMounted(true)
      const id = requestAnimationFrame(() => setSheetIn(true))
      return () => cancelAnimationFrame(id)
    }
    setSheetIn(false)
    const id = window.setTimeout(() => setSheetMounted(false), 300)
    return () => clearTimeout(id)
  }, [showAdvancedFilters])

  useEffect(() => {
    if (!sheetMounted) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowAdvancedFilters(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [sheetMounted])

  // Callable both as the form's onSubmit (search-by-id row) and from the sheet's
  // Apply button. The sheet is portalled to <body>, so its button lives outside
  // the <form> in the DOM and submits via this handler rather than native submit.
  const search = (e?: React.FormEvent) => {
    e?.preventDefault()
    get(route(routeName), {
      preserveState: true,
      preserveScroll: true,
      onStart: () => onLoadingChange?.(true),
      onSuccess: () => {
        // Success → dismiss the panel(s) so the user lands back on the results.
        // Errors skip this (onError), keeping the sheet open to show messages.
        setShowAdvancedFilters(false)
      },
      onFinish: () => onLoadingChange?.(false),
    })
  }

  const clearFilters = () => {
    router.get(route(routeName), {}, { preserveState: false })
  }

  const hasActiveFilters = Object.entries(data)
    .filter(([k]) => k !== 'sort' && k !== 'keyword' && k !== 'id')
    .some(([, v]) => v != null && v !== '')

  // Live count of matching profiles while the sheet is open (debounced).
  const [liveCount, setLiveCount] = useState<number | null>(null)
  const countKey = JSON.stringify({ ...data, sort: '', keyword: '', id: '' })
  useEffect(() => {
    if (countMode === undefined || !showAdvancedFilters) return
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams()
      Object.entries(data).forEach(([k, v]) => { if (k !== 'sort' && v != null && v !== '') qs.set(k, String(v)) })
      qs.set('list_mode', countMode)
      fetch(`${route('search.count')}?${qs}`, { headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin', signal: ctrl.signal })
        .then(r => (r.ok ? r.json() : null))
        .then(j => { if (j && typeof j.count === 'number') setLiveCount(j.count) })
        .catch(() => {})
    }, 350)
    return () => { clearTimeout(timer); ctrl.abort() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countKey, countMode, showAdvancedFilters])

  const activeChips = buildChips(data, setData, t)
  const activeCount = activeChips.length

  return (
    <form onSubmit={search}>
      {/* Category-wise search — opens the same "Search by Category" palette
          (Religious / Education / Profession / Location + top matches). */}
      <div className="mb-3">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-command-palette'))}
          aria-label={t('dashboard', 'search_by_category')}
          className="flex w-full items-center gap-2 rounded-full border border-slate-300 bg-white py-3 pl-4 pr-3 text-left text-[15px] text-slate-500 shadow-sm active:bg-slate-50"
        >
          <SearchIcon className="shrink-0 text-slate-400" size={18} />
          <span className="truncate">{t('dashboard', 'search_by_category')}</span>
        </button>
      </div>

      {/* Filter toggle (desktop) — own row below the search bar, right-aligned.
          On mobile it becomes a fixed floating action button (see below). */}
      <div className="mb-3 hidden sm:flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => (showAdvancedFilters ? setShowAdvancedFilters(false) : openAdvancedFilters())}
          className="gap-2 shrink-0"
        >
          <SlidersHorizontal size={16} />
          <span>{t('common', 'filter')}</span>
          {hasActiveFilters && <span className="h-2 w-2 rounded-full bg-primary-500" />}
        </Button>
      </div>

      {/* Filter FAB (mobile only) — icon + "Filter" label pill. Opens ONLY the
          advanced-filters panel (and closes the Search-by-ID row). Shown while the
          panel is CLOSED; once open, the panel's own close control takes over so
          the FAB can never overlap the panel's Apply button. */}
      {!showAdvancedFilters && (
        <button
          type="button"
          onClick={openAdvancedFilters}
          className="sm:hidden fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-primary-600 py-3 pl-4 pr-5 text-white shadow-lg transition-transform active:scale-95"
        >
          <SlidersHorizontal size={20} className="shrink-0" />
          <span className="text-sm font-semibold">{t('common', 'filter')}</span>
          {hasActiveFilters && (
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
          )}
        </button>
      )}

      {/* Advanced filters — bottom sheet (mobile) / centred modal (desktop). Capped
          height with a scrollable field area + sticky footer, so Apply is always
          reachable without scrolling past every field. Stays mounted through the
          300ms close animation so it can slide back down.
          Portalled to <body> so its `fixed inset-0` is relative to the true
          viewport, not the page-transition transform wrapper it's nested in. */}
      {sheetMounted && createPortal(
        <div
          className={cn(
            'fixed inset-0 z-[60] flex items-end justify-center bg-black/50 transition-opacity duration-300 motion-reduce:transition-none sm:items-center',
            sheetIn ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setShowAdvancedFilters(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t('common', 'filter')}
        >
          <div
            className={cn(
              'flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none sm:max-w-lg sm:rounded-2xl',
              sheetIn ? 'translate-y-0' : 'translate-y-full sm:translate-y-4',
            )}
            onClick={e => e.stopPropagation()}
          >
            {/* Drag-handle affordance (visual only, not draggable) */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <span className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>

            {/* Header — non-scrolling */}
            <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:pt-4">
              <h2 className="text-base font-semibold text-slate-900">{t('common', 'filter')}</h2>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600">
                    <X size={12} />{t('dashboard', 'clear_filters')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters(false)}
                  aria-label={t('common', 'close')}
                  className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Active filters — one tap to remove each */}
            {activeChips.length > 0 && (
              <div className="flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
                {activeChips.map(c => (
                  <button key={c.key} type="button" onClick={() => c.clear()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 ring-1 ring-primary-200">
                    {c.label}<X size={12} />
                  </button>
                ))}
              </div>
            )}

            {/* Fields — scrollable middle section */}
            <div className="flex-1 overflow-y-auto px-5 pb-2">
              <FilterFields data={data} setData={setData} />
            </div>

            {/* Sticky footer — Apply stays visible; safe-bottom clears the iOS
                home indicator / bottom nav. */}
            <div className="border-t border-slate-100 px-5 py-3 shadow-[0_-2px_8px_-4px_rgba(0,0,0,0.1)] safe-bottom">
              <Button type="button" onClick={() => search()} isLoading={processing} className="w-full">{liveCount !== null
                  ? t('dashboard', 'filter_show_n').replace(':n', locale === 'bn' ? String(liveCount).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]!) : String(liveCount))
                  : t('dashboard', 'filter_show_results')}</Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </form>
  )
}
