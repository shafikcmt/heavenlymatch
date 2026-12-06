import { motion } from 'framer-motion'
import { CheckCircle2, Sparkles, GraduationCap } from 'lucide-react'
import SheetSelect from '@/components/ui/SheetSelect'
import { Input } from '@/components/ui/Input'
import { cn } from '@/lib/utils'
import {
  levelCfg, yearOptions, NATIONAL_UNIVERSITY, OTHER, type Opt,
} from '@/lib/eduOptions'

export interface EduRec {
  level?: string; edu_type?: string; subject?: string; institute?: string; board_university?: string
  passing_year?: string; result_type?: string; result_value?: string; is_current?: boolean; note?: string
}

interface Props {
  records: EduRec[]
  levelLabel: (level: string) => string
  locale: string
  onChange: (idx: number, rec: EduRec) => void
}

const bnDigits = (s: string | number) => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]!)

/**
 * Education timeline — one card per level (highest → lowest), generated from the
 * chosen highest qualification. Every answer is a dropdown (no keyboard); a text
 * box appears only when the user picks "Other".
 */
export default function EducationAuto({ records, levelLabel, locale, onChange }: Props) {
  const bn = locale === 'bn'
  const L = (o: Opt) => (bn ? o[1] : o[0])
  const txt = (en: string, b: string) => (bn ? b : en)
  const pick = txt('Select', 'নির্বাচন করুন')

  /** Option list that also keeps a legacy/custom stored value selectable. */
  const withCurrent = (opts: readonly Opt[], value: string): Opt[] =>
    value && value !== OTHER[0] && !opts.some(o => o[0] === value) ? [...opts, [value, value] as Opt] : [...opts]

  const toOpts = (opts: readonly Opt[]) => opts.map(o => ({ value: o[0], label: L(o) }))
  const sp = { placeholder: pick, searchPlaceholder: txt('Search', 'খুঁজুন') }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-800">
        <Sparkles size={18} className="mt-0.5 shrink-0" />
        <span>{txt(
          'Your levels were added automatically, highest first. Just tap and choose — no typing needed.',
          'আপনার সর্বোচ্চ ডিগ্রি অনুযায়ী স্তরগুলো নিজে থেকেই এসেছে (সর্বোচ্চ আগে)। শুধু ট্যাপ করে বেছে নিন — টাইপ করতে হবে না।',
        )}</span>
      </div>

      {records.map((rec, idx) => {
        const level = rec.level ?? ''
        const cfg = levelCfg(level)
        const isHighest = idx === 0
        const done = !!rec.passing_year && (rec.is_current || !!rec.result_value)
        const set = (patch: Partial<EduRec>) => onChange(idx, { ...rec, ...patch })

        const groupOpts = cfg.groups ? withCurrent(cfg.groups, rec.subject ?? '') : []
        const groupIsOther = !!rec.subject && !cfg.groups?.some(o => o[0] === rec.subject && o[0] !== OTHER[0]) && !groupOpts.some(o => o[0] === rec.subject && o[0] !== OTHER[0])
        const groupSel = rec.subject === OTHER[0] || groupIsOther ? OTHER[0] : (rec.subject ?? '')

        const board = rec.board_university ?? ''
        const boardOpts = cfg.boards ? withCurrent(cfg.boards, board) : []
        const boardKnown = boardOpts.some(o => o[0] === board && o[0] !== OTHER[0])
        const boardSel = board === OTHER[0] || (board && !boardKnown) ? OTHER[0] : board
        const hasOtherOpt = !!cfg.boards?.some(o => o[0] === OTHER[0])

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
                {isHighest && <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-600">{txt('Highest qualification', 'সর্বোচ্চ শিক্ষাগত যোগ্যতা')}</p>}
              </div>
            </div>

            <div className="space-y-3 p-4">
              {cfg.groups && (
                <>
                  <SheetSelect {...sp} label={L(cfg.groupLabel ?? ['Subject', 'বিষয়'])} value={groupSel}
                    onChange={v => set({ subject: v })} options={toOpts(groupOpts)} />
                  {groupSel === OTHER[0] && (
                    <Input placeholder={txt('Type your subject', 'আপনার বিষয় লিখুন')} value={rec.subject === OTHER[0] ? '' : rec.subject ?? ''}
                      onChange={e => set({ subject: e.target.value || OTHER[0] })} />
                  )}
                </>
              )}

              {cfg.boards && (
                <>
                  <SheetSelect {...sp} label={L(cfg.boardLabel)} value={boardSel}
                    onChange={v => set({ board_university: v, institute: v === NATIONAL_UNIVERSITY ? rec.institute : (cfg.university ? '' : rec.institute) })}
                    options={toOpts(boardOpts)} />
                  {hasOtherOpt && boardSel === OTHER[0] && (
                    <Input placeholder={txt('Type the name', 'নাম লিখুন')} value={board === OTHER[0] ? '' : board}
                      onChange={e => set({ board_university: e.target.value || OTHER[0] })} />
                  )}
                  {board === NATIONAL_UNIVERSITY && (
                    <Input placeholder={txt('College name (optional)', 'কলেজের নাম (ঐচ্ছিক)')} value={rec.institute ?? ''}
                      onChange={e => set({ institute: e.target.value })} />
                  )}
                </>
              )}

              <div className={cn('grid gap-3', rec.is_current ? 'grid-cols-1' : 'grid-cols-[7.5rem_1fr]')}>
                <SheetSelect {...sp} searchAt={999} label={rec.is_current ? txt('Expected year', 'শেষ হওয়ার বছর (প্রত্যাশিত)') : txt('Passing year', 'পাসের সন')}
                  value={rec.passing_year ?? ''} onChange={v => set({ passing_year: v })}
                  options={years.map(y => ({ value: String(y), label: bn ? bnDigits(y) : String(y) }))} />
                {!rec.is_current && (
                  <SheetSelect {...sp} searchAt={999} label={txt('Result', 'ফলাফল')} value={rec.result_value ?? ''}
                    onChange={v => {
                      const m = cfg.results.find(r => r.v[0] === v)
                      set({ result_value: v, result_type: m?.type ?? rec.result_type ?? '' })
                    }} options={toOpts(resultOpts)} />
                )}
              </div>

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
