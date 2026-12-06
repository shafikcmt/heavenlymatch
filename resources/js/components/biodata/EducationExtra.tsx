import { useEffect } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import SheetSelect from '@/components/ui/SheetSelect'
import EducationAuto, { type EduRec } from '@/components/biodata/EducationAuto'
import { useTranslation } from '@/lib/i18n'
import { EDU_SYSTEMS, levelsForSystem, levelLabelKey, rankOf } from '@/lib/education'
import { autoMilestones } from '@/lib/eduOptions'

export interface EduExtra { system: string; highest: string; records: EduRec[] }

const SSC_RANK = 4
const eduType = (s: string) => (s === 'qawmi' || s === 'alia' ? 'islamic' : 'general')

/** Normalise stored JSON into a clean extras list. */
export const toExtras = (raw: unknown): EduExtra[] =>
  Array.isArray(raw)
    ? raw.filter(x => x && typeof x === 'object').map((x: any) => ({
        system: String(x.system ?? ''), highest: String(x.highest ?? ''),
        records: Array.isArray(x.records) ? x.records : [],
      }))
    : []

function Block({ ex, locale, showErrors, onChange, onRemove }: {
  ex: EduExtra; locale: string; showErrors?: boolean
  onChange: (next: EduExtra) => void; onRemove: () => void
}) {
  const { t } = useTranslation()
  const sysLabel = t('biodata', EDU_SYSTEMS.find(s => s.value === ex.system)?.labelKey ?? '')
  const levels = levelsForSystem(ex.system)
  const highestRank = ex.highest ? rankOf(ex.system, ex.highest) : null
  const auto = !!ex.highest && highestRank != null && highestRank >= SSC_RANK
  const wanted = auto ? autoMilestones(levels, ex.highest) : []
  const key = wanted.join(',')

  // One record per level from the highest qualification down (existing data kept).
  useEffect(() => {
    if (!auto) return
    if (key === ex.records.map(r => r.level ?? '').join(',')) return
    onChange({ ...ex, records: wanted.map(lv => ex.records.find(r => r.level === lv) ?? { level: lv, edu_type: eduType(ex.system) }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, key])

  return (
    <div className="rounded-2xl border border-primary-200 bg-primary-50/40 p-3 max-sm:-mx-1">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-bold text-primary-700">{sysLabel}</p>
        <button type="button" onClick={onRemove} aria-label={t('biodata', 'edu_extra_remove')}
          className="flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
          <Trash2 size={14} /> {t('biodata', 'edu_extra_remove')}
        </button>
      </div>
      <SheetSelect
        label={t('biodata', 'highest_qualification')}
        value={ex.highest}
        onChange={v => onChange({ ...ex, highest: v, records: v === ex.highest ? ex.records : (rankOf(ex.system, v) ?? 0) >= SSC_RANK ? ex.records : [] })}
        options={levels.map(l => ({ value: l.value, label: t('biodata', l.labelKey) }))}
        required
      />
      {auto && (
        <div className="mt-3">
          <EducationAuto
            records={ex.records}
            locale={locale}
            levelLabel={lv => { const k = levelLabelKey(ex.system, lv); return k ? t('biodata', k) : lv }}
            onChange={(i, rec) => onChange({ ...ex, records: ex.records.map((r, j) => (j === i ? rec : r)) })}
            onChangeAll={rs => onChange({ ...ex, records: rs })}
            showErrors={showErrors}
          />
        </div>
      )}
    </div>
  )
}

/** "Add another education system" — lets someone list e.g. General + Alia + Qawmi studies. */
export default function EducationExtra({ primary, extras, locale, showErrors, onChange }: {
  primary: string; extras: EduExtra[]; locale: string; showErrors?: boolean; onChange: (next: EduExtra[]) => void
}) {
  const { t } = useTranslation()
  const taken = new Set([primary, ...extras.map(e => e.system)])
  const free = EDU_SYSTEMS.filter(s => s.value !== 'other' && !taken.has(s.value))

  return (
    <div className="space-y-3">
      {extras.map((ex, i) => (
        <Block key={ex.system} ex={ex} locale={locale} showErrors={showErrors}
          onChange={n => onChange(extras.map((e, j) => (j === i ? n : e)))}
          onRemove={() => onChange(extras.filter((_, j) => j !== i))} />
      ))}
      {free.length > 0 && (
        <SheetSelect
          label={t('biodata', 'edu_extra_add')}
          value=""
          onChange={v => v && onChange([...extras, { system: v, highest: '', records: [] }])}
          options={free.map(s => ({ value: s.value, label: t('biodata', s.labelKey) }))}
        />
      )}
      {extras.length === 0 && free.length > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-slate-500"><Plus size={12} /> {t('biodata', 'edu_extra_hint')}</p>
      )}
    </div>
  )
}
