/**
 * Single source of truth for the religion + occupation-category option lists
 * shared by the biodata wizard and the header search panel, so the two never
 * drift apart. Education levels reuse the ladder in `./education`.
 */
import { levelsForSystem } from './education'

export interface Option { value: string; label: string }
export interface KeyedOption { value: string; labelKey: string }

/**
 * Mother-tongue options for the home search filter. No prior list existed in
 * the project (the biodata column is free-text), so this is the canonical set;
 * reuse it if the field is ever added to the biodata wizard.
 */
export const MOTHER_TONGUE_OPTIONS: Option[] = [
  { value: 'Bengali', label: 'Bengali' },
  { value: 'English', label: 'English' },
  { value: 'Urdu',    label: 'Urdu' },
  { value: 'Arabic',  label: 'Arabic' },
  { value: 'Hindi',   label: 'Hindi' },
]

/** Religion options — labels are proper nouns, shown verbatim (not translated). */
export const RELIGION_OPTIONS: Option[] = [
  { value: 'Islam', label: 'Islam' },
  { value: 'Hinduism', label: 'Hinduism' },
  { value: 'Christianity', label: 'Christianity' },
  { value: 'Buddhism', label: 'Buddhism' },
  { value: 'Other', label: 'Other' },
]

/** Occupation categories; resolve labels via t('biodata', labelKey). */
export const OCCUPATION_CATEGORIES: KeyedOption[] = [
  { value: 'business',        labelKey: 'occ_business' },
  { value: 'service_govt',    labelKey: 'occ_service_govt' },
  { value: 'service_private', labelKey: 'occ_service_private' },
  { value: 'education',       labelKey: 'occ_education' },
  { value: 'medical',         labelKey: 'occ_medical' },
  { value: 'engineering',     labelKey: 'occ_engineering' },
  { value: 'it',              labelKey: 'occ_it' },
  { value: 'abroad_job',      labelKey: 'occ_abroad_job' },
  { value: 'student',         labelKey: 'occ_student' },
  { value: 'housewife',       labelKey: 'occ_housewife' },
  { value: 'agriculture',     labelKey: 'occ_agriculture' },
  { value: 'other',           labelKey: 'occ_other' },
]

/**
 * Education levels offered as header-panel filter chips: the general-system
 * ladder narrowed to the common milestones that match stored
 * `highest_qualification` values. Derived from `./education` (no duplicate list).
 */
const EDU_FILTER_VALUES = ['ssc', 'hsc', 'bachelor', 'masters', 'phd']
export const EDUCATION_FILTER_LEVELS: KeyedOption[] = levelsForSystem('general')
  .filter(l => EDU_FILTER_VALUES.includes(l.value))
  .map(l => ({ value: l.value, labelKey: l.labelKey }))
