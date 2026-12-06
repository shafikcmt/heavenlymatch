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
        <div key={x.system}>
          <p className="mb-1.5 text-[13px] font-bold text-[#5b2d8e]">{sysName(x.system!)}</p>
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
  const points = (r: EduRecordView): Array<[string, string]> => {
        const yr = r.passing_year ? (bn ? toBnDigits(r.passing_year) : r.passing_year) : ''
    return ([
          [r.is_current ? lab('Status', 'অবস্থা') : lab('Passing year', 'পাসের সন'), r.is_current ? `${lab('Studying', 'চলমান')}${yr ? ` (${yr})` : ''}` : yr],
          [lab('Group / Subject', 'বিভাগ / বিষয়'), eduText(r.subject, locale)],
          [lab('Board / University', 'বোর্ড / বিশ্ববিদ্যালয়'), eduText(r.board_university, locale)],
          [lab('Institution', 'প্রতিষ্ঠান'), r.institute ?? ''],
          [lab('Result', 'ফলাফল'), eduText(r.result_value, locale)],
          [r.result_type === 'CGPA' ? lab('CGPA', 'সিজিপিএ') : lab('GPA', 'জিপিএ'), r.result_point ? (bn ? toBnDigits(r.result_point) : r.result_point) : ''],
        ] as Array<[string, string]>).filter(([, v]) => v)
  }
  const rows = records.filter(r => r.level)
  if (rows.length === 0) return null

  if (variant === 'biodata') {
    // Reference layout: level on the left, bullet-style points on the right, banded rows.
    return (
      <div className="overflow-hidden rounded-xl border border-[#e3d9f2]">
        {rows.map((r, i) => {
          const pts = points(r)
          return (
            <div key={`${r.level}-${i}`} className={`grid grid-cols-[38%_1fr] gap-2 px-3 py-3 ${i % 2 === 0 ? 'bg-[#faf8fd]' : 'bg-white'} ${i > 0 ? 'border-t border-[#e3d9f2]' : ''}`}>
              <p className="text-[13px] font-semibold leading-snug text-[#5b2d8e]">{levelName(r.level!)}</p>
              <dl className="grid grid-cols-[4.1rem_1fr] gap-x-2 gap-y-1 text-[13.5px] leading-snug">
                {pts.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-normal text-slate-500">{k}</dt>
                    <dd className="break-words font-semibold text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
      {rows.map((r, i) => {
        const pts = points(r)
        return (
          <div key={`${r.level}-${i}`} className={i > 0 ? 'border-t border-slate-200' : ''}>
            <p className="bg-slate-100/80 px-3.5 py-2 text-sm font-bold text-slate-700">{levelName(r.level!)}</p>
            <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 px-3.5 py-3 text-sm">
              {pts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-semibold text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )
      })}
    </div>
  )
}
