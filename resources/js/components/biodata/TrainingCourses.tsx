import { Plus, Trash2, BookOpen } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

// `institute` is no longer asked for; it stays on older saved entries and is still shown on the profile.
export interface Course { name: string; result?: string; institute?: string; duration?: string; year?: string }

export const toCourses = (v: unknown): Course[] =>
  Array.isArray(v) ? (v as Course[]).filter(c => c && typeof c === 'object') : []

const SUGGEST = {
  bn: ['কম্পিউটার ট্রেনিং', 'আইইএলটিএস', 'গ্রাফিক্স ডিজাইন', 'ডিপ্লোমা কোর্স (৬ মাস)', 'স্পোকেন ইংলিশ', 'ফ্রিল্যান্সিং', 'সেলাই / টেইলারিং', 'হিফজ / তাজবীদ'],
  en: ['Computer training', 'IELTS', 'Graphic design', 'Diploma course (6 months)', 'Spoken English', 'Freelancing', 'Tailoring', 'Hifz / Tajweed'],
}

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[15px] text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/15'

/** Short courses & trainings — separate from formal education. Optional, up to 15 entries. */
export default function TrainingCourses({ value, onChange }: { value: Course[]; onChange: (v: Course[]) => void }) {
  const { t, locale } = useTranslation()
  const upd = (i: number, patch: Partial<Course>) => onChange(value.map((c, idx) => idx === i ? { ...c, ...patch } : c))
  const add = (name = '') => value.length < 15 && onChange([...value, { name }])
  const chips = (locale === 'bn' ? SUGGEST.bn : SUGGEST.en).filter(s => !value.some(c => c.name === s))

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"><BookOpen size={16} /></span>
        <div>
          <h4 className="text-[15px] font-bold text-slate-800">{t('biodata', 'tc_title')}</h4>
          <p className="text-xs text-slate-500">{t('biodata', 'tc_hint')}</p>
        </div>
      </div>

      {value.map((c, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-2">
            <input value={c.name} onChange={e => upd(i, { name: e.target.value })} maxLength={150}
              placeholder={t('biodata', 'tc_name_ph')} className={inputCls} aria-label={t('biodata', 'tc_name')} />
            <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))}
              aria-label={t('biodata', 'edu_extra_remove')} className="shrink-0 rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button>
          </div>
          <input value={c.result ?? ''} onChange={e => upd(i, { result: e.target.value })} maxLength={100}
            placeholder={t('biodata', 'tc_result_ph')} className={inputCls} aria-label={t('biodata', 'tc_result')} />
          <div className="grid grid-cols-2 gap-2">
            <input value={c.duration ?? ''} onChange={e => upd(i, { duration: e.target.value })} maxLength={60}
              placeholder={t('biodata', 'tc_duration_ph')} className={inputCls} aria-label={t('biodata', 'tc_duration')} />
            <input value={c.year ?? ''} onChange={e => upd(i, { year: e.target.value.replace(/[^\d০-৯]/g, '').slice(0, 4) })} inputMode="numeric"
              placeholder={t('biodata', 'tc_year_ph')} className={inputCls} aria-label={t('biodata', 'tc_year')} />
          </div>
        </div>
      ))}

      {chips.length > 0 && value.length < 15 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map(s => (
            <button key={s} type="button" onClick={() => add(s)}
              className="rounded-full border border-primary-200 bg-white px-3 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50">+ {s}</button>
          ))}
        </div>
      )}

      <button type="button" onClick={() => add()} disabled={value.length >= 15}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary-300 bg-white py-2.5 text-sm font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-50">
        <Plus size={16} /> {t('biodata', 'tc_add')}
      </button>
    </div>
  )
}
