/// <reference path="../../types/ziggy.d.ts" />
import { router, useForm } from '@inertiajs/react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { ArrowLeft, ChevronRight, Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { loadDivisions, loadDistricts, type Division, type District } from '@/lib/address-data'

export interface ProfileFilters {
  age_min?: string; age_max?: string
  height_cm_min?: string; height_cm_max?: string
  division?: string; district?: string; residing_country?: string
  marital_status?: string; occupation_category?: string; education?: string
  religion?: string; sect?: string
  income_min?: string; income_max?: string
  platform_mode?: string; complexion?: string; family_type?: string; family_financial_status?: string
  hide_contacted?: string; with_photo?: string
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
  /** Show the General / Islamic category chips (default list for non-Islamic members). */
  showModeFilter?: boolean
  /** Which list the sheet filters: 'islamic' | 'general' | null (= both). Shown as a badge in the header. */
  viewMode?: string | null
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
    platform_mode: [
      { value: 'general', label: t('common', 'general_profiles') },
      { value: 'islamic', label: t('common', 'islamic_profiles') },
    ] as Opt[],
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
    complexion: ['very_fair', 'fair', 'wheatish', 'medium', 'dark'].map(v => ({ value: v, label: t('biodata', v) })) as Opt[],
    family_type: [
      { value: 'joint', label: t('biodata', 'family_joint') },
      { value: 'nuclear', label: t('biodata', 'family_nuclear') },
      { value: 'flexible', label: t('biodata', 'family_flexible') },
    ] as Opt[],
    family_financial_status: ['upper', 'upper_middle', 'middle', 'lower_middle', 'lower'].map(v => ({ value: v, label: t('biodata', `finance_${v}`) })) as Opt[],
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

const csv = (v?: string) => (v ?? '').split(',').map(x => x.trim()).filter(Boolean)

/** One removable chip per active filter, shown at the top of the sheet. */
function buildChips(data: ProfileFilters, setData: SetData, t: TFn, places: Record<string, string> = {}) {
  const locale = document.documentElement.lang === 'en' ? 'en' : 'bn'
  const o = groupOptions(t)
  const chips: { key: string; label: string; clear: () => void }[] = []
  const pick = (k: keyof typeof o) => {
    const v = (data as Record<string, string | undefined>)[k]
    if (v) chips.push({ key: k, label: csv(v).map(x => o[k].find(y => y.value === x)?.label ?? x).join(', '), clear: () => setData(k as keyof ProfileFilters, '' as never) })
  }
  pick('platform_mode'); pick('marital_status')
  if (data.age_min || data.age_max) {
    chips.push({ key: 'age', label: `${data.age_min && data.age_max ? `${bn(data.age_min, locale)}–${bn(data.age_max, locale)}` : data.age_min ? `${bn(data.age_min, locale)}+` : `≤ ${bn(data.age_max!, locale)}`} ${locale === 'bn' ? 'বছর' : 'yrs'}`,
      clear: () => setData(p => ({ ...p, age_min: '', age_max: '' })) })
  }
  if (data.height_cm_min || data.height_cm_max) {
    chips.push({ key: 'height', label: `${cmLabel(data.height_cm_min, locale) || '…'} – ${cmLabel(data.height_cm_max, locale) || '…'}`,
      clear: () => setData(p => ({ ...p, height_cm_min: '', height_cm_max: '' })) })
  }
  if (data.division) chips.push({ key: 'division', label: csv(data.division).map(x => places[x] ?? x).join(', '), clear: () => setData(p => ({ ...p, division: '', district: '' })) })
  if (data.district) chips.push({ key: 'district', label: csv(data.district).map(x => places[x] ?? x).join(', '), clear: () => setData(p => ({ ...p, district: '' })) })
  pick('education'); pick('occupation_category'); pick('complexion'); pick('family_type'); pick('family_financial_status'); pick('religion'); pick('sect'); pick('residing_country')
  if (data.with_photo) chips.push({ key: 'photo', label: t('dashboard', 'filter_with_photo'), clear: () => setData('with_photo', '') })
  if (data.hide_contacted) chips.push({ key: 'hc', label: t('dashboard', 'filter_hide_contacted_short'), clear: () => setData('hide_contacted', '') })
  return chips
}

const chipCls = (on: boolean) => cn(
  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors active:scale-95',
  on ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300',
)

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


function SwitchRow({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 border-b border-slate-100 py-3.5 text-left">
      <span className="text-[15px] font-medium text-slate-800">{label}</span>
      <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-primary-600' : 'bg-slate-300')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  )
}


/** A "Label : value ›" row; tapping it opens the picker for that filter. */
function ValueRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 border-b border-slate-100 py-3.5 text-left">
      <span className="min-w-0 text-[15px] text-slate-700">
        {label} <span className="text-slate-400">:</span>{' '}
        <span className={cn('font-semibold', value ? 'text-primary-700' : 'text-slate-900')}>{value || t('common', 'any')}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-slate-300" />
    </button>
  )
}

/** Full-screen list picker: every tick applies at once, so closing it never loses a choice. Values are comma-separated. */
function ListPicker({ title, options, value, multi = true, onChange, onClose }: {
  title: string; options: Opt[]; value: string; multi?: boolean; onChange: (v: string) => void; onClose: () => void
}) {
  const { t } = useTranslation()
  // Choices are kept here while the list is open and handed back once, when it closes
  // (back arrow, Done, or a single-choice pick) — the filter list underneath stays still meanwhile.
  const [sel, setSel] = useState<string[]>(csv(value))
  const [q, setQ] = useState('')
  const finish = (next: string[] = sel) => { onChange(next.join(',')); onClose() }
  const shown = options.filter(o => !q.trim() || o.label.toLowerCase().includes(q.trim().toLowerCase()) || o.value.toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = (v: string) => {
    const next = multi ? (sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v]) : (sel.includes(v) ? [] : [v])
    if (multi) setSel(next)
    else finish(next)
  }
  // Rendered inside the filter sheet in place of the filter list (not as a second overlay), so the
  // list underneath is not on screen — or re-rendered — while a choice is being made.
  const topRef = useRef<HTMLDivElement>(null)
  useEffect(() => { topRef.current?.scrollIntoView({ block: 'start' }) }, [])
  return (
    <div ref={topRef} className="-mx-5 flex min-h-[60vh] flex-col bg-white" aria-label={title}>
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-white px-3 pb-2 pt-1">
        <button type="button" onClick={() => finish()} aria-label={t('common', 'back')} className="rounded-full p-2 text-slate-600 hover:bg-slate-100"><ArrowLeft size={20} /></button>
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold text-slate-900">{title}</h3>
        {sel.length > 0 && (
          <button type="button" onClick={() => setSel([])} className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {t('dashboard', 'filter_unselect_all')}
          </button>
        )}
      </div>
      {options.length > 8 && (
        <div className="px-5 pb-2">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('common', 'search')}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500" />
        </div>
      )}
      <div className="flex-1 px-5">
        {shown.map(o => {
          const on = sel.includes(o.value)
          return (
            <button key={o.value} type="button" onClick={() => toggle(o.value)} className="flex w-full items-center justify-between border-b border-slate-100 py-3.5 text-left">
              <span className={cn('text-[15px]', on ? 'font-semibold text-primary-700' : 'text-slate-800')}>{o.label}</span>
              <span className={cn('flex h-5 w-5 items-center justify-center border-2 text-[11px] text-white', multi ? 'rounded-md' : 'rounded-full', on ? 'border-primary-600 bg-primary-600' : 'border-slate-300')}>{on && '✓'}</span>
            </button>
          )
        })}
        {shown.length === 0 && <p className="py-8 text-center text-sm text-slate-400">—</p>}
      </div>
      <div className="sticky bottom-0 border-t border-slate-100 bg-white px-5 py-3">
        <Button type="button" className="w-full" onClick={() => finish()}>{t('dashboard', 'filter_done')}{sel.length > 0 ? ` (${sel.length})` : ''}</Button>
      </div>
    </div>
  )
}

function FilterFields({ data, setData, showMode, onPicking }: { data: ProfileFilters; setData: SetData; showMode: boolean; onPicking: (v: boolean) => void }) {
  const { t, locale } = useTranslation()
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => { onPicking(open !== null); return () => onPicking(false) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const [divs, setDivs] = useState<Division[]>([])
  const [dists, setDists] = useState<District[]>([])
  useEffect(() => { loadDivisions().then(setDivs).catch(() => {}); loadDistricts().then(setDists).catch(() => {}) }, [])
  const o = groupOptions(t as TFn)
  const ages: Opt[] = Array.from({ length: 63 }, (_, i) => ({ value: String(18 + i), label: bn(18 + i, locale) }))
  const heights = heightOptions(locale)
  const nm = (x: { name: string; bn_name: string }) => (locale === 'bn' ? x.bn_name : x.name)
  const divOpts: Opt[] = divs.map(d => ({ value: d.name, label: nm(d) }))
  const selDivIds = divs.filter(d => csv(data.division).includes(d.name)).map(d => d.id)
  const distOpts: Opt[] = dists
    .filter(d => selDivIds.length === 0 || selDivIds.includes(d.division_id))
    .map(d => ({ value: d.name, label: nm(d) }))
    .sort((a, b) => a.label.localeCompare(b.label, locale))
  const field = (k: keyof ProfileFilters) => (data[k] as string | undefined) ?? ''
  const labels = (opts: Opt[], v?: string) => csv(v).map(x => opts.find(y => y.value === x)?.label ?? x).join(', ')
  const set = (k: keyof ProfileFilters) => (v: string) => setData(k, v as never)

  // Every picker-backed row: key, title, options, single/multi.
  const pickers: Record<string, { title: string; opts: Opt[]; multi?: boolean; field: keyof ProfileFilters }> = {
    platform_mode: { title: t('dashboard', 'filter_category'), opts: o.platform_mode, multi: false, field: 'platform_mode' },
    marital_status: { title: t('dashboard', 'filter_marital_status'), opts: o.marital_status, field: 'marital_status' },
    complexion: { title: t('dashboard', 'filter_complexion'), opts: o.complexion, field: 'complexion' },
    division: { title: t('biodata', 'division'), opts: divOpts, field: 'division' },
    district: { title: t('biodata', 'district'), opts: distOpts, field: 'district' },
    education: { title: t('dashboard', 'filter_education'), opts: o.education, field: 'education' },
    occupation_category: { title: t('dashboard', 'filter_profession'), opts: o.occupation_category, field: 'occupation_category' },
    family_type: { title: t('dashboard', 'filter_family_type'), opts: o.family_type, field: 'family_type' },
    family_financial_status: { title: t('dashboard', 'filter_financial'), opts: o.family_financial_status, field: 'family_financial_status' },
    religion: { title: t('dashboard', 'filter_religion'), opts: o.religion, multi: false, field: 'religion' },
    sect: { title: t('dashboard', 'filter_sect'), opts: o.sect, multi: false, field: 'sect' },
    residing_country: { title: t('dashboard', 'filter_country'), opts: o.residing_country, field: 'residing_country' },
  }
  const row = (key: string) => {
    const c = pickers[key]!
    return <ValueRow key={key} label={c.title} value={labels(c.opts, field(c.field))} onClick={() => setOpen(key)} />
  }
  const cur = open ? pickers[open] : null
  const onPick = (v: string) => {
    if (!cur || !open) return
    if (open === 'division') {
      // keep only districts that still belong to a chosen division
      const ids = divs.filter(d => csv(v).includes(d.name)).map(d => d.id)
      const keep = ids.length ? csv(data.district).filter(n => { const d = dists.find(x => x.name === n); return d && ids.includes(d.division_id) }) : csv(data.district)
      setData(p => ({ ...p, division: v, district: keep.join(',') }))
    } else set(cur.field)(v)
  }

  if (cur) {
    return <ListPicker key={open!} title={cur.title} options={cur.opts} value={field(cur.field)} multi={cur.multi !== false} onChange={onPick} onClose={() => setOpen(null)} />
  }

  return (
    <div>
      {showMode && row('platform_mode')}
      {row('marital_status')}

      <div className="border-b border-slate-100 py-3.5">
        <p className="mb-2 text-[15px] text-slate-700">{t('dashboard', 'filter_age_range')}</p>
        <RangeSelects from={field('age_min')} to={field('age_max')} onFrom={set('age_min')} onTo={set('age_max')} options={ages} suffix={locale === 'bn' ? ' বছর' : ''} />
      </div>
      <div className="border-b border-slate-100 py-3.5">
        <p className="mb-2 text-[15px] text-slate-700">{t('dashboard', 'height_range')}</p>
        <RangeSelects from={field('height_cm_min')} to={field('height_cm_max')} onFrom={set('height_cm_min')} onTo={set('height_cm_max')} options={heights} />
      </div>

      {row('division')}
      {row('district')}
      {row('complexion')}
      {row('education')}
      {row('occupation_category')}
      <SwitchRow label={t('dashboard', 'filter_hide_contacted')} on={!!data.hide_contacted} onChange={v => setData('hide_contacted', v ? '1' : '')} />

      {/* More — secondary filters, all listed so members see what exists */}
      <div className="mt-5 flex justify-end"><span className="text-sm font-bold text-love-600">{t('dashboard', 'filter_more')}</span></div>
      {row('family_type')}
      {row('family_financial_status')}
      {row('religion')}
      {row('sect')}
      {row('residing_country')}
      <SwitchRow label={t('dashboard', 'filter_with_photo')} on={!!data.with_photo} onChange={v => setData('with_photo', v ? '1' : '')} />

    </div>
  )
}

/**
 * Shared search + advanced-filter form for profile listing pages. Self-contained:
 * owns its own useForm and submits to `routeName`, so the host page only renders
 * results. The filter toggle sits on its own row below the search bar.
 */
export function ProfileFilterBar({ filters, routeName, onLoadingChange, countMode, showModeFilter, viewMode }: Props) {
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
    platform_mode: filters.platform_mode ?? '',
    complexion: filters.complexion ?? '',
    family_type: filters.family_type ?? '',
    family_financial_status: filters.family_financial_status ?? '',
    hide_contacted: filters.hide_contacted ?? '',
    with_photo: filters.with_photo ?? '',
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

  const [places, setPlaces] = useState<Record<string, string>>({})
  useEffect(() => {
    Promise.all([loadDivisions(), loadDistricts()]).then(([dv, ds]) => {
      const m: Record<string, string> = {}
      ;[...dv, ...ds].forEach(x => { m[x.name] = locale === 'bn' ? x.bn_name : x.name })
      setPlaces(m)
    }).catch(() => {})
  }, [locale])
  const [picking, setPicking] = useState(false)
  const activeChips = buildChips(data, setData, t, places)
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
            'fixed inset-0 z-[60] flex items-stretch justify-center bg-black/50 transition-opacity duration-300 motion-reduce:transition-none sm:items-center',
            sheetIn ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setShowAdvancedFilters(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t('common', 'filter')}
        >
          <div
            className={cn(
              'flex h-[100dvh] w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none sm:h-auto sm:max-h-[85vh] sm:max-w-lg sm:rounded-2xl',
              sheetIn ? 'translate-y-0' : 'translate-y-full sm:translate-y-4',
            )}
            onClick={e => e.stopPropagation()}
          >
            {/* Drag-handle affordance (visual only, not draggable) */}

            {/* Header — non-scrolling */}
            <div className="flex items-center justify-between px-5 pt-2 pb-3 sm:pt-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">{t('common', 'filter')}</h2>
                {viewMode !== undefined && (() => {
                  const m = viewMode === 'islamic' || viewMode === 'general' ? viewMode : (data.platform_mode === 'islamic' || data.platform_mode === 'general' ? data.platform_mode : '')
                  const label = m === 'islamic' ? t('common', 'islamic_profiles') : m === 'general' ? t('common', 'general_profiles') : t('dashboard', 'filter_mode_all')
                  return (
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', m === 'islamic' ? 'bg-emerald-50 text-emerald-700' : m === 'general' ? 'bg-primary-50 text-primary-700' : 'bg-slate-100 text-slate-600')}>
                      {label}
                    </span>
                  )
                })()}
              </div>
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
              <FilterFields data={data} setData={setData} showMode={!!showModeFilter} onPicking={setPicking} />
            </div>

            {/* Sticky footer — Apply stays visible; safe-bottom clears the iOS
                home indicator / bottom nav. */}
            <div hidden={picking} className="border-t border-slate-100 px-5 py-3 shadow-[0_-2px_8px_-4px_rgba(0,0,0,0.1)] safe-bottom">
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
