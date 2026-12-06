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
export interface ResultOpt { v: Opt; type: string }
const r = (type: string, ...a: Opt[]): ResultOpt[] => a.map(v => ({ v, type }))
const NOT_PUB: Opt = ['Result not published yet', 'ফলাফল এখনো প্রকাশিত হয়নি']

export const RESULTS_GPA5: ResultOpt[] = [
  ...r('GPA', ['A+ (GPA 5.00)', 'A+ (জিপিএ ৫.০০)'], ['A (GPA 4.00 – 4.99)', 'A (জিপিএ ৪.০০ – ৪.৯৯)'], ['A- (GPA 3.50 – 3.99)', 'A- (জিপিএ ৩.৫০ – ৩.৯৯)'],
    ['B (GPA 3.00 – 3.49)', 'B (জিপিএ ৩.০০ – ৩.৪৯)'], ['C (GPA 2.00 – 2.99)', 'C (জিপিএ ২.০০ – ২.৯৯)'], ['D (GPA 1.00 – 1.99)', 'D (জিপিএ ১.০০ – ১.৯৯)']),
  ...r('Pass', NOT_PUB)]
export const RESULTS_DEGREE: ResultOpt[] = [
  ...r('CGPA', ['A+ (CGPA 4.00)', 'A+ (সিজিপিএ ৪.০০)'], ['A (CGPA 3.75 – 3.99)', 'A (সিজিপিএ ৩.৭৫ – ৩.৯৯)'], ['A- (CGPA 3.50 – 3.74)', 'A- (সিজিপিএ ৩.৫০ – ৩.৭৪)'],
    ['B+ (CGPA 3.25 – 3.49)', 'B+ (সিজিপিএ ৩.২৫ – ৩.৪৯)'], ['B (CGPA 3.00 – 3.24)', 'B (সিজিপিএ ৩.০০ – ৩.২৪)'], ['B- (CGPA 2.75 – 2.99)', 'B- (সিজিপিএ ২.৭৫ – ২.৯৯)'],
    ['C (CGPA 2.00 – 2.74)', 'C (সিজিপিএ ২.০০ – ২.৭৪)'], ['Below C (CGPA below 2.00)', 'C এর নিচে (সিজিপিএ ২.০০ এর নিচে)']),
  ...r('Class', ['First Class', 'প্রথম শ্রেণি'], ['Second Class', 'দ্বিতীয় শ্রেণি'], ['Third Class', 'তৃতীয় শ্রেণি'], ['Pass Course', 'পাস কোর্স']), ...r('Pass', NOT_PUB)]
export const RESULTS_DIPLOMA: ResultOpt[] = [
  ...r('CGPA', ['CGPA 3.75 – 4.00', 'সিজিপিএ ৩.৭৫ – ৪.০০'], ['CGPA 3.50 – 3.74', 'সিজিপিএ ৩.৫০ – ৩.৭৪'], ['CGPA 3.00 – 3.49', 'সিজিপিএ ৩.০০ – ৩.৪৯'],
    ['CGPA 2.50 – 2.99', 'সিজিপিএ ২.৫০ – ২.৯৯'], ['CGPA below 2.50', 'সিজিপিএ ২.৫০ এর নিচে']), ...r('Pass', NOT_PUB)]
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
  if (cap == null) return []
  return levels
    .filter(l => l.rank >= minRank && l.rank <= cap && l.rank < 99 && (!ALT_PATH.has(l.value) || l.value === highest))
    .sort((a, b) => b.rank - a.rank)
    .map(l => l.value)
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
