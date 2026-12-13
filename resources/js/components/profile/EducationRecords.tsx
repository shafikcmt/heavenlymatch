import { GraduationCap } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { levelLabelKey } from '@/lib/education'
import { eduText, toBnDigits } from '@/lib/eduOptions'

export interface EduRecordView {
  level?: string; subject?: string; institute?: string; board_university?: string
  passing_year?: string; result_type?: string; result_value?: string; result_point?: string; is_current?: boolean
}

/** Education details as a clean table: level on the left, bullet-style points on the right. */
export interface EduExtraView { system?: string; highest?: string; records?: EduRecordView[] }

/** Primary system table, then one titled table per additional education system. */
export function EducationAll({ system, records, extra, variant = 'plain' }: { system?: string | null; records: EduRecordView[]; extra?: EduExtraView[] | null; variant?: 'plain' | 'biodata' }) {
  const { t } = useTranslation()
  const more = (Array.isArray(extra) ? extra : []).filter(x => x.system && (x.records ?? []).some(r => r.level))
  const sysName = (s: string) => t('biodata', `edu_medium_${s === 'english_medium' ? 'english' : s}`)
  return (
    <div className="space-y-3">
      <EducationRecords system={system} records={records} variant={variant} />
      {more.map(x => (
        <div key={x.system} className={variant === 'biodata'
          ? 'rounded-2xl border border-[#d3e1f8] bg-white p-2.5 shadow-sm'
          : 'rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm'}>
          <p className="mb-2 flex items-center gap-2 px-1 text-[14px] font-bold text-[#02359e]">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e4edfd]"><GraduationCap size={14} /></span>
            {sysName(x.system!)}
          </p>
          <EducationRecords system={x.system} records={x.records ?? []} variant={variant} />
        </div>
      ))}
    </div>
  )
}

export default function EducationRecords({ system, records, variant = 'plain' }: { system?: string | null; records: EduRecordView[]; variant?: 'plain' | 'biodata' }) {
  const { t, locale } = useTranslation()
  const bn = locale === 'bn'
  const lab = (en: string, b: string) => (bn ? b : en)
  const levelName = (lv: string) => {
    const k = levelLabelKey(system, lv)
    if (k) return t('biodata', k)
    const legacy = t('biodata', `lvl_${lv}`)
    return legacy !== `lvl_${lv}` ? legacy : lv
  }
  const rows = records.filter(r => r.level)
  if (rows.length === 0) return null

  /** Compact entry: "Degree – Year", then Institute / Subject / Result (A+ (5.00)). */
  const lines = (r: EduRecordView): Array<[string, string]> => {
    const inst = [eduText(r.board_university, locale), r.institute ?? ''].filter(Boolean).join(', ')
    return ([
      [lab('Institute', 'প্রতিষ্ঠান'), inst],
      [lab('Subject', 'বিষয়'), eduText(r.subject, locale)],
    ] as Array<[string, string]>).filter(([, v]) => v)
  }
  const yearOf = (r: EduRecordView) =>
    r.passing_year ? (bn ? toBnDigits(r.passing_year) : r.passing_year) : ''
  const resultOf = (r: EduRecordView) => {
    if (r.is_current) return lab('Studying', 'চলমান')
    return [eduText(r.result_value, locale), r.result_point ? `(${bn ? toBnDigits(r.result_point) : r.result_point})` : ''].filter(Boolean).join(' ')
  }
  const bio = variant === 'biodata'

  return (
    <div style={{ fontFamily: '"BnDigits", "Anek Bangla", "Hind Siliguri", Inter, sans-serif' }} className={`overflow-hidden rounded-xl border ${bio ? 'border-[#d3e1f8] divide-y divide-[#d3e1f8]' : 'border-slate-200 divide-y divide-slate-200'}`}>
      {rows.map((r, i) => {
        const yr = yearOf(r)
        const rs = resultOf(r)
        return (
          <div key={`${r.level}-${i}`}
            className={`px-3.5 py-2.5 ${bio ? 'bg-[#f5f8ff]' : 'bg-slate-50/60'}`}>
            <p className={`flex flex-wrap items-baseline gap-x-2 text-[14.5px] font-bold ${bio ? 'text-[#02359e]' : 'text-slate-800'}`}>
              {levelName(r.level!)}
              {yr && <span className="text-[13px] font-semibold text-slate-500">– {yr}</span>}
              {rs && <span className="text-[13px] font-bold text-emerald-700">{!r.is_current && <span className="font-semibold text-slate-500">{lab('Result', 'ফলাফল')}: </span>}{rs}</span>}
            </p>
            <dl className="mt-1 space-y-0.5 text-[13.5px] leading-snug">
              {lines(r).map(([k, v]) => (
                <div key={k} className="flex gap-1.5">
                  <dt className="shrink-0 text-slate-500">{k}:</dt>
                  <dd className="min-w-0 break-words font-semibold text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )
      })}
    </div>
  )
}
