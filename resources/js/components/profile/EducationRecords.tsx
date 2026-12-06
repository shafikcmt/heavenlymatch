import { useTranslation } from '@/lib/i18n'
import { levelLabelKey } from '@/lib/education'
import { eduText, toBnDigits } from '@/lib/eduOptions'

export interface EduRecordView {
  level?: string; subject?: string; institute?: string; board_university?: string
  passing_year?: string; result_type?: string; result_value?: string; result_point?: string; is_current?: boolean
}

/** Education details as a clean table: level on the left, bullet-style points on the right. */
export default function EducationRecords({ system, records }: { system?: string | null; records: EduRecordView[] }) {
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

  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
      {rows.map((r, i) => {
        const yr = r.passing_year ? (bn ? toBnDigits(r.passing_year) : r.passing_year) : ''
        const pts: Array<[string, string]> = ([
          [r.is_current ? lab('Status', 'অবস্থা') : lab('Passing year', 'পাসের সন'), r.is_current ? `${lab('Studying', 'চলমান')}${yr ? ` (${yr})` : ''}` : yr],
          [lab('Group / Subject', 'বিভাগ / বিষয়'), eduText(r.subject, locale)],
          [lab('Board / University', 'বোর্ড / বিশ্ববিদ্যালয়'), eduText(r.board_university, locale)],
          [lab('Institution', 'প্রতিষ্ঠান'), r.institute ?? ''],
          [lab('Result', 'ফলাফল'), eduText(r.result_value, locale)],
          [r.result_type === 'CGPA' ? lab('CGPA', 'সিজিপিএ') : lab('GPA', 'জিপিএ'), r.result_point ? (bn ? toBnDigits(r.result_point) : r.result_point) : ''],
        ] as Array<[string, string]>).filter(([, v]) => v)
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
