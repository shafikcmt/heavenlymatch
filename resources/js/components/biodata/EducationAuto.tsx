import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, GraduationCap } from 'lucide-react'
import SheetSelect from '@/components/ui/SheetSelect'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/utils'
import {
  levelCfg, yearOptions, pointError, inferYear, OTHER, type Opt,
} from '@/lib/eduOptions'

export interface EduRec {
  level?: string; edu_type?: string; subject?: string; institute?: string; board_university?: string
  passing_year?: string; result_type?: string; result_value?: string; result_point?: string; is_current?: boolean; note?: string
}

interface Props {
  records: EduRec[]
  levelLabel: (level: string) => string
  locale: string
  onChange: (idx: number, rec: EduRec) => void
  /** Replace the whole list (used by the year auto-fill). */
  onChangeAll: (recs: EduRec[]) => void
  /** Show validation messages (set after a failed Continue). */
  showErrors?: boolean
  /** level → alternative level (e.g. hsc ⇄ diploma); shows a small switch on that card. */
  swapLevels?: Record<string, string>
  onSwap?: (idx: number, to: string) => void
}

const isDegreeLike = (l: string) => ['bachelor', 'masters', 'phd', 'diploma', 'fazil', 'kamil'].includes(l)
const bnDigits = (s: string | number) => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]!)

/**
 * Education timeline — one card per level (highest → lowest), generated from the
 * chosen highest qualification. Every answer is a dropdown (no keyboard); a text
 * box appears only when the user picks "Other".
 */
export default function EducationAuto({ records, levelLabel, locale, onChange, onChangeAll, showErrors, swapLevels, onSwap }: Props) {
  // Years the user typed/picked (or loaded from the saved biodata) are never overwritten.
  const manual = useRef<Set<string>>(new Set(records.filter(r => r.passing_year).map(r => r.level ?? '')))
  const [autoLevels, setAutoLevels] = useState<Set<string>>(new Set())
  // Records whose point field was left (blur) — their range error is shown immediately.
  const [touchedPts, setTouchedPts] = useState<Set<number>>(new Set())

  const changeYear = (idx: number, year: string) => {
    const anchor = records[idx]
    if (!anchor?.level) return
    manual.current.add(anchor.level)
    const auto = new Set(autoLevels); auto.delete(anchor.level)
    const next = records.map((r, i) => {
      if (i === idx) return { ...r, passing_year: year }
      if (!r.level || manual.current.has(r.level) || !year) return r
      const y = inferYear(r.level, anchor.level!, parseInt(year, 10))
      if (y == null) return r
      auto.add(r.level)
      return { ...r, passing_year: String(y) }
    })
    setAutoLevels(auto)
    onChangeAll(next)
  }

  const bn = locale === 'bn'
  const L = (o: Opt) => (bn ? o[1] : o[0])
  const txt = (en: string, b: string) => (bn ? b : en)
  const pick = txt('Select', 'নির্বাচন করুন')

  /** Option list that also keeps a legacy/custom stored value selectable. */
  const withCurrent = (opts: readonly Opt[], value: string): Opt[] =>
    value && value !== OTHER[0] && !opts.some(o => o[0] === value) ? [...opts, [value, value] as Opt] : [...opts]

  const toOpts = (opts: readonly Opt[]) => opts.map(o => ({ value: o[0], label: L(o) }))
  const sp = { placeholder: pick, searchPlaceholder: txt('Search', 'খুঁজুন'), addLabel: txt('Not in the list? Use my own', 'তালিকায় নেই? নিজের লেখাটি ব্যবহার করুন'), clearLabel: txt('Clear', 'মুছুন') }

  return (
    <div className="space-y-4">
      {records.map((rec, idx) => {
        const level = rec.level ?? ''
        const cfg = levelCfg(level)
        const isHighest = idx === 0
        const done = !!rec.passing_year && (rec.is_current || !!rec.result_value)
        const set = (patch: Partial<EduRec>) => onChange(idx, { ...rec, ...patch })

        // Lists that end with "Other" become searchable + "type your own" (no separate box).
        const noOther = (l?: readonly Opt[]) => (l ?? []).filter(o => o[0] !== OTHER[0])
        const groupFree = !!cfg.groups?.some(o => o[0] === OTHER[0])
        const groupOpts = withCurrent(noOther(cfg.groups), rec.subject ?? '')
        const board = rec.board_university ?? ''
        const boardFree = !!cfg.boards?.some(o => o[0] === OTHER[0])
        const boardOpts = withCurrent(noOther(cfg.boards), board)

        const resultOpts = withCurrent(cfg.results.map(r => r.v), rec.result_value ?? '')
        const years = yearOptions(!!rec.is_current)

        return (
          <motion.div
            key={level || idx}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: Math.min(idx, 5) * 0.07, ease: 'easeOut' }}
            className={cn(
              'overflow-hidden rounded-2xl border bg-white shadow-sm transition-colors',
              done ? 'border-primary-300' : 'border-slate-200',
            )}
          >
            <div className={cn('flex items-center gap-3 px-4 py-3', done ? 'bg-primary-50' : 'bg-slate-50')}>
              <span className={cn('flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold',
                done ? 'bg-primary-600 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200')}>
                {done ? <CheckCircle2 size={18} /> : <GraduationCap size={16} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-slate-900">{levelLabel(level)}</p>
                {swapLevels?.[level] && onSwap && !(isHighest && level === 'diploma') && (
                  <div className="mt-1.5 inline-flex rounded-full bg-white p-0.5 ring-1 ring-slate-200" role="group">
                    {[level, swapLevels[level]!].sort((a, b) => (a === 'diploma' ? 1 : 0) - (b === 'diploma' ? 1 : 0)).map(lv => (
                      <button key={lv} type="button" onClick={() => lv !== level && onSwap(idx, lv)}
                        className={cn('rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                          lv === level ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100')}>
                        {levelLabel(lv)}
                      </button>
                    ))}
                  </div>
                )}
                {isHighest && <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-600">{txt('Highest qualification', 'সর্বোচ্চ শিক্ষাগত যোগ্যতা')}</p>}
              </div>
            </div>

            <div className="space-y-3 p-4">
              {cfg.groups && (
                <SheetSelect {...sp} searchAt={8} allowFreeText={groupFree}
                  searchPlaceholder={groupFree ? txt('Search or type your own', 'খুঁজুন বা নিজে লিখুন') : sp.searchPlaceholder}
                  label={L(cfg.groupLabel ?? ['Subject', 'বিষয়'])} value={rec.subject ?? ''}
                  onChange={v => set({ subject: v })} options={toOpts(groupOpts)} />
              )}

              {cfg.boards && (
                <SheetSelect {...sp} searchAt={8} allowFreeText={boardFree}
                  searchPlaceholder={boardFree ? txt('Search or type your own', 'খুঁজুন বা নিজে লিখুন') : sp.searchPlaceholder}
                  label={L(cfg.boardLabel)} value={board}
                  onChange={v => set({ board_university: v })} options={toOpts(boardOpts)} />
              )}

              <div className={cn('grid gap-3', rec.is_current ? 'grid-cols-1' : 'grid-cols-[8.5rem_1fr]')}>
                <SheetSelect {...sp} searchAt={999} label={rec.is_current ? txt('Expected year', 'শেষ হওয়ার বছর (প্রত্যাশিত)') : txt('Passing year', 'পাসের সন')}
                  value={rec.passing_year ?? ''} onChange={v => changeYear(idx, v)}
                  options={years.map(y => ({ value: String(y), label: bn ? bnDigits(y) : String(y) }))}
                  helperText={autoLevels.has(level) ? txt('Auto-filled — tap to change', 'নিজে থেকে ভরা — বদলাতে ট্যাপ করুন') : undefined} />
                {!rec.is_current && (
                  <SheetSelect {...sp} searchAt={999} label={txt('Result', 'ফলাফল')} value={rec.result_value ?? ''}
                    onChange={v => {
                      const m = cfg.results.find(r => r.v[0] === v)
                      const [lo, hi] = m?.range ?? [0, 0]
                      const cur = parseFloat(rec.result_point ?? '')
                      const point = m?.range
                        ? (lo === hi ? lo.toFixed(2) : (Number.isNaN(cur) || cur < lo || cur > hi ? '' : rec.result_point ?? ''))
                        : ''
                      set({ result_value: v, result_type: m?.type ?? rec.result_type ?? '', result_point: point })
                    }} options={toOpts(resultOpts)} />
                )}
              </div>

              {!rec.is_current && (rec.result_type === 'GPA' || rec.result_type === 'CGPA' || (!rec.result_type && cfg.results.some(x => x.type === 'GPA' || x.type === 'CGPA'))) && (() => {
                const isC = rec.result_type === 'CGPA' || (!rec.result_type && cfg.results.some(x => x.type === 'CGPA'))
                const range = cfg.results.find(x => x.v[0] === rec.result_value)?.range
                // Show the range error as soon as a value is typed (not only after Continue).
                const err = showErrors || touchedPts.has(idx) || (rec.result_point ?? '').length >= 3 ? pointError(rec, locale) : null
                const nearest = err && range && rec.result_point ? (parseFloat(rec.result_point) < range[0] ? range[0] : range[1]) : null
                return (
                  <div data-edu-error={err ? '1' : undefined} className="relative">
                  <Input
                    required
                    onBlur={() => setTouchedPts(prev => new Set(prev).add(idx))}
                    className={cn('pr-14', err && '!border-2 !border-red-500 !bg-red-50 focus:!ring-red-300')}
                    label={isC ? txt('CGPA point', 'সিজিপিএ পয়েন্ট') : txt('GPA point', 'জিপিএ পয়েন্ট')}
                    inputMode="decimal"
                    placeholder={range ? `${range[0].toFixed(2)} – ${range[1].toFixed(2)}` : (isC ? txt('e.g. 3.85', 'যেমন ৩.৮৫') : txt('e.g. 4.85', 'যেমন ৪.৮৫'))}
                    value={rec.result_point ?? ''}
                    helperText={err ? undefined : `${txt('Maximum', 'সর্বোচ্চ')} ${isC ? '4.00' : '5.00'}`}
                    onChange={e => {
                      const max = isC ? 4 : 5
                      let v = e.target.value.replace(/[^0-9.]/g, '').replace(/^(\d*\.\d{0,2}).*$/, '$1')
                      if (v.split('.').length > 2) v = v.slice(0, v.lastIndexOf('.'))
                      // Only refuse impossible values (above the scale); everything else is typed freely.
                      if (parseFloat(v) > max) return
                      set({ result_point: v })
                    }} />
                  {(rec.result_point ?? '').length > 0 && (
                    <button type="button" aria-label={txt('Done', 'ঠিক আছে')}
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
                      className="absolute right-2 top-[1.625rem] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-primary-600 text-white shadow active:scale-90">
                      <CheckCircle2 size={20} />
                    </button>
                  )}
                  {err && (
                    <motion.div role="alert" data-field-error="1"
                      initial={{ x: 0, opacity: 0 }} animate={{ x: [0, -8, 8, -6, 6, 0], opacity: 1 }} transition={{ duration: 0.45 }}
                      className="mt-2 flex items-start gap-2.5 rounded-xl border-2 border-red-500 bg-red-50 px-3.5 py-3 text-red-700 shadow-sm">
                      <AlertTriangle size={22} className="mt-0.5 shrink-0 text-red-600" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-bold leading-snug">{err}</p>
                        {nearest != null && (
                          <button type="button" onClick={() => set({ result_point: nearest.toFixed(2) })}
                            className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white active:scale-95">
                            {txt(`Set to ${nearest.toFixed(2)}`, `${bnDigits(nearest.toFixed(2))} করে দিন`)}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                  </div>
                )
              })()}

              {isHighest && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 active:bg-slate-100">
                  <input type="checkbox" className="h-4.5 w-4.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                    checked={!!rec.is_current} onChange={e => set({ is_current: e.target.checked, ...(e.target.checked ? { result_value: '', result_type: '' } : {}) })} />
                  {txt('Currently studying', 'বর্তমানে পড়ছি')}
                </label>
              )}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
