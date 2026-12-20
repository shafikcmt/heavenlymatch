import { Users } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { toBnDigits } from '@/lib/eduOptions'

export interface SiblingView {
  position?: string; marital_status?: string; education?: string; profession?: string; note?: string
  spouse_profession?: string; children_count?: number | string
}

const has = (s: SiblingView) => !!(s.position || s.marital_status || s.education || s.profession || s.note || s.spouse_profession || s.children_count)

/** Brothers / sisters as modern cards: "Elder brother · Unmarried", then Education / Profession / Note. */
export default function SiblingCards({ brothers, sisters, brotherCount, sisterCount, variant = 'plain' }: {
  brothers?: SiblingView[] | null; sisters?: SiblingView[] | null
  brotherCount?: number | string | null; sisterCount?: number | string | null; variant?: 'plain' | 'biodata'
}) {
  const { locale } = useTranslation()
  const bn = locale === 'bn'
  const lab = (en: string, b: string) => (bn ? b : en)
  const bio = variant === 'biodata'

  const marital: Record<string, [string, string]> = {
    married: ['Married', 'বিবাহিত'], unmarried: ['Unmarried', 'অবিবাহিত'],
    divorced: ['Divorced', 'তালাকপ্রাপ্ত'], widowed: ['Widowed', 'বিধবা / বিপত্নীক'],
  }
  const title = (s: SiblingView, male: boolean, i: number) => {
    const who = male ? lab('brother', 'ভাই') : lab('sister', 'বোন')
    if (s.position === 'elder') return bn ? `বড় ${who}` : `Elder ${who}`
    if (s.position === 'younger') return bn ? `ছোট ${who}` : `Younger ${who}`
    return `${male ? lab('Brother', 'ভাই') : lab('Sister', 'বোন')} ${bn ? ['১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'][i] ?? i + 1 : i + 1}`
  }

  const group = (list: SiblingView[] | null | undefined, male: boolean, countRaw: number | string | null | undefined) => {
    const rows = (Array.isArray(list) ? list : []).filter(has)
    const known = countRaw !== null && countRaw !== undefined && countRaw !== ''
    if (!known && rows.length === 0) return null
    const n = known ? Number(countRaw) || 0 : rows.length
    const noun = male ? lab(n === 1 ? 'brother' : 'brothers', 'ভাই') : lab(n === 1 ? 'sister' : 'sisters', 'বোন')
    const tag = n === 0 ? (male ? lab('No brother', 'ভাই নেই') : lab('No sister', 'বোন নেই')) : `${bn ? toBnDigits(n) : n} ${noun}`
    return (
      <div>
        <p className={`mb-1.5 flex items-center gap-1.5 text-[13px] font-bold ${bio ? 'text-[#02359e]' : 'text-slate-700'}`}>
          <Users size={14} /> {male ? lab('Brothers', 'ভাইদের তথ্য') : lab('Sisters', 'বোনদের তথ্য')} – {tag}
        </p>
        {rows.length > 0 && <div className={`overflow-hidden rounded-xl border ${bio ? 'border-[#d3e1f8] divide-y divide-[#d3e1f8]' : 'border-slate-200 divide-y divide-slate-200'}`}>
          {rows.map((s, i) => {
            const m = s.marital_status ? (marital[s.marital_status]?.[bn ? 1 : 0] ?? s.marital_status) : ''
            const lines: Array<[string, string]> = ([
              [lab('Education', 'শিক্ষা'), s.education ?? ''],
              [lab('Profession', 'পেশা'), s.profession ?? ''],
              ...(male ? [] : [[lab("Husband's profession", 'স্বামীর পেশা'), s.spouse_profession ?? '']] as Array<[string, string]>),
              [lab('Children', 'ছেলেমেয়ে'), s.children_count !== undefined && s.children_count !== null && s.children_count !== '' && m && s.marital_status === 'married'
                ? (/^\d+$/.test(String(s.children_count).trim()) ? (bn ? `${toBnDigits(Number(s.children_count))} জন` : String(s.children_count)) : String(s.children_count)) : ''],
              [lab('Note', 'নোট'), s.note ?? ''],
            ] as Array<[string, string]>).filter(([, v]) => v)
            return (
              <div key={i} className={`px-3.5 py-2.5`}>
                <p className="flex flex-wrap items-center gap-2">
                  <span className={`text-[14.5px] font-bold ${bio ? 'text-[#02359e]' : 'text-slate-800'}`}>{title(s, male, i)}</span>
                  {m && <span className="rounded-full bg-white px-2 py-0.5 text-[11.5px] font-semibold text-slate-600 ring-1 ring-slate-200">{m}</span>}
                </p>
                {lines.length > 0 && (
                  <dl className="mt-1 space-y-0.5 text-[13.5px] leading-snug">
                    {lines.map(([k, v]) => (
                      <div key={k} className="flex gap-1.5">
                        <dt className="shrink-0 text-slate-500">{k}:</dt>
                        <dd className="min-w-0 break-words font-semibold text-slate-900">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )
          })}
        </div>}
      </div>
    )
  }

  const b = group(brothers, true, brotherCount), s = group(sisters, false, sisterCount)
  if (!b && !s) return null
  return <div className="space-y-3">{b}{s}</div>
}

export const hasSiblings = (a?: SiblingView[] | null, b?: SiblingView[] | null, nb?: unknown, ns?: unknown) =>
  [a, b].some(l => Array.isArray(l) && l.some(has)) || [nb, ns].some(n => n !== null && n !== undefined && n !== '')
