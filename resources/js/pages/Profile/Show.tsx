/// <reference path="../../types/ziggy.d.ts" />
import { useFavorite } from '@/hooks/useFavorite'
import { openCompose } from '@/components/chat/ComposeModal'
import { Head, Link, router, usePage } from '@inertiajs/react'
import AppLayout from '@/layouts/AppLayout'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { calcAge, cmToFeetInches } from '@/lib/utils'
import {
  Heart, Flag, Edit,
  ChevronLeft, ChevronRight, X, Shield,
  CheckCircle2, Star, Mail, ShieldCheck, AlertTriangle,
  MessageCircle, User, BookOpen, Users,
  GraduationCap, Briefcase, MapPin, HeartHandshake, Coffee, Plus,
  MoreVertical, Ban, EyeOff, MessageSquare,
  type LucideIcon,
} from 'lucide-react'
import { DetailSection, GlanceChip, ScoreRing, anyContent, type DetailItem } from '@/components/profile/detail/DetailBlocks'
import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { optionLabel } from '@/lib/optionLabels'
import { useTranslation } from '@/lib/i18n'
import { levelLabelKey } from '@/lib/education'
import type { PageProps } from '@/types'
import BlurredPhoto from '@/components/islamic/BlurredPhoto'
import WaliApprovalCard from '@/components/islamic/WaliApprovalCard'
import PrayerChips, { type PrayerKey } from '@/components/islamic/PrayerChips'
import GuardianFields from '@/components/islamic/GuardianFields'

/**
 * Derive which of the five daily prayers to light up from the aggregate
 * `prayers_info` value. Only the count-based answers map cleanly to specific
 * prayers; qualitative answers (sometimes/rarely/never) return null so we fall
 * back to the plain text row rather than inventing which prayers are observed.
 */
const PRAYER_ORDER: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
function prayersToChips(info?: string | null): PrayerKey[] | null {
  if (info === '5_times') return PRAYER_ORDER
  if (info === '4_times') return PRAYER_ORDER.slice(0, 4)
  return null
}

interface EduRecordView {
  level?: string
  subject?: string
  institute?: string
  board_university?: string
  passing_year?: string
  result_type?: string
  result_value?: string
}

interface BiodataDetail {
  marital_status?: string
  marital_substatus?: string
  birth_date?: string
  height_cm?: number
  weight_kg?: number
  complexion?: string
  blood_group?: string
  about_me?: string
  profile_headline?: string
  nationality?: string
  division?: string
  district?: string
  upazila?: string
  village_area?: string
  permanent_country?: string
  current_division?: string
  current_district?: string
  current_upazila?: string
  current_area?: string
  residing_country?: string
  residing_city?: string
  grew_up_in?: string
  is_nrb?: boolean
  visa_status?: string
  religion?: string
  sect?: string
  fiqh?: string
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
  social_media_usage?: string
  is_islamically_educated?: boolean
  wali_approval?: boolean
  sunni_scale?: number
  beliefs_on_mazar?: string
  favorite_scholars?: string
  education_method?: string
  education_medium?: string
  highest_qualification?: string
  education_details?: EduRecordView[]
  occupation?: string
  occupation_category?: string
  monthly_income?: number
  income_type?: string
  income_privacy?: string
  workplace_type?: string
  future_career_plan?: string
  profession_halal_status?: string
  profession_details?: string
  father_name?: string
  father_alive?: boolean
  father_profession?: string
  mother_name?: string
  mother_alive?: boolean
  mother_profession?: string
  uncle_profession?: string
  family_type?: string
  brothers?: number
  sisters?: number
  family_financial_status?: string
  family_religious_condition?: string
  family_assets_details?: string
  family_details?: string
  health_status?: string
  health_details?: string
  diet?: string
  smoking?: string
  hobbies?: string
  watch_entertainment?: string
  guardian_agree?: boolean
  // Wali / guardian contact — present only for the owner or a connected viewer
  // (stripped server-side otherwise). Surfaced via GuardianFields / WaliApprovalCard.
  guardian_name?: string
  guardian_relationship?: string
  guardian_mobile?: string
  why_getting_married?: string
  marriage_thoughts?: string
  marriage_timeline?: string
  residence_after_marriage?: string
  post_marriage_plan?: string
  wife_in_veil?: boolean
  wife_study_allowed?: boolean
  wife_job_allowed?: boolean
  polygamy_open?: boolean
  expect_gift_from_bride?: string
  gift_expectation_details?: string
  wants_to_work?: boolean
  continue_study?: boolean
  continue_job?: boolean
  preferred_living?: string
  has_children?: boolean
  children_count?: number
  children_live_with?: string
  children_notes?: string
  previous_marriage_date?: string
  divorce_date?: string
  divorce_reason?: string
  spouse_death_date?: string
  spouse_death_reason?: string
  child_acceptance_expectation?: string
  reason_for_second_marriage?: string
  current_wife_count?: number
  current_family_consent?: boolean
  first_wife_knows?: boolean
  second_marriage_living?: string
  partner_age_min?: number
  partner_age_max?: number
  partner_height_cm_min?: number
  partner_height_cm_max?: number
  partner_income_min?: number
  partner_income_max?: number
  partner_complexion?: string
  partner_marital_status?: string
  partner_education?: string
  partner_economic_status?: string
  partner_deen_practice?: string
  partner_special_qualities?: string
  partner_deal_breakers?: string
  partner_expectations?: string
  partner_division?: string
  partner_district?: string
  partner_districts?: string[]
  partner_family_type?: string
  completeness_score?: number
}

interface ProfileData {
  registration_id: string
  name: string
  gender: string
  platform_mode: string
  email_verified_at?: string
}

interface ProfileTrust {
  isEmailVerified: boolean
  isIdentityVerified: boolean
  biodataApproved: boolean
  isPremium: boolean
}

interface Props {
  profile: ProfileData
  biodata?: BiodataDetail
  photos: Array<{ url: string; is_primary: boolean; blurred: boolean }>
  interestSent: boolean
  interestReceived: boolean
  isConnected: boolean
  conversationId?: number | null
  isShortlisted: boolean
  isOwnProfile: boolean
  isAlreadyReported: boolean
  photoAccessStatus?: 'pending' | 'granted' | 'denied' | null
  profileTrust: ProfileTrust
  customFields?: CustomFieldValue[]
}

// Admin-defined custom field value shown on a profile (Phase E3).
interface CustomFieldValue {
  key: string
  label: string
  value: unknown
  input_type: string
}

export default function ProfileShow({
  profile, biodata, photos,
  interestSent, interestReceived, isConnected, conversationId, isShortlisted, isOwnProfile,
  isAlreadyReported, photoAccessStatus, profileTrust, customFields = [],
}: Props) {
  const { completion } = usePage<PageProps>().props
  const { t, locale } = useTranslation()
  // Translate a stored enum code (never_married, 5_times, small_business…) for display:
  // biodata/common language key first, else a readable fallback — never a raw code.
  const ev = (v?: string | null): string | null => {
    if (!v) return null
    for (const ns of ['biodata', 'common'] as const) {
      const r = t(ns, v)
      if (r !== v && !r.startsWith(`${ns}.`)) return r
    }
    const loc = optionLabel(v, locale)
    if (loc !== v) return loc
    const pretty = v.replace(/_/g, ' ')
    return pretty.charAt(0).toUpperCase() + pretty.slice(1)
  }

  // Format an admin-defined custom field value for display (Phase E3).
  const fmtCustomValue = (cf: CustomFieldValue): string => {
    const v = cf.value
    if (Array.isArray(v)) return v.join(', ')
    if (typeof v === 'boolean') return v ? t('common', 'yes') : t('common', 'no')
    return v == null ? '' : String(v)
  }

  // Education label helpers (Phase: education workflow fix). The education_medium
  // column is the system; level values localise via lvl_* keys, with a graceful
  // fallback to the raw text for legacy/free-text values.
  const eduSystem = biodata?.education_medium ?? ''
  const eduSystemLabel = eduSystem
    ? t('biodata', `edu_medium_${eduSystem === 'english_medium' ? 'english' : eduSystem}`)
    : null
  const eduLevelLabel = (value?: string | null): string | null => {
    if (!value) return null
    const key = levelLabelKey(eduSystem, value)
    if (key) return t('biodata', key)
    // Legacy 4-value enum codes (graduation, post_graduation …) and unknown systems.
    const legacy = t('biodata', `lvl_${value}`)
    return legacy !== `lvl_${value}` ? legacy : (ev(value) ?? value)
  }
  const eduRecords: EduRecordView[] = Array.isArray(biodata?.education_details) ? biodata.education_details : []

  // Present / Permanent address lines (empty parts dropped; null → row hidden).
  const presentAddr = [
    biodata?.current_area, biodata?.current_upazila, biodata?.current_district,
    biodata?.current_division, biodata?.residing_city, biodata?.residing_country,
  ].filter(Boolean).join(', ')
  const permanentAddr = [
    biodata?.village_area, biodata?.upazila, biodata?.district,
    biodata?.division, biodata?.permanent_country,
  ].filter(Boolean).join(', ')
  const eduRecordLine = (r: EduRecordView): string => {
    const parts = [
      eduLevelLabel(r.level),
      r.subject,
      r.institute,
      r.board_university,
      r.passing_year,
      r.result_value ? `${r.result_type ?? ''} ${r.result_value}`.trim() : null,
    ].filter(Boolean)
    return parts.join(' · ')
  }

  const fav = useFavorite(profile.registration_id)
  const [shortlisted, setShortlisted]           = useState(isShortlisted)
  const [sent, setSent]                         = useState(interestSent)
  const [reportOpen, setReportOpen]             = useState(false)
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportSuccess, setReportSuccess]       = useState(false)
  const [reportError, setReportError]           = useState<string | null>(null)
  const [showGuard, setShowGuard]               = useState(false)
  const [photoIdx, setPhotoIdx]                 = useState(0)
  const [accessStatus, setAccessStatus]         = useState(photoAccessStatus)
  const [activeSection, setActiveSection]       = useState('basics')
  const [moreOpen, setMoreOpen]                 = useState(false)

  const markProfile = (kind: 'block' | 'ignore') => {
    if (!confirm(t('settings', kind === 'block' ? 'block_confirm' : 'ignore_confirm'))) return
    router.post(route(kind === 'block' ? 'settings.block' : 'settings.ignore'), { target_id: profile.registration_id })
  }

  const heroRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)

  // The app header hides on scroll-down and returns on scroll-up; keep the
  // section tabs stuck right beneath it (or at the very top when it is hidden).
  const [hdrVisible, setHdrVisible] = useState(true)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (y > last && y > 80) setHdrVisible(false)
      else if (y < last) setHdrVisible(true)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Keep the highlighted tab visible inside the horizontally-scrolling row.
  useEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>('[aria-current="true"]')
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [activeSection])

  // Scrollspy — highlight the section currently under the sticky tab row. All
  // five sections render at once now, so this only drives the active icon.
  useEffect(() => {
    if (!biodata) return
    const keys = ['basics', 'religion', 'education', 'family', 'lifestyle', 'marriage', 'partner']
    const observer = new IntersectionObserver(
      entries => {
        const inView = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (inView[0]) setActiveSection(inView[0].target.id)
      },
      // Active band sits just below the sticky tab row (~110px) down to 30% vh.
      { rootMargin: '-120px 0px -60% 0px', threshold: 0 },
    )
    keys.forEach(k => {
      const el = document.getElementById(k)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [biodata])

  // Smooth-scroll to a section when its icon is tapped. Each section carries a
  // scroll-margin-top so it lands just below the sticky tab row.
  const scrollToSection = (key: string) => {
    setActiveSection(key)
    document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const requestPhotoAccess = () => {
    router.post(
      route('photo.request-access', { registrationId: profile.registration_id }),
      {},
      { preserveScroll: true, onSuccess: () => setAccessStatus('pending') },
    )
  }

  const age = biodata?.birth_date ? calcAge(biodata.birth_date) : null
  const displayPhotos = photos.length > 0 ? photos : []
  const activePhoto = displayPhotos[photoIdx] ?? null
  const sliderRef = useRef<HTMLDivElement>(null)
  const goToPhoto = (i: number) => {
    const el = sliderRef.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
    setPhotoIdx(i)
  }
  const onSliderScroll = () => {
    const el = sliderRef.current
    if (!el || el.clientWidth === 0) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== photoIdx) setPhotoIdx(i)
  }
  const prevPhoto = () => goToPhoto(Math.max(0, photoIdx - 1))
  const nextPhoto = () => goToPhoto(Math.min(displayPhotos.length - 1, photoIdx + 1))

  const sendInterest = () => {
    if (sent) return
    if (!completion?.can_send_interest) { setShowGuard(true); return }
    setSent(true)
    router.post(route('interests.store'), { receiver_id: profile.registration_id }, {
      preserveScroll: true,
      onError: () => setSent(false),
    })
  }

  const toggleShortlist = () => {
    router.post(route('shortlist.toggle'), { target_id: profile.registration_id }, {
      preserveScroll: true,
      onSuccess: () => setShortlisted(v => !v),
    })
  }


  // ── Islamic-mode presentation flags ──
  const isIslamicProfile = profile.platform_mode === 'islamic'
  const showWali = isIslamicProfile && !isOwnProfile
  const prayerChips = prayersToChips(biodata?.prayers_info)
  const requestPhotoAccessFn = !isOwnProfile && isIslamicProfile ? requestPhotoAccess : undefined

  // ── Content model: one list of sections feeds every screen size ──────────────
  const yes = (b?: boolean | null) => (b ? t('common', 'yes') : null)
  const yrs = t('common', 'yrs')
  const heightRange = (lo?: number, hi?: number) =>
    lo != null || hi != null
      ? [lo ? cmToFeetInches(lo) : null, hi ? cmToFeetInches(hi) : null].filter(Boolean).join(' – ')
      : null
  const ageRange =
    biodata && (biodata.partner_age_min != null || biodata.partner_age_max != null)
      ? `${[biodata.partner_age_min, biodata.partner_age_max].filter(v => v != null).join(' – ')} ${yrs}`
      : null
  const incomeText =
    biodata?.monthly_income != null
      ? `৳${biodata.monthly_income.toLocaleString()}${biodata.income_type && biodata.income_type !== 'private' ? ` / ${t('biodata', `income_type_${biodata.income_type}`)}` : ''}`
      : null
  const male = profile.gender === 'male'

  const sections: Array<{ id: string; icon: LucideIcon; title: string; items: DetailItem[]; extra?: React.ReactNode }> = biodata
    ? [
        {
          id: 'basics', icon: User, title: t('dashboard', 'profile_section_general'),
          items: [
            { label: t('dashboard', 'profile_label_marital'), value: ev(biodata.marital_status) },
            { label: t('dashboard', 'profile_label_age'), value: age ? `${age} ${yrs}` : null },
            { label: t('dashboard', 'profile_label_height'), value: biodata.height_cm ? cmToFeetInches(biodata.height_cm) : null },
            { label: t('dashboard', 'profile_label_weight'), value: biodata.weight_kg ? `${biodata.weight_kg} kg` : null },
            { label: t('dashboard', 'profile_label_complexion'), value: ev(biodata.complexion) },
            { label: t('dashboard', 'profile_label_blood'), value: biodata.blood_group },
            { label: t('biodata', 'physical_status'), value: biodata.health_status ? ev(biodata.health_status) : null },
            { label: t('biodata', 'health_issue_details'), value: ['minor_condition', 'disability'].includes(biodata.health_status ?? '') ? biodata.health_details : null, wide: true },
            { label: t('biodata', 'nationality'), value: ev(biodata.nationality) },
            { label: t('biodata', 'is_nrb'), value: yes(biodata.is_nrb) },
            { label: t('biodata', 'present_address'), value: presentAddr || null, wide: true },
            { label: t('biodata', 'permanent_address'), value: permanentAddr || null, wide: true },
          ],
        },
        {
          id: 'religion', icon: BookOpen, title: t('dashboard', 'profile_section_religion'),
          items: [
            { label: t('dashboard', 'profile_label_religion'), value: ev(biodata.religion) },
            { label: t('dashboard', 'profile_label_sect'), value: ev(biodata.sect) },
            { label: t('biodata', 'fiqh'), value: ev(biodata.fiqh) },
            { label: t('dashboard', 'profile_label_prayers'), value: ev(biodata.prayers_info) },
            ...(prayerChips ? [{ label: '', wide: true, node: <PrayerChips active={prayerChips} size="sm" /> }] : []),
            { label: t('biodata', 'quran_recitation'), value: ev(biodata.quran_recitation) },
            { label: t('biodata', 'clothing_style'), value: ev(biodata.clothing_style) },
            { label: t('dashboard', 'profile_label_islam_edu'), value: yes(biodata.is_islamically_educated) },
            { label: t('dashboard', 'profile_label_wali'), value: yes(biodata.wali_approval) },
            { label: t('biodata', 'sunni_scale'), value: biodata.sunni_scale != null ? `${biodata.sunni_scale} / 10` : null },
            ...(male
              ? [
                  { label: t('biodata', 'beard_info'), value: ev(biodata.beard_info) },
                  { label: t('biodata', 'beard_since'), value: biodata.beard_since },
                  { label: t('biodata', 'pants_above_ankle'), value: yes(biodata.pants_above_ankle) },
                ]
              : [
                  { label: t('biodata', 'hijab_info'), value: ev(biodata.hijab_info) },
                  { label: t('biodata', 'niqab_since'), value: biodata.niqab_since },
                ]),
            { label: t('biodata', 'prayer_start_age'), value: biodata.prayer_start_age },
            { label: t('biodata', 'weekly_missed_prayers'), value: biodata.weekly_missed_prayers },
            { label: t('biodata', 'mahram_practice'), value: ev(biodata.mahram_practice) },
            { label: t('biodata', 'islamic_books_read'), value: biodata.islamic_books_read, wide: true },
            { label: t('biodata', 'deen_work_details'), value: biodata.deen_work_details, wide: true },
            { label: t('biodata', 'social_media_usage'), value: biodata.social_media_usage, wide: true },
            { label: t('biodata', 'purdah_details'), value: biodata.purdah_details, prose: true },
            { label: t('biodata', 'beliefs_on_mazar'), value: biodata.beliefs_on_mazar, prose: true },
          ],
        },
        {
          id: 'education', icon: GraduationCap, title: t('dashboard', 'profile_section_education'),
          items: [
            { label: t('biodata', 'education_system'), value: eduSystemLabel },
            { label: t('dashboard', 'profile_label_qual'), value: eduLevelLabel(biodata.highest_qualification) },
            ...(eduRecords.length > 0
              ? [{
                  label: t('biodata', 'education_records'), wide: true,
                  node: (
                    <ul className="space-y-1.5">
                      {eduRecords.map((r, i) => (
                        <li key={i} className="text-[15px] font-normal text-slate-800">{eduRecordLine(r)}</li>
                      ))}
                    </ul>
                  ),
                }]
              : []),
            { label: t('dashboard', 'profile_label_occupation'), value: ev(biodata.occupation) },
            { label: t('biodata', 'occupation_category'), value: ev(biodata.occupation_category) },
            { label: t('biodata', 'workplace_type'), value: ev(biodata.workplace_type) },
            { label: t('dashboard', 'profile_label_income'), value: incomeText },
            { label: t('biodata', 'profession_halal_status'), value: biodata.profession_halal_status ? t('biodata', `halal_status_${biodata.profession_halal_status === 'halal_alternative' ? 'alternative' : biodata.profession_halal_status}`) : null },
            { label: t('biodata', 'profession_details'), value: biodata.profession_details, prose: true },
            { label: t('biodata', 'future_career_plan'), value: biodata.future_career_plan, prose: true },
          ],
        },
        {
          id: 'family', icon: Users, title: t('dashboard', 'profile_section_family'),
          items: [
            // Parent names live in the Islamic GuardianFields card; non-Islamic profiles list them here.
            { label: t('biodata', 'father_name'), value: !isIslamicProfile ? biodata.father_name : null },
            { label: t('biodata', 'father_profession'), value: ev(biodata.father_profession) },
            { label: t('biodata', 'mother_name'), value: !isIslamicProfile ? biodata.mother_name : null },
            { label: t('biodata', 'mother_profession'), value: ev(biodata.mother_profession) },
            { label: t('dashboard', 'profile_label_family_type'), value: ev(biodata.family_type) },
            { label: t('biodata', 'uncle_profession'), value: ev(biodata.uncle_profession) },
            { label: t('dashboard', 'profile_label_brothers'), value: biodata.brothers ?? null },
            { label: t('dashboard', 'profile_label_sisters'), value: biodata.sisters ?? null },
            { label: t('biodata', 'family_financial_status'), value: ev(biodata.family_financial_status) },
            { label: t('biodata', 'family_religious_condition'), value: ev(biodata.family_religious_condition), wide: true },
            { label: t('biodata', 'family_assets_details'), value: biodata.family_assets_details, prose: true },
            { label: t('dashboard', 'profile_section_family'), value: biodata.family_details, prose: true },
          ],
        },
        {
          id: 'lifestyle', icon: Coffee, title: t('dashboard', 'profile_section_lifestyle'),
          items: [
            { label: t('biodata', 'diet'), value: ev(biodata.diet) },
            { label: t('biodata', 'smoking'), value: ev(biodata.smoking) },
            { label: t('biodata', 'hobbies'), value: biodata.hobbies, wide: true },
            { label: t('biodata', 'watch_entertainment'), value: biodata.watch_entertainment, wide: true },
          ],
        },
        {
          id: 'marriage', icon: HeartHandshake, title: t('dashboard', 'profile_section_marriage'),
          items: [
            { label: t('biodata', 'why_getting_married'), value: biodata.why_getting_married, prose: true },
            { label: t('biodata', 'marriage_thoughts'), value: biodata.marriage_thoughts, prose: true },
            { label: t('biodata', 'marriage_timeline'), value: ev(biodata.marriage_timeline) },
            { label: t('biodata', 'guardian_agree'), value: yes(biodata.guardian_agree) },
            { label: t('biodata', 'residence_after_marriage'), value: ev(biodata.residence_after_marriage) },
            { label: t('biodata', 'post_marriage_plan'), value: ev(biodata.post_marriage_plan) },
            ...(male
              ? [
                  { label: t('biodata', 'wife_in_veil'), value: yes(biodata.wife_in_veil) },
                  { label: t('biodata', 'wife_study_allowed'), value: yes(biodata.wife_study_allowed) },
                  { label: t('biodata', 'wife_job_allowed'), value: yes(biodata.wife_job_allowed) },
                  { label: t('biodata', 'polygamy_open'), value: yes(biodata.polygamy_open) },
                  { label: t('biodata', 'expect_gift_from_bride'), value: biodata.expect_gift_from_bride },
                  { label: t('biodata', 'gift_expectation_details'), value: biodata.gift_expectation_details, prose: true },
                ]
              : [
                  { label: t('biodata', 'wants_to_work'), value: yes(biodata.wants_to_work) },
                  { label: t('biodata', 'continue_study'), value: yes(biodata.continue_study) },
                  { label: t('biodata', 'continue_job'), value: yes(biodata.continue_job) },
                  { label: t('biodata', 'preferred_living'), value: ev(biodata.preferred_living) },
                ]),
            ...(biodata.has_children
              ? [
                  { label: t('biodata', 'children_count'), value: biodata.children_count ?? null },
                  { label: t('biodata', 'children_live_with'), value: ev(biodata.children_live_with) },
                  { label: '', value: biodata.children_notes, prose: true },
                ]
              : []),
            ...(biodata.marital_status === 'divorced'
              ? [
                  { label: t('biodata', 'previous_marriage_date'), value: biodata.previous_marriage_date?.slice(0, 10) },
                  { label: t('biodata', 'divorce_date'), value: biodata.divorce_date?.slice(0, 10) },
                  { label: t('biodata', 'divorce_reason'), value: biodata.divorce_reason, prose: true },
                ]
              : []),
            ...(biodata.marital_status === 'widowed'
              ? [
                  { label: t('biodata', 'spouse_death_date'), value: biodata.spouse_death_date?.slice(0, 10) },
                  { label: t('biodata', 'spouse_death_reason'), value: biodata.spouse_death_reason, prose: true },
                  { label: t('biodata', 'child_acceptance_expectation'), value: biodata.child_acceptance_expectation, prose: true },
                ]
              : []),
            ...(biodata.marital_status === 'married'
              ? [
                  { label: t('biodata', 'reason_for_second_marriage'), value: biodata.reason_for_second_marriage, prose: true },
                  { label: t('biodata', 'current_wife_count'), value: biodata.current_wife_count ?? null },
                  { label: t('biodata', 'second_marriage_living'), value: ev(biodata.second_marriage_living) },
                  { label: t('biodata', 'current_family_consent'), value: yes(biodata.current_family_consent) },
                  { label: t('biodata', 'first_wife_knows'), value: yes(biodata.first_wife_knows) },
                ]
              : []),
          ],
        },
        {
          id: 'partner', icon: Heart, title: t('dashboard', 'profile_section_partner'),
          items: [
            { label: t('dashboard', 'profile_label_age_range'), value: ageRange },
            { label: t('biodata', 'partner_height_range'), value: heightRange(biodata.partner_height_cm_min, biodata.partner_height_cm_max) },
            { label: t('biodata', 'partner_complexion'), value: ev(biodata.partner_complexion) },
            { label: t('biodata', 'partner_marital_status'), value: ev(biodata.partner_marital_status) },
            { label: t('biodata', 'partner_education'), value: ev(biodata.partner_education) },
            { label: t('biodata', 'partner_economic_status'), value: ev(biodata.partner_economic_status) },
            { label: t('biodata', 'partner_deen_practice'), value: ev(biodata.partner_deen_practice) },
            { label: t('biodata', 'partner_family_type'), value: ev(biodata.partner_family_type) },
            { label: t('biodata', 'partner_division'), value: ev(biodata.partner_division) },
            { label: t('biodata', 'partner_district'), value: ev(biodata.partner_district) },
            { label: t('biodata', 'partner_districts'), value: Array.isArray(biodata.partner_districts) ? biodata.partner_districts.join(', ') : null, wide: true },
            { label: t('biodata', 'partner_special_qualities'), value: biodata.partner_special_qualities, prose: true },
            { label: t('biodata', 'partner_deal_breakers'), value: biodata.partner_deal_breakers, prose: true },
            { label: t('biodata', 'partner_expectations'), value: biodata.partner_expectations, prose: true },
          ],
        },
      ].filter(s => anyContent(s.items))
    : []

  // Quick-scan facts under the name (only what exists).
  const locationLine = [biodata?.district || biodata?.current_district, biodata?.residing_country].filter(Boolean).join(', ')
  const glance: Array<{ icon: LucideIcon; text: string }> = [
    biodata?.marital_status ? { icon: Heart, text: ev(biodata.marital_status) ?? '' } : null,
    biodata?.occupation ? { icon: Briefcase, text: ev(biodata.occupation) ?? '' } : null,
    biodata?.highest_qualification ? { icon: GraduationCap, text: eduLevelLabel(biodata.highest_qualification) ?? '' } : null,
    locationLine ? { icon: MapPin, text: locationLine } : null,
  ].filter((x): x is { icon: LucideIcon; text: string } => !!x && !!x.text)
  const factsLine = [age ? `${age} ${yrs}` : null, biodata?.height_cm ? cmToFeetInches(biodata.height_cm) : null].filter(Boolean).join(' · ')

  const trustChips: Array<{ icon: LucideIcon; text: string; tone: string }> = [
    profileTrust.isIdentityVerified ? { icon: ShieldCheck, text: t('dashboard', 'trust_id_verified'), tone: 'bg-primary-50 text-primary-800 ring-primary-200' } : null,
    profileTrust.isEmailVerified ? { icon: Mail, text: t('dashboard', 'trust_email_verified'), tone: 'bg-primary-50 text-primary-800 ring-primary-200' } : null,
    profileTrust.biodataApproved ? { icon: CheckCircle2, text: t('dashboard', 'trust_profile_approved'), tone: 'bg-primary-50 text-primary-800 ring-primary-200' } : null,
    profileTrust.isPremium ? { icon: Star, text: t('dashboard', 'trust_premium'), tone: 'bg-gold-50 text-gold-700 ring-gold-300' } : null,
  ].filter((x): x is { icon: LucideIcon; text: string; tone: string } => !!x)

  // The same action set is drawn twice: a sticky bar on phones, a stack in the sidebar.
  const renderActions = (layout: 'bar' | 'stack') => {
    const bar = layout === 'bar'
    if (isOwnProfile) {
      return (
        <Link href={route('biodata.wizard')} className="block">
          <Button className="w-full gap-2"><Edit size={16} />{t('dashboard', 'edit_biodata')}</Button>
        </Link>
      )
    }
    const primaryCls = 'flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition active:scale-[0.98]'
    let primary: React.ReactNode
    if (isConnected) {
      primary = conversationId ? (
        <Link href={route('inbox.show', { conversationId })} className={cn(primaryCls, 'bg-primary-600 text-white hover:bg-primary-700')}>
          <MessageCircle size={17} />{t('interests', 'message')}
        </Link>
      ) : (
        <span className={cn(primaryCls, 'bg-primary-50 text-primary-700')}><CheckCircle2 size={17} />{t('dashboard', 'connected_label')}</span>
      )
    } else if (sent) {
      primary = <span className={cn(primaryCls, 'bg-primary-50 text-primary-700')}><CheckCircle2 size={17} />{t('dashboard', 'interest_sent_label')}</span>
    } else if (interestReceived) {
      primary = (
        <Link href={route('interests.received')} className={cn(primaryCls, 'bg-primary-600 text-white hover:bg-primary-700')}>
          <CheckCircle2 size={17} />{t('dashboard', 'accept_interest')}
        </Link>
      )
    } else {
      primary = (
        <button onClick={sendInterest} className={cn(primaryCls, 'bg-love-600 text-white hover:bg-love-700')}>
          <Heart size={17} />{t('dashboard', 'interest_btn')}
        </button>
      )
    }
    const iconBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 active:scale-95'
    return (
      <div className={cn('flex items-center gap-2', !bar && 'flex-wrap')}>
        {primary}
        <button
          onClick={toggleShortlist}
          aria-label={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
          title={shortlisted ? t('dashboard', 'shortlist_remove') : t('dashboard', 'shortlist_add')}
          className={iconBtn}
        >
          <Star size={19} className={cn(shortlisted && 'fill-accent-400 text-accent-500')} />
        </button>
        <button
          onClick={fav.toggle}
          aria-label={fav.fav ? t('dashboard', 'favorite_remove') : t('dashboard', 'favorite_add')}
          title={fav.fav ? t('dashboard', 'favorite_remove') : t('dashboard', 'favorite_add')}
          className={iconBtn}
        >
          <Heart size={19} className={cn(fav.fav && 'fill-rose-500 text-rose-500')} />
        </button>
        <button
          onClick={() => openCompose(profile.registration_id, profile.name)}
          aria-label={t('dashboard', 'chat_now')}
          title={t('dashboard', 'chat_now')}
          className={iconBtn}
        >
          <MessageSquare size={19} />
        </button>
        {!isAlreadyReported && (
          <button
            onClick={() => setReportOpen(true)}
            aria-label={t('dashboard', 'report_profile')}
            title={t('dashboard', 'report_profile')}
            className={iconBtn}
          >
            <Flag size={18} />
          </button>
        )}
        <div className="relative">
          <button onClick={() => setMoreOpen(o => !o)} aria-label={t('common', 'profile_more')} aria-expanded={moreOpen} className={iconBtn}>
            <MoreVertical size={19} />
          </button>
          {moreOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
              <div className={cn('absolute right-0 z-50 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg', bar ? 'bottom-full mb-2' : 'top-full mt-2')}>
                <button onClick={() => { setMoreOpen(false); markProfile('ignore') }} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50">
                  <EyeOff size={16} />{t('settings', 'action_ignore')}
                </button>
                <button onClick={() => { setMoreOpen(false); markProfile('block') }} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-red-600 hover:bg-red-50">
                  <Ban size={16} />{t('settings', 'action_block')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  const safety = (
    <details className="group rounded-xl bg-slate-100/70 px-3.5 py-3 text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-slate-700">
        <Shield size={15} className="text-primary-600" aria-hidden="true" />
        {t('dashboard', 'safety_notice_title')}
      </summary>
      <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-slate-600">
        <li>{t('dashboard', 'safety_tip_financial')}</li>
        <li>{t('dashboard', 'safety_tip_respectful')}</li>
        <li>{t('dashboard', 'safety_tip_guardian')}</li>
        <li>{t('dashboard', 'safety_tip_report')}</li>
      </ul>
    </details>
  )

  return (
    <AppLayout>
      <Head title={`${profile.name} — ${t('common', 'profile')}`} />

      {/* Completion guard modal */}
      {showGuard && completion && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setShowGuard(false)}>
          <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{t('dashboard', 'interest_block_title')}</h3>
              <button onClick={() => setShowGuard(false)} className="text-slate-400"><X size={18} /></button>
            </div>
            <p className="mb-5 text-sm text-slate-600">{t('dashboard', 'interest_block_body')}</p>
            <div className="flex gap-3">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => setShowGuard(false)}>
                {t('dashboard', 'interest_block_dismiss')}
              </Button>
              <Link href={completion.next_step_url} className="flex-1">
                <Button size="sm" className="w-full">{t('dashboard', 'interest_block_cta')}</Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-5xl pb-20 lg:pb-0">
        <button
          onClick={() => window.history.back()}
          className="mb-3 hidden items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-800 lg:inline-flex"
        >
          <ChevronLeft size={16} />
          {t('common', 'back')}
        </button>

        <div className="lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-6">
          {/* ═════════ Sidebar: photo + identity + actions ═════════ */}
          <aside className="-mx-4 -mt-4 lg:sticky lg:top-20 lg:mx-0 lg:mt-0">
            <div className="overflow-hidden bg-white shadow-card ring-1 ring-slate-100 lg:rounded-2xl">
              {/* Photo */}
              <div ref={heroRef} className="relative aspect-[4/5] max-h-[78vh] w-full bg-slate-100 sm:aspect-[4/3] lg:aspect-[4/5] lg:max-h-none">
                {/* Swipeable photo slider (snap scroll) — one slide per photo */}
                <div
                  ref={sliderRef}
                  onScroll={onSliderScroll}
                  className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto scroll-smooth scrollbar-none"
                >
                  {(displayPhotos.length > 0 ? displayPhotos : [null]).map((ph, i) => (
                    <div key={i} className="relative h-full w-full shrink-0 snap-center">
                      <BlurredPhoto
                        src={ph?.url}
                        alt={profile.name}
                        gender={profile.gender}
                        blurred={!!ph?.blurred}
                        accessStatus={accessStatus}
                        onRequestAccess={requestPhotoAccessFn}
                        rounded="rounded-none"
                        className="absolute inset-0 h-full w-full"
                      />
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => window.history.back()}
                  aria-label={t('common', 'back')}
                  className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/50 lg:hidden"
                >
                  <ChevronLeft size={20} />
                </button>

                {displayPhotos.length > 1 && (
                  <>
                    {photoIdx > 0 && (
                      <button onClick={prevPhoto} aria-label={t('common', 'previous')} className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm sm:flex">
                        <ChevronLeft size={18} />
                      </button>
                    )}
                    {photoIdx < displayPhotos.length - 1 && (
                      <button onClick={nextPhoto} aria-label={t('common', 'next')} className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm sm:flex">
                        <ChevronRight size={18} />
                      </button>
                    )}
                    <span className="absolute right-3 bottom-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                      {photoIdx + 1} / {displayPhotos.length}
                    </span>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                      {displayPhotos.map((_, i) => (
                        <button key={i} onClick={() => goToPhoto(i)} aria-label={`${i + 1}`} className={cn('h-1.5 rounded-full transition-all', i === photoIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/60')} />
                      ))}
                    </div>
                  </>
                )}

                {isIslamicProfile && (
                  <div className="absolute right-3 top-3"><Badge variant="islamic">{t('common', 'islamic')}</Badge></div>
                )}
              </div>

              {/* Identity */}
              <div className="space-y-3 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl">{profile.name}</h1>
                    <p className="mt-1 font-mono text-sm font-semibold tracking-wide text-primary-700">{profile.registration_id}</p>
                    {factsLine && <p className="mt-1.5 text-[15px] text-slate-600">{factsLine}</p>}
                  </div>
                  {biodata?.completeness_score != null && biodata.completeness_score > 0 && (
                    <ScoreRing value={biodata.completeness_score} label={t('dashboard', 'profile_complete_short')} />
                  )}
                </div>

                {biodata?.profile_headline && (
                  <p className="text-sm italic leading-snug text-slate-500">&ldquo;{biodata.profile_headline}&rdquo;</p>
                )}

                {trustChips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {trustChips.map(c => (
                      <span key={c.text} className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1', c.tone)}>
                        <c.icon size={12} aria-hidden="true" /> {c.text}
                      </span>
                    ))}
                  </div>
                )}

                {/* Desktop actions (phones get the sticky bar below) */}
                <div className="hidden lg:block">{renderActions('stack')}</div>
              </div>
            </div>

            {showWali && (
              <WaliApprovalCard
                waliName={biodata?.guardian_name}
                relationship={biodata?.guardian_relationship}
                phone={biodata?.guardian_mobile}
                verified={biodata?.wali_approval}
                className="mx-4 mt-3 lg:mx-0 lg:mt-4"
              />
            )}

            {!isOwnProfile && <div className="mx-4 mt-3 hidden lg:mx-0 lg:mt-4 lg:block">{safety}</div>}
          </aside>

          {/* ═════════ Main: at a glance + sections ═════════ */}
          <main className="mt-4 space-y-4 px-0 lg:mt-0">
            {glance.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {glance.map(g => <GlanceChip key={g.text} icon={g.icon}>{g.text}</GlanceChip>)}
              </div>
            )}

            {/* One continuous page: sticky section tabs + every section stacked under its heading */}
            <article className="overflow-clip rounded-2xl bg-white shadow-card ring-1 ring-slate-100">
              {sections.length > 2 && (
                <nav
                  aria-label={t('dashboard', 'profile_sections_nav')}
                  ref={navRef}
                  className={cn('sticky z-20 overflow-x-auto border-b border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur transition-[top] duration-300 scrollbar-none', hdrVisible ? 'top-16' : 'top-0')}
                >
                  <ul className="flex gap-1.5">
                    {sections.map(s => (
                      <li key={s.id} className="shrink-0">
                        <button
                          onClick={() => scrollToSection(s.id)}
                          aria-current={activeSection === s.id ? 'true' : undefined}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                            activeSection === s.id ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-100',
                          )}
                        >
                          <s.icon size={14} aria-hidden="true" />
                          {s.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              {biodata?.about_me && (
                <section className="px-4 py-6 sm:px-7">
                  <h2 className="mb-2 text-[17px] font-bold text-slate-900">{t('dashboard', 'profile_section_about')}</h2>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">{biodata.about_me}</p>
                </section>
              )}

              {isIslamicProfile && biodata && (
                <div className="border-t border-slate-100 px-4 py-4 sm:px-7">
                  <GuardianFields
                    fatherName={biodata.father_name}
                    motherName={biodata.mother_name}
                    wali={showWali ? { name: biodata.guardian_name, relationship: biodata.guardian_relationship, phone: biodata.guardian_mobile } : null}
                  />
                </div>
              )}

              {!biodata ? (
                <p className="p-6 text-center text-sm text-slate-500">{t('dashboard', 'no_biodata_yet')}</p>
              ) : (
                sections.map(s => <DetailSection key={s.id} id={s.id} icon={s.icon} title={s.title} items={s.items} />)
              )}

              {customFields.length > 0 && (
                <DetailSection
                  icon={Plus}
                  title={t('biodata', 'additional_info')}
                  items={customFields.map(cf => ({ label: cf.label, value: fmtCustomValue(cf) }))}
                />
              )}
            </article>

            {!isOwnProfile && <div className="lg:hidden">{safety}</div>}
          </main>
        </div>
      </div>

      {/* Phone action bar — sits above the bottom navigation */}
      {!isOwnProfile && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur lg:hidden">
          {renderActions('bar')}
        </div>
      )}

      {/* ── Report modal ── */}
      {reportOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4 sm:items-center">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Flag size={16} className="text-red-500" />
                {t('dashboard', 'report_profile')}
              </h3>
              <button onClick={() => { setReportOpen(false); setReportSuccess(false); setReportError(null) }} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {reportSuccess ? (
              <div className="text-center py-4">
                <CheckCircle2 size={36} className="text-emerald-500 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-900 mb-1">{t('dashboard', 'report_submitted')}</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => { setReportOpen(false); setReportSuccess(false) }}>
                  {t('common', 'close')}
                </Button>
              </div>
            ) : (
              <form
                onSubmit={e => {
                  e.preventDefault()
                  if (reportSubmitting) return
                  const fd = new FormData(e.currentTarget)
                  const reason = fd.get('reason') as string
                  if (!reason) { setReportError(t('common', 'required')); return }
                  setReportSubmitting(true)
                  setReportError(null)
                  router.post(
                    route('report.store', { registrationId: profile.registration_id }),
                    { reason, description: fd.get('description') as string },
                    {
                      onSuccess: () => { setReportSuccess(true); setReportSubmitting(false) },
                      onError: () => { setReportError(t('common', 'error')); setReportSubmitting(false) },
                      preserveScroll: true,
                    },
                  )
                }}
                className="space-y-4"
              >
                <select name="reason" required className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500">
                  <option value="">{t('dashboard', 'report_reason_select')}</option>
                  <option value="fake_profile">{t('dashboard', 'report_reason_fake')}</option>
                  <option value="inappropriate_photos">{t('dashboard', 'report_reason_photo')}</option>
                  <option value="harassment">{t('dashboard', 'report_reason_harassment')}</option>
                  <option value="scam">{t('dashboard', 'report_reason_scam')}</option>
                  <option value="spam">{t('dashboard', 'report_reason_spam')}</option>
                  <option value="underage">{t('dashboard', 'report_reason_underage')}</option>
                  <option value="other">{t('dashboard', 'report_reason_other')}</option>
                </select>
                {reportError && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertTriangle size={12} />{reportError}
                  </p>
                )}
                <textarea
                  name="description" rows={3}
                  placeholder={t('dashboard', 'report_detail_ph')}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm resize-none focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
                <div className="flex gap-3">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => { setReportOpen(false); setReportError(null) }}>
                    {t('common', 'cancel')}
                  </Button>
                  <Button type="submit" variant="destructive" className="flex-1" isLoading={reportSubmitting}>
                    {t('dashboard', 'report_submit')}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  )
}
