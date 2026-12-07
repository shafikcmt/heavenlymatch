/**
 * Dropdown option data for the auto-generated education form (Bangladesh context).
 * Stored value = the English text (stable for search/display); `bn` is display only.
 */
export type Opt = readonly [en: string, bn: string]
export const OTHER: Opt = ['Other', 'অন্যান্য']

const o = (...a: Opt[]) => a

export const GROUPS_SCHOOL = o(['Science', 'বিজ্ঞান'], ['Humanities', 'মানবিক'], ['Business Studies', 'ব্যবসায় শিক্ষা'])
export const GROUPS_ALIA = o(['Science', 'বিজ্ঞান'], ['Humanities', 'মানবিক'], ['Business Studies', 'ব্যবসায় শিক্ষা'], ['General (Madrasa)', 'সাধারণ (মাদ্রাসা)'])
export const GROUPS_SSC = o(...GROUPS_SCHOOL, ['Technical / Vocational', 'কারিগরি'])
export const GROUPS_OA = o(['Science', 'বিজ্ঞান'], ['Commerce', 'ব্যবসায়'], ['Arts / Humanities', 'আর্টস / মানবিক'])

export const TRADES = o(
  ['Computer Operation', 'কম্পিউটার অপারেশন'], ['Electrical', 'ইলেকট্রিক্যাল'], ['Electronics', 'ইলেকট্রনিক্স'],
  ['Mechanical', 'মেকানিক্যাল'], ['Civil Construction', 'সিভিল কনস্ট্রাকশন'], ['Garments / Textile', 'গার্মেন্টস / টেক্সটাইল'],
  ['Agriculture', 'কৃষি'], ['Food Processing', 'ফুড প্রসেসিং'], ['Automobile', 'অটোমোবাইল'], OTHER)

export const DIPLOMA_SUBJECTS = o(
  ['Computer Science & Technology', 'কম্পিউটার সায়েন্স ও টেকনোলজি'], ['Electrical Technology', 'ইলেকট্রিক্যাল টেকনোলজি'],
  ['Electronics Technology', 'ইলেকট্রনিক্স টেকনোলজি'], ['Civil Technology', 'সিভিল টেকনোলজি'], ['Mechanical Technology', 'মেকানিক্যাল টেকনোলজি'],
  ['Textile Technology', 'টেক্সটাইল টেকনোলজি'], ['Architecture', 'আর্কিটেকচার'], ['Power Technology', 'পাওয়ার টেকনোলজি'],
  ['Nursing / Midwifery', 'নার্সিং / মিডওয়াইফারি'], ['Medical Technology', 'মেডিকেল টেকনোলজি'], ['Pharmacy', 'ফার্মেসি'],
  ['Agriculture', 'কৃষি'], OTHER)

export const DEGREE_SUBJECTS = o(
  ['Computer Science & Engineering (CSE)', 'কম্পিউটার সায়েন্স ও ইঞ্জিনিয়ারিং (CSE)'], ['Electrical & Electronic Engineering (EEE)', 'ইলেকট্রিক্যাল ও ইলেকট্রনিক ইঞ্জিনিয়ারিং (EEE)'],
  ['Civil Engineering', 'সিভিল ইঞ্জিনিয়ারিং'], ['Mechanical Engineering', 'মেকানিক্যাল ইঞ্জিনিয়ারিং'], ['Textile Engineering', 'টেক্সটাইল ইঞ্জিনিয়ারিং'],
  ['Architecture', 'আর্কিটেকচার'], ['BBA / Business Administration', 'বিবিএ / ব্যবসায় প্রশাসন'], ['Accounting', 'হিসাববিজ্ঞান'],
  ['Finance & Banking', 'ফাইন্যান্স ও ব্যাংকিং'], ['Marketing', 'মার্কেটিং'], ['Management', 'ব্যবস্থাপনা'], ['Economics', 'অর্থনীতি'],
  ['English', 'ইংরেজি'], ['Bangla', 'বাংলা'], ['History', 'ইতিহাস'], ['Political Science', 'রাষ্ট্রবিজ্ঞান'], ['Sociology', 'সমাজবিজ্ঞান'],
  ['International Relations', 'আন্তর্জাতিক সম্পর্ক'], ['Law (LLB)', 'আইন (LLB)'], ['Physics', 'পদার্থবিজ্ঞান'], ['Chemistry', 'রসায়ন'],
  ['Mathematics', 'গণিত'], ['Statistics', 'পরিসংখ্যান'], ['Botany / Zoology', 'উদ্ভিদ / প্রাণিবিজ্ঞান'], ['Biochemistry / Microbiology', 'বায়োকেমিস্ট্রি / মাইক্রোবায়োলজি'],
  ['Pharmacy', 'ফার্মেসি'], ['Medicine (MBBS)', 'মেডিসিন (MBBS)'], ['Dentistry (BDS)', 'ডেন্টাল (BDS)'], ['Nursing / Public Health', 'নার্সিং / জনস্বাস্থ্য'],
  ['Agriculture', 'কৃষি'], ['Fisheries / Veterinary', 'মৎস্য / পশুচিকিৎসা'], ['Education (B.Ed / M.Ed)', 'শিক্ষা (B.Ed / M.Ed)'],
  ['Journalism & Media', 'সাংবাদিকতা ও গণমাধ্যম'], ['Islamic Studies', 'ইসলামিক স্টাডিজ'], ['Arabic', 'আরবি'], ['Psychology', 'মনোবিজ্ঞান'],
  ['Geography & Environment', 'ভূগোল ও পরিবেশ'], ['Social Work', 'সমাজকর্ম'], ['Fine Arts', 'চারুকলা'], OTHER)

export const ALIA_SUBJECTS = o(
  ['Islamic Studies', 'ইসলামিক স্টাডিজ'], ['Arabic Language & Literature', 'আরবি ভাষা ও সাহিত্য'], ['Quran & Tafsir', 'কুরআন ও তাফসীর'],
  ['Hadith', 'হাদীস'], ['Fiqh / Islamic Law', 'ফিকহ / ইসলামী আইন'], ['Islamic History & Culture', 'ইসলামের ইতিহাস ও সংস্কৃতি'],
  ['Bangla', 'বাংলা'], ['English', 'ইংরেজি'], OTHER)

const BOARDS_GENERAL = o(
  ['Dhaka Board', 'ঢাকা বোর্ড'], ['Rajshahi Board', 'রাজশাহী বোর্ড'], ['Cumilla Board', 'কুমিল্লা বোর্ড'], ['Jashore Board', 'যশোর বোর্ড'],
  ['Chattogram Board', 'চট্টগ্রাম বোর্ড'], ['Barishal Board', 'বরিশাল বোর্ড'], ['Sylhet Board', 'সিলেট বোর্ড'], ['Dinajpur Board', 'দিনাজপুর বোর্ড'],
  ['Mymensingh Board', 'ময়মনসিংহ বোর্ড'], ['Madrasah Board', 'মাদ্রাসা বোর্ড'], ['Technical Board (BTEB)', 'কারিগরি বোর্ড (BTEB)'])
export const BOARDS_SCHOOL = BOARDS_GENERAL
export const BOARDS_MADRASA = o(['Bangladesh Madrasah Education Board', 'বাংলাদেশ মাদ্রাসা শিক্ষা বোর্ড'])
export const BOARDS_TECH = o(['Technical Board (BTEB)', 'কারিগরি বোর্ড (BTEB)'])
export const BOARDS_OA = o(['Cambridge (CAIE)', 'ক্যামব্রিজ (CAIE)'], ['Pearson Edexcel', 'পিয়ারসন এডেক্সেল'], OTHER)
export const BOARDS_QAWMI = o(
  ['Befaqul Madarisil Arabia (Jamia Arabia)', 'বেফাকুল মাদারিসিল আরাবিয়া'], ['Al-Haiatul Ulya (Qawmi Board)', 'আল-হাইআতুল উলইয়া'],
  ['Anjuman-e-Ittehadul Madaris', 'আঞ্জুমানে ইত্তেহাদুল মাদারিস'], ['Ittehadul Madaris Bangladesh', 'ইত্তেহাদুল মাদারিস'], ['Tanzimul Madaris', 'তানজিমুল মাদারিস'], OTHER)

export const NATIONAL_UNIVERSITY = 'National University'
export const UNIVERSITIES = o(
  ['University of Dhaka', 'ঢাকা বিশ্ববিদ্যালয়'], ['BUET', 'বুয়েট (BUET)'], ['Jahangirnagar University', 'জাহাঙ্গীরনগর বিশ্ববিদ্যালয়'],
  ['University of Rajshahi', 'রাজশাহী বিশ্ববিদ্যালয়'], ['University of Chittagong', 'চট্টগ্রাম বিশ্ববিদ্যালয়'], ['Khulna University', 'খুলনা বিশ্ববিদ্যালয়'],
  ['SUST (Sylhet)', 'শাবিপ্রবি (SUST)'], ['Islamic University, Kushtia', 'ইসলামী বিশ্ববিদ্যালয়, কুষ্টিয়া'], ['Jagannath University', 'জগন্নাথ বিশ্ববিদ্যালয়'],
  ['Bangladesh Agricultural University', 'বাংলাদেশ কৃষি বিশ্ববিদ্যালয়'], ['University of Barishal', 'বরিশাল বিশ্ববিদ্যালয়'], ['Comilla University', 'কুমিল্লা বিশ্ববিদ্যালয়'],
  ['Begum Rokeya University', 'বেগম রোকেয়া বিশ্ববিদ্যালয়'], ['CUET', 'চুয়েট (CUET)'], ['KUET', 'কুয়েট (KUET)'], ['RUET', 'রুয়েট (RUET)'], ['DUET', 'ডুয়েট (DUET)'],
  ['Bangladesh University of Professionals (BUP)', 'বিইউপি (BUP)'], ['Bangladesh Open University', 'বাংলাদেশ উন্মুক্ত বিশ্ববিদ্যালয়'],
  ['Islamic Arabic University', 'ইসলামি আরবি বিশ্ববিদ্যালয়'], [NATIONAL_UNIVERSITY, 'জাতীয় বিশ্ববিদ্যালয়'],
  ['Medical College (Dhaka University)', 'মেডিকেল কলেজ (ঢা.বি. অধিভুক্ত)'], ['North South University', 'নর্থ সাউথ বিশ্ববিদ্যালয়'], ['BRAC University', 'ব্র্যাক বিশ্ববিদ্যালয়'],
  ['Independent University (IUB)', 'ইন্ডিপেনডেন্ট ইউনিভার্সিটি (IUB)'], ['East West University', 'ইস্ট ওয়েস্ট ইউনিভার্সিটি'], ['AIUB', 'এআইইউবি (AIUB)'],
  ['Daffodil International University', 'ড্যাফোডিল ইন্টারন্যাশনাল ইউনিভার্সিটি'], ['Ahsanullah University (AUST)', 'আহসানউল্লাহ বিশ্ববিদ্যালয় (AUST)'],
  ['United International University (UIU)', 'ইউআইইউ (UIU)'], ['Southeast University', 'সাউথইস্ট ইউনিভার্সিটি'], ['Stamford University', 'স্ট্যামফোর্ড ইউনিভার্সিটি'],
  ['BUBT', 'বিইউবিটি (BUBT)'], ['Uttara University', 'উত্তরা বিশ্ববিদ্যালয়'], ['Eastern University', 'ইস্টার্ন ইউনিভার্সিটি'], ['Northern University', 'নর্দার্ন ইউনিভার্সিটি'],
  ['Manarat International University', 'মানারাত ইন্টারন্যাশনাল ইউনিভার্সিটি'], ['ULAB', 'ইউল্যাব (ULAB)'], ['Green University', 'গ্রিন ইউনিভার্সিটি'],
  ['Premier / Other Private University', 'অন্য প্রাইভেট বিশ্ববিদ্যালয়'], ['Foreign University', 'বিদেশি বিশ্ববিদ্যালয়'], OTHER)

// ─── Results ────────────────────────────────────────────────────────────────
export interface ResultOpt { v: Opt; type: string; range?: readonly [number, number] }
const r = (type: string, ...a: Opt[]): ResultOpt[] => a.map(v => ({ v, type }))
const NOT_PUB: Opt = ['Result not published yet', 'ফলাফল এখনো প্রকাশিত হয়নি']

const g = (type: string, grade: string, lo: number, hi: number): ResultOpt => ({ v: [grade, grade], type, range: [lo, hi] })
export const RESULTS_GPA5: ResultOpt[] = [
  g('GPA', 'A+', 5, 5), g('GPA', 'A', 4, 4.99), g('GPA', 'A-', 3.5, 3.99), g('GPA', 'B', 3, 3.49), g('GPA', 'C', 2, 2.99), g('GPA', 'D', 1, 1.99),
  ...r('Pass', NOT_PUB)]
export const RESULTS_DEGREE: ResultOpt[] = [
  g('CGPA', 'A+', 4, 4), g('CGPA', 'A', 3.75, 3.99), g('CGPA', 'A-', 3.5, 3.74), g('CGPA', 'B+', 3.25, 3.49), g('CGPA', 'B', 3, 3.24),
  g('CGPA', 'B-', 2.75, 2.99), g('CGPA', 'C', 2, 2.74), g('CGPA', 'Below C', 0, 1.99),
  ...r('Class', ['First Class', 'প্রথম শ্রেণি'], ['Second Class', 'দ্বিতীয় শ্রেণি'], ['Third Class', 'তৃতীয় শ্রেণি'], ['Pass Course', 'পাস কোর্স']), ...r('Pass', NOT_PUB)]
export const RESULTS_DIPLOMA: ResultOpt[] = [
  g('CGPA', 'A+', 4, 4), g('CGPA', 'A', 3.75, 3.99), g('CGPA', 'A-', 3.5, 3.74), g('CGPA', 'B', 3, 3.49), g('CGPA', 'C', 2, 2.99), g('CGPA', 'D', 1, 1.99),
  ...r('Pass', NOT_PUB)]
export const RESULTS_DIVISION: ResultOpt[] = [
  ...r('Division', ['First Division', 'প্রথম বিভাগ'], ['Second Division', 'দ্বিতীয় বিভাগ'], ['Third Division', 'তৃতীয় বিভাগ']), ...r('Pass', NOT_PUB)]
export const RESULTS_QAWMI: ResultOpt[] = [
  ...r('Division', ['Mumtaz (Excellent)', 'মুমতায (অতি উত্তম)'], ['Jayyid Jiddan (Very Good)', 'জায়্যিদ জিদ্দান (অতি ভালো)'],
    ['Jayyid (Good)', 'জায়্যিদ (ভালো)'], ['Maqbul (Pass)', 'মাকবুল (পাস)']), ...r('Pass', NOT_PUB)]
export const RESULTS_OA: ResultOpt[] = [
  ...r('Grade', ['Mostly A / A*', 'বেশিরভাগ A / A*'], ['Mostly B', 'বেশিরভাগ B'], ['Mostly C', 'বেশিরভাগ C'], ['Mixed / below C', 'মিশ্র / C এর নিচে']), ...r('Pass', NOT_PUB)]

export type LevelKind = 'ssc' | 'hsc' | 'dakhil' | 'alim' | 'oa' | 'voc' | 'diploma' | 'degree' | 'alia_high' | 'qawmi' | 'other'

export interface LevelCfg {
  groupLabel?: Opt; groups?: readonly Opt[]
  boardLabel: Opt; boards?: readonly Opt[]; university?: boolean
  results: ResultOpt[]
}

const BOARD: Opt = ['Board', 'বোর্ড']
const UNI: Opt = ['University', 'বিশ্ববিদ্যালয়']
const GROUP: Opt = ['Group', 'বিভাগ / গ্রুপ']
const SUBJ: Opt = ['Subject', 'বিষয়']

/** Which dropdowns to show for each level value. */
export function levelCfg(level: string): LevelCfg {
  switch (level) {
    case 'ssc': return { groupLabel: GROUP, groups: GROUPS_SSC, boardLabel: BOARD, boards: BOARDS_SCHOOL, results: RESULTS_GPA5 }
    case 'hsc': return { groupLabel: GROUP, groups: GROUPS_SCHOOL, boardLabel: BOARD, boards: BOARDS_SCHOOL, results: RESULTS_GPA5 }
    case 'dakhil': return { groupLabel: GROUP, groups: GROUPS_ALIA, boardLabel: BOARD, boards: BOARDS_MADRASA, results: RESULTS_GPA5 }
    case 'alim': return { groupLabel: GROUP, groups: GROUPS_ALIA, boardLabel: BOARD, boards: BOARDS_MADRASA, results: RESULTS_GPA5 }
    case 'o_level': case 'a_level': return { groupLabel: GROUP, groups: GROUPS_OA, boardLabel: BOARD, boards: BOARDS_OA, results: RESULTS_OA }
    case 'ssc_voc': case 'hsc_voc': return { groupLabel: ['Trade / Technology', 'ট্রেড / টেকনোলজি'], groups: TRADES, boardLabel: BOARD, boards: BOARDS_TECH, results: RESULTS_GPA5 }
    case 'diploma': return { groupLabel: SUBJ, groups: DIPLOMA_SUBJECTS, boardLabel: BOARD, boards: BOARDS_TECH, results: RESULTS_DIPLOMA }
    case 'bachelor': case 'masters': case 'phd':
      return { groupLabel: SUBJ, groups: DEGREE_SUBJECTS, boardLabel: UNI, boards: UNIVERSITIES, university: true, results: RESULTS_DEGREE }
    case 'fazil': case 'kamil': return { groupLabel: SUBJ, groups: ALIA_SUBJECTS, boardLabel: UNI, boards: [['Islamic Arabic University', 'ইসলামি আরবি বিশ্ববিদ্যালয়'], ['Bangladesh Madrasah Education Board', 'বাংলাদেশ মাদ্রাসা শিক্ষা বোর্ড'], OTHER], results: RESULTS_DIVISION }
    case 'sanawiyah': case 'mutawassitah': case 'fazilat': case 'takmil': case 'ifta': case 'hifz': case 'maktab':
      return { boardLabel: BOARD, boards: BOARDS_QAWMI, results: RESULTS_QAWMI }
    default: return { boardLabel: BOARD, results: RESULTS_GPA5 }
  }
}

/** Levels that are an alternative path (not a stepping stone) — only auto-added when they ARE the highest. */
const ALT_PATH = new Set(['diploma'])

/** Ladder levels to auto-generate for a system/highest, highest first (SSC-equivalent and above). */
export function autoMilestones(levels: { value: string; rank: number }[], highest: string, minRank = 4): string[] {
  const cap = levels.find(l => l.value === highest)?.rank
  if (cap == null || cap >= 99) return []
  return levels
    .filter(l => l.rank >= minRank && l.rank <= cap && l.rank < 99 && (!ALT_PATH.has(l.value) || l.value === highest))
    .sort((a, b) => b.rank - a.rank)
    .map(l => l.value)
}

/** Diploma can replace the HSC-equivalent step (SSC → Diploma instead of SSC → HSC). */
export const ALT_SWAP: Record<string, Record<string, string>> = {
  general: { hsc: 'diploma', diploma: 'hsc' },
  english_medium: { a_level: 'diploma', diploma: 'a_level' },
}

/** Apply the user's HSC↔Diploma choice (a saved non-highest diploma record) to the generated level list. */
export function withAlt(system: string, wanted: string[], records: { level?: string }[], highest: string): string[] {
  const swap = ALT_SWAP[system]
  if (!swap || highest === 'diploma' || wanted.includes('diploma')) return wanted
  const base = swap.diploma!
  if (!wanted.includes(base) || !records.some(r => r.level === 'diploma')) return wanted
  return wanted.map(l => (l === base ? 'diploma' : l))
}

export function yearOptions(current: boolean): number[] {
  const now = new Date().getFullYear()
  const from = current ? now + 6 : now
  return Array.from({ length: from - 1969 }, (_, i) => from - i)
}

// ─── Display helpers (profile view) ─────────────────────────────────────────
let _bnMap: Map<string, string> | null = null
function bnMap(): Map<string, string> {
  if (_bnMap) return _bnMap
  const m = new Map<string, string>()
  const lists: readonly (readonly Opt[])[] = [
    GROUPS_SCHOOL, GROUPS_ALIA, GROUPS_SSC, GROUPS_OA, TRADES, DIPLOMA_SUBJECTS, DEGREE_SUBJECTS, ALIA_SUBJECTS,
    BOARDS_SCHOOL, BOARDS_MADRASA, BOARDS_TECH, BOARDS_OA, BOARDS_QAWMI, UNIVERSITIES,
    ...[RESULTS_GPA5, RESULTS_DEGREE, RESULTS_DIPLOMA, RESULTS_DIVISION, RESULTS_QAWMI, RESULTS_OA].map(l => l.map(x => x.v)),
  ]
  lists.forEach(l => l.forEach(([en, bn]) => { if (en !== OTHER[0]) m.set(en, bn) }))
  return (_bnMap = m)
}
/** Localise a stored English education value (subject/board/result) for display. */
export function eduText(value: string | null | undefined, locale: string): string {
  if (!value) return ''
  return locale === 'bn' ? (bnMap().get(value) ?? value) : value
}
export const toBnDigits = (s: string | number) => String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[+d]!)

/** Validation for the compulsory GPA/CGPA point (null = OK / not applicable). */
export function pointError(rec: { level?: string; is_current?: boolean; result_type?: string; result_value?: string; result_point?: string }, locale: string): string | null {
  const cfg = levelCfg(rec.level ?? '')
  if (rec.is_current || !cfg.results.some(x => x.type === 'GPA' || x.type === 'CGPA')) return null
  if (rec.result_type && rec.result_type !== 'GPA' && rec.result_type !== 'CGPA') return null
  const bn = locale === 'bn'
  if (!rec.result_value) return bn ? 'গ্রেড বেছে নিন এবং পয়েন্ট লিখুন' : 'Select the grade and enter the point'
  const pt = parseFloat(rec.result_point ?? '')
  if (!rec.result_point || Number.isNaN(pt)) return bn ? 'পয়েন্ট লেখা বাধ্যতামূলক' : 'Point is required'
  const range = cfg.results.find(x => x.v[0] === rec.result_value)?.range
  if (range && (pt < range[0] || pt > range[1])) {
    const f = (n: number) => n.toFixed(2)
    return bn ? `${rec.result_value} গ্রেডের পয়েন্ট ${f(range[0])} – ${f(range[1])} এর মধ্যে হতে হবে` : `For grade ${rec.result_value} the point must be ${f(range[0])} – ${f(range[1])}`
  }
  return null
}

/** Typical years after SSC-equivalent for each level (used to auto-fill passing years). */
const YEAR_OFFSET: Record<string, number> = {
  ssc: 0, hsc: 2, diploma: 4, bachelor: 6, masters: 7, phd: 11,
  o_level: 0, a_level: 2,
  dakhil: 0, alim: 2, fazil: 4, kamil: 6,
  ssc_voc: 0, hsc_voc: 2,
  sanawiyah: 0, fazilat: 2, takmil: 4, ifta: 6,
}
/** Year for `level` given an anchor level+year, or null when unknown. */
export function inferYear(level: string, anchorLevel: string, anchorYear: number): number | null {
  const a = YEAR_OFFSET[anchorLevel], b = YEAR_OFFSET[level]
  if (a == null || b == null) return null
  const y = anchorYear + (b - a)
  return y < 1970 || y > new Date().getFullYear() + 6 ? null : y
}
