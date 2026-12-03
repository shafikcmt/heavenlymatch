/**
 * Bangla labels for the free-text option values the wizard stores in English
 * (e.g. "Hanafi", "Trimmed beard"). The stored value stays English so existing
 * data and search keep working; only what the member SEES is localised.
 */
const BN: Record<string, string> = {
  // Religion / sect
  'Islam': 'ইসলাম', 'Hinduism': 'হিন্দু', 'Christianity': 'খ্রিস্টান', 'Buddhism': 'বৌদ্ধ', 'Other': 'অন্যান্য',
  'Hanafi': 'হানাফি', "Shafi'i": 'শাফিঈ', 'Maliki': 'মালিকি', 'Hanbali': 'হাম্বলি', 'Ahle Hadith': 'আহলে হাদীস',
  'Deobandi': 'দেওবন্দি', 'Barelvi': 'বেরেলভি', 'Salafi': 'সালাফি',
  // Appearance
  'Full beard (sunnah)': 'পূর্ণ দাড়ি (সুন্নাহ)', 'Trimmed beard': 'ছাঁটা দাড়ি', 'Short beard': 'ছোট দাড়ি',
  'No beard': 'দাড়ি নেই', 'Currently growing': 'বর্তমানে রাখছি',
  'Sunnah dress (full)': 'সুন্নাহ পোশাক (পূর্ণ)', 'Traditional / Kurta-Pyjama': 'ঐতিহ্যবাহী / পাঞ্জাবি-পায়জামা',
  'Smart casual': 'স্মার্ট ক্যাজুয়াল', 'Formal': 'ফরমাল', 'Mixed / No preference': 'মিশ্র / নির্দিষ্ট কিছু নয়',
  // Guardian
  'Father': 'পিতা', 'Brother': 'ভাই', 'Uncle': 'চাচা/মামা', 'Grandfather': 'দাদা/নানা', 'Mother': 'মাতা',
  // After marriage
  'Bangladesh': 'বাংলাদেশ', 'Abroad': 'বিদেশ', 'Flexible': 'নমনীয়', "Husband's family home": 'স্বামীর পরিবারের বাড়ি',
  'Own flat / rented': 'নিজস্ব ফ্ল্যাট / ভাড়া', 'Stay in Bangladesh': 'বাংলাদেশে থাকব', 'Move abroad': 'বিদেশে যাব',
  'Continue current job': 'বর্তমান চাকরি চালিয়ে যাব', 'Focus on family': 'পরিবারকে সময় দেব',
  // Occupation / profession
  'Engineer': 'ইঞ্জিনিয়ার', 'Software Engineer': 'সফটওয়্যার ইঞ্জিনিয়ার', 'Doctor': 'ডাক্তার',
  'Teacher / Lecturer': 'শিক্ষক / প্রভাষক', 'Business Owner': 'ব্যবসায়ী', 'Government Employee': 'সরকারি চাকরিজীবী',
  'Army / Police / Defense': 'সেনা / পুলিশ / প্রতিরক্ষা', 'Student': 'শিক্ষার্থী', 'Housewife / Homemaker': 'গৃহিণী',
  'Islamic Scholar / Imam': 'আলেম / ইমাম', 'Nurse': 'নার্স', 'Accountant': 'হিসাবরক্ষক', 'Lawyer': 'আইনজীবী',
  'Banker': 'ব্যাংকার', 'Journalist': 'সাংবাদিক', 'Architect': 'স্থপতি', 'Pharmacist': 'ফার্মাসিস্ট',
  'Retired': 'অবসরপ্রাপ্ত', 'Deceased': 'প্রয়াত', 'Farmer': 'কৃষক', 'Business': 'ব্যবসা',
  'Government Service': 'সরকারি চাকরি', 'Private Service': 'বেসরকারি চাকরি', 'Teacher': 'শিক্ষক',
  'Homemaker / Housewife': 'গৃহিণী', 'Islamic Scholar': 'আলেম', 'Army / Police': 'সেনা / পুলিশ',
  // Results
  'GPA': 'জিপিএ', 'CGPA': 'সিজিপিএ', 'Division': 'বিভাগ', 'Class': 'শ্রেণি', 'Pass': 'পাস',
  // Siblings
  'elder': 'বড়', 'younger': 'ছোট', 'married': 'বিবাহিত', 'unmarried': 'অবিবাহিত', 'divorced': 'তালাকপ্রাপ্ত', 'widowed': 'বিধবা/বিপত্নীক',
  // Status copy on profiles
  'Wears hijab': 'হিজাব পরেন', 'Wears niqab': 'নিকাব পরেন', 'Borka and hijab outside': 'বাইরে বোরকা ও হিজাব পরেন',
}

/** Localised display text for a stored option value (falls back to the value). */
export function optionLabel(value: string | null | undefined, locale: string): string {
  if (!value) return ''
  return locale === 'bn' ? (BN[value] ?? value) : value
}

/** Map an options list so each `label` is shown in the member's language. */
export function localizeOptions<T extends { value: string; label: string }>(opts: T[], locale: string): T[] {
  if (locale !== 'bn') return opts
  return opts.map(o => ({ ...o, label: BN[o.value] ?? o.label }))
}
