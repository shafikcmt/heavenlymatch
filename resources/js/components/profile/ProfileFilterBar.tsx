/// <reference path="../../types/ziggy.d.ts" />
import { router, useForm } from '@inertiajs/react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { ChevronDown, Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react'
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
function buildChips(data: ProfileFilters, setData: SetData, t: TFn) {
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
  if (data.division) chips.push({ key: 'division', label: csv(data.division).join(', '), clear: () => setData(p => ({ ...p, division: '', district: '' })) })
  if (data.district) chips.push({ key: 'district', label: csv(data.district).join(', '), clear: () => setData(p => ({ ...p, district: '' })) })
  pick('education'); pick('occupation_category'); pick('complexion'); pick('family_type'); pick('family_financial_status'); pick('religion'); pick('sect'); pick('residing_country')
  if (data.with_photo) chips.push({ key: 'photo', label: t('dashboard', 'filter_with_photo'), clear: () => setData('with_photo', '') })
  if (data.hide_contacted) chips.push({ key: 'hc', label: t('dashboard', 'filter_hide_contacted_short'), clear: () => setData('hide_contacted', '') })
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

/** Multi-select chips: the value is a comma-separated list. */
function MultiChips({ value, options, onChange }: { value: string; options: Opt[]; onChange: (v: string) => void }) {
  const sel = csv(value)
  const toggle = (v: string) => onChange((sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v]).join(','))
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o.value} type="button" onClick={() => toggle(o.value)} className={chipCls(sel.includes(o.value))}>
          {sel.includes(o.value) && '✓ '}{o.label}
        </button>
      ))}
    </div>
  )
}

function SwitchRow({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3 border-t border-slate-100 py-3.5 text-left">
      <span className="text-[15px] font-medium text-slate-800">{label}</span>
      <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-primary-600' : 'bg-slate-300')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  )
}

/** Several divisions, then several districts of those divisions (stored as English names, comma-separated). */
function MultiPlace({ data, setData }: { data: ProfileFilters; setData: SetData }) {
  const { t, locale } = useTranslation()
  const [divs, setDivs] = useState<Division[]>([])
  const [dists, setDists] = useState<District[]>([])
  const [q, setQ] = useState('')
  useEffect(() => { loadDivisions().then(setDivs).catch(() => {}); loadDistricts().then(setDists).catch(() => {}) }, [])
  const selDivs = csv(data.division)
  const selDists = csv(data.district)
  const nm = (x: { name: string; bn_name: string }) => (locale === 'bn' ? x.bn_name : x.name)
  const divIds = divs.filter(d => selDivs.includes(d.name)).map(d => d.id)
  const visible = dists
    .filter(d => divIds.length === 0 || divIds.includes(d.division_id))
    .filter(d => !q.trim() || nm(d).toLowerCase().includes(q.trim().toLowerCase()) || d.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => nm(a).localeCompare(nm(b), locale))
  const toggleDiv = (name: string) => {
    const next = selDivs.includes(name) ? selDivs.filter(x => x !== name) : [...selDivs, name]
    const nextIds = divs.filter(d => next.includes(d.name)).map(d => d.id)
    // keep only districts that still belong to a chosen division
    const keep = nextIds.length ? selDists.filter(n => { const d = dists.find(x => x.name === n); return d && nextIds.includes(d.division_id) }) : selDists
    setData(p => ({ ...p, division: next.join(','), district: keep.join(',') }))
  }
  const toggleDist = (name: string) => setData('district', (selDists.includes(name) ? selDists.filter(x => x !== name) : [...selDists, name]).join(','))
  return (
    <div>
      <p className="mb-2 text-[15px] font-semibold text-slate-900">{t('biodata', 'division')}</p>
      <div className="flex flex-wrap gap-2">
        {divs.map(d => (
          <button key={d.id} type="button" onClick={() => toggleDiv(d.name)} className={chipCls(selDivs.includes(d.name))}>
            {selDivs.includes(d.name) && '✓ '}{nm(d)}
          </button>
        ))}
      </div>
      <p className="mb-2 mt-5 text-[15px] font-semibold text-slate-900">{t('biodata', 'district')}</p>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('common', 'search')}
        className="mb-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500" />
      <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-2">
        {visible.map(d => (
          <button key={d.id} type="button" onClick={() => toggleDist(d.name)} className={chipCls(selDists.includes(d.name))}>
            {selDists.includes(d.name) && '✓ '}{nm(d)}
          </button>
        ))}
        {visible.length === 0 && <span className="p-2 text-xs text-slate-400">—</span>}
      </div>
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

function FilterFields({ data, setData, showMode }: { data: ProfileFilters; setData: SetData; showMode: boolean }) {
  const { t, locale } = useTranslation()
  const [more, setMore] = useState(false)
  const o = groupOptions(t as TFn)
  const ages: Opt[] = Array.from({ length: 63 }, (_, i) => ({ value: String(18 + i), label: bn(18 + i, locale) }))
  const heights = heightOptions(locale)
  const label = (k: keyof typeof o, v?: string) => csv(v).map(x => o[k].find(y => y.value === x)?.label ?? x).join(', ')
  const field = (k: keyof ProfileFilters) => (data[k] as string | undefined) ?? ''
  const set = (k: keyof ProfileFilters) => (v: string) => setData(k, v as never)
  const H = ({ children }: { children: React.ReactNode }) => <p className="mb-2 mt-5 text-[15px] font-semibold text-slate-900 first:mt-0">{children}</p>

  return (
    <div>
      {showMode && (<>
        <H>{t('dashboard', 'filter_category')}</H>
        <ChipGroup value={field('platform_mode')} options={o.platform_mode} onChange={set('platform_mode')} />
      </>)}

      <H>{t('dashboard', 'filter_marital_status')}</H>
      <MultiChips value={field('marital_status')} options={o.marital_status} onChange={set('marital_status')} />

      <H>{t('dashboard', 'filter_age_range')}</H>
      <RangeSelects from={field('age_min')} to={field('age_max')} onFrom={set('age_min')} onTo={set('age_max')} options={ages} suffix={locale === 'bn' ? ' বছর' : ''} />

      <H>{t('dashboard', 'height_range')}</H>
      <RangeSelects from={field('height_cm_min')} to={field('height_cm_max')} onFrom={set('height_cm_min')} onTo={set('height_cm_max')} options={heights} />

      <H>{t('dashboard', 'filter_complexion')}</H>
      <MultiChips value={field('complexion')} options={o.complexion} onChange={set('complexion')} />

      <div className="mt-5"><MultiPlace data={data} setData={setData} /></div>

      <div className="mt-4">
        <Group title={t('dashboard', 'filter_education')} summary={label('education', data.education)}>
          <MultiChips value={field('education')} options={o.education} onChange={set('education')} />
        </Group>
        <Group title={t('dashboard', 'filter_profession')} summary={label('occupation_category', data.occupation_category)}>
          <MultiChips value={field('occupation_category')} options={o.occupation_category} onChange={set('occupation_category')} />
        </Group>
        <SwitchRow label={t('dashboard', 'filter_hide_contacted')} on={!!data.hide_contacted} onChange={v => setData('hide_contacted', v ? '1' : '')} />
      </div>

      {/* More — secondary filters, kept out of the way */}
      <button type="button" onClick={() => setMore(m => !m)}
        className="mt-3 flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-left text-[15px] font-semibold text-primary-700">
        <span>{t('dashboard', 'filter_more')}</span>
        <ChevronDown size={18} className={cn('transition-transform', more && 'rotate-180')} />
      </button>
      {more && (
        <div className="mt-2">
          <Group title={t('dashboard', 'filter_family_type')} summary={label('family_type', data.family_type)}>
            <MultiChips value={field('family_type')} options={o.family_type} onChange={set('family_type')} />
          </Group>
          <Group title={t('dashboard', 'filter_financial')} summary={label('family_financial_status', data.family_financial_status)}>
            <MultiChips value={field('family_financial_status')} options={o.family_financial_status} onChange={set('family_financial_status')} />
          </Group>
          <Group title={t('dashboard', 'filter_religion')} summary={[label('religion', data.religion), label('sect', data.sect)].filter(Boolean).join(', ')}>
            <ChipGroup value={field('religion')} options={o.religion} onChange={set('religion')} />
            <p className="mb-2 mt-4 text-[13px] font-medium text-slate-600">{t('dashboard', 'filter_sect')}</p>
            <ChipGroup value={field('sect')} options={o.sect} onChange={set('sect')} />
          </Group>
          <Group title={t('dashboard', 'filter_country')} summary={label('residing_country', data.residing_country)}>
            <MultiChips value={field('residing_country')} options={o.residing_country} onChange={set('residing_country')} />
          </Group>
          <SwitchRow label={t('dashboard', 'filter_with_photo')} on={!!data.with_photo} onChange={v => setData('with_photo', v ? '1' : '')} />
        </div>
      )}
    </div>
  )
}

/**
 * Shared search + advanced-filter form for profile listing pages. Self-contained:
 * owns its own useForm and submits to `routeName`, so the host page only renders
 * results. The filter toggle sits on its own row below the search bar.
 */
export function ProfileFilterBar({ filters, routeName, onLoadingChange, countMode, showModeFilter }: Props) {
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
              <FilterFields data={data} setData={setData} showMode={!!showModeFilter} />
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
