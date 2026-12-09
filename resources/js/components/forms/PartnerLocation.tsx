import { useEffect, useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import ChipMulti from '@/components/ui/ChipMulti'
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
  const groups = useMemo(
    () => divs
      .filter(d => selectedDivs.length === 0 || selectedDivs.includes(d.name))
      .map(d => ({ div: d, items: dists.filter(x => x.division_id === d.id) }))
      .filter(g => g.items.length > 0),
    [divs, dists, selectedDivs.join(',')],
  )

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
        />
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {t('biodata', 'partner_district')} <span className="font-normal text-slate-400">({t('common', 'optional')} · {t('biodata', 'multi_select_hint')})</span>
        </label>
        {/* Tick as many districts as you like, grouped by division — no re-opening a list per pick. */}
        <div className="space-y-2">
          {groups.map(g => {
            const names = g.items.map(d => d.name)
            const picked = names.filter(n => districts.includes(n))
            const all = picked.length === names.length
            return (
              <details key={g.div.id} open={selectedDivs.includes(g.div.name) || picked.length > 0} className="group rounded-2xl border border-slate-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="text-sm font-semibold text-slate-800">
                    {bn ? g.div.bn_name : g.div.name}
                    {picked.length > 0 && <span className="ml-1.5 rounded-full bg-primary-600 px-2 py-0.5 text-[11px] font-bold text-white">{picked.length}</span>}
                  </span>
                  <span className="text-xs text-slate-400 group-open:rotate-180">▾</span>
                </summary>
                <div className="border-t border-slate-100 px-3.5 pb-3 pt-2.5">
                  <button type="button"
                    onClick={() => onChange({ divisions, districts: all ? districts.filter(n => !names.includes(n)) : Array.from(new Set([...districts, ...names])) })}
                    className="mb-2 text-xs font-semibold text-primary-700 hover:underline">
                    {all ? t('biodata', 'pl_clear_all') : t('biodata', 'pl_select_all')}
                  </button>
                  <div className="flex flex-wrap gap-2">
                    {g.items.map(d => {
                      const on = districts.includes(d.name)
                      return (
                        <button key={d.id} type="button" aria-pressed={on}
                          onClick={() => onChange({ divisions, districts: on ? districts.filter(x => x !== d.name) : [...districts, d.name] })}
                          className={cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition',
                            on ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400')}>
                          {on && <Check size={14} />}{bn ? d.bn_name : d.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </details>
            )
          })}
        </div>
      </div>
    </div>
  )
}
