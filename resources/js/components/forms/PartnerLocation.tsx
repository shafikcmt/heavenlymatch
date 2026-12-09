import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import ChipMulti from '@/components/ui/ChipMulti'
import MultiSheetSelect from '@/components/ui/MultiSheetSelect'
import { loadDistricts, loadDivisions, type District, type Division } from '@/lib/address-data'
import { useTranslation } from '@/lib/i18n'

/**
 * Preferred location with multiple choices: any number of divisions (comma-separated string)
 * and any number of districts (array). Districts are narrowed to the chosen divisions.
 */
export default function PartnerLocation({
  divisions, districts, onChange, errors,
}: {
  divisions: string
  districts: string[]
  onChange: (v: { divisions: string; districts: string[] }) => void
  errors?: { division?: string }
}) {
  const { t, locale } = useTranslation()
  const bn = locale === 'bn'
  const [divs, setDivs] = useState<Division[]>([])
  const [dists, setDists] = useState<District[]>([])
  useEffect(() => { loadDivisions().then(setDivs).catch(() => {}); loadDistricts().then(setDists).catch(() => {}) }, [])

  const selectedDivs = divisions ? divisions.split(',').map(s => s.trim()).filter(Boolean) : []
  const divIds = divs.filter(d => selectedDivs.includes(d.name)).map(d => d.id)
  const allOptions = useMemo(
    () => dists
      .filter(d => divIds.length === 0 || divIds.includes(d.division_id))
      .map(d => ({ value: d.name, label: bn ? d.bn_name : d.name })),
    [dists, divIds.join(','), bn],
  )
  const labelOf = (name: string) => { const d = dists.find(x => x.name === name); return d ? (bn ? d.bn_name : d.name) : name }

  const setDivisions = (v: string) => {
    // drop districts that no longer belong to any selected division
    const keep = v ? divs.filter(d => v.split(',').includes(d.name)).map(d => d.id) : null
    const nextDistricts = keep ? districts.filter(n => { const d = dists.find(x => x.name === n); return !d || keep.includes(d.division_id) }) : districts
    onChange({ divisions: v, districts: nextDistricts })
  }

  return (
    <div className="space-y-4">
      <div>
        <ChipMulti
          label={t('biodata', 'partner_division')}
          value={divisions}
          onChange={setDivisions}
          options={divs.map(d => ({ value: d.name, label: bn ? d.bn_name : d.name }))}
          error={errors?.division}
          hint={t('biodata', 'multi_select_hint')}
          anyLabel={t('biodata', 'pl_any_division')}
          compact
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {t('biodata', 'partner_district')} <span className="font-normal text-slate-400">({t('common', 'optional')} · {t('biodata', 'multi_select_hint')})</span>
        </label>
        <MultiSheetSelect
          title={t('biodata', 'partner_district')}
          value={districts}
          onChange={v => onChange({ divisions, districts: v })}
          options={allOptions}
          placeholder={t('biodata', 'pl_any_district')}
          anyLabel={t('biodata', 'pl_any_district')}
        />
        {districts.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {districts.map(d => (
              <span key={d} className="inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                {labelOf(d)}
                <button type="button" onClick={() => onChange({ divisions, districts: districts.filter(x => x !== d) })} className="text-primary-400 transition-colors hover:text-red-600"><X size={12} /></button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
