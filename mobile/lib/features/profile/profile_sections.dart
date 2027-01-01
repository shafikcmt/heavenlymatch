import 'dart:convert';
import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/i18n.dart';
import '../wizard/education_section.dart';

/// Translation tables generated from the website (lang/{bn,en}/{biodata,common,dashboard,auth}.php,
/// resources/js/lib/optionLabels.ts, eduOptions.ts) so the profile reads exactly like the website.
class Lang {
  static Map<String, dynamic>? _d;
  static Future<void> load() async => _d ??= jsonDecode(await rootBundle.loadString('assets/data/lang.json'));
  static bool get ready => _d != null;

  /// t(ns, key) — the key itself when missing (same as the website's t()).
  static String t(String ns, String key) {
    final v = (_d?[isBn ? 'bn' : 'en'] as Map?)?['$ns.$key'];
    return v is String ? v : key;
  }

  static bool has(String ns, String key) => (_d?[isBn ? 'bn' : 'en'] as Map?)?.containsKey('$ns.$key') ?? false;

  /// Stored enum/free-text value → readable text (website `ev()`).
  static String? ev(dynamic v) {
    if (v == null) return null;
    final s = '$v';
    if (s.isEmpty) return null;
    for (final ns in ['biodata', 'common']) {
      if (has(ns, s)) return t(ns, s);
    }
    for (final pre in ['qual_', 'occ_', 'finance_', 'family_']) {
      if (has('biodata', '$pre$s')) return t('biodata', '$pre$s');
    }
    if (isBn) {
      final o = (_d?['opt'] as Map?)?[s] ?? (_d?['places'] as Map?)?[s];
      if (o is String) return o;
    }
    final pretty = s.replaceAll('_', ' ');
    return '${pretty[0].toUpperCase()}${pretty.substring(1)}';
  }

  /// Education text (subjects, boards, grades) in the current language.
  static String eduText(dynamic v) {
    if (v == null) return '';
    final s = '$v';
    if (!isBn) return s;
    return ((_d?['edu'] as Map?)?[s] as String?) ?? s;
  }
}

String bnDigits(Object s) => '$s'.replaceAllMapped(RegExp(r'\d'), (m) => '০১২৩৪৫৬৭৮৯'[int.parse(m[0]!)]);

String cmToFeetInches(num cm) {
  final total = (cm / 2.54).round(); // round first, so 152 cm is 5'0" and never 4'12"
  final feet = total ~/ 12;
  final inches = total % 12;
  return "$feet'$inches\"";
}

const _blue = Color(0xFF02359E);
const _tint = Color(0xFFE4EDFD);
const _rule = Color(0xFFD3E1F8);
const _slate = Color(0xFF0F172A);
const _slate500 = Color(0xFF64748B);

/// One labelled fact (website DetailItem).
class DItem {
  final String label;
  final String? value;
  final bool wide, prose, sub;
  final Widget? node;
  const DItem(this.label, this.value, {this.wide = false, this.prose = false, this.sub = false, this.node});
  const DItem.sub(this.label)
      : value = null,
        wide = false,
        prose = false,
        sub = true,
        node = null;
  bool get has => sub || node != null || (value != null && value!.trim().isNotEmpty);
}

typedef DSection = (IconData, String, List<DItem>);

List<DItem> _pruneSubs(List<DItem> items) {
  final groups = <List<DItem>>[];
  List<DItem>? cur;
  for (final it in items) {
    if (it.sub) {
      cur = [it];
      groups.add(cur);
    } else if (cur != null) {
      cur.add(it);
    } else {
      cur = [it];
      groups.add(cur);
    }
  }
  final filled = groups.where((g) => g.any((i) => !i.sub && i.has)).toList();
  if (filled.length < 2) return items.where((i) => !i.sub).toList();
  return filled.expand((g) => g).toList();
}

class DetailSection extends StatelessWidget {
  final IconData icon;
  final String title;
  final List<DItem> items;
  const DetailSection({super.key, required this.icon, required this.title, required this.items});

  @override
  Widget build(BuildContext context) {
    final visible = _pruneSubs(items.where((i) => i.has).toList());
    return Padding(
      padding: const EdgeInsets.fromLTRB(2, 12, 2, 6),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 36, height: 36, decoration: const BoxDecoration(color: _tint, shape: BoxShape.circle), child: Icon(icon, size: 17, color: _blue)),
          const SizedBox(width: 12),
          Flexible(
            child: Container(
              padding: const EdgeInsets.only(bottom: 2),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: _blue.withValues(alpha: .4), width: 2))),
              child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: _blue)),
            ),
          ),
        ]),
        const SizedBox(height: 12),
        for (final it in visible) _line(context, it),
      ]).animate().fadeIn(duration: 380.ms),
    );
  }

  Widget _line(BuildContext context, DItem it) {
    if (it.sub) {
      return Padding(
        padding: const EdgeInsets.only(top: 12, bottom: 2),
        child: Row(children: [
          Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 2), decoration: BoxDecoration(color: _tint, borderRadius: BorderRadius.circular(20)), child: Text(it.label, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: _blue))),
          const SizedBox(width: 8),
          const Expanded(child: Divider(height: 1, color: _rule)),
        ]),
      );
    }
    final text = it.node == null ? (it.value ?? '') : '';
    final long = it.prose || it.wide || (it.node == null && (text.length > 36 || text.contains('\n')));
    const lab = TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: _blue, height: 1.35);
    const val = TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: _slate, height: 1.28);
    final value = it.node ?? Text(text, style: val);
    if (long) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (it.label.isNotEmpty) Text('${it.label}\u00A0:', style: lab),
          Padding(padding: EdgeInsets.only(top: it.label.isNotEmpty ? 4 : 0), child: value),
        ]),
      );
    }
    final w = MediaQuery.of(context).size.width;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
        SizedBox(
          width: (w * .42).clamp(0, 200),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [Flexible(child: Text(it.label, style: lab)), const Text(':', style: lab)]),
        ),
        const SizedBox(width: 8),
        Expanded(child: value),
      ]),
    );
  }
}

// ── education / sibling cards (website EducationRecords + SiblingCards, "biodata" variant) ──
Widget _cardBox(List<Widget> rows) => Container(
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: _rule)),
      clipBehavior: Clip.antiAlias,
      child: Column(children: [
        for (var i = 0; i < rows.length; i++) ...[
          if (i > 0) const Divider(height: 1, color: _rule),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10), child: SizedBox(width: double.infinity, child: rows[i])),
        ],
      ]),
    );

Widget _kv(String k, String v) => Padding(
      padding: const EdgeInsets.only(top: 2),
      child: Text.rich(TextSpan(children: [TextSpan(text: '$k: ', style: const TextStyle(color: _slate500)), TextSpan(text: v, style: const TextStyle(fontWeight: FontWeight.w600, color: _slate))]), style: const TextStyle(fontSize: 13.5, height: 1.35)),
    );

String _levelName(String? system, String lv) {
  for (final l in EduData.levels(system)) {
    if (l['v'] == lv) return Lang.t('biodata', l['k'] as String);
  }
  final legacy = 'lvl_$lv';
  return Lang.has('biodata', legacy) ? Lang.t('biodata', legacy) : (Lang.ev(lv) ?? lv);
}

Widget? educationRecords(String? system, List recs) {
  final rows = [for (final r in recs) if (r is Map && '${r['level'] ?? ''}'.isNotEmpty) Map<String, dynamic>.from(r)];
  if (rows.isEmpty) return null;
  String lab(String en, String bn) => isBn ? bn : en;
  return _cardBox([
    for (final r in rows)
      Builder(builder: (_) {
        final yr = r['passing_year'] == null || '${r['passing_year']}'.isEmpty ? '' : (isBn ? bnDigits(r['passing_year']) : '${r['passing_year']}');
        final point = r['result_point'] == null || '${r['result_point']}'.isEmpty ? '' : '(${isBn ? bnDigits(r['result_point']) : r['result_point']})';
        final cur = r['is_current'] == true;
        final rs = cur ? lab('Studying', 'চলমান') : [Lang.eduText(r['result_value']), point].where((x) => x.isNotEmpty).join(' ');
        final inst = [Lang.eduText(r['board_university']), '${r['institute'] ?? ''}'].where((x) => x.isNotEmpty).join(', ');
        final subj = Lang.eduText(r['subject']);
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Wrap(crossAxisAlignment: WrapCrossAlignment.end, spacing: 8, children: [
            Text(_levelName(system, '${r['level']}'), style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: _blue)),
            if (yr.isNotEmpty) Text('– $yr', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: _slate500)),
            if (rs.isNotEmpty)
              Text.rich(TextSpan(children: [if (!cur) TextSpan(text: '${lab('Result', 'ফলাফল')}: ', style: const TextStyle(fontWeight: FontWeight.w600, color: _slate500)), TextSpan(text: rs)]), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF047857))),
          ]),
          if (inst.isNotEmpty) _kv(lab('Institute', 'প্রতিষ্ঠান'), inst),
          if (subj.isNotEmpty) _kv(lab('Subject', 'বিষয়'), subj),
        ]);
      }),
  ]);
}

Widget educationAll(String? system, List recs, List? extra) {
  final more = [for (final x in (extra ?? [])) if (x is Map && x['system'] != null && ((x['records'] as List?) ?? []).any((r) => r is Map && r['level'] != null)) Map<String, dynamic>.from(x)];
  return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    ?educationRecords(system, recs),
    for (final x in more) ...[
      const SizedBox(height: 12),
      Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: _rule)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Padding(padding: const EdgeInsets.only(left: 4, bottom: 8), child: Text(Lang.t('biodata', 'edu_medium_${x['system'] == 'english_medium' ? 'english' : x['system']}'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: _blue))),
          ?educationRecords('${x['system']}', (x['records'] as List?) ?? []),
        ]),
      ),
    ],
  ]);
}

bool _sibHas(Map s) => ['position', 'marital_status', 'education', 'profession', 'note', 'spouse_profession', 'children_count'].any((k) => s[k] != null && '${s[k]}'.isNotEmpty);

bool hasSiblings(List? a, List? b, dynamic nb, dynamic ns) => [a, b].any((l) => (l ?? []).any((s) => s is Map && _sibHas(s))) || [nb, ns].any((n) => n != null && '$n'.isNotEmpty);

Widget siblingCards(List? brothers, List? sisters, dynamic bc, dynamic sc) {
  String lab(String en, String bn) => isBn ? bn : en;
  Widget? group(List? list, bool male, dynamic countRaw) {
    final rows = [for (final s in (list ?? [])) if (s is Map && _sibHas(s)) Map<String, dynamic>.from(s)];
    final known = countRaw != null && '$countRaw'.isNotEmpty;
    if (!known && rows.isEmpty) return null;
    final n = known ? (int.tryParse('$countRaw') ?? 0) : rows.length;
    final noun = male ? lab(n == 1 ? 'brother' : 'brothers', 'ভাই') : lab(n == 1 ? 'sister' : 'sisters', 'বোন');
    final tag = n == 0 ? (male ? lab('No brother', 'ভাই নেই') : lab('No sister', 'বোন নেই')) : '${isBn ? bnDigits(n) : n} $noun';
    const marital = {'married': ('Married', 'বিবাহিত'), 'unmarried': ('Unmarried', 'অবিবাহিত'), 'divorced': ('Divorced', 'তালাকপ্রাপ্ত'), 'widowed': ('Widowed', 'বিধবা / বিপত্নীক')};
    String title(Map s, int i) {
      final who = male ? lab('brother', 'ভাই') : lab('sister', 'বোন');
      if (s['position'] == 'elder') return isBn ? 'বড় $who' : 'Elder $who';
      if (s['position'] == 'younger') return isBn ? 'ছোট $who' : 'Younger $who';
      return '${male ? lab('Brother', 'ভাই') : lab('Sister', 'বোন')} ${isBn ? bnDigits(i + 1) : i + 1}';
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Row(children: [const Icon(Icons.groups_outlined, size: 15, color: _blue), const SizedBox(width: 6), Flexible(child: Text('${male ? lab('Brothers', 'ভাইদের তথ্য') : lab('Sisters', 'বোনদের তথ্য')} – $tag', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: _blue)))]),
      ),
      if (rows.isNotEmpty)
        _cardBox([
          for (var i = 0; i < rows.length; i++)
            Builder(builder: (_) {
              final s = rows[i];
              final ms = s['marital_status'] == null ? '' : ((marital['${s['marital_status']}'] == null) ? '${s['marital_status']}' : (isBn ? marital['${s['marital_status']}']!.$2 : marital['${s['marital_status']}']!.$1));
              final cc = s['children_count'];
              final kids = (cc != null && '$cc'.isNotEmpty && ms.isNotEmpty && s['marital_status'] == 'married') ? (RegExp(r'^\d+$').hasMatch('$cc'.trim()) ? (isBn ? '${bnDigits(int.parse('$cc'.trim()))} জন' : '$cc') : '$cc') : '';
              final lines = [
                (lab('Education', 'শিক্ষা'), '${s['education'] ?? ''}'),
                (lab('Profession', 'পেশা'), '${s['profession'] ?? ''}'),
                if (!male) (lab("Husband's profession", 'স্বামীর পেশা'), '${s['spouse_profession'] ?? ''}'),
                (lab('Children', 'ছেলেমেয়ে'), kids),
                (lab('Note', 'নোট'), '${s['note'] ?? ''}'),
              ].where((e) => e.$2.isNotEmpty && e.$2 != 'null');
              return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 8, children: [
                  Text(title(s, i), style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: _blue)),
                  if (ms.isNotEmpty) Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 1), decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: const Color(0xFFE2E8F0))), child: Text(ms, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, color: Color(0xFF475569)))),
                ]),
                for (final l in lines) _kv(l.$1, l.$2),
              ]);
            }),
        ]),
    ]);
  }

  final b = group(brothers, true, bc), s = group(sisters, false, sc);
  return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [?b, if (b != null && s != null) const SizedBox(height: 12), ?s]);
}

/// Port of the website's profile `sections` (resources/js/pages/Profile/Show.tsx).
List<DSection> buildSections(Map<String, dynamic> p, Map<String, dynamic> b, num? ageYears) {
  String t(String ns, String k) => Lang.t(ns, k);
  String? ev(dynamic v) => Lang.ev(v);
  String? yes(dynamic v) => (v == true || v == 1 || v == '1') ? t('common', 'yes') : null;
  String? s(dynamic v) => v == null || '$v'.trim().isEmpty ? null : '$v';
  String? csv(dynamic v) => s(v) == null ? null : '$v'.split(',').map((x) => ev(x.trim())).whereType<String>().join(', ');
  final yrs = t('common', 'yrs');
  final male = p['gender'] == 'male';
  final islamic = p['platform_mode'] == 'islamic';
  String j(List<dynamic> parts) => parts.where((x) => x != null && '$x'.isNotEmpty).join(', ');
  final presentAddr = j([b['current_area'], b['current_upazila'], b['current_district'], b['current_division'], b['residing_city'], b['residing_country']]);
  final permanentAddr = j([b['village_area'], b['upazila'], b['district'], b['division'], b['permanent_country']]);
  final eduSystem = s(b['education_medium']) ?? '';
  final recs = (b['education_details'] is List) ? b['education_details'] as List : [];
  final extra = (b['education_extra'] is List) ? b['education_extra'] as List : [];
  final hasRecs = recs.any((r) => r is Map && s(r['level']) != null);
  final tc = [for (final c in ((b['training_courses'] as List?) ?? [])) if (c is Map && s(c['name']) != null) c];
  final income = b['monthly_income'] == null ? null : '৳${_group(b['monthly_income'])}${(b['income_type'] != null && b['income_type'] != 'private') ? ' / ${t('biodata', 'income_type_${b['income_type']}')}' : ''}';
  String? prayers() => ev(b['prayers_info']);
  String? range(num? lo, num? hi) => (lo != null || hi != null) ? [if (lo != null && lo != 0) cmToFeetInches(lo), if (hi != null && hi != 0) cmToFeetInches(hi)].join(' – ') : null;
  num? n(dynamic v) => v is num ? v : num.tryParse('${v ?? ''}');
  String? ageRange = (b['partner_age_min'] != null || b['partner_age_max'] != null) ? '${[b['partner_age_min'], b['partner_age_max']].where((v) => v != null).join(' – ')} $yrs' : null;
  final health = '${b['health_status'] ?? ''}';
  final marital = '${b['marital_status'] ?? ''}';
  final partnerDistricts = b['partner_districts'] is List ? (b['partner_districts'] as List) : null;

  return [
    (Icons.person_outline_rounded, t('dashboard', 'profile_section_general'), [
      DItem(t('common', 'gender'), male ? t('biodata', 'gender_groom') : t('biodata', 'gender_bride')),
      DItem(t('biodata', 'created_for_label'), p['profile_created_for'] == null ? null : t('auth', 'for_${p['profile_created_for']}')),
      DItem(t('dashboard', 'profile_label_marital'), ev(b['marital_status'])),
      DItem(t('dashboard', 'profile_label_age'), ageYears != null && ageYears > 0 ? '$ageYears $yrs' : null),
      DItem(t('dashboard', 'profile_label_height'), n(b['height_cm']) != null && n(b['height_cm'])! > 0 ? cmToFeetInches(n(b['height_cm'])!) : null),
      DItem(t('dashboard', 'profile_label_weight'), n(b['weight_kg']) != null && n(b['weight_kg'])! > 0 ? '${b['weight_kg']} kg' : null),
      DItem(t('dashboard', 'profile_label_complexion'), ev(b['complexion'])),
      DItem(t('dashboard', 'profile_label_blood'), s(b['blood_group'])),
      DItem(t('biodata', 'physical_status'), health.isEmpty ? null : ev(health)),
      DItem(t('biodata', 'health_issue_details'), ['minor_condition', 'disability'].contains(health) ? s(b['health_details']) : null, wide: true),
      DItem(t('biodata', 'nationality'), ev(b['nationality'])),
      DItem(t('biodata', 'is_nrb'), yes(b['is_nrb'])),
      DItem(t('biodata', 'present_address'), s(presentAddr), wide: true),
      DItem(t('biodata', 'permanent_address'), s(permanentAddr), wide: true),
      DItem(t('biodata', 'grew_up_in_q'), s(b['grew_up_in']), wide: true),
    ]),
    (Icons.school_outlined, t('dashboard', 'profile_section_education'), [
      DItem.sub(t('dashboard', 'profile_sub_education')),
      if (!hasRecs) ...[
        DItem(t('biodata', 'education_system'), eduSystem.isEmpty ? null : t('biodata', 'edu_medium_${eduSystem == 'english_medium' ? 'english' : eduSystem}')),
        DItem(t('dashboard', 'profile_label_qual'), s(b['highest_qualification']) == null ? null : _levelName(eduSystem, '${b['highest_qualification']}')),
      ],
      if (hasRecs || extra.isNotEmpty) DItem('', null, wide: true, node: educationAll(eduSystem, recs, extra)),
      if (s(b['other_education']) != null) DItem(t('biodata', 'other_education'), s(b['other_education']), prose: true),
      if (tc.isNotEmpty)
        DItem(t('biodata', 'tc_title'), null, wide: true, node: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          for (final c in tc)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Text.rich(TextSpan(children: [
                TextSpan(text: '${c['name']}', style: const TextStyle(fontWeight: FontWeight.w600)),
                if ([c['result'], c['institute'], c['duration'], c['year']].any((x) => s(x) != null)) TextSpan(text: ' — ${[c['result'], c['institute'], c['duration'], c['year']].where((x) => s(x) != null).join(' · ')}', style: const TextStyle(color: _slate500)),
              ]), style: const TextStyle(fontSize: 14.5, height: 1.35, color: Color(0xFF1E293B))),
            ),
        ])),
      DItem.sub(t('dashboard', 'profile_sub_occupation')),
      DItem(t('dashboard', 'profile_label_occupation'), ev(b['occupation'])),
      DItem(t('biodata', 'occupation_category'), ev(b['occupation_category'])),
      DItem(t('biodata', 'workplace_type'), ev(b['workplace_type'])),
      DItem(t('dashboard', 'profile_label_income'), income),
      DItem(t('biodata', 'profession_halal_status'), s(b['profession_halal_status']) == null ? null : t('biodata', 'halal_status_${b['profession_halal_status'] == 'halal_alternative' ? 'alternative' : b['profession_halal_status']}')),
      DItem(t('biodata', 'profession_details'), s(b['profession_details']), prose: true),
      DItem(t('biodata', 'future_career_plan'), s(b['future_career_plan']), prose: true),
    ]),
    (Icons.groups_outlined, t('dashboard', 'profile_section_family'), [
      DItem(t('biodata', 'father_name'), s(b['father_name'])),
      DItem(t('biodata', 'father_profession'), ev(b['father_profession'])),
      DItem(t('biodata', 'father_profession_details'), s(b['father_profession_details']), prose: true),
      DItem(t('biodata', 'mother_name'), s(b['mother_name'])),
      DItem(t('biodata', 'mother_profession'), ev(b['mother_profession'])),
      DItem(t('dashboard', 'profile_label_family_type'), ev(b['family_type'])),
      DItem(t('biodata', 'uncle_profession'), ev(b['uncle_profession'])),
      if (hasSiblings(b['brothers_details'] as List?, b['sisters_details'] as List?, b['brothers'], b['sisters'])) DItem('', null, wide: true, node: siblingCards(b['brothers_details'] as List?, b['sisters_details'] as List?, b['brothers'], b['sisters'])),
      DItem(t('biodata', 'family_financial_status'), ev(b['family_financial_status'])),
      DItem(t('biodata', 'family_assets_details'), s(b['family_assets_details']), prose: true),
      DItem(t('biodata', 'relatives_details'), s(b['relatives_details']), prose: true),
      DItem(t('biodata', 'family_special_note'), s(b['family_special_note']), prose: true),
    ]),
    (Icons.menu_book_outlined, t('dashboard', 'profile_section_religion'), [
      DItem.sub(t('dashboard', 'profile_sub_religion')),
      DItem(t('dashboard', 'profile_label_religion'), ev(b['religion'])),
      DItem(t('dashboard', 'profile_label_sect'), ev(b['sect'])),
      DItem(t('biodata', 'fiqh'), ev(b['fiqh'])),
      DItem(t('dashboard', 'profile_label_prayers'), prayers()),
      if (islamic) ...[
        DItem(t('biodata', 'quran_recitation'), ev(b['quran_recitation'])),
        DItem(t('biodata', 'clothing_style'), ev(b['clothing_style'])),
        DItem(t('dashboard', 'profile_label_islam_edu'), yes(b['is_islamically_educated'])),
        DItem(t('dashboard', 'profile_label_wali'), yes(b['wali_approval'])),
        DItem(t('biodata', 'sunni_scale'), b['sunni_scale'] == null ? null : '${b['sunni_scale']} / 10'),
        if (male) ...[
          DItem(t('biodata', 'beard_info'), ev(b['beard_info'])),
          DItem(t('biodata', 'beard_since'), s(b['beard_since'])),
          DItem(t('biodata', 'pants_above_ankle'), yes(b['pants_above_ankle'])),
        ] else ...[
          DItem(t('biodata', 'hijab_info'), ev(b['hijab_info'])),
          DItem(t('biodata', 'niqab_since'), s(b['niqab_since'])),
        ],
        DItem(t('biodata', 'family_religious_condition'), ev(b['family_religious_condition']), wide: true),
        DItem(t('biodata', 'prayer_start_age'), s(b['prayer_start_age'])),
        DItem(t('biodata', 'weekly_missed_prayers'), s(b['weekly_missed_prayers'])),
        DItem(t('biodata', 'mahram_practice'), ev(b['mahram_practice'])),
        DItem(t('biodata', 'islamic_books_read'), s(b['islamic_books_read']), wide: true),
        DItem(t('biodata', 'deen_work_details'), s(b['deen_work_details']), wide: true),
        DItem(t('biodata', 'social_media_usage'), s(b['social_media_usage']), wide: true),
        DItem(t('biodata', 'purdah_details'), s(b['purdah_details']), prose: true),
        DItem(t('biodata', 'beliefs_on_mazar'), s(b['beliefs_on_mazar']), prose: true),
      ],
      DItem.sub(t('dashboard', 'profile_sub_lifestyle')),
      DItem(t('biodata', 'diet'), ev(b['diet'])),
      DItem(t('biodata', 'smoking'), ev(b['smoking'])),
      DItem(t('biodata', 'hobbies'), s(b['hobbies']), prose: true),
      DItem(t('biodata', 'watch_entertainment'), s(b['watch_entertainment']), wide: true),
    ]),
    (Icons.volunteer_activism_outlined, t('dashboard', 'profile_section_marriage'), [
      DItem.sub(t('dashboard', 'profile_sub_marriage')),
      DItem(t('biodata', 'marriage_thoughts'), s(b['marriage_thoughts']), prose: true),
      DItem(t('biodata', 'marriage_timeline'), ev(b['marriage_timeline'])),
      DItem(t('biodata', 'guardian_agree'), yes(b['guardian_agree'])),
      DItem(t('biodata', 'residence_after_marriage'), ev(b['residence_after_marriage'])),
      if (male) ...[
        DItem(t('biodata', 'wife_in_veil'), yes(b['wife_in_veil'])),
        DItem(t('biodata', 'wife_study_allowed'), yes(b['wife_study_allowed'])),
        DItem(t('biodata', 'wife_job_allowed'), yes(b['wife_job_allowed'])),
        DItem(t('biodata', 'polygamy_open'), yes(b['polygamy_open'])),
        DItem(t('biodata', 'expect_gift_from_bride'), s(b['expect_gift_from_bride'])),
        DItem(t('biodata', 'gift_expectation_details'), s(b['gift_expectation_details']), prose: true),
      ] else ...[
        DItem(t('biodata', 'wants_to_work'), yes(b['wants_to_work'])),
        DItem(t('biodata', 'continue_study'), yes(b['continue_study'])),
        DItem(t('biodata', 'continue_job'), yes(b['continue_job'])),
        DItem(t('biodata', 'preferred_living'), ev(b['preferred_living'])),
      ],
      if (b['has_children'] == true || b['has_children'] == 1) ...[
        DItem(t('biodata', 'children_count'), s(b['children_count'])),
        DItem(t('biodata', 'children_live_with'), ev(b['children_live_with'])),
        DItem('', s(b['children_notes']), prose: true),
      ],
      if (marital == 'divorced') ...[
        DItem(t('biodata', 'previous_marriage_date'), _d10(b['previous_marriage_date'])),
        DItem(t('biodata', 'divorce_date'), _d10(b['divorce_date'])),
        DItem(t('biodata', 'divorce_reason'), s(b['divorce_reason']), prose: true),
      ],
      if (marital == 'widowed') ...[
        DItem(t('biodata', 'previous_marriage_date'), _d10(b['previous_marriage_date'])),
        DItem(t('biodata', 'spouse_death_date'), _d10(b['spouse_death_date'])),
        DItem(t('biodata', 'spouse_death_reason'), s(b['spouse_death_reason']), prose: true),
        DItem(t('biodata', 'child_acceptance_expectation'), s(b['child_acceptance_expectation']), prose: true),
      ],
      if (marital == 'married') ...[
        DItem(t('biodata', 'reason_for_second_marriage'), s(b['reason_for_second_marriage']), prose: true),
        DItem(t('biodata', 'current_wife_count'), s(b['current_wife_count'])),
        DItem(t('biodata', 'second_marriage_living'), ev(b['second_marriage_living'])),
        DItem(t('biodata', 'current_family_consent'), yes(b['current_family_consent'])),
        DItem(t('biodata', 'first_wife_knows'), yes(b['first_wife_knows'])),
      ],
      DItem.sub(t('dashboard', 'profile_sub_expectation')),
      DItem(t('dashboard', 'profile_label_age_range'), ageRange),
      DItem(t('biodata', 'partner_height_range'), range(n(b['partner_height_cm_min']), n(b['partner_height_cm_max']))),
      DItem(t('biodata', 'partner_complexion'), csv(b['partner_complexion'])),
      DItem(t('biodata', 'partner_marital_status'), ev(b['partner_marital_status'])),
      DItem(t('biodata', 'partner_education'), ev(b['partner_education'])),
      DItem(t('biodata', 'partner_economic_status'), ev(b['partner_economic_status'])),
      DItem(t('biodata', 'partner_deen_practice'), ev(b['partner_deen_practice'])),
      DItem(t('biodata', 'partner_family_type'), ev(b['partner_family_type'])),
      DItem(t('biodata', 'partner_division'), csv(b['partner_division'])),
      DItem(t('biodata', 'partner_district'), (partnerDistricts != null && partnerDistricts.isNotEmpty) ? null : ev(b['partner_district'])),
      DItem(t('biodata', 'partner_districts'), partnerDistricts?.map((x) => ev(x) ?? '$x').join(', '), wide: true),
      DItem(t('biodata', 'partner_special_qualities'), s(b['partner_special_qualities']), prose: true),
      DItem(t('biodata', 'partner_deal_breakers'), s(b['partner_deal_breakers']), prose: true),
      DItem(t('biodata', 'partner_expectations'), s(b['partner_expectations']), prose: true),
    ]),
  ];
}

String? _d10(dynamic v) => v == null ? null : ('$v'.length >= 10 ? '$v'.substring(0, 10) : '$v');

String _group(dynamic v) {
  final n = num.tryParse('$v');
  if (n == null) return '$v';
  final s = n.round().toString();
  final sb = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) sb.write(',');
    sb.write(s[i]);
  }
  return sb.toString();
}

// ── ornamental header (website ProfileTypeBanner + biodata title row) ──
class _VinePainter extends CustomPainter {
  @override
  void paint(Canvas c, Size size) {
    final k = size.width / 320;
    c.scale(k);
    final stroke = Paint()..style = PaintingStyle.stroke..color = const Color(0xFF5F7F8C)..strokeCap = StrokeCap.round..strokeWidth = 1.3;
    Path p(String d) {
      // tiny SVG path parser for M/C only
      final path = Path();
      final t = d.split(RegExp(r'(?=[MC])'));
      for (final seg in t) {
        if (seg.trim().isEmpty) continue;
        final n = RegExp(r'-?\d+(\.\d+)?').allMatches(seg).map((m) => double.parse(m[0]!)).toList();
        if (seg[0] == 'M') {
          path.moveTo(n[0], n[1]);
        } else {
          for (var i = 0; i + 5 < n.length + 0; i += 6) {
            path.cubicTo(n[i], n[i + 1], n[i + 2], n[i + 3], n[i + 4], n[i + 5]);
          }
        }
      }
      return path;
    }

    void leaf(Canvas c, double x, double y, double r, double s, Color col) {
      c.save();
      c.translate(x, y);
      c.rotate(r * 3.14159265 / 180);
      c.scale(s);
      final lp = Path()..moveTo(0, 0)..cubicTo(4, -5, 11, -5, 15, 0)..cubicTo(11, 5, 4, 5, 0, 0)..close();
      c.drawPath(lp, Paint()..color = col);
      c.restore();
    }

    void vine(Canvas c) {
      c.drawPath(p('M6 98 C14 66 40 52 74 52 C104 52 122 38 142 18 C148 12 154 10 160 6'), stroke..strokeWidth = 1.6);
      stroke.strokeWidth = 1.3;
      for (final d in ['M26 74 C22 56 44 46 56 58 C64 68 50 78 44 70 C40 64 48 60 51 64', 'M74 52 C70 34 90 22 104 32 C112 40 102 50 95 44 C91 40 97 35 100 38', 'M112 44 C112 28 128 20 138 28 C145 35 137 42 131 38']) {
        c.drawPath(p(d), stroke);
      }
      stroke.strokeWidth = 1;
      for (final d in ['M12 92 C28 94 38 86 40 80', 'M44 70 C58 74 68 66 74 52', 'M138 28 C146 22 150 16 152 8']) {
        c.drawPath(p(d), stroke);
      }
      final dot = Paint()..color = const Color(0xFFB4472F);
      for (final o in const [Offset(51, 64), Offset(100, 38), Offset(131, 38)]) {
        c.drawCircle(o, 1.6, dot);
      }
      const g = Color(0xFF9A7A2A), gr = Color(0xFF6F8A4A);
      for (final l in const [(16.0, 76.0, -55.0, 1.1), (30.0, 60.0, -120.0, .9), (60.0, 44.0, -80.0, 1.1), (88.0, 36.0, -140.0, .9), (104.0, 52.0, 30.0, 1.0), (120.0, 32.0, -70.0, 1.0), (146.0, 20.0, -60.0, .9)]) {
        leaf(c, l.$1, l.$2, l.$3, l.$4, g);
      }
      leaf(c, 36, 90, 20, .9, gr);
      leaf(c, 84, 56, 25, .9, gr);
    }

    vine(c);
    c.translate(320, 0);
    c.scale(-1, 1);
    vine(c);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

/// The website's General-profile banner: overlapping translucent diamonds (blue / teal / yellow)
/// on a soft gradient (ProfileTypeBanner.tsx, viewBox 400x56, slice).
class _DiamondBanner extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final sc = size.width / 400 > size.height / 56 ? size.width / 400 : size.height / 56;
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.translate((size.width - 400 * sc) / 2, (size.height - 56 * sc) / 2);
    canvas.scale(sc);
    final bg = Rect.fromLTWH(0, 0, 400, 56);
    canvas.drawRect(bg, Paint()..shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFE6F6FB), Color(0xFFD8EFE8), Color(0xFFFFF3C4)], stops: [0, .55, 1]).createShader(bg));
    const pal = [0xFFBFE3EE, 0xFF8FD0F5, 0xFF5BB8D6, 0xFFA7E0E8, 0xFFFDE9A2, 0xFFFFD24D, 0xFFC9E6D8, 0xFF86CFC4, 0xFFE8F4FB, 0xFF7EC8E3, 0xFFF6E27A, 0xFF9AD9E6];
    const sz = 34.0;
    const step = sz * 0.72;
    var n = 0;
    for (var col = 0; col < 18; col++) {
      for (var row = 0; row < 4; row++) {
        final x = col * step + (row % 2 == 1 ? step / 2 : 0) - 6;
        final y = row * step * 0.62 - 2;
        final c = Color(pal[(col * 5 + row * 3 + n++) % pal.length]);
        final o = 0.55 + ((col + row) % 3) * 0.15;
        canvas.save();
        canvas.translate(x, y);
        canvas.translate(sz / 2, sz / 2);
        canvas.rotate(0.7853981634);
        canvas.translate(-sz / 2, -sz / 2);
        canvas.drawRect(const Rect.fromLTWH(0, 0, sz, sz), Paint()..color = c.withValues(alpha: o));
        final path = Path()
          ..moveTo(0, sz)
          ..arcToPoint(const Offset(sz, 0), radius: const Radius.circular(sz))
          ..lineTo(sz, sz)
          ..close();
        canvas.drawPath(path, Paint()..color = Colors.white.withValues(alpha: .22 * o));
        canvas.restore();
      }
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

class ProfileTypeHeader extends StatelessWidget {
  final bool islamic;
  final VoidCallback onShare;
  const ProfileTypeHeader({super.key, required this.islamic, required this.onShare});

  @override
  Widget build(BuildContext context) {
    final title = Lang.t('biodata', islamic ? 'profile_type_islamic' : 'profile_type_general');
    return Container(
      color: const Color(0xFFF5F8FF),
      child: Column(children: [
        if (islamic)
          Stack(alignment: Alignment.bottomCenter, children: [
            AspectRatio(aspectRatio: 320 / 94, child: CustomPaint(painter: _VinePainter())),
            Padding(padding: const EdgeInsets.only(bottom: 0), child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Color(0xFF0B5D4B), letterSpacing: .3))),
          ])
        else
          Container(
            height: 56,
            alignment: Alignment.center,
            child: CustomPaint(painter: _DiamondBanner(), child: Center(child: Container(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 2), decoration: BoxDecoration(color: Colors.white.withValues(alpha: .75), borderRadius: BorderRadius.circular(20)), child: Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Color(0xFF0F3D5E)))))),
          ),
        Container(
          padding: const EdgeInsets.fromLTRB(12, 6, 12, 12),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: _rule))),
          child: Stack(alignment: Alignment.center, children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 4),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8), border: Border.all(color: _blue, width: 2)),
              child: Text(Lang.t('dashboard', 'biodata_title'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: _blue, letterSpacing: .3)),
            ),
            Align(
              alignment: Alignment.centerRight,
              child: GestureDetector(
                onTap: onShare,
                child: Container(
                  height: 36,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(color: _tint, borderRadius: BorderRadius.circular(20)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [const Icon(Icons.share_outlined, size: 15, color: _blue), const SizedBox(width: 6), Text(Lang.t('dashboard', 'share_label'), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: _blue))]),
                ),
              ),
            ),
          ]),
        ),
      ]),
    );
  }
}
