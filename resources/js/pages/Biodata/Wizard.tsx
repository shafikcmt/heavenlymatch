/// <reference path="../../types/ziggy.d.ts" />
import TrainingCourses, { toCourses, type Course } from '@/components/biodata/TrainingCourses'
import ChipMulti from '@/components/ui/ChipMulti'
import PartnerLocation from '@/components/forms/PartnerLocation'
import { Head, router, useForm } from '@inertiajs/react'
import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import AppLayout from '@/layouts/AppLayout'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import WritingAssistant from '@/components/ui/WritingAssistant'
import SuggestChips from '@/components/ui/SuggestChips'
import SheetSelect from '@/components/ui/SheetSelect'
import EducationAuto from '@/components/biodata/EducationAuto'
import { toExtras, type EduExtra } from '@/components/biodata/EducationExtra'
import { autoMilestones, pointError, ALT_SWAP, withAlt } from '@/lib/eduOptions'
import { HeightSelect } from '@/components/ui/HeightSelect'
import { WeightSelect } from '@/components/ui/WeightSelect'
import { Stepper } from '@/components/biodata/Stepper'
import { WizardSection } from '@/components/biodata/WizardSection'
import { ChoiceChips, ChoiceCards, IslamicHighlightCard } from '@/components/biodata/IslamicFieldCard'
import { cn } from '@/lib/utils'
import { localizeOptions } from '@/lib/optionLabels'
import { useTranslation } from '@/lib/i18n'
import {
  Briefcase, CheckCircle, Save, Plus, Trash2, Camera, Upload, X, Star,
  User, MapPin, Moon, GraduationCap, HeartPulse, Users, HeartHandshake,
  Search, Phone, ClipboardCheck, AlertTriangle, Pencil, ArrowLeft, ArrowRight, ChevronDown,
} from 'lucide-react'
import { BangladeshAddressPicker } from '@/components/forms/BangladeshAddressPicker'
import PhoneNumberInput from '@/components/forms/PhoneNumberInput'
import {
  levelsForSystem, recordLevelsFor, isRecordLevelValid,
  isHighestValidForSystem, nextDefaultLevel, rankOf, levelLabelKey, isEduSystem,
} from '@/lib/education'
import { RELIGION_OPTIONS, OCCUPATION_CATEGORIES } from '@/lib/profileOptions'

// SSC / O-Level / Dakhil / Sanawiyah / SSC-Vocational all sit at this rank.
// Anything below it ("low qualification") needs no detailed education records.
const SSC_EQUIVALENT_RANK = 4

// ─── Sub-types ────────────────────────────────────────────────────────────────

interface EducationRecord {
  level?: string
  edu_type?: string
  subject?: string
  institute?: string
  board_university?: string
  passing_year?: string
  result_type?: string
  result_value?: string
  result_point?: string
  is_current?: boolean
  note?: string
}

interface SiblingDetail {
  position?: string
  marital_status?: string
  education?: string
  profession?: string
  location?: string
  note?: string
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface BiodataData {
  marital_status?: string
  marital_substatus?: string
  birth_date?: string
  // Transient DOB parts (compose birth_date on the client; not DB columns).
  birth_day?: string
  birth_month?: string
  birth_year?: string
  height_cm?: number | ''
  weight_kg?: number | ''
  complexion?: string
  blood_group?: string
  about_me?: string
  profile_headline?: string
  mother_tongue?: string
  nationality?: string
  division?: string
  district?: string
  upazila?: string
  village_area?: string
  permanent_address?: string
  grew_up_in?: string
  same_as_permanent?: boolean
  current_division?: string
  current_district?: string
  current_upazila?: string
  current_area?: string
  present_address?: string
  residing_country?: string
  permanent_country?: string
  residing_city?: string
  is_nrb?: boolean
  visa_status?: string
  religion?: string
  sect?: string
  is_practicing?: boolean
  prayers_info?: string
  quran_recitation?: string
  clothing_style?: string
  beard_info?: string
  beard_since?: string
  pants_above_ankle?: boolean
  hijab_info?: string
  niqab_since?: string
  purdah_details?: string
  prayer_start_age?: string
  weekly_missed_prayers?: string
  mahram_practice?: string
  islamic_books_read?: string
  deen_work_details?: string
  favorite_scholars?: string
  social_media_usage?: string
  is_islamically_educated?: boolean
  family_religious_condition?: string
  wali_approval?: boolean
  sunni_scale?: number | ''
  education_method?: string
  education_medium?: string
  highest_qualification?: string
  education_details?: EducationRecord[]
  education_extra?: EduExtra[]
  training_courses?: Course[]
  other_education?: string
  occupation?: string
  occupation_category?: string
  profession_details?: string
  monthly_income?: number | ''
  income_type?: string
  income_privacy?: string
  workplace_type?: string
  future_career_plan?: string
  profession_halal_status?: string
  father_name?: string
  father_alive?: boolean
  father_profession?: string
  father_profession_details?: string
  mother_name?: string
  mother_alive?: boolean
  mother_profession?: string
  uncle_profession?: string
  brothers?: number | ''
  sisters?: number | ''
  brothers_details?: SiblingDetail[]
  sisters_details?: SiblingDetail[]
  family_type?: string
  family_financial_status?: string
  home_ownership?: string
  family_assets_details?: string
  family_special_note?: string
  relatives_details?: string
  family_details?: string
  health_status?: string
  health_details?: string
  diet?: string
  smoking?: string
  hobbies?: string
  guardian_agree?: boolean
  why_getting_married?: string
  marriage_thoughts?: string
  marriage_timeline?: string
  wife_in_veil?: boolean
  wife_study_allowed?: boolean
  wife_job_allowed?: boolean
  expect_gift_from_bride?: string
  gift_expectation_details?: string
  polygamy_open?: boolean
  wants_to_work?: boolean
  continue_study?: boolean
  continue_job?: boolean
  preferred_living?: string
  has_children?: boolean
  children_count?: number | ''
  children_live_with?: string
  children_notes?: string
  previous_marriage_date?: string
  divorce_date?: string
  divorce_reason?: string
  spouse_death_date?: string
  spouse_death_reason?: string
  child_acceptance_expectation?: string
  reason_for_second_marriage?: string
  current_wife_count?: number | ''
  current_family_consent?: boolean
  first_wife_knows?: boolean
  second_marriage_living?: string
  residence_after_marriage?: string
  post_marriage_plan?: string
  contact_person_name?: string
  guardian_name?: string
  guardian_mobile?: string
  guardian_relationship?: string
  guardian_email?: string
  guardian_whatsapp?: string
  whatsapp_number?: string
  contact_privacy?: string
  contact_with?: string
  contact_needs_approval?: boolean
  biodata_visibility?: string
  allow_shortlist?: boolean
  allow_contact_request?: boolean
  guardian_knows_biodata?: boolean
  info_truthful_confirmed?: boolean
  accept_liability_terms?: boolean
  confirm_correct?: boolean
  partner_age_min?: number | ''
  partner_age_max?: number | ''
  partner_height_cm_min?: number | ''
  partner_height_cm_max?: number | ''
  partner_income_min?: number | ''
  partner_income_max?: number | ''
  partner_complexion?: string
  partner_marital_status?: string
  partner_education?: string
  partner_division?: string
  partner_district?: string
  partner_districts?: string[]
  partner_family_type?: string
  partner_economic_status?: string
  partner_deen_practice?: string
  partner_special_qualities?: string
  partner_deal_breakers?: string
  partner_expectations?: string
  // Admin-defined custom fields (Phase E3) — stored as a JSON bag.
  custom_fields?: Record<string, string | number | boolean | string[] | null>
}

// Admin-defined custom field definition (from BiodataFieldService).
interface CustomFieldDef {
  key: string
  label: string
  placeholder: string | null
  helper: string | null
  input_type: string
  options: { value: string; label: string }[]
  default: string | null
  required: boolean
  step: number
}

interface PhotoItem {
  path: string
  is_primary: boolean
  uploaded_at: string
}

// Admin field-control overlay for built-in fields (keyed by model column).
interface FieldControl {
  active: boolean
  required: boolean
  visible: boolean
  label?: string | null
  placeholder?: string | null
  helper?: string | null
}

interface Props {
  step: number
  steps: Record<number, string>
  biodata: BiodataData & { completeness_score?: number; is_completed?: boolean; status?: string }
  user: { name: string; gender: string; mode: string; can_change_gender?: boolean }
  customFields?: CustomFieldDef[]
  fieldControl?: Record<string, FieldControl>
  hiddenSteps?: number[]
  stepOrder?: number[]
  photos?: PhotoItem[]
  photoUrls?: string[]
  maxPhotos?: number
}

// ─── Module-level helpers to normalise server data ────────────────────────────

const SUBJECTS = ['Computer Science (CSE)', 'BBA', 'Accounting', 'English', 'Bangla', 'Economics', 'Islamic Studies', 'Law (LLB)', 'Medicine (MBBS)', 'Electrical Engineering (EEE)', 'Civil Engineering', 'Science', 'Commerce', 'Arts']
const INSTITUTES = ['University of Dhaka', 'BUET', 'North South University', 'BRAC University', 'Jahangirnagar University', 'Rajshahi University', 'Chittagong University', 'National University', 'Islamic University', 'Madrasa', 'Dhaka College', 'Notre Dame College']
const BOARDS = ['Dhaka Board', 'Chattogram Board', 'Rajshahi Board', 'Sylhet Board', 'Comilla Board', 'Barishal Board', 'Madrasah Board', 'National University', 'Technical Board', 'Cambridge / Edexcel']
const PROFESSION_HINTS = ['Business', 'Teacher', 'Government Service', 'Private Service', 'Farmer', 'Doctor', 'Engineer', 'Retired', 'Imam', 'Expatriate']
const WORKPLACE_HINTS = ['Private Company', 'Government Office', 'Bank', 'Hospital', 'School / College', 'University', 'NGO', 'Own Business', 'Remote / Freelance', 'Abroad']

function normaliseEdu(raw: unknown): EducationRecord {
  const o = (raw as Record<string, unknown>) ?? {}
  return {
    level: (o.level as string) ?? '',
    edu_type: (o.edu_type as string) ?? '',
    subject: (o.subject as string) ?? '',
    institute: (o.institute as string) ?? '',
    board_university: (o.board_university as string) ?? '',
    passing_year: (o.passing_year as string) ?? '',
    result_type: (o.result_type as string) ?? '',
    result_value: (o.result_value as string) ?? '',
    result_point: (o.result_point as string) ?? '',
    is_current: Boolean(o.is_current),
    note: (o.note as string) ?? '',
  }
}

function normaliseSibling(raw: unknown): SiblingDetail {
  const o = (raw as Record<string, unknown>) ?? {}
  return {
    position: (o.position as string) ?? '',
    marital_status: (o.marital_status as string) ?? '',
    education: (o.education as string) ?? '',
    profession: (o.profession as string) ?? '',
    location: (o.location as string) ?? '',
    note: (o.note as string) ?? '',
  }
}

function toEduList(raw: unknown): EducationRecord[] {
  return Array.isArray(raw) ? raw.map(normaliseEdu) : []
}

function toSiblingList(raw: unknown): SiblingDetail[] {
  return Array.isArray(raw) ? raw.map(normaliseSibling) : []
}

// ─── Module-level stable sub-components ──────────────────────────────────────

/** Alive / Deceased as two clear radio cards (replaces the confusing on/off switch). */
function AliveChoice({ value, label, yes, no, onChange }: {
  value: boolean; label: string; yes: string; no: string; onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center gap-x-6 px-1" role="radiogroup" aria-label={label}>
      {[{ v: true, text: yes }, { v: false, text: no }].map(o => {
        const on = value === o.v
        return (
          <button key={String(o.v)} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.v)}
            className="flex min-h-[2.5rem] items-center gap-2 text-[15px] font-semibold">
            <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
              on ? 'border-primary-600' : 'border-slate-300')}>
              {on && <span className="h-2.5 w-2.5 rounded-full bg-primary-600" />}
            </span>
            <span className={on ? 'text-primary-800' : 'text-slate-500'}>{o.text}</span>
          </button>
        )
      })}
    </div>
  )
}

function WizardToggle({ value, label, onChange }: {
  value: boolean | undefined; label: string; onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none group">
      <div
        className={cn('relative w-11 h-6 rounded-full transition-colors shrink-0',
          value ? 'bg-primary-600' : 'bg-slate-200')}
        onClick={() => onChange(!value)}
      >
        <div className={cn('absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200',
          value ? 'translate-x-6' : 'translate-x-1')} />
      </div>
      <span className="text-sm text-slate-700 group-hover:text-slate-900 transition-colors">{label}</span>
    </label>
  )
}

// Guided questions for the free-text "hobbies / likes / dislikes / taste / dreams" column.
// Stored as "Key: answer" lines (one per question) so the profile page can show labelled paragraphs.
const HOBBY_QS = [
  { id: 'hobby',   bn: 'শখ',      en: 'Hobbies',  q: 'hq_hobby' },
  { id: 'like',    bn: 'পছন্দ-অপছন্দ', en: 'Likes-Dislikes', q: 'hq_like' },
  { id: 'taste',   bn: 'রুচিবোধ', en: 'Taste',    q: 'hq_taste' },
  { id: 'dream',   bn: 'স্বপ্ন',  en: 'Dreams',   q: 'hq_dream' },
] as const

function HobbiesQA({ value, label, required, onChange, error }: {
  value: string; label: string; required?: boolean; onChange: (v: string) => void; error?: string
}) {
  const { locale } = useTranslation()
  // One main question, one box: the member answers under each heading on its own line.
  const template = HOBBY_QS.map(h => `${locale === 'bn' ? h.bn : h.en}: `).join('\n')
  const hasHeading = (text: string) => text.split(/\r?\n/).some(l => {
    const m = l.trim().match(/^([^:：\n]{1,24}?)\s*[:：]/)
    return !!m && HOBBY_QS.some(h => h.bn === m[1]!.trim() || h.en.toLowerCase() === m[1]!.trim().toLowerCase())
  })
  const onlyHeadings = (text: string) =>
    HOBBY_QS.every(h => !text.split(/\r?\n/).some(l => {
      const m = l.match(/^\s*[^:：\n]{1,24}?\s*[:：]\s*(.*)$/)
      return m ? m[1]!.trim() !== '' : l.trim() !== ''
    }))
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-[#02359e]">{label}{required && <span className="ml-0.5 text-red-500">*</span>}</label>
      <textarea
        rows={8}
        value={value}
        onFocus={() => {
          if (!value.trim()) { onChange(template); return }
          // Older free-text answers have no headings — keep the text under the first one.
          if (!hasHeading(value)) {
            const [first, ...rest] = template.split('\n')
            onChange([`${first}${value.trim()}`, ...rest].join('\n'))
          }
        }}
        onBlur={() => { if (value.trim() && onlyHeadings(value)) onChange('') }}
        onChange={e => onChange(e.target.value)}
        placeholder={template}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[15px] leading-relaxed text-slate-800 outline-none focus:border-[#02359e] focus:ring-2 focus:ring-[#02359e]/15"
      />
      <p className="mt-1 text-xs text-slate-500">{locale === 'bn' ? 'প্রতিটি শিরোনামের কোলনের (:) পরে নিজের উত্তর লিখুন, প্রতিটি নতুন লাইনে।' : 'Write your answer after the colon (:) of each heading, one per line.'}</p>
      {error && <p data-field-error="1" className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}

function WizardTextarea({ value, label, placeholder = '', rows = 4, maxLength, onChange, error, assist, required }: {
  value: string; label: string; placeholder?: string
  rows?: number; maxLength?: number; onChange: (v: string) => void; error?: string
  required?: boolean
  /** When set, shows a small AI writing-assistant button for this long-text field. */
  assist?: { field: string; mode?: string | null; gender?: string | null; occupation?: string | null }
}) {
  const { t } = useTranslation()
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="block text-sm font-medium text-slate-700">
          {label}{required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
        <div className="flex items-center gap-2 shrink-0">
          {maxLength && (
            <span className={cn('text-xs tabular-nums', value.length > maxLength * 0.9 ? 'text-amber-600' : 'text-slate-400')}>
              {value.length}/{maxLength}
            </span>
          )}
          {assist && (
            <WritingAssistant
              field={assist.field}
              value={value}
              mode={assist.mode}
              gender={assist.gender}
              occupation={assist.occupation}
              onApply={onChange}
            />
          )}
        </div>
      </div>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none transition-colors"
      />
      {error && <p data-field-error="1" className="mt-1 text-xs text-red-600">{error}</p>}
      {assist && !error && (
        value.trim().length > 0 ? (
          // Has content → offer to improve the user's own text.
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <span />
            <WritingAssistant
              variant="rewrite"
              field={assist.field}
              value={value}
              mode={assist.mode}
              gender={assist.gender}
              occupation={assist.occupation}
              maxLength={maxLength}
              onApply={onChange}
            />
          </div>
        ) : (
          null
        )
      )}
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-1">
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
        {children}
      </p>
    </div>
  )
}

// ─── Education record card (module-level = stable identity) ──────────────────

const RESULT_TYPE_OPTS = [
  { value: 'GPA', label: 'GPA' },
  { value: 'CGPA', label: 'CGPA' },
  { value: 'Division', label: 'Division' },
  { value: 'Class', label: 'Class' },
  { value: 'Pass', label: 'Pass' },
  { value: 'Other', label: 'Other' },
]

function EducationRecordCard({ record, index, levelOptions, levelLabel, allowFreeLevel, invalid, invalidMsg, onChange, onRemove }: {
  record: EducationRecord
  index: number
  levelOptions: { value: string; label: string }[]
  levelLabel: string
  allowFreeLevel: boolean
  invalid: boolean
  invalidMsg: string
  onChange: (r: EducationRecord) => void
  onRemove: () => void
}) {
  const { t, locale } = useTranslation()
  const upd = (k: keyof EducationRecord, v: string | boolean) => onChange({ ...record, [k]: v })
  // Display the localised label for a known level value, else the raw stored text.
  const headerLevel = levelOptions.find(o => o.value === record.level)?.label || record.level
  return (
    <div className={cn(
      'rounded-xl border bg-white p-4 space-y-3 shadow-sm',
      invalid ? 'border-red-300 ring-1 ring-red-200' : 'border-slate-200',
    )}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wide">
          {index + 1}. {headerLevel || 'New Education Record'}
        </p>
        <button type="button" onClick={onRemove}
          className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-medium transition-colors">
          <Trash2 size={12} /> {t('biodata', 'x_remove')}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SearchableSelect label={levelLabel} value={record.level ?? ''}
          onChange={v => upd('level', v)} options={levelOptions}
          allowFreeText={allowFreeLevel}
          error={invalid ? invalidMsg : undefined}
          emptyText={allowFreeLevel ? undefined : t('biodata', 'x_no_levels')}
          placeholder={t('biodata', 'wz_ph_select')} />
        <Input label={t('biodata', 'x_subject')} value={record.subject ?? ''}
          onChange={e => upd('subject', e.target.value)} placeholder={t('biodata', 'x_ph_subject')} />
        <SuggestChips className="sm:col-span-2" options={SUBJECTS} value={record.subject} onPick={v => upd('subject', v)} />
      </div>

      <div className="grid grid-cols-1 gap-3">
        <Input label={t('biodata', 'x_institute')} value={record.institute ?? ''}
          onChange={e => upd('institute', e.target.value)} placeholder={t('biodata', 'x_ph_institute')} />
        <SuggestChips options={INSTITUTES} value={record.institute} onPick={v => upd('institute', v)} />
        <Input label={t('biodata', 'x_board')} value={record.board_university ?? ''}
          onChange={e => upd('board_university', e.target.value)} placeholder={t('biodata', 'x_ph_board')} />
        <SuggestChips options={BOARDS} value={record.board_university} onPick={v => upd('board_university', v)} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label={t('biodata', 'x_passing_year')} value={record.passing_year ?? ''}
          onChange={e => upd('passing_year', e.target.value)} placeholder={t('biodata', 'x_ph_year')} />
        <div className="flex items-end pb-1">
          <WizardToggle value={!!record.is_current} label={t('biodata', 'x_currently_studying')}
            onChange={v => upd('is_current', v)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <SearchableSelect label={t('biodata', 'x_result_type')} value={record.result_type ?? ''}
          onChange={v => upd('result_type', v)} options={localizeOptions(RESULT_TYPE_OPTS, locale)} placeholder={t('biodata', 'wz_ph_gpa')} />
        <Input label={t('biodata', 'x_result')} value={record.result_value ?? ''}
          onChange={e => upd('result_value', e.target.value)} placeholder={t('biodata', 'x_ph_result')} />
      </div>

      <Input label={t('biodata', 'x_note_optional')} value={record.note ?? ''}
        onChange={e => upd('note', e.target.value)} placeholder={t('biodata', 'wz_ph_more_info')} />
    </div>
  )
}

// ─── Sibling detail card (module-level) ──────────────────────────────────────

const POSITION_OPTS = [
  { value: 'elder', label: 'Elder' },
  { value: 'younger', label: 'Younger' },
]
const SIBLING_MARITAL_OPTS = [
  { value: 'married', label: 'Married' },
  { value: 'unmarried', label: 'Unmarried' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
]

const SIBLING_EDU: [string, string][] = [
  ['Below SSC', 'এসএসসির নিচে'], ['SSC', 'এসএসসি'], ['HSC', 'এইচএসসি'], ['Diploma', 'ডিপ্লোমা'],
  ['Bachelor / Honours', 'স্নাতক'], ['Masters', 'স্নাতকোত্তর'], ['PhD', 'পিএইচডি'],
  ['Hafiz', 'হাফেজ'], ['Alim / Fazil', 'আলিম / ফাজিল'], ['Qawmi (Dawra / Takmil)', 'কওমি (দাওরা / তাকমিল)'],
  ['Currently studying', 'এখনো পড়ছে'], ['Not studying', 'পড়াশোনা করে না'],
]

function SiblingDetailCard({ sibling, index, genderLabel, onChange, onRemove }: {
  sibling: SiblingDetail
  index: number
  genderLabel: string
  onChange: (s: SiblingDetail) => void
  onRemove: () => void
}) {
  const { t, locale } = useTranslation()
  const upd = (k: keyof SiblingDetail, v: string) => onChange({ ...sibling, [k]: v })
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          {genderLabel} #{index + 1}
        </p>
        <button type="button" onClick={onRemove}
          className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 font-medium transition-colors">
          <Trash2 size={12} /> {t('biodata', 'x_remove')}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <SheetSelect label={t('biodata', 'x_position')} value={sibling.position ?? ''}
          onChange={v => upd('position', v)} options={localizeOptions(POSITION_OPTS, locale)} placeholder={t('biodata', 'wz_ph_elder_younger')} />
        <SheetSelect label={t('biodata', 'x_marital_status')} value={sibling.marital_status ?? ''}
          onChange={v => upd('marital_status', v)} options={localizeOptions(SIBLING_MARITAL_OPTS, locale)} placeholder={t('biodata', 'wz_ph_select')} />
      </div>

      <SheetSelect label={t('biodata', 'x_education')} value={sibling.education ?? ''}
        onChange={v => upd('education', v)} allowFreeText searchAt={99}
        options={SIBLING_EDU.map(([en, bn]) => ({ value: en, label: locale === 'bn' ? bn : en.replace(' / Honours', '') }))}
        placeholder={t('biodata', 'wz_ph_select')} />

      <SheetSelect label={t('biodata', 'x_profession')} value={sibling.profession ?? ''}
        onChange={v => upd('profession', v)} allowFreeText
        searchPlaceholder={t('biodata', 'occupation_type_ph')}
        options={localizeOptions(OCCUPATION_OPTIONS, locale)} placeholder={t('biodata', 'wz_ph_select')} />

      <Input label={t('biodata', 'x_note_optional')} value={sibling.note ?? ''}
        onChange={e => upd('note', e.target.value)} placeholder={t('biodata', 'wz_ph_short_note')} helperText={t('biodata', 'sib_note_ph')} />
    </div>
  )
}

// ─── Static option lists ──────────────────────────────────────────────────────

// RELIGION_OPTIONS now lives in @/lib/profileOptions (shared with the header
// search panel) — imported above.

const BD_CITY_OPTIONS = [
  'Dhaka', 'Chittagong (Chattogram)', 'Sylhet', 'Rajshahi', 'Khulna',
  'Barisal (Barishal)', 'Rangpur', 'Mymensingh', 'Narayanganj', 'Gazipur',
  'Cumilla (Comilla)', "Cox's Bazar", 'Bogura', 'Narsingdi', 'Tangail',
  'Bagerhat', 'Bandarban', 'Barguna', 'Bhola', 'Brahmanbaria', 'Chandpur',
  'Chapainawabganj', 'Chuadanga', 'Dinajpur', 'Faridpur', 'Feni',
  'Gaibandha', 'Gopalganj', 'Habiganj', 'Jamalpur', 'Jashore (Jessore)',
  'Jhalakathi', 'Jhenaidah', 'Joypurhat', 'Khagrachhari', 'Kishoreganj',
  'Kurigram', 'Kushtia', 'Lakshmipur', 'Lalmonirhat', 'Madaripur',
  'Magura', 'Manikganj', 'Meherpur', 'Moulvibazar', 'Munshiganj',
  'Naogaon', 'Narail', 'Natore', 'Netrokona', 'Nilphamari',
  'Noakhali', 'Pabna', 'Panchagarh', 'Patuakhali', 'Pirojpur',
  'Rajbari', 'Rangamati', 'Satkhira', 'Sherpur', 'Sirajganj',
  'Sunamganj', 'Thakurgaon',
].map(c => ({ value: c, label: c }))

const COUNTRY_OPTIONS = [
  'Bangladesh', 'United Kingdom', 'United States', 'Canada', 'Australia',
  'Saudi Arabia', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain',
  'Oman', 'Malaysia', 'Singapore', 'Italy', 'France', 'Germany',
  'Sweden', 'Norway', 'Denmark', 'Netherlands', 'Japan', 'South Korea', 'New Zealand',
].map(c => ({ value: c, label: c }))

const BEARD_OPTIONS = [
  { value: 'Full beard (sunnah)', label: 'Full beard (sunnah)' },
  { value: 'Trimmed beard', label: 'Trimmed beard' },
  { value: 'Short beard', label: 'Short beard' },
  { value: 'No beard', label: 'No beard' },
  { value: 'Currently growing', label: 'Currently growing' },
]

const CLOTHING_OPTIONS = [
  { value: 'Sunnah dress (full)', label: 'Sunnah dress (full)' },
  { value: 'Traditional / Kurta-Pyjama', label: 'Traditional / Kurta-Pyjama' },
  { value: 'Smart casual', label: 'Smart casual' },
  { value: 'Formal', label: 'Formal' },
  { value: 'Mixed / No preference', label: 'Mixed / No preference' },
]

const SECT_OPTIONS = [
  { value: 'Hanafi', label: 'Hanafi' },
  { value: "Shafi'i", label: "Shafi'i" },
  { value: 'Maliki', label: 'Maliki' },
  { value: 'Hanbali', label: 'Hanbali' },
  { value: 'Ahle Hadith', label: 'Ahle Hadith' },
  { value: 'Deobandi', label: 'Deobandi' },
  { value: 'Barelvi', label: 'Barelvi' },
  { value: 'Salafi', label: 'Salafi' },
  { value: 'Other', label: 'Other' },
]

const GUARDIAN_REL_OPTIONS = [
  { value: 'Father', label: 'Father' },
  { value: 'Brother', label: 'Brother' },
  { value: 'Uncle', label: 'Uncle' },
  { value: 'Grandfather', label: 'Grandfather' },
  { value: 'Mother', label: 'Mother' },
  { value: 'Other', label: 'Other' },
]

const RESIDENCE_OPTIONS = [
  { value: 'Bangladesh', label: 'Bangladesh' },
  { value: 'Abroad', label: 'Abroad' },
  { value: 'Flexible', label: 'Flexible' },
  { value: "Husband's family home", label: "Husband's family home" },
  { value: 'Own flat / rented', label: 'Own flat / rented' },
]

const POST_MARRIAGE_OPTIONS = [
  { value: 'Stay in Bangladesh', label: 'Stay in Bangladesh' },
  { value: 'Move abroad', label: 'Move abroad' },
  { value: 'Flexible', label: 'Flexible' },
  { value: 'Continue current job', label: 'Continue current job' },
  { value: 'Focus on family', label: 'Focus on family' },
]

const OCCUPATION_OPTIONS = [
  { value: 'Engineer', label: 'Engineer' },
  { value: 'Software Engineer', label: 'Software Engineer' },
  { value: 'Doctor', label: 'Doctor' },
  { value: 'Teacher / Lecturer', label: 'Teacher / Lecturer' },
  { value: 'Business Owner', label: 'Business Owner' },
  { value: 'Government Employee', label: 'Government Employee' },
  { value: 'Army / Police / Defense', label: 'Army / Police / Defense' },
  { value: 'Student', label: 'Student' },
  { value: 'Housewife / Homemaker', label: 'Housewife / Homemaker' },
  { value: 'Islamic Scholar / Imam', label: 'Islamic Scholar / Imam' },
  { value: 'Nurse', label: 'Nurse' },
  { value: 'Accountant', label: 'Accountant' },
  { value: 'Lawyer', label: 'Lawyer' },
  { value: 'Banker', label: 'Banker' },
  { value: 'Journalist', label: 'Journalist' },
  { value: 'Architect', label: 'Architect' },
  { value: 'Pharmacist', label: 'Pharmacist' },
]

const PROFESSION_OPTIONS = [
  { value: 'Retired', label: 'Retired' },
  { value: 'Deceased', label: 'Deceased' },
  { value: 'Farmer', label: 'Farmer' },
  { value: 'Business', label: 'Business' },
  { value: 'Government Service', label: 'Government Service' },
  { value: 'Private Service', label: 'Private Service' },
  { value: 'Teacher', label: 'Teacher' },
  { value: 'Homemaker / Housewife', label: 'Homemaker / Housewife' },
  { value: 'Doctor', label: 'Doctor' },
  { value: 'Engineer', label: 'Engineer' },
  { value: 'Islamic Scholar', label: 'Islamic Scholar' },
  { value: 'Army / Police', label: 'Army / Police' },
]

const COUNT_OPTIONS = Array.from({ length: 21 }, (_, i) => ({ value: String(i), label: String(i) }))

// Step number → related icon for the progress indicator.
const STEP_ICONS: Record<number, any> = {
  1: User, 2: MapPin, 3: Moon, 4: GraduationCap, 5: HeartPulse,
  6: Users, 7: HeartHandshake, 8: Search, 9: Phone, 10: ClipboardCheck,
}

const isBdCountry = (c?: string) => !c || c.trim().toLowerCase() === 'bangladesh'

/**
 * Present / Permanent address card. Country first; Bangladesh shows the
 * division→district→upazila cascade + area, otherwise state/city/area inputs.
 * Maps to existing biodata columns supplied by the parent (no new column except
 * permanent_country). Dropdowns are portalled, so the card never clips them.
 */
function AddressBlock({
  title, helper, country, onCountry, bd, onBd, area, onArea, areaLabel, areaPh,
  city, onCity, state, onState, disabled = false, errors = {},
}: {
  title: string
  helper: string
  country: string
  onCountry: (v: string) => void
  bd: { division?: string; district?: string; upazila?: string }
  onBd: (v: { division?: string; district?: string; upazila?: string }) => void
  area: string
  onArea: (v: string) => void
  areaLabel: string
  areaPh: string
  city: string
  onCity: (v: string) => void
  state: string
  onState: (v: string) => void
  disabled?: boolean
  errors?: { country?: string; division?: string; district?: string; city?: string }
}) {
  const { t } = useTranslation()
  const isBd = isBdCountry(country)
  return (
    <div className={cn('rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4', disabled && 'opacity-60')}>
      <div>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{helper}</p>
      </div>

      <SearchableSelect
        label={t('biodata', 'addr_country')}
        value={country}
        onChange={onCountry}
        options={COUNTRY_OPTIONS}
        error={errors.country}
        allowFreeText
        required
        disabled={disabled}
        placeholder={t('biodata', 'addr_country_ph')}
      />

      {isBd ? (
        <>
          <BangladeshAddressPicker
            value={{ division: bd.division || undefined, district: bd.district || undefined, upazila: bd.upazila || undefined }}
            onChange={onBd}
            errors={{ division: errors.division, district: errors.district }}
          />
          <Input
            label={areaLabel}
            value={area}
            onChange={e => onArea(e.target.value)}
            placeholder={areaPh}
            disabled={disabled}
          />
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={t('biodata', 'addr_state')}
            value={state}
            onChange={e => onState(e.target.value)}
            placeholder={t('biodata', 'addr_state_ph')}
            disabled={disabled}
          />
          <Input
            label={t('biodata', 'addr_city')}
            value={city}
            onChange={e => onCity(e.target.value)}
            placeholder={t('biodata', 'addr_city_ph')}
            error={errors.city}
            required
            disabled={disabled}
          />
          <div className="sm:col-span-2">
            <Input
              label={areaLabel}
              value={area}
              onChange={e => onArea(e.target.value)}
              placeholder={areaPh}
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Step 10 review: full profile-style biodata preview ─────────────────────

// Stored enum value → localisation key (biodata namespace). Values not mapped
// fall back to a humanised version of the raw string, so no field ever breaks.
const REVIEW_ENUM: Record<string, Record<string, string>> = {
  marital_status:          { never_married: 'never_married', married: 'married', divorced: 'divorced', widowed: 'widowed' },
  complexion:              { very_fair: 'very_fair', fair: 'fair', wheatish: 'wheatish', medium: 'medium', dark: 'dark' },
  prayers_info:            { '5_times': 'prayers_5_times', '4_times': 'prayers_4_times', sometimes: 'prayers_sometimes', rarely: 'prayers_rarely', never: 'prayers_never' },
  quran_recitation:        { fluent: 'quran_fluent', basic: 'quran_basic', learning: 'quran_learning', no: 'quran_no' },
  visa_status:             { citizen: 'visa_citizen', permanent_resident: 'visa_permanent_resident', work_visa: 'visa_work_visa', student_visa: 'visa_student_visa' },
  health_status:           { healthy: 'health_healthy', minor_condition: 'health_minor_condition', disability: 'health_disability', prefer_not_say: 'health_prefer_not_say' },
  diet:                    { halal_only: 'diet_halal_only', vegetarian: 'diet_vegetarian', no_restriction: 'diet_no_restriction' },
  smoking:                 { never: 'smoking_never', occasionally: 'smoking_occasionally', regularly: 'smoking_regularly' },
  family_type:             { joint: 'family_joint', nuclear: 'family_nuclear', flexible: 'family_flexible' },
  family_financial_status: { lower: 'finance_lower', lower_middle: 'finance_lower_middle', middle: 'finance_middle', upper_middle: 'finance_upper_middle', upper: 'finance_upper' },
  home_ownership:          { own_house: 'home_own_house', rented: 'home_rented', family_house: 'home_family_house' },
  occupation_category:     { business: 'occ_business', service_govt: 'occ_service_govt', service_private: 'occ_service_private', education: 'occ_education', medical: 'occ_medical', engineering: 'occ_engineering', it: 'occ_it', abroad_job: 'occ_abroad_job', student: 'occ_student', housewife: 'occ_housewife', agriculture: 'occ_agriculture', other: 'occ_other' },
  income_type:             { monthly: 'income_type_monthly', yearly: 'income_type_yearly', variable: 'income_type_variable', private: 'income_type_private', business: 'income_type_business', freelance: 'income_type_freelance', daily: 'income_type_daily' },
  education_medium:        { general: 'edu_medium_general', qawmi: 'edu_medium_qawmi', alia: 'edu_medium_alia', english_medium: 'edu_medium_english', vocational: 'edu_medium_vocational', other: 'edu_medium_other' },
  contact_privacy:         { private: 'contact_privacy_private', request_only: 'contact_privacy_request', matches_only: 'contact_privacy_matches' },
}

const reviewHas = (v: unknown): boolean =>
  v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)

const humanise = (v: string): string =>
  v.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

// One label/value row. Hidden entirely unless it has a value OR is a missing
// required field (then it surfaces a "Not Provided" amber hint).
function ReviewRow({ label, value, required, full }: {
  label: string; value: React.ReactNode; required?: boolean; full?: boolean
}) {
  const { t } = useTranslation()
  const filled = reviewHas(value as unknown)
  if (!filled && !required) return null
  return (
    <div className={cn('py-1.5', full && 'sm:col-span-2')}>
      <dt className="text-xs font-medium text-slate-400">{label}</dt>
      <dd className={cn('text-sm mt-0.5 break-words', filled ? 'text-slate-800' : 'text-amber-600 font-medium')}>
        {filled ? value : t('biodata', 'review_not_provided')}
      </dd>
    </div>
  )
}

// A collapsible-free section card: icon + title left, Edit button right.
function ReviewSection({ icon: Icon, title, step, onEdit, missing, children }: {
  icon: React.ElementType
  title: string; step: number; onEdit: (s: number) => void; missing?: boolean
  children: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className={cn('rounded-2xl border bg-white shadow-sm overflow-hidden', missing ? 'border-amber-300' : 'border-slate-200')}>
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-8 w-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
            <Icon size={16} />
          </span>
          <h3 className="text-sm font-bold text-slate-900 truncate">{title}</h3>
          {missing && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full whitespace-nowrap">
              <AlertTriangle size={11} /> {t('biodata', 'review_section_missing')}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-primary-600 hover:bg-primary-50 hover:border-primary-300 transition-colors shrink-0"
        >
          <Pencil size={12} /> {t('common', 'edit')}
        </button>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  )
}

// Wraps a set of ReviewRows; if every row is empty (and none required) it shows
// a gentle placeholder instead of an empty grid. A row is "visible" when its
// value is present or it is a missing-required field — mirrors ReviewRow.
function ReviewBody({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const arr = (Array.isArray(children) ? children.flat() : [children]) as React.ReactNode[]
  const hasVisible = arr.some(c => {
    if (!c || typeof c !== 'object') return false
    const p = (c as React.ReactElement<{ value?: unknown; required?: boolean }>).props ?? {}
    return reviewHas(p.value) || !!p.required
  })
  if (!hasVisible) {
    return <p className="text-sm text-slate-400">{t('biodata', 'review_nothing_added')}</p>
  }
  return <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0">{children}</dl>
}

function BiodataReview({ data, user, onEdit }: {
  data: BiodataData
  user: { name: string; gender: string; mode: string; can_change_gender?: boolean }
  onEdit: (step: number) => void
}) {
  const { t } = useTranslation()
  const tl = (k: string) => t('biodata', k)
  // Comma-separated enum codes (multi-select) → translated, readable list
  const listLabel = (v?: string | null) => (v ? v.split(',').map(x => t('biodata', x.trim())).join(', ') : v)

  // Localised value for a known enum, else a humanised fallback.
  const enumLabel = (field: string, value: unknown): string => {
    const v = String(value ?? '')
    const key = REVIEW_ENUM[field]?.[v]
    if (key) {
      const lbl = t('biodata', key)
      if (lbl !== key) return lbl
    }
    return humanise(v)
  }
  const yesNo = (v: unknown): React.ReactNode =>
    v === true ? t('common', 'yes') : v === false ? t('common', 'no') : undefined
  const num = (v: unknown): string | undefined =>
    reviewHas(v) ? Number(v).toLocaleString() : undefined

  // Age from birth_date (Y-m-d).
  const age = (() => {
    if (!data.birth_date) return null
    const d = new Date(String(data.birth_date))
    if (isNaN(d.getTime())) return null
    return Math.floor((Date.now() - d.getTime()) / 3.15576e10)
  })()
  const dobDisplay = data.birth_date
    ? `${data.birth_date}${age != null ? ` · ${age} ${tl('review_age_suffix')}` : ''}`
    : undefined

  const isMuslim = !data.religion || String(data.religion).toLowerCase() === 'islam'
  const isMale = user.gender === 'male'

  // Highest qualification: system-scoped label, else qual_* fallback, else raw.
  const qualLabel = (() => {
    const val = data.highest_qualification
    if (!reviewHas(val)) return undefined
    const k = levelLabelKey(data.education_medium ?? '', String(val))
    if (k) {
      const lbl = t('biodata', k)
      if (lbl !== k) return lbl
    }
    return humanise(String(val))
  })()

  // ── Per-section required gaps (mirrors each step's Save & Continue gate) ─────
  const genMissing  = !reviewHas(data.marital_status) || !reviewHas(data.birth_date) ||
                      !reviewHas(data.height_cm) || !reviewHas(data.weight_kg) || !reviewHas(data.complexion)
  const locMissing  = !reviewHas(data.residing_country) ||
                      !(reviewHas(data.current_district) || reviewHas(data.residing_city) || reviewHas(data.current_division))
  const relMissing  = !reviewHas(data.religion) || (isMuslim && !reviewHas(data.prayers_info))
  const eduMissing  = !reviewHas(data.highest_qualification) || !reviewHas(data.occupation)
  const famMissing  = !reviewHas(data.father_profession) || !reviewHas(data.mother_profession) || !reviewHas(data.family_assets_details)
  const marMissing  = !reviewHas(data.residence_after_marriage)
  const partMissing = !reviewHas(data.partner_age_min) || !reviewHas(data.partner_age_max) ||
                      !reviewHas(data.partner_education) || !reviewHas(data.partner_division)
  const conMissing  = !reviewHas(data.contact_with)

  const anyMissing = genMissing || locMissing || relMissing || eduMissing ||
                     famMissing || marMissing || partMissing || conMissing

  // Education records worth showing (carry real schooling data).
  const eduRecords = (data.education_details ?? []).filter(r =>
    r.level || r.institute || r.subject || r.board_university || r.passing_year || r.result_value || r.note)
  const eduRecordLabel = (level?: string) => {
    if (!level) return tl('education_details')
    const k = levelLabelKey(data.education_medium ?? '', level)
    if (k) {
      const lbl = t('biodata', k)
      if (lbl !== k) return lbl
    }
    return humanise(level)
  }

  const brothers = (data.brothers_details ?? []).filter(s => s.position || s.profession || s.education || s.location || s.marital_status || s.note)
  const sisters  = (data.sisters_details ?? []).filter(s => s.position || s.profession || s.education || s.location || s.marital_status || s.note)

  const partnerDistricts = Array.isArray(data.partner_districts) ? data.partner_districts.filter(Boolean) : []

  return (
    <div className="space-y-4">
      {/* Top review message */}
      <div className="rounded-2xl bg-primary-50 border border-primary-100 px-4 py-3 flex items-start gap-2.5">
        <ClipboardCheck size={18} className="text-primary-600 shrink-0 mt-0.5" />
        <p className="text-sm text-primary-800">{tl('review_intro')}</p>
      </div>

      {/* Global missing-info banner */}
      {anyMissing && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5">
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800">{tl('complete_required_first')}</p>
        </div>
      )}

      {/* 1 — Basic Information */}
      <ReviewSection icon={User} title={t('biodata', 'step_labels.1')} step={1} onEdit={onEdit} missing={genMissing}>
        <ReviewBody>
          <ReviewRow label={tl('marital_status')} value={reviewHas(data.marital_status) ? enumLabel('marital_status', data.marital_status) : undefined} required />
          <ReviewRow label={tl('marital_substatus')} value={data.marital_substatus} />
          <ReviewRow label={tl('birth_date')} value={dobDisplay} required />
          <ReviewRow label={tl('height')} value={reviewHas(data.height_cm) ? `${data.height_cm} cm` : undefined} required />
          <ReviewRow label={tl('weight')} value={reviewHas(data.weight_kg) ? `${data.weight_kg} kg` : undefined} required />
          <ReviewRow label={tl('complexion')} value={reviewHas(data.complexion) ? enumLabel('complexion', data.complexion) : undefined} required />
          <ReviewRow label={tl('blood_group')} value={data.blood_group} />
          <ReviewRow label={tl('health_status')} value={reviewHas(data.health_status) ? enumLabel('health_status', data.health_status) : undefined} />
          <ReviewRow label={tl('health_details')} value={data.health_details} full />
        </ReviewBody>
      </ReviewSection>

      {/* 2 — Location */}
      <ReviewSection icon={MapPin} title={t('biodata', 'step_labels.2')} step={2} onEdit={onEdit} missing={locMissing}>
        <ReviewBody>
          <ReviewRow label={tl('residing_country')} value={data.residing_country} required />
          <ReviewRow label={tl('review_present_address')} value={[data.current_area, data.current_upazila, data.current_district, data.current_division, data.residing_city, data.present_address].filter(reviewHas).join(', ') || undefined} full />
          <ReviewRow label={tl('permanent_address') + ' — ' + tl('residing_country')} value={data.permanent_country} />
          <ReviewRow label={tl('review_permanent_address')} value={[data.village_area, data.upazila, data.district, data.division, data.permanent_address].filter(reviewHas).join(', ') || undefined} full />
          <ReviewRow label={tl('grew_up_in')} value={data.grew_up_in} />
          <ReviewRow label={tl('nationality')} value={data.nationality} />
          <ReviewRow label={tl('is_nrb')} value={yesNo(data.is_nrb)} />
          <ReviewRow label={tl('visa_status')} value={reviewHas(data.visa_status) ? enumLabel('visa_status', data.visa_status) : undefined} />
        </ReviewBody>
      </ReviewSection>

      {/* 4 — Education & Career */}
      <ReviewSection icon={GraduationCap} title={t('biodata', 'step_labels.4')} step={4} onEdit={onEdit} missing={eduMissing}>
        <ReviewBody>
          <ReviewRow label={tl('education_method')} value={reviewHas(data.education_medium) ? enumLabel('education_medium', data.education_medium) : undefined} />
          <ReviewRow label={tl('highest_qualification')} value={qualLabel} required />
          <ReviewRow label={tl('occupation')} value={data.occupation} required />
          <ReviewRow label={tl('occupation_category')} value={reviewHas(data.occupation_category) ? enumLabel('occupation_category', data.occupation_category) : undefined} />
          <ReviewRow label={tl('monthly_income')} value={num(data.monthly_income)} />
          <ReviewRow label={tl('income_type') ?? ''} value={reviewHas(data.income_type) ? enumLabel('income_type', data.income_type) : undefined} />
          <ReviewRow label={tl('profession_details')} value={data.profession_details} full />
          <ReviewRow label={tl('future_career_plan') ?? ''} value={data.future_career_plan} full />
        </ReviewBody>
        {eduRecords.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{tl('review_education_records')}</p>
            <div className="space-y-2">
              {eduRecords.map((r, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
                  <p className="text-sm font-semibold text-slate-800">{eduRecordLabel(r.level)}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {[r.subject, r.institute, r.board_university, r.passing_year,
                      r.result_value ? `${r.result_type ?? ''} ${r.result_value}`.trim() : '',
                      r.result_point ? `${r.result_type || 'GPA'} ${r.result_point}` : '']
                      .filter(Boolean).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </ReviewSection>


      {/* 6 — Family Background */}
      <ReviewSection icon={Users} title={t('biodata', 'step_labels.6')} step={6} onEdit={onEdit} missing={famMissing}>
        <ReviewBody>
          <ReviewRow label={tl('father_name')} value={data.father_name} />
          <ReviewRow label={tl('father_profession')} value={data.father_profession} required />
          <ReviewRow label={tl('father_alive')} value={yesNo(data.father_alive)} />
          <ReviewRow label={tl('mother_name')} value={data.mother_name} />
          <ReviewRow label={tl('mother_profession')} value={data.mother_profession} required />
          <ReviewRow label={tl('mother_alive')} value={yesNo(data.mother_alive)} />
          <ReviewRow label={tl('brothers')} value={reviewHas(data.brothers) ? String(data.brothers) : undefined} />
          <ReviewRow label={tl('sisters')} value={reviewHas(data.sisters) ? String(data.sisters) : undefined} />
          <ReviewRow label={tl('family_financial_status')} value={reviewHas(data.family_financial_status) ? enumLabel('family_financial_status', data.family_financial_status) : undefined} />
          <ReviewRow label={tl('home_ownership')} value={reviewHas(data.home_ownership) ? enumLabel('home_ownership', data.home_ownership) : undefined} />
          <ReviewRow label={tl('family_assets_details')} value={data.family_assets_details} full required />
          <ReviewRow label={tl('relatives_details')} value={data.relatives_details} full />
        </ReviewBody>
        {(brothers.length > 0 || sisters.length > 0) && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[{ list: brothers, label: tl('review_brothers') }, { list: sisters, label: tl('review_sisters') }]
              .filter(g => g.list.length > 0)
              .map(g => (
                <div key={g.label}>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">{g.label}</p>
                  <div className="space-y-2">
                    {g.list.map((s, i) => (
                      <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs text-slate-600">
                        {[s.position ? humanise(s.position) : '', s.marital_status ? humanise(s.marital_status) : '',
                          s.education, s.profession, s.location].filter(Boolean).join(' · ') || tl('review_not_provided')}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </ReviewSection>

      {/* 3 — Religion & Practice */}
      <ReviewSection icon={Moon} title={t('biodata', 'step_labels.3')} step={3} onEdit={onEdit} missing={relMissing}>
        <ReviewBody>
          <ReviewRow label={tl('religion')} value={data.religion} required />
          <ReviewRow label={tl('sect')} value={data.sect} />
          <ReviewRow label={tl('prayers_info')} value={reviewHas(data.prayers_info) ? enumLabel('prayers_info', data.prayers_info) : undefined} required={isMuslim} />
          {user.mode === 'islamic' && (
            <>
              <ReviewRow label={tl('quran_recitation')} value={reviewHas(data.quran_recitation) ? enumLabel('quran_recitation', data.quran_recitation) : undefined} />
              <ReviewRow label={tl('clothing_style')} value={data.clothing_style} />
              {isMale
                ? <ReviewRow label={tl('beard_info')} value={data.beard_info} />
                : <ReviewRow label={tl('hijab_info')} value={data.hijab_info} />}
              <ReviewRow label={tl('sunni_scale')} value={reviewHas(data.sunni_scale) ? String(data.sunni_scale) : undefined} />
              <ReviewRow label={tl('is_islamically_educated')} value={yesNo(data.is_islamically_educated)} />
              <ReviewRow label={tl('wali_approval')} value={yesNo(data.wali_approval)} />
              <ReviewRow label={tl('favorite_scholars')} value={data.favorite_scholars} full />
              <ReviewRow label={tl('deen_work_details') ?? ''} value={data.deen_work_details} full />
            </>
          )}
          <ReviewRow label={tl('diet')} value={reviewHas(data.diet) ? enumLabel('diet', data.diet) : undefined} />
          <ReviewRow label={tl('smoking')} value={reviewHas(data.smoking) ? enumLabel('smoking', data.smoking) : undefined} />
          <ReviewRow label={tl('hobbies')} value={data.hobbies} full />
        </ReviewBody>
      </ReviewSection>

      {/* 7 — Marriage Preferences */}
      <ReviewSection icon={HeartHandshake} title={t('biodata', 'step_labels.7')} step={7} onEdit={onEdit} missing={marMissing || partMissing}>
        <ReviewBody>
          <ReviewRow label={tl('residence_after_marriage')} value={data.residence_after_marriage} required />
          <ReviewRow label={tl('marriage_timeline')} value={data.marriage_timeline} />
          <ReviewRow label={tl('post_marriage_plan')} value={data.post_marriage_plan} />
          <ReviewRow label={tl('guardian_agree')} value={yesNo(data.guardian_agree)} />
          {isMale && user.mode === 'islamic' && <ReviewRow label={tl('wife_in_veil')} value={yesNo(data.wife_in_veil)} />}
          {isMale && <ReviewRow label={tl('wife_study_allowed')} value={yesNo(data.wife_study_allowed)} />}
          {isMale && <ReviewRow label={tl('wife_job_allowed')} value={yesNo(data.wife_job_allowed)} />}
          {!isMale && <ReviewRow label={tl('preferred_living')} value={data.preferred_living} />}
          <ReviewRow label={tl('children_count')} value={reviewHas(data.children_count) ? String(data.children_count) : undefined} />
          <ReviewRow label={tl('why_getting_married')} value={data.why_getting_married} full />
          <ReviewRow label={tl('partner_age_range')} value={(reviewHas(data.partner_age_min) || reviewHas(data.partner_age_max)) ? `${data.partner_age_min || '—'} – ${data.partner_age_max || '—'}` : undefined} required />
          <ReviewRow label={tl('partner_height_range')} value={(reviewHas(data.partner_height_cm_min) || reviewHas(data.partner_height_cm_max)) ? `${data.partner_height_cm_min || '—'} – ${data.partner_height_cm_max || '—'} cm` : undefined} />
          <ReviewRow label={tl('partner_education')} value={data.partner_education} required />
          <ReviewRow label={tl('partner_marital_status')} value={data.partner_marital_status} />
          <ReviewRow label={tl('partner_complexion')} value={listLabel(data.partner_complexion)} />
          <ReviewRow label={tl('partner_division')} value={data.partner_division ? data.partner_division.split(',').join(', ') : undefined} required />
          <ReviewRow label={tl('partner_districts')} value={partnerDistricts.length ? partnerDistricts.join(', ') : (data.partner_district || undefined)} full />
          <ReviewRow label={tl('partner_deen_practice')} value={data.partner_deen_practice} />
          <ReviewRow label={tl('partner_economic_status')} value={data.partner_economic_status} />
          <ReviewRow label={tl('partner_special_qualities')} value={data.partner_special_qualities} full />
          <ReviewRow label={tl('partner_deal_breakers')} value={data.partner_deal_breakers} full />
          <ReviewRow label={tl('partner_expectations')} value={data.partner_expectations} full />
        </ReviewBody>
      </ReviewSection>


      {/* 9 — Contact & Privacy */}
      <ReviewSection icon={Phone} title={t('biodata', 'step_labels.9')} step={9} onEdit={onEdit} missing={conMissing}>
        <ReviewBody>
          <ReviewRow label={tl('contact_person_name')} value={data.contact_person_name} />
          <ReviewRow label={tl('guardian_name')} value={data.guardian_name} />
          <ReviewRow label={tl('guardian_relationship')} value={data.guardian_relationship} />
          <ReviewRow label={tl('guardian_mobile')} value={data.guardian_mobile} />
          <ReviewRow label={tl('guardian_whatsapp')} value={data.guardian_whatsapp} />
          <ReviewRow label={tl('whatsapp_number')} value={data.whatsapp_number} />
          <ReviewRow label={tl('contact_with_q')} value={reviewHas(data.contact_with) ? t('biodata', `contact_with_${data.contact_with}`) : undefined} required />
        </ReviewBody>
      </ReviewSection>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function BiodataWizard({ step, steps, biodata, user, customFields = [], fieldControl = {}, hiddenSteps = [], stepOrder, photos = [], photoUrls = [], maxPhotos = 6 }: Props) {
  const totalSteps = Object.keys(steps).length
  const visibleSteps = stepOrder && stepOrder.length ? stepOrder : Object.keys(steps).map(Number).filter(n => !hiddenSteps.includes(n))
  const prevVisible = visibleSteps[visibleSteps.indexOf(step) - 1] ?? Math.max(1, step - 1)
  const mergedWith: Record<number, number[]> = { 3: [5], 7: [8] }
  const stepGroup = [step, ...(mergedWith[step] ?? [])]
  const { t, locale } = useTranslation()
  const completenessScore = biodata.completeness_score ?? 0
  // Already-submitted biodata → the final button reads "Update" instead of "Submit".
  const alreadyCompleted = !!biodata.is_completed

  // ── Admin field-control overlay (built-in fields) ────────────────────────────
  // Safe fallbacks: a field absent from the map keeps its hardcoded behaviour.
  const fcVisible  = (col: string) => fieldControl[col]?.visible !== false
  // Contact step: what is mandatory depends on whom the member allows contact with
  // (self → own details, guardian → guardian details, both → everything).
  const SELF_CONTACT = ['contact_person_name', 'whatsapp_number']
  const GUARDIAN_CONTACT = ['guardian_name', 'guardian_mobile', 'guardian_relationship', 'guardian_whatsapp']
  const fcRequired = (col: string) => {
    const w = (data as { contact_with?: string }).contact_with
    if (SELF_CONTACT.includes(col)) return w === 'self' || w === 'both'
    if (GUARDIAN_CONTACT.includes(col)) return w === 'guardian' || w === 'both'
    return fieldControl[col]?.required === true
  }
  const fcLabel    = (col: string, fallback: string) => fieldControl[col]?.label || fallback
  // Label with an "(Optional)" suffix unless the admin marked it required.
  const fcFieldLabel = (col: string, fallback: string) =>
    fcRequired(col) ? fcLabel(col, fallback) : `${fcLabel(col, fallback)} (${t('common', 'optional')})`

  // ── Photo upload state (Step 9) ──────────────────────────────────────────────
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [photoUploading, setPhotoUploading] = useState(false)
  const [deletingPhotoIdx, setDeletingPhotoIdx] = useState<number | null>(null)

  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? [])
    if (picked.length > 1) {
      // Several photos selected at once → upload them straight away in one request.
      setPhotoError(null)
      const ok = picked.filter(f => f.size <= 4 * 1024 * 1024)
      if (ok.length < picked.length) setPhotoError(t('biodata', 'photo_too_large'))
      if (ok.length > 0) {
        const fd = new FormData()
        ok.forEach(f => fd.append('photos[]', f))
        setPhotoUploading(true)
        router.post(route('profile.photos.store'), fd as never, {
          forceFormData: true,
          onFinish: () => { setPhotoUploading(false); clearPhotoPreview() },
        })
      }
      return
    }
    const file = picked[0]
    if (!file) return
    setPhotoError(null)
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError(t('biodata', 'photo_too_large'))
      if (photoInputRef.current) photoInputRef.current.value = ''
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  function clearPhotoPreview() {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(null)
    setPhotoFile(null)
    setPhotoError(null)
    if (photoInputRef.current) photoInputRef.current.value = ''
  }

  function handlePhotoUpload() {
    if (!photoFile) return
    const fd = new FormData()
    fd.append('photo', photoFile)
    setPhotoUploading(true)
    router.post(route('profile.photos.store'), fd as never, {
      forceFormData: true,
      onFinish: () => {
        setPhotoUploading(false)
        clearPhotoPreview()
      },
    })
  }

  function handlePhotoDelete(index: number) {
    if (!confirm(t('biodata', 'photo_delete_confirm'))) return
    setDeletingPhotoIdx(index)
    router.delete(route('profile.photos.destroy', index), {
      onFinish: () => setDeletingPhotoIdx(null),
    })
  }

  function handleSetPrimary(index: number) {
    router.put(route('profile.photos.primary', index), {}, { preserveScroll: true })
  }

  const { data, setData, post, processing, errors, isDirty } = useForm<BiodataData>({
    ...biodata,
    education_details: toEduList(biodata.education_details),
    education_extra: toExtras(biodata.education_extra),
    training_courses: toCourses(biodata.training_courses),
    brothers_details: toSiblingList(biodata.brothers_details),
    sisters_details: toSiblingList(biodata.sisters_details),
    partner_districts: Array.isArray(biodata.partner_districts) ? biodata.partner_districts : [],
    custom_fields: (biodata.custom_fields && typeof biodata.custom_fields === 'object' ? biodata.custom_fields : {}) as Record<string, string | number | boolean | string[] | null>,
    // Split the stored birth_date into editable day/month/year parts.
    birth_day:   biodata.birth_date ? String(Number(String(biodata.birth_date).slice(8, 10))) : '',
    birth_month: biodata.birth_date ? String(Number(String(biodata.birth_date).slice(5, 7))) : '',
    birth_year:  biodata.birth_date ? String(biodata.birth_date).slice(0, 4) : '',
    contact_privacy: biodata.contact_privacy ?? 'private',
    contact_with: biodata.contact_with ?? '',
    contact_needs_approval: !!biodata.contact_needs_approval,
    // Privacy-first default: income hidden from the public profile until changed.
    income_privacy: biodata.income_privacy ?? 'private',
    allow_shortlist: biodata.allow_shortlist ?? true,
    allow_contact_request: biodata.allow_contact_request ?? true,
    // Declaration checkboxes always start unchecked — must be re-affirmed on submit.
    guardian_knows_biodata: false,
    info_truthful_confirmed: false,
    accept_liability_terms: false,
    confirm_correct: false,
  })

  const contactPrivacyOpts = [
    { value: 'private',       label: t('biodata', 'contact_privacy_private') },
    { value: 'request_only',  label: t('biodata', 'contact_privacy_request') },
    { value: 'matches_only',  label: t('biodata', 'contact_privacy_matches') },
  ]

  const [savingDraft, setSavingDraft] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    // Block step 1 on an impossible birth date (e.g. Feb 30).
    if (step === 1 && dobInvalid) {
      return
    }
    // Block step 4 if any education record ranks above the highest qualification.
    if (step === 4 && eduInvalidIndexes.length > 0) {
      setEduNotice(t('biodata', 'edu_fix_records_notice'))
      return
    }
    // Block step 4 while a GPA/CGPA point is missing or does not fit its grade.
    if (step === 4 && (autoMode && eduRecords.some(r => pointError(r, locale)) || toExtras(data.education_extra).some(x => x.records.some(r => pointError(r, locale))))) {
      setEduTried(true)
      setEduNotice(null)
      requestAnimationFrame(() => document.querySelector('[data-edu-error="1"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      return
    }
    post(route('biodata.save', { step }), {
      preserveScroll: 'errors',
    })
  }

  const saveDraft = (e: React.MouseEvent) => {
    e.preventDefault()
    setSavingDraft(true)
    router.post(
      route('biodata.save', { step }),
      { ...(data as Record<string, unknown>), save_draft: true },
      { onFinish: () => setSavingDraft(false) },
    )
  }

  // ── Custom field helpers (Phase E3) ──────────────────────────────────────────
  const customFieldsForStep = customFields.filter(f => stepGroup.includes(f.step))
  const cfValue = (key: string): unknown => (data.custom_fields ?? {})[key]
  const setCustomField = (key: string, value: unknown) =>
    setData('custom_fields', { ...(data.custom_fields ?? {}), [key]: value } as never)

  // ── Education record helpers (system-driven, conditional) ────────────────────
  const eduRecords: EducationRecord[] = toEduList(data.education_details)
  const eduSystem = data.education_medium ?? ''        // education_medium IS the system
  const eduHighest = data.highest_qualification ?? ''
  const [eduNotice, setEduNotice] = useState<string | null>(null)
  const [eduTried, setEduTried] = useState(false)

  // education_method (legacy general/islamic/both) is derived from the system so
  // existing search/profile code keeps working without a confusing extra field.
  const deriveEduMethod = (system: string): string =>
    system === 'qawmi' || system === 'alia' ? 'islamic'
      : system === 'general' || system === 'english_medium' || system === 'vocational' ? 'general'
      : (data.education_method ?? '')

  // Localised option lists for the current system.
  const highestOpts = levelsForSystem(eduSystem).map(l => ({ value: l.value, label: t('biodata', l.labelKey) }))
  // Detailed records are only kept for academic MILESTONES — SSC-equivalent and
  // above, capped at the highest qualification. Sub-SSC levels (Class 5/8/JSC) are
  // "low qualifications" and never appear as record options.
  const milestoneLevels = recordLevelsFor(eduSystem, eduHighest).filter(l => l.rank >= SSC_EQUIVALENT_RANK)
  const recordLevelOpts = (currentValue: string) => {
    const used = eduRecords.map(r => r.level ?? '').filter(v => v && v !== currentValue)
    return milestoneLevels
      .filter(l => !used.includes(l.value))
      .map(l => ({ value: l.value, label: t('biodata', l.labelKey) }))
  }
  const allLevelsAdded =
    eduSystem !== '' && eduSystem !== 'other' &&
    milestoneLevels.length > 0 &&
    milestoneLevels.every(l => eduRecords.some(r => r.level === l.value))

  // Records whose known level ranks above the chosen highest qualification.
  const eduInvalidIndexes = eduRecords
    .map((r, i) => (!isRecordLevelValid(eduSystem, eduHighest, r.level ?? '') ? i : -1))
    .filter(i => i >= 0)

  // ── Conditional gating (system → highest qualification → records) ────────────
  const hasSystem  = !!eduSystem
  const hasHighest = !!eduHighest
  // `other` system has no ladder → free-text records, no highest-qualification gate.
  const isOtherSystem = eduSystem === 'other'
  const highestRank = rankOf(eduSystem, eduHighest)
  // Low qualification: a KNOWN level below the SSC-equivalent rank.
  const isLowQualification =
    isEduSystem(eduSystem) && !isOtherSystem && hasHighest &&
    highestRank != null && highestRank < SSC_EQUIVALENT_RANK
  // "Other" highest = something outside the ladder → just describe it, no timeline.
  const isOtherHighest = isEduSystem(eduSystem) && !isOtherSystem && eduHighest === 'other'
  // Show the detailed records UI only once we know the ceiling (highest selected,
  // SSC+), or for the free-text `other` system.
  const showDetailedRecords =
    isOtherSystem || (isEduSystem(eduSystem) && hasHighest && !isLowQualification && !isOtherHighest)
  // A record counts as "detailed" if it carries any real schooling data (not just
  // a free-text note) — used to honour data-safety when downgrading to low-qual.
  const hasDetailedRecords = eduRecords.some(r =>
    r.level || r.institute || r.subject || r.board_university || r.result_value || r.passing_year)

  // Smart "Add …" button label from the next level we'd add.
  const nextAddLevel = nextDefaultLevel(eduSystem, eduHighest, eduRecords.map(r => r.level ?? '').filter(Boolean))
  const nextAddLabelKey = nextAddLevel ? levelLabelKey(eduSystem, nextAddLevel) : null
  const addButtonLabel = nextAddLabelKey
    ? t('biodata', 'edu_add_specific', { level: t('biodata', nextAddLabelKey) })
    : t('biodata', 'edu_add_record')

  // Single free-text note for low qualifications, stored as one note-only record
  // (no level → never counted as a detailed record, never trips validation).
  const lowQualNote = eduRecords.find(r => !r.level && r.note)?.note ?? ''
  const setLowQualNote = (v: string) => {
    setData('education_details', (v ? [normaliseEdu({ note: v, edu_type: deriveEduMethod(eduSystem) })] : []) as never)
  }

  const handleSystemChange = (system: string) => {
    setData('education_method', deriveEduMethod(system) as never)
    setData('education_medium', system as never)
    setData('education_extra', toExtras(data.education_extra).filter(x => x.system !== system) as never)
    // Clear a highest qualification that doesn't belong to the new system.
    if (!isHighestValidForSystem(system, eduHighest)) {
      setData('highest_qualification', '' as never)
    }
    // Flag records that no longer belong to the new system.
    const stale = eduRecords.some(r => r.level && !isRecordLevelValid(system, '', r.level))
    void stale
    setEduNotice(null)
  }

  const handleHighestChange = (value: string) => {
    setData('highest_qualification', value as never)
    // "Other" has no ladder → drop the timeline, keep a single free-text description.
    if (value === 'other' && isEduSystem(eduSystem)) setData('education_details', [] as never)
    const nowInvalid = eduRecords.some(r => r.level && !isRecordLevelValid(eduSystem, value, r.level))
    void nowInvalid
    setEduNotice(null)
  }

  const addEdu = () => {
    const used = eduRecords.map(r => r.level ?? '').filter(Boolean)
    const level = nextDefaultLevel(eduSystem, eduHighest, used)
    setData('education_details', [...eduRecords, normaliseEdu({ level, edu_type: deriveEduMethod(eduSystem) })] as never)
  }
  const updateEdu = (idx: number, rec: EducationRecord) => {
    const next = [...eduRecords]
    next[idx] = rec
    setData('education_details', next as never)
  }
  const removeEdu = (idx: number) => {
    setData('education_details', eduRecords.filter((_, i) => i !== idx) as never)
  }

  // Auto-generate one record per level (highest → SSC-equivalent) from the chosen
  // highest qualification. Existing records with real data are always preserved.
  const autoMode = isEduSystem(eduSystem) && !isOtherSystem && hasHighest && !isLowQualification && !isOtherHighest
  const autoLevels = autoMode ? autoMilestones(levelsForSystem(eduSystem), eduHighest) : []
  const autoKey = autoLevels.join(',')
  useEffect(() => {
    if (step !== 4 || !autoMode) return
    const hasData = (r: EducationRecord) =>
      !!(r.institute || r.subject || r.board_university || r.passing_year || r.result_value)
    const altLevels = withAlt(eduSystem, autoLevels, eduRecords, eduHighest)
    const wanted = new Set(altLevels)
    const keep = eduRecords.filter(r => r.level && !wanted.has(r.level) && hasData(r) && isRecordLevelValid(eduSystem, eduHighest, r.level)
      && (rankOf(eduSystem, r.level) ?? 0) >= SSC_EQUIVALENT_RANK && (rankOf(eduSystem, r.level) ?? 0) < 99)
    const levels = [...altLevels, ...keep.map(r => r.level as string)]
      .sort((a, b) => (rankOf(eduSystem, b) ?? 0) - (rankOf(eduSystem, a) ?? 0))
    if (levels.join(',') === eduRecords.map(r => r.level ?? '').join(',')) return
    setData('education_details', levels.map(lv =>
      eduRecords.find(r => r.level === lv) ?? normaliseEdu({ level: lv, edu_type: deriveEduMethod(eduSystem) })) as never)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, autoMode, autoKey, eduSystem])

  // ── Date of birth: day + month + year compose birth_date (single DB column) ──
  // birth_date stays the source of truth (age, search, matching, completion).
  const birthDay   = (data.birth_day as string) ?? ''
  const birthMonth = (data.birth_month as string) ?? ''
  const birthYear  = (data.birth_year as string) ?? ''
  const composeDob = (d: string, m: string, y: string): string => {
    if (!d || !m || !y) return ''
    const dd = Number(d), mm = Number(m), yy = Number(y)
    const dt = new Date(yy, mm - 1, dd)
    // Reject impossible combinations (e.g. Feb 30 rolls over to March).
    if (dt.getFullYear() !== yy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return ''
    return `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
  }
  const setBirthPart = (part: 'd' | 'm' | 'y', value: string) => {
    const d = part === 'd' ? value : birthDay
    const m = part === 'm' ? value : birthMonth
    const y = part === 'y' ? value : birthYear
    setData({ ...data, birth_day: d, birth_month: m, birth_year: y, birth_date: composeDob(d, m, y) } as never)
  }
  const currentYear  = new Date().getFullYear()
  const birthDayOpts  = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))
  const birthYearOpts = Array.from({ length: 63 }, (_, i) => {
    const y = currentYear - 18 - i
    return { value: String(y), label: String(y) }
  })
  const monthOpts = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1), label: t('biodata', `month_${i + 1}`),
  }))
  // All three parts chosen but the combination is not a real calendar date.
  const dobInvalid = !!(birthDay && birthMonth && birthYear) && !composeDob(birthDay, birthMonth, birthYear)
  // Health details only matter when physical status is not "healthy"/"prefer not say".
  const showHealthDetails = data.health_status === 'minor_condition' || data.health_status === 'disability'

  // ── Sibling detail helpers ───────────────────────────────────────────────────
  const broDetails: SiblingDetail[] = toSiblingList(data.brothers_details)
  const sisDetails: SiblingDetail[] = toSiblingList(data.sisters_details)

  const handleBrotherCount = (v: string) => {
    const count = v !== '' ? parseInt(v, 10) : 0
    setData('brothers', (v !== '' ? count : '') as never)
    if (count > broDetails.length) {
      setData('brothers_details', [
        ...broDetails,
        ...Array.from({ length: count - broDetails.length }, () => normaliseSibling({})),
      ] as never)
    } else {
      setData('brothers_details', broDetails.slice(0, count) as never)
    }
  }

  const handleSisterCount = (v: string) => {
    const count = v !== '' ? parseInt(v, 10) : 0
    setData('sisters', (v !== '' ? count : '') as never)
    if (count > sisDetails.length) {
      setData('sisters_details', [
        ...sisDetails,
        ...Array.from({ length: count - sisDetails.length }, () => normaliseSibling({})),
      ] as never)
    } else {
      setData('sisters_details', sisDetails.slice(0, count) as never)
    }
  }

  const updateBro = (idx: number, s: SiblingDetail) => {
    const next = [...broDetails]; next[idx] = s
    setData('brothers_details', next as never)
  }
  const updateSis = (idx: number, s: SiblingDetail) => {
    const next = [...sisDetails]; next[idx] = s
    setData('sisters_details', next as never)
  }

  // ── Derived state ────────────────────────────────────────────────────────────
  const isIslam = !data.religion || data.religion === 'Islam'
  // Strict practice questions (dress, beard/hijab, Quran, deen detail…) are for Islamic profiles only;
  // General profiles get just the simple everyday ones (religion, sect, prayer).
  const hardIslamic = user.mode === 'islamic'
  const isPreviouslyMarried = data.marital_status && data.marital_status !== 'never_married'

  // ── Location: permanent-same-as-present toggle copies present → permanent ────
  const sameAddr = !!data.same_as_permanent
  const toggleSamePermanent = (v: boolean) => {
    setData({
      ...data,
      same_as_permanent: v,
      ...(v ? {
        permanent_country: data.residing_country ?? '',
        division:  data.current_division ?? '',
        district:  data.current_district ?? '',
        upazila:   data.current_upazila ?? '',
        village_area: data.current_area ?? '',
      } : {}),
    } as never)
  }

  // ── Translated option builders ───────────────────────────────────────────────
  const currentLabel = t('biodata', `step_labels.${step}`)
  const currentHelper = t('biodata', `step_helper.${step}`)
  const StepIcon = STEP_ICONS[step] ?? User

  // ── Wizard UX: validation shake + scroll-to-error + 30s autosave ─────────────
  const hasStepErrors = Object.keys(errors).length > 0
  const errorKey = Object.keys(errors).join(',')
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (!errorKey) return
    // Jump straight to the first field that failed (not the top of the form) so the
    // user sees exactly what blocked them.
    const id = window.setTimeout(() => {
      const first = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[data-field-error], [data-edu-error="1"]') ?? [])
        .find(el => !el.closest('#wizard-error-summary'))
      ;(first ?? document.getElementById('wizard-error-summary'))?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
    return () => window.clearTimeout(id)
  }, [errorKey])

  const [savedToast, setSavedToast] = useState(false)
  // Latest form state in a ref so the autosave interval can stay stable.
  const autosaveRef = useRef({ data, isDirty, processing, savingDraft, step })
  autosaveRef.current = { data, isDirty, processing, savingDraft, step }
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = autosaveRef.current
      // Only when there are unsaved edits and nothing else is in flight.
      if (!s.isDirty || s.processing || s.savingDraft) return
      router.post(
        route('biodata.save', { step: s.step }),
        { ...(s.data as Record<string, unknown>), save_draft: true },
        {
          preserveScroll: true,
          onSuccess: () => {
            setSavedToast(true)
            window.setTimeout(() => setSavedToast(false), 2000)
          },
        },
      )
    }, 30000)
    return () => window.clearInterval(id)
  }, [])

  const maritalStatusOpts = [
    { value: 'never_married', label: t('biodata', 'never_married') },
    { value: 'married',       label: t('biodata', 'married') },
    { value: 'divorced',      label: t('biodata', 'divorced') },
    { value: 'widowed',       label: t('biodata', 'widowed') },
  ]
  const complexionOpts = [
    { value: 'very_fair', label: t('biodata', 'very_fair') },
    { value: 'fair',      label: t('biodata', 'fair') },
    { value: 'wheatish',  label: t('biodata', 'wheatish') },
    { value: 'medium',    label: t('biodata', 'medium') },
    { value: 'dark',      label: t('biodata', 'dark') },
  ]
  const bloodGroupOpts = ['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => ({ value: b, label: b }))
  const prayersOpts = [
    { value: '5_times',   label: t('biodata', 'prayers_5_times') },
    { value: '4_times',   label: t('biodata', 'prayers_4_times') },
    { value: 'sometimes', label: t('biodata', 'prayers_sometimes') },
    { value: 'rarely',    label: t('biodata', 'prayers_rarely') },
    { value: 'never',     label: t('biodata', 'prayers_never') },
  ]
  const quranOpts = [
    { value: 'fluent',   label: t('biodata', 'quran_fluent') },
    { value: 'basic',    label: t('biodata', 'quran_basic') },
    { value: 'learning', label: t('biodata', 'quran_learning') },
    { value: 'no',       label: t('biodata', 'quran_no') },
  ]
  const hijabOpts = [
    { value: 'wears_niqab', label: t('biodata', 'hijab_wears_niqab') },
    { value: 'wears_hijab', label: t('biodata', 'hijab_wears_hijab') },
    { value: 'trying',      label: t('biodata', 'hijab_trying') },
    { value: 'no_hijab',    label: t('biodata', 'hijab_no_hijab') },
  ]
  // Education System + Highest Qualification options now come from @/lib/education
  // (system-driven). The old flat eduMethodOpts/qualOpts lists were removed.
  const occCatOpts = OCCUPATION_CATEGORIES.map(o => ({ value: o.value, label: t('biodata', o.labelKey) }))
  const familyTypeOpts = [
    { value: 'joint',    label: t('biodata', 'family_joint') },
    { value: 'nuclear',  label: t('biodata', 'family_nuclear') },
    { value: 'flexible', label: t('biodata', 'family_flexible') },
  ]
  const financeOpts = [
    { value: 'lower',        label: t('biodata', 'finance_lower') },
    { value: 'lower_middle', label: t('biodata', 'finance_lower_middle') },
    { value: 'middle',       label: t('biodata', 'finance_middle') },
    { value: 'upper_middle', label: t('biodata', 'finance_upper_middle') },
    { value: 'upper',        label: t('biodata', 'finance_upper') },
  ]
  const homeOpts = [
    { value: 'own_house',    label: t('biodata', 'home_own_house') },
    { value: 'family_house', label: t('biodata', 'home_family_house') },
    { value: 'rented',       label: t('biodata', 'home_rented') },
  ]
  const healthOpts = [
    { value: 'healthy',         label: t('biodata', 'health_healthy') },
    { value: 'minor_condition', label: t('biodata', 'health_minor_condition') },
    { value: 'disability',      label: t('biodata', 'health_disability') },
  ]
  // diet / smoking option lists removed — fields no longer shown in Step 5
  // (DB columns and any saved values are intentionally preserved).
  const partnerMaritalOpts = [
    { value: 'never_married', label: t('biodata', 'never_married') },
    { value: 'divorced',      label: t('biodata', 'divorced') },
    { value: 'widowed',       label: t('biodata', 'widowed') },
    { value: 'any',           label: t('biodata', 'any') },
  ]
  const partnerEduOpts = [
    { value: 'ssc',             label: t('biodata', 'qual_ssc') },
    { value: 'hsc',             label: t('biodata', 'qual_hsc') },
    { value: 'graduation',      label: t('biodata', 'qual_graduation') },
    { value: 'post_graduation', label: t('biodata', 'qual_post_graduation') },
    { value: 'any',             label: t('biodata', 'no_preference') },
  ]
  const partnerFamilyOpts = [
    { value: 'joint',   label: t('biodata', 'family_joint') },
    { value: 'nuclear', label: t('biodata', 'family_nuclear') },
    { value: 'any',     label: t('biodata', 'no_preference') },
  ]
  const ageOpts = Array.from({ length: 63 }, (_, i) => ({ value: String(i + 18), label: `${i + 18}` }))

  // ── Phase C option builders ──────────────────────────────────────────────────
  const eduMediumOpts = [
    { value: 'general',        label: t('biodata', 'edu_medium_general') },
    { value: 'qawmi',          label: t('biodata', 'edu_medium_qawmi') },
    { value: 'alia',           label: t('biodata', 'edu_medium_alia') },
    { value: 'english_medium', label: t('biodata', 'edu_medium_english') },
    { value: 'vocational',     label: t('biodata', 'edu_medium_vocational') },
    // "Other" is no longer offered; kept only for members who already saved it so their value isn't blanked.
    ...(data.education_medium === 'other' ? [{ value: 'other', label: t('biodata', 'edu_medium_other') }] : []),
  ]
  const incomeTypeOpts = [
    { value: 'monthly',   label: t('biodata', 'income_type_monthly') },
    { value: 'business',  label: t('biodata', 'income_type_business') },
    { value: 'freelance', label: t('biodata', 'income_type_freelance') },
    { value: 'daily',     label: t('biodata', 'income_type_daily') },
    { value: 'variable',  label: t('biodata', 'income_type_variable') },
    { value: 'private',   label: t('biodata', 'income_type_private') },
  ]
  const incomePrivacyOpts = [
    { value: 'public',       label: t('biodata', 'income_privacy_public') },
    { value: 'range',        label: t('biodata', 'income_privacy_range') },
    { value: 'members_only', label: t('biodata', 'income_privacy_members') },
    { value: 'private',      label: t('biodata', 'income_privacy_private') },
  ]
  const halalStatusOpts = [
    { value: 'halal',             label: t('biodata', 'halal_status_halal') },
    { value: 'halal_alternative', label: t('biodata', 'halal_status_alternative') },
    { value: 'not_sure',          label: t('biodata', 'halal_status_not_sure') },
    { value: 'prefer_not_say',    label: t('biodata', 'halal_status_prefer_not_say') },
  ]
  const biodataVisibilityOpts = [
    { value: 'public',              label: t('biodata', 'visibility_public') },
    { value: 'admin_approved_only', label: t('biodata', 'visibility_approved_only') },
    { value: 'private',             label: t('biodata', 'visibility_private') },
  ]
  // marital_substatus options depend on the chosen 4-value enum + gender.
  const maritalSubstatusOpts = (() => {
    const m = data.marital_status
    if (m === 'divorced') {
      return [
        { value: 'divorced',  label: t('biodata', 'sub_divorced') },
        { value: 'separated', label: t('biodata', 'sub_separated') },
      ]
    }
    if (m === 'widowed') {
      return user.gender === 'female'
        ? [{ value: 'widow', label: t('biodata', 'sub_widow') }]
        : [{ value: 'widower', label: t('biodata', 'sub_widower') }]
    }
    if (m === 'married') {
      return [{ value: 'second_marriage', label: t('biodata', 'sub_second_marriage') }]
    }
    return []
  })()

  // ── Partner districts (multi-select chips) ───────────────────────────────────
  const partnerDistricts: string[] = Array.isArray(data.partner_districts) ? data.partner_districts : []
  const addPartnerDistrict = (d: string) => {
    const v = d.trim()
    if (!v || partnerDistricts.includes(v)) return
    setData('partner_districts', [...partnerDistricts, v] as never)
  }
  const removePartnerDistrict = (d: string) => {
    setData('partner_districts', partnerDistricts.filter(x => x !== d) as never)
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <AppLayout>
      <Head title={t('biodata', 'wizard_title')} />

      <div className="-mx-4 max-w-[772px] py-3 sm:mx-auto sm:px-4 sm:py-8">

        {/* Premium stepper (horizontal on desktop, scrollable rail on mobile) */}
        <div className="px-4 sm:px-0">
        <Stepper
          steps={steps}
          icons={STEP_ICONS}
          current={step}
          total={totalSteps}
          order={visibleSteps}
          onJump={num => router.get(route('biodata.wizard', { step: num }))}
        />

        {/* Compact step header — icon + 1-line title + 1-line subtitle, Save Draft
            right-aligned. Step number/progress live only in the Stepper above. */}
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
            <StepIcon size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold leading-tight text-slate-900 truncate">{currentLabel}</h2>
            {currentHelper && (
              <p className="text-xs leading-snug text-slate-500 line-clamp-1">{currentHelper}</p>
            )}
          </div>
          <button
            type="button"
            onClick={saveDraft}
            disabled={savingDraft || processing}
            aria-label={t('biodata', 'wizard_save_draft')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-400 transition-colors disabled:opacity-50 shrink-0 shadow-sm"
          >
            <Save size={13} />
            <span className="hidden sm:inline">{savingDraft ? t('common', 'saving') : t('biodata', 'wizard_save_draft')}</span>
          </button>
        </div>

        </div>

        {/* Form card — starts directly with the step fields */}
        <WizardSection className="max-sm:rounded-none max-sm:border-x-0 max-sm:shadow-none">
          {/* Form — each step fades + slides in on server-driven load */}
          <form ref={formRef} onSubmit={submit} className={cn('p-4 sm:p-6', hasStepErrors && 'animate-shake')}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="space-y-5"
            >

            {/* ── Step 1: Basic Information ── */}
            {step === 1 && (
              <>
                <div className="rounded-xl bg-primary-50 border border-primary-100 px-4 py-3 text-sm text-primary-700">
                  {t('biodata', 'basic_info_subtitle')}
                </div>

                {/* Whose biodata is this? Drives which questions appear (beard vs hijab, etc.). */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-900">{t('biodata', 'gender_card_title')}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{t('biodata', 'gender_card_hint')}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(['male', 'female'] as const).map(g => (
                      <button
                        key={g}
                        type="button"
                        disabled={!user.can_change_gender && user.gender !== g}
                        onClick={() => {
                          if (g === user.gender) return
                          if (!confirm(t('biodata', 'gender_change_confirm'))) return
                          router.post(route('biodata.gender'), { gender: g }, { preserveScroll: true })
                        }}
                        className={cn(
                          'rounded-xl border-2 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50',
                          user.gender === g
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300',
                        )}
                      >
                        {g === 'male' ? '👨 ' + t('biodata', 'gender_groom') : '👩 ' + t('biodata', 'gender_bride')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Profile category (General / Islamic) — changeable any time. */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-900">{t('biodata', 'mode_card_title')}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{t('biodata', 'mode_card_hint')}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(['general', 'islamic'] as const).map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          if (m === user.mode) return
                          if (!confirm(t('biodata', m === 'islamic' ? 'mode_change_confirm_islamic' : 'mode_change_confirm_general'))) return
                          router.post(route('biodata.mode'), { mode: m })
                        }}
                        className={cn(
                          'rounded-xl border-2 py-2.5 text-sm font-semibold transition-colors',
                          user.mode === m
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300',
                        )}
                      >
                        {m === 'islamic' ? '☪️ ' + t('biodata', 'mode_islamic') : '🌐 ' + t('biodata', 'mode_general')}
                      </button>
                    ))}
                  </div>
                </div>

                {fcVisible('marital_status') && (
                  <SearchableSelect
                    label={fcLabel('marital_status', t('biodata', 'marital_status'))}
                    value={data.marital_status ?? ''}
                    onChange={v => setData('marital_status', v as never)}
                    options={maritalStatusOpts}
                    error={errors.marital_status}
                    required={fcRequired('marital_status')}
                  />
                )}

                {/* Date of birth — day + month + year (composed into birth_date).
                    Admin can hide/require the whole DOB block via the registry. */}
                {fcVisible('birth_date') && (
                  <div>
                    <div className="grid grid-cols-3 gap-2">
                      <SearchableSelect
                        label={t('biodata', 'dob_d')}
                        value={birthDay}
                        onChange={v => setBirthPart('d', v)}
                        options={birthDayOpts}
                        placeholder={t('biodata', 'dob_d')}
                        required={fcRequired('birth_date')}
                      />
                      <SearchableSelect
                        label={t('biodata', 'dob_m')}
                        value={birthMonth}
                        onChange={v => setBirthPart('m', v)}
                        options={monthOpts}
                        placeholder={t('biodata', 'dob_m')}
                        required={fcRequired('birth_date')}
                      />
                      <SearchableSelect
                        label={t('biodata', 'dob_y')}
                        value={birthYear}
                        onChange={v => setBirthPart('y', v)}
                        options={birthYearOpts}
                        error={errors.birth_date}
                        required={fcRequired('birth_date')}
                      />
                    </div>
                    {dobInvalid && (
                      <p className="mt-1.5 text-xs text-red-600">{t('biodata', 'dob_invalid')}</p>
                    )}
                  </div>
                )}

                {/* Physical summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('height_cm') && (
                    <HeightSelect
                      label={fcLabel('height_cm', t('biodata', 'height'))}
                      value={data.height_cm ?? ''}
                      onChange={v => setData('height_cm', v as never)}
                      error={errors.height_cm}
                      required={fcRequired('height_cm')}
                    />
                  )}
                  {fcVisible('weight_kg') && (
                    <WeightSelect
                      label={fcLabel('weight_kg', t('biodata', 'weight'))}
                      value={data.weight_kg ?? ''}
                      onChange={v => setData('weight_kg', v as never)}
                      error={errors.weight_kg}
                      required={fcRequired('weight_kg')}
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('complexion') && (
                    <SearchableSelect
                      label={fcLabel('complexion', t('biodata', 'complexion'))}
                      value={data.complexion ?? ''}
                      onChange={v => setData('complexion', v as never)}
                      options={complexionOpts}
                      error={errors.complexion}
                      required={fcRequired('complexion')}
                    />
                  )}
                  {fcVisible('blood_group') && (
                    <SearchableSelect
                      label={fcLabel('blood_group', t('biodata', 'blood_group'))}
                      value={data.blood_group ?? ''}
                      onChange={v => setData('blood_group', v as never)}
                      options={bloodGroupOpts}
                      error={errors.blood_group}
                      required={fcRequired('blood_group')}
                    />
                  )}
                </div>

                {/* Physical / health status */}
                {fcVisible('health_status') && (
                  <SearchableSelect
                    label={fcLabel('health_status', t('biodata', 'physical_status'))}
                    value={data.health_status ?? ''}
                    onChange={v => setData('health_status', v as never)}
                    options={healthOpts}
                    error={errors.health_status}
                    required={fcRequired('health_status')}
                  />
                )}
                {showHealthDetails && (
                  <WizardTextarea
                    label={t('biodata', 'health_issue_details')}
                    value={(data.health_details as string) ?? ''}
                    onChange={v => setData('health_details', v as never)}
                    error={errors.health_details}
                    placeholder={t('biodata', 'health_issue_details_ph')}
                    rows={3}
                    maxLength={500}
                  />
                )}
              </>
            )}

            {/* ── Step 2: Location ── */}
            {step === 2 && (
              <>
                {/* Section 1 — Present Address */}
                <AddressBlock
                  title={t('biodata', 'present_address')}
                  helper={t('biodata', 'present_address_help')}
                  country={data.residing_country ?? ''}
                  onCountry={v => setData('residing_country', v as never)}
                  bd={{ division: data.current_division, district: data.current_district, upazila: data.current_upazila }}
                  onBd={val => setData({ ...data, current_division: val.division ?? '', current_district: val.district ?? '', current_upazila: val.upazila ?? '' } as never)}
                  area={data.current_area ?? ''}
                  onArea={v => setData('current_area', v as never)}
                  areaLabel={t('biodata', 'addr_area')}
                  areaPh={t('biodata', 'addr_area_ph')}
                  city={data.residing_city ?? ''}
                  onCity={v => setData('residing_city', v as never)}
                  state={data.current_division ?? ''}
                  onState={v => setData('current_division', v as never)}
                  errors={{ country: errors.residing_country, division: errors.current_division, district: errors.current_district, city: errors.residing_city }}
                />

                {/* Permanent same as present */}
                <WizardToggle
                  value={sameAddr}
                  label={t('biodata', 'permanent_same_as_present')}
                  onChange={toggleSamePermanent}
                />

                {/* Section 2 — Permanent Address */}
                {sameAddr ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-sm text-slate-500">
                    {t('biodata', 'permanent_same_summary')}
                  </div>
                ) : (
                  <AddressBlock
                    title={t('biodata', 'permanent_address')}
                    helper={t('biodata', 'permanent_address_help')}
                    country={data.permanent_country ?? ''}
                    onCountry={v => setData('permanent_country', v as never)}
                    bd={{ division: data.division, district: data.district, upazila: data.upazila }}
                    onBd={val => setData({ ...data, division: val.division ?? '', district: val.district ?? '', upazila: val.upazila ?? '' } as never)}
                    area={data.village_area ?? ''}
                    onArea={v => setData('village_area', v as never)}
                    areaLabel={t('biodata', 'addr_area')}
                    areaPh={t('biodata', 'addr_area_ph')}
                    city={data.district ?? ''}
                    onCity={v => setData('district', v as never)}
                    state={data.division ?? ''}
                    onState={v => setData('division', v as never)}
                    errors={{ country: errors.permanent_country, division: errors.division, district: errors.district, city: errors.district }}
                  />
                )}

                <Input
                  label={t('biodata', 'grew_up_in_q')}
                  value={(data.grew_up_in as string) ?? ''}
                  onChange={e => setData('grew_up_in', e.target.value as never)}
                  error={errors.grew_up_in}
                  placeholder={t('biodata', 'grew_up_in_ph')}
                  maxLength={60}
                />
              </>
            )}

            {/* ── Step 3: Religion ── */}
            {step === 3 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('religion') && (
                    <SearchableSelect
                      label={fcLabel('religion', t('biodata', 'religion'))}
                      value={data.religion ?? ''}
                      onChange={v => setData('religion', v as never)}
                      options={localizeOptions(RELIGION_OPTIONS, locale)}
                      error={errors.religion}
                      allowFreeText
                      required={fcRequired('religion')}
                      placeholder={t('biodata', 'wz_ph_religion')}
                    />
                  )}
                  {isIslam && fcVisible('sect') && (
                    <SearchableSelect
                      label={fcLabel('sect', t('biodata', 'sect'))}
                      value={data.sect ?? ''}
                      onChange={v => setData('sect', v as never)}
                      options={localizeOptions(SECT_OPTIONS, locale)}
                      error={errors.sect}
                      allowFreeText
                      required={fcRequired('sect')}
                      placeholder={t('biodata', 'x_ph_sect')}
                    />
                  )}
                </div>

                {isIslam && (
                  <>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-3">
                      <SectionLabel>{t('biodata', 'wz_sec_practice')}</SectionLabel>
                      {fcVisible('prayers_info') && (
                        <ChoiceChips
                          label={fcLabel('prayers_info', t('biodata', 'prayers_info'))}
                          value={data.prayers_info ?? ''}
                          onChange={v => setData('prayers_info', v as never)}
                          options={prayersOpts}
                          error={errors.prayers_info}
                          required={fcRequired('prayers_info')}
                        />
                      )}
                      {hardIslamic && fcVisible('quran_recitation') && (
                        <SearchableSelect
                          label={fcLabel('quran_recitation', t('biodata', 'quran_recitation'))}
                          value={data.quran_recitation ?? ''}
                          onChange={v => setData('quran_recitation', v as never)}
                          options={quranOpts}
                          error={errors.quran_recitation}
                          required={fcRequired('quran_recitation')}
                        />
                      )}
                    </div>

                    {hardIslamic && (
                    <>
                    <div className="space-y-4">
                      <SectionLabel>{t('biodata', 'wz_sec_appearance')}</SectionLabel>
                      {user.gender === 'female' ? (
                        <>
                          <ChoiceCards
                            label={fcLabel('hijab_info', t('biodata', 'hijab_info'))}
                            value={data.hijab_info ?? ''}
                            onChange={v => setData('hijab_info', v as never)}
                            options={hijabOpts}
                            error={errors.hijab_info}
                            required={fcRequired('hijab_info')}
                          />
                          <Input
                            label={`${t('biodata', 'niqab_since')} (${t('common', 'optional')})`}
                            value={data.niqab_since ?? ''}
                            onChange={e => setData('niqab_since', e.target.value as never)}
                            error={errors.niqab_since}
                            placeholder={t('biodata', 'since_ph')}
                          />
                          <WizardTextarea
                            label={`${t('biodata', 'purdah_details')} (${t('common', 'optional')})`}
                            value={(data.purdah_details as string) ?? ''}
                            onChange={v => setData('purdah_details', v as never)}
                            error={errors.purdah_details}
                            placeholder={t('biodata', 'purdah_details_ph')}
                            assist={{ field: 'religious', mode: user.mode, gender: user.gender }}
                            rows={2}
                            maxLength={500}
                          />
                        </>
                      ) : (
                        <>
                          <ChoiceCards
                            label={fcLabel('beard_info', t('biodata', 'beard_info'))}
                            value={data.beard_info ?? ''}
                            onChange={v => setData('beard_info', v as never)}
                            options={localizeOptions(BEARD_OPTIONS, locale)}
                            error={errors.beard_info}
                            required={fcRequired('beard_info')}
                          />
                          <SearchableSelect
                            label={t('biodata', 'clothing_style') || 'Clothing Style'}
                            value={data.clothing_style ?? ''}
                            onChange={v => setData('clothing_style', v as never)}
                            options={localizeOptions(CLOTHING_OPTIONS, locale)}
                            error={errors.clothing_style}
                            allowFreeText
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                            <Input
                              label={`${t('biodata', 'beard_since')} (${t('common', 'optional')})`}
                              value={data.beard_since ?? ''}
                              onChange={e => setData('beard_since', e.target.value as never)}
                              error={errors.beard_since}
                              placeholder={t('biodata', 'since_ph')}
                            />
                            <div className="pb-1">
                              <WizardToggle
                                value={!!data.pants_above_ankle}
                                label={t('biodata', 'pants_above_ankle')}
                                onChange={v => setData('pants_above_ankle', v as never)}
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Deeper deen practice detail (all optional) */}
                    <div className="space-y-4">
                      <p className="text-sm font-semibold text-slate-700">{t('biodata', 'deen_detail_section')}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                          label={`${t('biodata', 'prayer_start_age')} (${t('common', 'optional')})`}
                          value={data.prayer_start_age ?? ''}
                          onChange={e => setData('prayer_start_age', e.target.value as never)}
                          error={errors.prayer_start_age}
                          placeholder={t('biodata', 'prayer_start_age_ph')}
                        />
                        <Input
                          label={`${t('biodata', 'weekly_missed_prayers')} (${t('common', 'optional')})`}
                          value={data.weekly_missed_prayers ?? ''}
                          onChange={e => setData('weekly_missed_prayers', e.target.value as never)}
                          error={errors.weekly_missed_prayers}
                          placeholder={t('biodata', 'weekly_missed_prayers_ph')}
                        />
                      </div>
                      <Input
                        label={`${t('biodata', 'mahram_practice')} (${t('common', 'optional')})`}
                        value={data.mahram_practice ?? ''}
                        onChange={e => setData('mahram_practice', e.target.value as never)}
                        error={errors.mahram_practice}
                        placeholder={t('biodata', 'mahram_practice_ph')}
                      />
                      <Input
                        label={`${t('biodata', 'islamic_books_read')} (${t('common', 'optional')})`}
                        value={data.islamic_books_read ?? ''}
                        onChange={e => setData('islamic_books_read', e.target.value as never)}
                        error={errors.islamic_books_read}
                        placeholder={t('biodata', 'islamic_books_read_ph')}
                      />
                      <Input
                        label={`${t('biodata', 'deen_work_details')} (${t('common', 'optional')})`}
                        value={data.deen_work_details ?? ''}
                        onChange={e => setData('deen_work_details', e.target.value as never)}
                        error={errors.deen_work_details}
                        placeholder={t('biodata', 'deen_work_details_ph')}
                      />
                      <Input
                        label={`${t('biodata', 'social_media_usage')} (${t('common', 'optional')})`}
                        value={data.social_media_usage ?? ''}
                        onChange={e => setData('social_media_usage', e.target.value as never)}
                        error={errors.social_media_usage}
                        placeholder={t('biodata', 'social_media_usage_ph')}
                      />
                    </div>

                    {user.mode === 'islamic' && (
                      <div>
                      <p className="mb-1.5 text-[13px] font-semibold text-[#02359e]">{t('biodata', 'family_religious_condition_q')} <span className="font-normal text-slate-400">({t('common', 'optional')})</span></p>
                      <SearchableSelect
                        value={(data.family_religious_condition as string) ?? ''}
                        onChange={v => setData('family_religious_condition', v as never)}
                        options={(locale === 'bn'
                          ? ['অত্যন্ত দ্বীনদার পরিবার', 'দ্বীনদার পরিবার', 'ধর্মীয় অনুশাসন মেনে চলার চেষ্টা করেন', 'মোটামুটি ধার্মিক', 'সাধারণ পরিবার']
                          : ['Very religious family', 'Religious family', 'Try to follow religious rules', 'Moderately religious', 'Ordinary family']
                        ).map(v => ({ value: v, label: v }))}
                        error={errors.family_religious_condition}
                        allowFreeText
                        placeholder={t('biodata', 'wz_ph_select')}
                      />
                      </div>
                    )}

                    </>
                    )}
                  </>
                )}
              </>
            )}

            {/* ── Step 4: Education & Career ── */}
            {step === 4 && (
              <>
                {/* ═══ EDUCATION ═══ — the whole education-system block (system,
                    highest qualification + detailed records) can be hidden/required
                    by the admin via the registry (education_medium). */}
                {fcVisible('education_medium') && (
                <>
                <SectionLabel>{t('biodata', 'section_education')}</SectionLabel>

                {/* Education System drives everything below. Highest Qualification
                    appears only for the laddered systems (not free-text `other`). */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SheetSelect
                    label={fcLabel('education_medium', t('biodata', 'education_system'))}
                    value={data.education_medium ?? ''}
                    onChange={handleSystemChange}
                    options={eduMediumOpts}
                    error={errors.education_medium}
                    helperText={t('biodata', 'education_system_help')}
                    required={fcRequired('education_medium')}
                  />
                  {isEduSystem(eduSystem) && !isOtherSystem && fcVisible('highest_qualification') && (
                    <SheetSelect
                      label={fcLabel('highest_qualification', t('biodata', 'highest_qualification'))}
                      value={data.highest_qualification ?? ''}
                      onChange={handleHighestChange}
                      options={highestOpts}
                      error={errors.highest_qualification}
                      required={fcRequired('highest_qualification')}
                    />
                  )}
                </div>

                {eduNotice && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <span>{eduNotice}</span>
                  </div>
                )}

                {/* (a) No system chosen yet */}
                {!hasSystem && (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-6 text-center">
                    <p className="text-sm text-slate-400">{t('biodata', 'edu_select_system_first')}</p>
                  </div>
                )}

                {/* (b) Laddered system chosen but no highest qualification yet */}
                {isEduSystem(eduSystem) && !isOtherSystem && !hasHighest && (
                  <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                    <GraduationCap size={16} className="mt-0.5 shrink-0" />
                    <span>{t('biodata', 'edu_select_highest_first')}</span>
                  </div>
                )}

                {/* (c) Low qualification (below SSC-equivalent): no detailed records */}
                {(isLowQualification || isOtherHighest) && (
                  <div className="space-y-3">
                    {isLowQualification && <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <CheckCircle size={18} className="mt-0.5 shrink-0 text-emerald-500" />
                      <div>
                        <p className="text-sm font-medium text-slate-700">{t('biodata', 'edu_low_qual_title')}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{t('biodata', 'edu_low_qual_desc')}</p>
                      </div>
                    </div>}

                    {hasDetailedRecords && !isOtherHighest ? (
                      <>
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                          <span>{t('biodata', 'edu_low_qual_review')}</span>
                        </div>
                        <div className="space-y-3">
                          {eduRecords.map((rec, idx) => (
                            <EducationRecordCard
                              key={idx}
                              record={rec}
                              index={idx}
                              levelOptions={recordLevelOpts(rec.level ?? '')}
                              levelLabel={t('biodata', 'edu_record_level')}
                              allowFreeLevel={false}
                              invalid={eduInvalidIndexes.includes(idx)}
                              invalidMsg={t('biodata', 'edu_level_too_high')}
                              onChange={r => updateEdu(idx, r)}
                              onRemove={() => removeEdu(idx)}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      <Input
                        label={t('biodata', 'edu_low_qual_note_label')}
                        value={lowQualNote}
                        onChange={e => setLowQualNote(e.target.value)}
                        placeholder={t('biodata', 'edu_low_qual_note_ph')}
                      />
                    )}
                  </div>
                )}

                {/* (d) Auto-generated education timeline (dropdown-only). */}
                {autoMode && fcVisible('education_details') && (
                  <EducationAuto
                    records={eduRecords}
                    locale={locale}
                    levelLabel={lv => { const k = levelLabelKey(eduSystem, lv); return k ? t('biodata', k) : lv }}
                    onChange={updateEdu}
                    onChangeAll={rs => setData('education_details', rs as never)}
                    showErrors={eduTried}
                    swapLevels={ALT_SWAP[eduSystem]}
                    onSwap={(i, to) => updateEdu(i, normaliseEdu({ level: to, edu_type: deriveEduMethod(eduSystem) }))}
                  />
                )}

                {/* Additional education systems (EducationExtra) are no longer offered — the free-text box below replaces them.
                    Previously saved education_extra data is kept untouched. */}
                {/* (d2) Free-text: anything else (other mediums, deeni study, hifz, honours year …). */}
                {fcVisible('education_details') && (
                  <WizardTextarea
                    label={t('biodata', 'other_education')}
                    value={(data.other_education as string) ?? ''}
                    onChange={v => setData('other_education', v as never)}
                    error={errors.other_education}
                    placeholder={t('biodata', 'other_education_ph')}
                    rows={4}
                    maxLength={1500}
                  />
                )}

                {/* (d3) Short courses & trainings (computer, IELTS, graphics, diploma …). */}
                {fcVisible('education_details') && (
                  <TrainingCourses value={toCourses(data.training_courses)} onChange={v => setData('training_courses', v as never)} />
                )}

                {/* (e) Free-text `other` system keeps the manual record cards. */}
                {isOtherSystem && fcVisible('education_details') && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">{t('biodata', 'education_records_help')}</p>
                    <div className="space-y-3">
                      {eduRecords.map((rec, idx) => (
                        <EducationRecordCard
                          key={idx}
                          record={rec}
                          index={idx}
                          levelOptions={recordLevelOpts(rec.level ?? '')}
                          levelLabel={t('biodata', 'edu_record_level')}
                          allowFreeLevel
                          invalid={eduInvalidIndexes.includes(idx)}
                          invalidMsg={t('biodata', 'edu_level_too_high')}
                          onChange={r => updateEdu(idx, r)}
                          onRemove={() => removeEdu(idx)}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={addEdu}
                      className="flex items-center gap-2 w-full justify-center rounded-xl border-2 border-dashed border-primary-300 bg-primary-50 px-4 py-3 text-sm font-medium text-primary-600 hover:bg-primary-100 hover:border-primary-400 transition-colors"
                    >
                      <Plus size={16} /> {t('biodata', 'edu_add_record')}
                    </button>
                  </div>
                )}
                </>
                )}

                {/* ═══ CAREER ═══ */}
                <div className="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-amber-200">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Briefcase size={19} /></span>
                  <p className="text-base font-bold text-amber-900">{t('biodata', 'section_career')}</p>
                </div>

                <div className="space-y-4 rounded-2xl border border-amber-200/80 bg-white p-3.5 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('occupation') && (
                    <SearchableSelect
                      label={fcLabel('occupation', t('biodata', 'occupation'))}
                      value={data.occupation ?? ''}
                      onChange={v => setData('occupation', v as never)}
                      options={localizeOptions(OCCUPATION_OPTIONS, locale)}
                      error={errors.occupation}
                      allowFreeText
                      required={fcRequired('occupation')}
                      placeholder={t('biodata', 'occupation_ph')}
                      searchPlaceholder={t('biodata', 'occupation_type_ph')}
                    />
                  )}
                </div>

                <WizardTextarea
                  label={t('biodata', 'profession_details')}
                  value={(data.profession_details as string) ?? ''}
                  onChange={v => setData('profession_details', v as never)}
                  error={errors.profession_details}
                  placeholder={t('biodata', 'profession_details_ph')}
                  rows={3}
                  assist={{ field: 'profession_details', mode: user.mode, gender: user.gender, occupation: localizeOptions(OCCUPATION_OPTIONS, locale).find(o => o.value === data.occupation)?.label ?? (data.occupation as string) ?? '' }}
                />

                {/* Income — all optional, privacy-first defaults */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={`${t('biodata', 'monthly_income')} (${t('common', 'optional')})`}
                    type="text"
                    inputMode="numeric"
                    value={data.monthly_income !== '' && data.monthly_income != null ? String(data.monthly_income) : ''}
                    onChange={e => {
                      const digits = e.target.value.replace(/[^\d]/g, '')
                      setData('monthly_income', (digits ? parseInt(digits, 10) : '') as never)
                    }}
                    onWheel={e => (e.target as HTMLInputElement).blur()}
                    error={errors.monthly_income}
                    placeholder={t('biodata', 'monthly_income_ph')}
                    helperText={t('biodata', 'monthly_income_help')}
                  />
                </div>

                <WizardTextarea
                  label={`${t('biodata', 'future_career_plan')} (${t('common', 'optional')})`}
                  value={(data.future_career_plan as string) ?? ''}
                  onChange={v => setData('future_career_plan', v as never)}
                  error={errors.future_career_plan}
                  placeholder={t('biodata', 'future_career_plan_ph')}
                  rows={2}
                  maxLength={500}
                  assist={{ field: 'future_career_plan', mode: user.mode, gender: user.gender }}
                />
                </div>
              </>
            )}

            {/* ── Step 6: Family ── */}
            {step === 6 && (
              <>
                <SectionLabel>{t('biodata', 'wz_sec_father')}</SectionLabel>
                <div className="space-y-3">
                  <Input
                    label={t('biodata', 'father_name')}
                    value={data.father_name ?? ''}
                    onChange={e => setData('father_name', e.target.value as never)}
                    error={errors.father_name}
                    placeholder={t('biodata', 'wz_ph_father_name')}
                  />
                  <AliveChoice
                    value={data.father_alive !== false}
                    label={t('biodata', 'father_status')}
                    yes={t('biodata', 'alive_yes')}
                    no={t('biodata', 'alive_no')}
                    onChange={v => setData('father_alive', v as never)}
                />
                </div>
                <div>
                  {fcVisible('father_profession') && (
                    <SearchableSelect
                      label={fcLabel('father_profession', t('biodata', 'father_profession'))}
                      value={data.father_profession ?? ''}
                      onChange={v => setData('father_profession', v as never)}
                      options={localizeOptions(PROFESSION_OPTIONS, locale)}
                      error={errors.father_profession}
                      allowFreeText
                      required={fcRequired('father_profession')}
                      placeholder={t('biodata', 'x_ph_father_prof')}
                    />
                  )}
                </div>

                {fcVisible('father_profession') && (
                  <WizardTextarea
                    label={`${t('biodata', 'father_profession_details')} (${t('common', 'optional')})`}
                    value={(data.father_profession_details as string) ?? ''}
                    onChange={v => setData('father_profession_details', v as never)}
                    error={errors.father_profession_details}
                    placeholder={t('biodata', 'father_profession_details_ph')}
                    rows={3}
                    maxLength={500}
                  />
                )}

                <SectionLabel>{t('biodata', 'wz_sec_mother')}</SectionLabel>
                <div className="space-y-3">
                  <Input
                    label={t('biodata', 'mother_name')}
                    value={data.mother_name ?? ''}
                    onChange={e => setData('mother_name', e.target.value as never)}
                    error={errors.mother_name}
                    placeholder={t('biodata', 'wz_ph_mother_name')}
                  />
                  <AliveChoice
                    value={data.mother_alive !== false}
                    label={t('biodata', 'mother_status')}
                    yes={t('biodata', 'alive_yes')}
                    no={t('biodata', 'alive_no')}
                    onChange={v => setData('mother_alive', v as never)}
                />
                </div>
                <div>
                  {fcVisible('mother_profession') && (
                    <SearchableSelect
                      label={fcLabel('mother_profession', t('biodata', 'mother_profession'))}
                      value={data.mother_profession ?? ''}
                      onChange={v => setData('mother_profession', v as never)}
                      options={localizeOptions(PROFESSION_OPTIONS, locale)}
                      error={errors.mother_profession}
                      allowFreeText
                      required={fcRequired('mother_profession')}
                      placeholder={t('biodata', 'x_ph_mother_prof')}
                    />
                  )}
                </div>

                {/* Siblings */}
                <SectionLabel>{t('biodata', 'wz_sec_siblings')}</SectionLabel>
                <div className="grid grid-cols-2 gap-4">
                  {fcVisible('brothers') && (
                    <SearchableSelect
                      label={fcLabel('brothers', t('biodata', 'brothers'))}
                      value={data.brothers !== '' && data.brothers !== undefined ? String(data.brothers) : ''}
                      onChange={handleBrotherCount}
                      options={COUNT_OPTIONS}
                      error={errors.brothers}
                      placeholder="0"
                      required={fcRequired('brothers')}
                    />
                  )}
                  {fcVisible('sisters') && (
                    <SearchableSelect
                      label={fcLabel('sisters', t('biodata', 'sisters'))}
                      value={data.sisters !== '' && data.sisters !== undefined ? String(data.sisters) : ''}
                      onChange={handleSisterCount}
                      options={COUNT_OPTIONS}
                      error={errors.sisters}
                      placeholder="0"
                      required={fcRequired('sisters')}
                    />
                  )}
                </div>

                {/* Brother details — admin can hide the sibling cards via the registry. */}
                {broDetails.length > 0 && fcVisible('brothers_details') && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Brother Details <span className="text-slate-300 font-normal">(optional)</span>
                    </p>
                    {broDetails.map((s, idx) => (
                      <SiblingDetailCard
                        key={idx}
                        sibling={s}
                        index={idx}
                        genderLabel="Brother"
                        onChange={s => updateBro(idx, s)}
                        onRemove={() => {
                          const next = broDetails.filter((_, i) => i !== idx)
                          setData('brothers_details', next as never)
                          setData('brothers', next.length as never)
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Sister details — admin can hide the sibling cards via the registry. */}
                {sisDetails.length > 0 && fcVisible('sisters_details') && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      Sister Details <span className="text-slate-300 font-normal">(optional)</span>
                    </p>
                    {sisDetails.map((s, idx) => (
                      <SiblingDetailCard
                        key={idx}
                        sibling={s}
                        index={idx}
                        genderLabel="Sister"
                        onChange={s => updateSis(idx, s)}
                        onRemove={() => {
                          const next = sisDetails.filter((_, i) => i !== idx)
                          setData('sisters_details', next as never)
                          setData('sisters', next.length as never)
                        }}
                      />
                    ))}
                  </div>
                )}

                <SectionLabel>{t('biodata', 'wz_sec_family_bg')}</SectionLabel>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('family_financial_status') && (
                    <SearchableSelect
                      label={fcLabel('family_financial_status', t('biodata', 'family_financial_status'))}
                      value={data.family_financial_status ?? ''}
                      onChange={v => setData('family_financial_status', v as never)}
                      options={financeOpts}
                      error={errors.family_financial_status}
                      required={fcRequired('family_financial_status')}
                    />
                  )}
                  <SearchableSelect
                    label={t('biodata', 'home_ownership')}
                    value={data.home_ownership ?? ''}
                    onChange={v => setData('home_ownership', v as never)}
                    options={homeOpts}
                    error={errors.home_ownership}
                  />
                </div>

                <WizardTextarea
                  label={t('biodata', 'family_assets_details')}
                  required
                  value={(data.family_assets_details as string) ?? ''}
                  onChange={v => setData('family_assets_details', v as never)}
                  error={errors.family_assets_details}
                  placeholder={t('biodata', 'family_assets_details_ph')}
                  rows={3}
                  maxLength={1000}
                />

                <SectionLabel>{t('biodata', 'relatives_details')}</SectionLabel>
                <WizardTextarea
                  label={`${t('biodata', 'relatives_details')} (${t('common', 'optional')})`}
                  value={(data.relatives_details as string) ?? ''}
                  onChange={v => setData('relatives_details', v as never)}
                  error={errors.relatives_details}
                  placeholder={t('biodata', 'relatives_details_ph')}
                  rows={4}
                  maxLength={1000}
                />

                <SectionLabel>{t('biodata', 'family_special_note')}</SectionLabel>
                <WizardTextarea
                  label={`${t('biodata', 'family_special_note')} (${t('common', 'optional')})`}
                  value={(data.family_special_note as string) ?? ''}
                  onChange={v => setData('family_special_note', v as never)}
                  error={errors.family_special_note}
                  placeholder={t('biodata', 'family_special_note_ph')}
                  rows={3}
                  maxLength={1000}
                />
              </>
            )}

            {/* ── Step 5: Lifestyle ── */}
            {(step === 5 || step === 3) && (
              <>
                {/* Diet & Smoking removed from the form — columns kept in the DB so
                    existing values are preserved and re-saved untouched. */}
                {fcVisible('hobbies') && (
                  <HobbiesQA
                    label={t('biodata', 'hobbies_q')}
                    required={fcRequired('hobbies')}
                    value={(data.hobbies as string) ?? ''}
                    onChange={v => setData('hobbies', v as never)}
                    error={errors.hobbies}
                  />
                )}
              </>
            )}

            {/* ── Step 7: Marriage & Guardian ── */}
            {step === 7 && (
              <>
                {maritalSubstatusOpts.length > 0 && (
                  <SearchableSelect
                    label={t('biodata', 'marital_substatus')}
                    value={data.marital_substatus ?? ''}
                    onChange={v => setData('marital_substatus', v as never)}
                    options={maritalSubstatusOpts}
                    error={errors.marital_substatus}
                  />
                )}

                <SectionLabel>{t('biodata', 'marriage_thoughts_section')}</SectionLabel>
                {fcVisible('why_getting_married') && (
                  <WizardTextarea
                    label={fcFieldLabel('why_getting_married', t('biodata', 'why_getting_married'))}
                    required={fcRequired('why_getting_married')}
                    value={(data.why_getting_married as string) ?? ''}
                    onChange={v => setData('why_getting_married', v as never)}
                    error={errors.why_getting_married}
                    placeholder={t('biodata', 'why_getting_married_ph')}
                    rows={3}
                    maxLength={1000}
                    assist={{ field: 'why_getting_married', mode: user.mode, gender: user.gender }}
                  />
                )}
                {fcVisible('marriage_thoughts') && (
                  <WizardTextarea
                    label={fcFieldLabel('marriage_thoughts', t('biodata', 'marriage_thoughts'))}
                    required={fcRequired('marriage_thoughts')}
                    value={(data.marriage_thoughts as string) ?? ''}
                    onChange={v => setData('marriage_thoughts', v as never)}
                    error={errors.marriage_thoughts}
                    placeholder={t('biodata', 'marriage_thoughts_ph')}
                    rows={3}
                    maxLength={1000}
                    assist={{ field: 'marriage_thoughts', mode: user.mode, gender: user.gender }}
                  />
                )}
                <Input
                  label={`${t('biodata', 'marriage_timeline')} (${t('common', 'optional')})`}
                  value={data.marriage_timeline ?? ''}
                  onChange={e => setData('marriage_timeline', e.target.value as never)}
                  error={errors.marriage_timeline}
                  placeholder={t('biodata', 'marriage_timeline_ph')}
                />

                {user.gender === 'male' && (
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-3">
                    <SectionLabel>{t('biodata', 'after_marriage_section')}</SectionLabel>
                    {hardIslamic && fcVisible('wife_in_veil') && (
                      <WizardToggle value={!!data.wife_in_veil} label={fcLabel('wife_in_veil', t('biodata', 'wife_in_veil'))}
                        onChange={v => setData('wife_in_veil', v as never)} />
                    )}
                    <WizardToggle value={!!data.wife_study_allowed} label={t('biodata', 'wife_study_allowed')}
                      onChange={v => setData('wife_study_allowed', v as never)} />
                    <WizardToggle value={!!data.wife_job_allowed} label={t('biodata', 'wife_job_allowed')}
                      onChange={v => setData('wife_job_allowed', v as never)} />
                    {fcVisible('polygamy_open') && (
                      <WizardToggle value={!!data.polygamy_open} label={fcLabel('polygamy_open', t('biodata', 'polygamy_open'))}
                        onChange={v => setData('polygamy_open', v as never)} />
                    )}
                    <Input
                      label={`${t('biodata', 'expect_gift_from_bride')} (${t('common', 'optional')})`}
                      value={data.expect_gift_from_bride ?? ''}
                      onChange={e => setData('expect_gift_from_bride', e.target.value as never)}
                      error={errors.expect_gift_from_bride}
                      placeholder={t('biodata', 'expect_gift_ph')}
                    />
                    {!!data.expect_gift_from_bride && (
                      <Input
                        label={t('biodata', 'gift_expectation_details')}
                        value={data.gift_expectation_details ?? ''}
                        onChange={e => setData('gift_expectation_details', e.target.value as never)}
                        error={errors.gift_expectation_details}
                        placeholder={t('biodata', 'gift_expectation_details_ph')}
                      />
                    )}
                  </div>
                )}

                {user.gender === 'female' && (
                  <div className="rounded-xl bg-rose-50 border border-rose-100 p-4 space-y-3">
                    <SectionLabel>{t('biodata', 'female_intentions_section')}</SectionLabel>
                    {fcVisible('wants_to_work') && (
                      <WizardToggle value={!!data.wants_to_work} label={fcLabel('wants_to_work', t('biodata', 'wants_to_work'))}
                        onChange={v => setData('wants_to_work', v as never)} />
                    )}
                    <WizardToggle value={!!data.continue_study} label={t('biodata', 'continue_study')}
                      onChange={v => setData('continue_study', v as never)} />
                    <WizardToggle value={!!data.continue_job} label={t('biodata', 'continue_job')}
                      onChange={v => setData('continue_job', v as never)} />
                    <Input
                      label={`${t('biodata', 'preferred_living')} (${t('common', 'optional')})`}
                      value={data.preferred_living ?? ''}
                      onChange={e => setData('preferred_living', e.target.value as never)}
                      error={errors.preferred_living}
                      placeholder={t('biodata', 'preferred_living_ph')}
                    />
                  </div>
                )}

                {fcVisible('guardian_agree') && (
                  <WizardToggle value={!!data.guardian_agree} label={fcLabel('guardian_agree', t('biodata', 'guardian_agree'))}
                    onChange={v => setData('guardian_agree', v as never)} />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('residence_after_marriage') && (
                    <SearchableSelect
                      label={fcLabel('residence_after_marriage', t('biodata', 'residence_after_marriage'))}
                      value={data.residence_after_marriage ?? ''}
                      onChange={v => setData('residence_after_marriage', v as never)}
                      options={localizeOptions(RESIDENCE_OPTIONS, locale)}
                      error={errors.residence_after_marriage}
                      allowFreeText
                      required={fcRequired('residence_after_marriage')}
                      placeholder={t('biodata', 'wz_ph_location_pref')}
                    />
                  )}
                  <SearchableSelect
                    label={t('biodata', 'post_marriage_plan')}
                    value={data.post_marriage_plan ?? ''}
                    onChange={v => setData('post_marriage_plan', v as never)}
                    options={localizeOptions(POST_MARRIAGE_OPTIONS, locale)}
                    error={errors.post_marriage_plan}
                    allowFreeText
                    placeholder={t('biodata', 'wz_ph_stay_abroad')}
                  />
                </div>

                {/* Children — only for previously married */}
                {isPreviouslyMarried && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
                    <SectionLabel>{t('biodata', 'wz_sec_prev_children')}</SectionLabel>
                    <WizardToggle
                      value={!!data.has_children}
                      label={t('biodata', 'x_has_children')}
                      onChange={v => setData('has_children', v as never)}
                    />
                    {data.has_children && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Input
                            label={t('biodata', 'x_children_count')}
                            type="number"
                            value={data.children_count !== '' && data.children_count !== undefined ? String(data.children_count) : ''}
                            onChange={e => setData('children_count', (e.target.value ? parseInt(e.target.value, 10) : '') as never)}
                            error={errors.children_count}
                            placeholder={t('biodata', 'x_ph_count')}
                          />
                          <Input
                            label={t('biodata', 'children_live_with')}
                            value={data.children_live_with ?? ''}
                            onChange={e => setData('children_live_with', e.target.value as never)}
                            error={errors.children_live_with}
                            placeholder={t('biodata', 'x_ph_live_with')}
                          />
                        </div>
                        <WizardTextarea
                          label={t('biodata', 'x_children_details')}
                          value={(data.children_notes as string) ?? ''}
                          onChange={v => setData('children_notes', v as never)}
                          error={errors.children_notes}
                          placeholder={t('biodata', 'wz_ph_children')}
                          rows={2}
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Divorced-specific */}
                {data.marital_status === 'divorced' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                    <SectionLabel>{t('biodata', 'divorce_section')}</SectionLabel>
                    <p className="text-xs text-amber-700">{t('biodata', 'sensitive_note')}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        required
                        label={`${t('biodata', 'previous_marriage_date')}`}
                        type="date"
                        value={data.previous_marriage_date ?? ''}
                        onChange={e => setData('previous_marriage_date', e.target.value as never)}
                        error={errors.previous_marriage_date}
                      />
                      <Input
                        required
                        label={`${t('biodata', 'divorce_date')}`}
                        type="date"
                        value={data.divorce_date ?? ''}
                        onChange={e => setData('divorce_date', e.target.value as never)}
                        error={errors.divorce_date}
                      />
                    </div>
                    <WizardTextarea
                      label={`${t('biodata', 'divorce_reason')}`}
                      required
                      value={(data.divorce_reason as string) ?? ''}
                      onChange={v => setData('divorce_reason', v as never)}
                      error={errors.divorce_reason}
                      placeholder={t('biodata', 'divorce_reason_ph')}
                      rows={2}
                      maxLength={1000}
                    />
                  </div>
                )}

                {/* Widowed-specific */}
                {data.marital_status === 'widowed' && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <SectionLabel>{t('biodata', 'widowed_section')}</SectionLabel>
                    <p className="text-xs text-slate-500">{t('biodata', 'sensitive_note')}</p>
                    <Input
                      required
                      label={`${t('biodata', 'previous_marriage_date')}`}
                      type="date"
                      value={data.previous_marriage_date ?? ''}
                      onChange={e => setData('previous_marriage_date', e.target.value as never)}
                      error={errors.previous_marriage_date}
                    />
                    <Input
                      required
                      label={`${t('biodata', 'spouse_death_date')}`}
                      type="date"
                      value={data.spouse_death_date ?? ''}
                      onChange={e => setData('spouse_death_date', e.target.value as never)}
                      error={errors.spouse_death_date}
                    />
                    <WizardTextarea
                      label={`${t('biodata', 'spouse_death_reason')}`}
                      required
                      value={(data.spouse_death_reason as string) ?? ''}
                      onChange={v => setData('spouse_death_reason', v as never)}
                      error={errors.spouse_death_reason}
                      placeholder={t('biodata', 'spouse_death_reason_ph')}
                      rows={2}
                      maxLength={1000}
                    />
                    <WizardTextarea
                      label={`${t('biodata', 'child_acceptance_expectation')}`}
                      value={(data.child_acceptance_expectation as string) ?? ''}
                      onChange={v => setData('child_acceptance_expectation', v as never)}
                      error={errors.child_acceptance_expectation}
                      placeholder={t('biodata', 'child_acceptance_expectation_ph')}
                      rows={2}
                      maxLength={1000}
                    />
                  </div>
                )}

                {/* Married / second-marriage-specific */}
                {data.marital_status === 'married' && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <SectionLabel>{t('biodata', 'second_marriage_section')}</SectionLabel>
                    <p className="text-xs text-slate-500">{t('biodata', 'sensitive_note')}</p>
                    <WizardTextarea
                      label={`${t('biodata', 'reason_for_second_marriage')} (${t('common', 'optional')})`}
                      value={(data.reason_for_second_marriage as string) ?? ''}
                      onChange={v => setData('reason_for_second_marriage', v as never)}
                      error={errors.reason_for_second_marriage}
                      placeholder={t('biodata', 'reason_for_second_marriage_ph')}
                      rows={2}
                      maxLength={1000}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label={`${t('biodata', 'current_wife_count')} (${t('common', 'optional')})`}
                        type="number"
                        value={data.current_wife_count !== '' && data.current_wife_count !== undefined ? String(data.current_wife_count) : ''}
                        onChange={e => setData('current_wife_count', (e.target.value ? parseInt(e.target.value, 10) : '') as never)}
                        error={errors.current_wife_count}
                        placeholder="e.g. 1"
                      />
                      <Input
                        label={`${t('biodata', 'second_marriage_living')} (${t('common', 'optional')})`}
                        value={data.second_marriage_living ?? ''}
                        onChange={e => setData('second_marriage_living', e.target.value as never)}
                        error={errors.second_marriage_living}
                        placeholder={t('biodata', 'second_marriage_living_ph')}
                      />
                    </div>
                    <WizardToggle value={!!data.current_family_consent} label={t('biodata', 'current_family_consent')}
                      onChange={v => setData('current_family_consent', v as never)} />
                    <WizardToggle value={!!data.first_wife_knows} label={t('biodata', 'first_wife_knows')}
                      onChange={v => setData('first_wife_knows', v as never)} />
                  </div>
                )}

              </>
            )}

            {/* ── Step 9: Contact & Privacy ── */}
            {step === 9 && (
              <>
                <div className="overflow-hidden rounded-2xl border border-[#d9cdee] bg-white">
                  <div className="border-b border-[#e6dcf4] bg-[#edf3fe] px-4 py-2.5 text-[13px] font-bold text-[#02359e]">{t('biodata', 'owner_contact_section')}</div>
                  <div className="space-y-4 p-4">
                <div className="grid grid-cols-1 gap-4">
                  {fcVisible('contact_person_name') && (
                    <Input
                      label={t('biodata', 'contact_person_name')}
                      required={fcRequired('contact_person_name')}
                      value={data.contact_person_name ?? ''}
                      onChange={e => setData('contact_person_name', e.target.value as never)}
                      error={errors.contact_person_name}
                      placeholder={fieldControl['contact_person_name']?.placeholder || t('biodata', 'contact_person_name_ph')}
                    />
                  )}
                </div>
                {fcVisible('whatsapp_number') && (
                  <PhoneNumberInput
                    label={fcLabel('whatsapp_number', t('biodata', 'whatsapp_number'))}
                    optional={!fcRequired('whatsapp_number')}
                    required={fcRequired('whatsapp_number')}
                    value={data.whatsapp_number ?? ''}
                    onChange={v => setData('whatsapp_number', v as never)}
                    error={errors.whatsapp_number}
                  />
                )}


                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#d9cdee] bg-white">
                  <div className="border-b border-[#e6dcf4] bg-[#edf3fe] px-4 py-2.5 text-[13px] font-bold text-[#02359e]">{t('biodata', 'guardian_contact_section')}</div>
                  <div className="space-y-4 p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('guardian_name') && (
                    <Input
                      label={fcFieldLabel('guardian_name', t('biodata', 'guardian_name'))}
                      required={fcRequired('guardian_name')}
                      value={data.guardian_name ?? ''}
                      onChange={e => setData('guardian_name', e.target.value as never)}
                      error={errors.guardian_name}
                      placeholder={fieldControl['guardian_name']?.placeholder || t('biodata', 'guardian_name_ph')}
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('guardian_mobile') && (
                    <PhoneNumberInput
                      label={fcLabel('guardian_mobile', t('biodata', 'guardian_mobile'))}
                      optional={!fcRequired('guardian_mobile')}
                      required={fcRequired('guardian_mobile')}
                      value={data.guardian_mobile ?? ''}
                      onChange={v => setData('guardian_mobile', v as never)}
                      error={errors.guardian_mobile}
                    />
                  )}
                  {fcVisible('guardian_relationship') && (
                    <SearchableSelect
                      label={fcFieldLabel('guardian_relationship', t('biodata', 'guardian_relationship'))}
                      required={fcRequired('guardian_relationship')}
                      value={data.guardian_relationship ?? ''}
                      onChange={v => setData('guardian_relationship', v as never)}
                      options={localizeOptions(GUARDIAN_REL_OPTIONS, locale)}
                      error={errors.guardian_relationship}
                      allowFreeText
                      placeholder={t('biodata', 'wz_ph_guardian_rel')}
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('guardian_whatsapp') && (
                    <PhoneNumberInput
                      label={fcLabel('guardian_whatsapp', t('biodata', 'guardian_whatsapp'))}
                      optional={!fcRequired('guardian_whatsapp')}
                      required={fcRequired('guardian_whatsapp')}
                      value={data.guardian_whatsapp ?? ''}
                      onChange={v => setData('guardian_whatsapp', v as never)}
                      error={errors.guardian_whatsapp}
                    />
                  )}
                </div>
                  </div>
                </div>

                <SectionLabel>{t('biodata', 'contact_with_section')}</SectionLabel>
                <div className="space-y-2">
                  {(['self', 'guardian', 'both'] as const).map(v => (
                    <label key={v} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors', data.contact_with === v ? 'border-primary-500 bg-primary-50' : 'border-slate-200 bg-white hover:border-slate-300')}>
                      <input type="radio" name="contact_with" value={v} checked={data.contact_with === v} onChange={() => setData('contact_with', v as never)} className="h-4 w-4 accent-primary-600" />
                      <span className="text-sm font-semibold text-slate-900">{t('biodata', `contact_with_${v}`)}</span>
                    </label>
                  ))}
                  {errors.contact_with && <p data-field-error="1" className="text-xs text-red-600">{errors.contact_with}</p>}
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <WizardToggle
                    value={!!data.contact_needs_approval}
                    label={t('biodata', 'contact_needs_approval')}
                    onChange={v => setData('contact_needs_approval', v as never)}
                  />
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{t('biodata', 'contact_needs_approval_hint')}</p>
                </div>
              </>
            )}

            {/* ── Step 8: Partner Preferences ── */}
            {(step === 8 || step === 7) && (
              <>
                <SectionLabel>{t('biodata', 'wz_sec_age_height')}</SectionLabel>
                <div className="grid grid-cols-2 gap-4">
                  <SearchableSelect
                    label={t('biodata', 'partner_age_min')}
                    value={data.partner_age_min !== '' && data.partner_age_min !== undefined ? String(data.partner_age_min) : ''}
                    onChange={v => setData('partner_age_min', (v ? parseInt(v, 10) : '') as never)}
                    options={ageOpts}
                    error={errors.partner_age_min}
                    placeholder={t('biodata', 'wz_ph_min_age')}
                    required
                  />
                  <SearchableSelect
                    label={t('biodata', 'partner_age_max')}
                    value={data.partner_age_max !== '' && data.partner_age_max !== undefined ? String(data.partner_age_max) : ''}
                    onChange={v => setData('partner_age_max', (v ? parseInt(v, 10) : '') as never)}
                    options={ageOpts}
                    error={errors.partner_age_max}
                    placeholder={t('biodata', 'wz_ph_max_age')}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <HeightSelect
                    label={t('biodata', 'partner_height_cm_min')}
                    value={data.partner_height_cm_min ?? ''}
                    onChange={v => setData('partner_height_cm_min', v as never)}
                    error={errors.partner_height_cm_min}
                    placeholder={t('biodata', 'wz_ph_min_height')}
                  />
                  <HeightSelect
                    label={t('biodata', 'partner_height_cm_max')}
                    value={data.partner_height_cm_max ?? ''}
                    onChange={v => setData('partner_height_cm_max', v as never)}
                    error={errors.partner_height_cm_max}
                    placeholder={t('biodata', 'wz_ph_max_height')}
                  />
                </div>

                <SectionLabel>{t('biodata', 'wz_sec_income_range')}</SectionLabel>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label={t('biodata', 'partner_income_min')}
                    type="number"
                    value={data.partner_income_min !== '' && data.partner_income_min !== undefined ? String(data.partner_income_min) : ''}
                    onChange={e => setData('partner_income_min', (e.target.value ? parseInt(e.target.value, 10) : '') as never)}
                    error={errors.partner_income_min}
                    placeholder="0"
                  />
                  <Input
                    label={t('biodata', 'partner_income_max')}
                    type="number"
                    value={data.partner_income_max !== '' && data.partner_income_max !== undefined ? String(data.partner_income_max) : ''}
                    onChange={e => setData('partner_income_max', (e.target.value ? parseInt(e.target.value, 10) : '') as never)}
                    error={errors.partner_income_max}
                    placeholder="0"
                  />
                </div>

                <SectionLabel>{t('biodata', 'wz_sec_partner_profile')}</SectionLabel>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('partner_marital_status') && (
                    <SearchableSelect
                      label={fcLabel('partner_marital_status', t('biodata', 'partner_marital_status'))}
                      value={data.partner_marital_status ?? ''}
                      onChange={v => setData('partner_marital_status', v as never)}
                      options={partnerMaritalOpts}
                      error={errors.partner_marital_status}
                      required={fcRequired('partner_marital_status')}
                    />
                  )}
                  <div className="sm:col-span-2">
                    <ChipMulti
                      label={t('biodata', 'partner_complexion') || 'Partner Complexion'}
                      value={data.partner_complexion ?? ''}
                      onChange={v => setData('partner_complexion', v as never)}
                      options={complexionOpts}
                      error={errors.partner_complexion}
                      hint={t('biodata', 'multi_select_hint')}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fcVisible('partner_education') && (
                    <SearchableSelect
                      label={fcLabel('partner_education', t('biodata', 'partner_education'))}
                      value={data.partner_education ?? ''}
                      onChange={v => setData('partner_education', v as never)}
                      options={partnerEduOpts}
                      error={errors.partner_education}
                      required={fcRequired('partner_education')}
                    />
                  )}
                  <SearchableSelect
                    label={t('biodata', 'partner_family_type')}
                    value={data.partner_family_type ?? ''}
                    onChange={v => setData('partner_family_type', v as never)}
                    options={partnerFamilyOpts}
                    error={errors.partner_family_type}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SearchableSelect
                    label={t('biodata', 'partner_economic_status')}
                    value={data.partner_economic_status ?? ''}
                    onChange={v => setData('partner_economic_status', v as never)}
                    options={financeOpts}
                    error={errors.partner_economic_status}
                  />
                  <Input
                    label={`${t('biodata', 'partner_deen_practice')} (${t('common', 'optional')})`}
                    value={data.partner_deen_practice ?? ''}
                    onChange={e => setData('partner_deen_practice', e.target.value as never)}
                    error={errors.partner_deen_practice}
                    placeholder={t('biodata', 'partner_deen_practice_ph')}
                  />
                </div>

                {(fcVisible('partner_division') || fcVisible('partner_district')) && (
                  <>
                    <SectionLabel>
                      {t('biodata', 'partner_location_required')}
                      {(fcRequired('partner_division') || fcRequired('partner_district')) && (
                        <span className="ml-0.5 text-red-500">*</span>
                      )}
                    </SectionLabel>
                    <PartnerLocation
                      divisions={(data.partner_division as string) ?? ''}
                      districts={partnerDistricts}
                      onChange={v => setData({
                        ...data,
                        partner_division: v.divisions,
                        partner_districts: v.districts as never,
                        partner_district: v.districts[0] ?? '',
                      })}
                      errors={{ division: errors.partner_division as string | undefined }}
                    />
                  </>
                )}

                <WizardTextarea
                  label={`${t('biodata', 'partner_special_qualities')} (${t('common', 'optional')})`}
                  value={(data.partner_special_qualities as string) ?? ''}
                  onChange={v => setData('partner_special_qualities', v as never)}
                  error={errors.partner_special_qualities}
                  placeholder={t('biodata', 'partner_special_qualities_ph')}
                  rows={3}
                  maxLength={1000}
                  assist={{ field: 'partner_special_qualities', mode: user.mode, gender: user.gender }}
                />

                <WizardTextarea
                  label={`${t('biodata', 'partner_deal_breakers')} (${t('common', 'optional')})`}
                  value={(data.partner_deal_breakers as string) ?? ''}
                  onChange={v => setData('partner_deal_breakers', v as never)}
                  error={errors.partner_deal_breakers}
                  placeholder={t('biodata', 'partner_deal_breakers_ph')}
                  rows={2}
                  maxLength={1000}
                  assist={{ field: 'partner_deal_breakers', mode: user.mode, gender: user.gender }}
                />

                {fcVisible('partner_expectations') && (
                  <WizardTextarea
                    label={fcLabel('partner_expectations', t('biodata', 'partner_expectations'))}
                    required={fcRequired('partner_expectations')}
                    value={(data.partner_expectations as string) ?? ''}
                    onChange={v => setData('partner_expectations', v as never)}
                    error={errors.partner_expectations}
                    placeholder={t('biodata', 'wz_ph_partner_desc')}
                    rows={5}
                    maxLength={1000}
                    assist={{ field: 'partner_expectations', mode: user.mode, gender: user.gender }}
                  />
                )}
              </>
            )}

            {/* ── Step 10: Profile Photo & Review ── */}
            {step === 10 && (
              <div className="space-y-5">
                {/* Photos */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-8 w-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                        <Camera size={16} />
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 truncate">{t('biodata', 'section_photos')}</h3>
                    </div>
                    <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full shrink-0">
                      {t('biodata', 'step9_optional_badge')}
                    </span>
                  </div>
                  <div className="p-4 sm:p-5 space-y-5">
                    <p className="text-sm text-slate-500 leading-relaxed">{t('biodata', 'step9_desc')}</p>

                {/* Existing photos grid */}
                {photos.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                      {t('biodata', 'photo_count', { count: String(photos.length), max: String(maxPhotos) })}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {photos.map((photo, idx) => (
                        <div key={idx} className={cn(
                          'relative rounded-xl overflow-hidden border-2 aspect-square bg-slate-100 group',
                          photo.is_primary ? 'border-primary-500 shadow-md' : 'border-transparent',
                        )}>
                          <img src={photoUrls[idx] ?? ''} alt="" className="w-full h-full object-cover" loading="lazy" />
                          {photo.is_primary && (
                            <div className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-full bg-primary-600 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow">
                              <Star size={8} fill="currentColor" />
                              {t('biodata', 'photo_primary_badge')}
                            </div>
                          )}
                          <div className="absolute inset-0 flex flex-col items-center justify-end gap-1 p-2 opacity-0 group-hover:opacity-100 bg-black/0 group-hover:bg-black/40 transition-all">
                            {!photo.is_primary && (
                              <button type="button" onClick={() => handleSetPrimary(idx)}
                                className="w-full rounded-lg bg-white/90 py-1 text-[10px] font-semibold text-slate-800 hover:bg-white transition-colors">
                                {t('biodata', 'photo_set_primary')}
                              </button>
                            )}
                            <button type="button" onClick={() => handlePhotoDelete(idx)}
                              disabled={deletingPhotoIdx === idx}
                              className="w-full rounded-lg bg-red-500/90 py-1 text-[10px] font-semibold text-white hover:bg-red-600 transition-colors flex items-center justify-center gap-1 disabled:opacity-60">
                              <Trash2 size={10} />
                              {deletingPhotoIdx === idx ? '…' : t('biodata', 'photo_delete')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preview panel — shown after a file is selected */}
                {photoPreview && (
                  <div className="rounded-2xl border-2 border-primary-300 bg-primary-50 p-4 space-y-3">
                    <p className="text-sm font-semibold text-slate-700">{t('biodata', 'photo_preview_label')}</p>
                    <img src={photoPreview} alt="preview"
                      className="w-36 h-36 object-cover rounded-2xl border border-slate-200 mx-auto shadow" />
                    {photoError && <p className="text-xs text-red-600 text-center">{photoError}</p>}
                    <div className="flex gap-2">
                      <button type="button" onClick={clearPhotoPreview} disabled={photoUploading}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">
                        <X size={14} />
                        {t('biodata', 'photo_cancel_preview')}
                      </button>
                      <button type="button" onClick={handlePhotoUpload} disabled={photoUploading}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-primary-600 py-2 text-sm font-semibold text-white hover:bg-primary-700 transition-colors disabled:opacity-60">
                        <Upload size={14} />
                        {photoUploading ? t('biodata', 'photo_uploading') : t('biodata', 'photo_confirm_upload')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Drop zone — hidden when preview is showing or limit reached */}
                {!photoPreview && photos.length < maxPhotos && (
                  <div
                    onClick={() => photoInputRef.current?.click()}
                    className="rounded-2xl border-2 border-dashed border-slate-200 hover:border-primary-400 p-7 text-center cursor-pointer transition-colors group"
                  >
                    <input ref={photoInputRef} type="file" multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden" onChange={handlePhotoSelect} />
                    <Upload size={22} className="mx-auto mb-2 text-slate-400 group-hover:text-primary-500 transition-colors" />
                    <p className="text-sm font-semibold text-slate-700 mb-0.5">
                      {t('biodata', 'photo_upload_btn')}
                    </p>
                    <p className="text-xs text-slate-400">{t('biodata', 'photo_file_hint')}</p>
                    {photoError && <p className="mt-2 text-xs text-red-600">{photoError}</p>}
                  </div>
                )}

                {/* Limit reached notice */}
                {!photoPreview && photos.length >= maxPhotos && (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-center">
                    <p className="text-sm text-slate-500">
                      {t('biodata', 'photo_limit_reached', { max: String(maxPhotos) })}
                    </p>
                  </div>
                )}

                    <p className="text-xs text-slate-400 text-center leading-relaxed">
                      {t('biodata', 'step9_note')}
                    </p>
                  </div>
                </div>

                {/* Full profile-style biodata preview with per-section Edit buttons */}
                <BiodataReview
                  data={data}
                  user={user}
                  onEdit={(s) => router.get(route('biodata.wizard', { step: s }))}
                />

                {/* Declaration / commitment — all three required to submit */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {t('biodata', 'declaration_section')}
                  </p>
                  <div className={cn('rounded-xl p-2.5 transition-colors', errors.guardian_knows_biodata ? 'bg-red-50 ring-2 ring-red-400' : '')}>
                    <label className="flex items-start gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!data.guardian_knows_biodata}
                        onChange={e => setData('guardian_knows_biodata', e.target.checked as never)}
                        className="mt-0.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-slate-700">{t('biodata', 'declare_guardian_knows')}</span>
                    </label>
                    {errors.guardian_knows_biodata && (
                      <p className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-red-700">
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{errors.guardian_knows_biodata}
                      </p>
                    )}
                  </div>
                  <div className={cn('rounded-xl p-2.5 transition-colors', errors.info_truthful_confirmed ? 'bg-red-50 ring-2 ring-red-400' : '')}>
                    <label className="flex items-start gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!data.info_truthful_confirmed}
                        onChange={e => setData('info_truthful_confirmed', e.target.checked as never)}
                        className="mt-0.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-slate-700">{t('biodata', 'declare_info_truthful')}</span>
                    </label>
                    {errors.info_truthful_confirmed && (
                      <p className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-red-700">
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{errors.info_truthful_confirmed}
                      </p>
                    )}
                  </div>
                  <div className={cn('rounded-xl p-2.5 transition-colors', errors.accept_liability_terms ? 'bg-red-50 ring-2 ring-red-400' : '')}>
                    <label className="flex items-start gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={!!data.accept_liability_terms}
                        onChange={e => setData('accept_liability_terms', e.target.checked as never)}
                        className="mt-0.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-slate-700">{t('biodata', 'declare_accept_terms')}</span>
                    </label>
                    {errors.accept_liability_terms && (
                      <p className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-red-700">
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />{errors.accept_liability_terms}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── Admin-defined custom fields for this step (Phase E3) ── */}
            {customFieldsForStep.length > 0 && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-slate-100" />
                  <span className="text-xs font-medium text-slate-400">{t('biodata', 'custom_fields_heading')}</span>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>
                {customFieldsForStep.map(def => (
                  <CustomFieldInput
                    key={def.key}
                    def={def}
                    value={cfValue(def.key)}
                    onChange={v => setCustomField(def.key, v)}
                  />
                ))}
              </div>
            )}

            {/* ── Why it could not be saved ── */}
            {Object.keys(errors).length > 0 && (
              <motion.div
                id="wizard-error-summary"
                role="alert"
                initial={{ opacity: 0, x: 0 }}
                animate={{ opacity: 1, x: [0, -8, 8, -6, 6, 0] }}
                transition={{ duration: 0.5 }}
                className="mt-2 rounded-2xl border-2 border-red-400 bg-red-50 p-4 shadow-sm"
              >
                <p className="flex items-center gap-2 text-[15px] font-bold text-red-800">
                  <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
                  {t('biodata', 'submit_failed_title')}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-6 text-[13.5px] font-medium text-red-700">
                  {Array.from(new Set(Object.values(errors).map(String))).slice(0, 6).map(m => <li key={m}>{m}</li>)}
                </ul>
                <p className="mt-2 text-xs text-red-600/80">{t('biodata', 'submit_failed_hint')}</p>
              </motion.div>
            )}

            {/* ── Navigation ── */}
            <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4 sm:flex-nowrap">
              <Button
                type="submit"
                size="lg"
                isLoading={processing}
                className={cn(
                  'group h-[3.25rem] min-w-0 whitespace-nowrap rounded-2xl px-3 text-[15px] font-bold hover:shadow-xl hover:shadow-primary-600/30 sm:px-8',
                  step === totalSteps ? 'order-first w-full basis-full sm:order-last sm:basis-0 sm:flex-1' : 'flex-1',
                )}
                rightIcon={
                  step !== totalSteps
                    ? <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
                    : undefined
                }
              >
                {step === totalSteps
                  ? (alreadyCompleted ? t('biodata', 'wizard_update') : t('biodata', 'wizard_complete'))
                  : t('biodata', 'wizard_next')}
              </Button>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => router.get(route('biodata.wizard', { step: prevVisible }))}
                  className={cn(
                    'group flex h-[3.25rem] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-slate-300 bg-white px-4 text-[15px] font-semibold text-slate-700 shadow-sm transition active:scale-95 hover:bg-slate-50 sm:px-6',
                    step === totalSteps ? 'flex-1 sm:order-first sm:flex-none' : 'order-first shrink-0',
                  )}
                >
                  <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-0.5" />
                  {t('common', 'back')}
                </button>
              )}
              {step === totalSteps && (
                <button
                  type="button"
                  onClick={saveDraft}
                  disabled={savingDraft || processing}
                  className="flex h-[3.25rem] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-slate-300 bg-white px-3 text-[15px] font-semibold text-slate-700 shadow-sm transition active:scale-95 hover:bg-slate-50 disabled:opacity-60 sm:flex-none sm:px-6"
                >
                  <Save size={16} />
                  {savingDraft ? t('common', 'saving') : t('biodata', 'wizard_save_draft')}
                </button>
              )}
            </div>

          </motion.div>
          </form>
        </WizardSection>

        <p className="mt-4 px-6 text-center text-xs text-slate-400">
          {t('biodata', 'wizard_review_notice')}
        </p>
      </div>

      {/* Autosave confirmation toast */}
      {savedToast && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg animate-fade-in">
          <CheckCircle size={15} className="text-emerald-400" />
          {t('biodata', 'wizard_autosaved')}
        </div>
      )}
    </AppLayout>
  )
}

/* ── Admin-defined custom field renderer (Phase E3) ───────────────────────── */

function CustomFieldInput({ def, value, onChange }: {
  def: CustomFieldDef
  value: unknown
  onChange: (v: unknown) => void
}) {
  const { t } = useTranslation()
  const base = 'block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500'
  const val = value ?? ''

  const wrap = (input: React.ReactNode) => (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-slate-700">
        {def.label}{def.required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {input}
      {def.helper && <p className="text-xs text-slate-500">{def.helper}</p>}
    </div>
  )

  switch (def.input_type) {
    case 'textarea':
      return wrap(<textarea className={base} rows={3} placeholder={def.placeholder ?? ''}
        value={String(val)} onChange={e => onChange(e.target.value)} />)

    case 'select':
    case 'radio':
      return wrap(
        <select className={base} value={String(val)} onChange={e => onChange(e.target.value)}>
          <option value="">{def.placeholder ?? '—'}</option>
          {def.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>,
      )

    case 'multi_select': {
      const arr = Array.isArray(value) ? (value as string[]) : []
      const toggle = (v: string) => onChange(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])
      return wrap(
        <div className="flex flex-wrap gap-2">
          {def.options.map(o => (
            <button type="button" key={o.value} onClick={() => toggle(o.value)}
              className={cn('rounded-full border px-3 py-1.5 text-sm transition-colors',
                arr.includes(o.value) ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50')}>
              {o.label}
            </button>
          ))}
        </div>,
      )
    }

    case 'yes_no':
      return wrap(
        <select className={base}
          value={value === true ? '1' : value === false ? '0' : ''}
          onChange={e => onChange(e.target.value === '' ? null : e.target.value === '1')}>
          <option value="">—</option>
          <option value="1">{t('common', 'yes')}</option>
          <option value="0">{t('common', 'no')}</option>
        </select>,
      )

    case 'checkbox':
      return (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-primary-600" />
          {def.label}{def.required && <span className="text-red-500">*</span>}
        </label>
      )

    case 'date':
      return wrap(<input type="date" className={base} value={String(val)} onChange={e => onChange(e.target.value)} />)

    case 'number':
      return wrap(<input type="number" className={base} placeholder={def.placeholder ?? ''}
        value={String(val)} onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))} />)

    case 'email':
      return wrap(<input type="email" className={base} placeholder={def.placeholder ?? ''}
        value={String(val)} onChange={e => onChange(e.target.value)} />)

    case 'phone':
      return wrap(<input type="tel" className={base} placeholder={def.placeholder ?? ''}
        value={String(val)} onChange={e => onChange(e.target.value)} />)

    default:
      return wrap(<input type="text" className={base} placeholder={def.placeholder ?? ''}
        value={String(val)} onChange={e => onChange(e.target.value)} />)
  }
}
