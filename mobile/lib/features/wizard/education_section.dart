import 'dart:convert';
import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/wizard_schema.dart';
import 'picker.dart';

/// Education data ported from the website (lib/education.ts + lib/eduOptions.ts).
class EduData {
  static Map<String, dynamic>? _d;
  static Map<String, dynamic>? _s;
  static Future<void> load() async {
    _d ??= jsonDecode(await rootBundle.loadString('assets/data/education.json'));
    _s ??= jsonDecode(await rootBundle.loadString('assets/data/edu_strings.json'));
  }

  static bool get ready => _d != null;
  static String str(String k) {
    final x = _s?[k];
    return x == null ? k : (isBn ? x[0] : x[1]);
  }

  static List<Map<String, dynamic>> levels(String? sys) => [for (final e in (_d!['sys'][sys] ?? []) as List) Map<String, dynamic>.from(e)];
  static int? rank(String? sys, String? lv) {
    for (final l in levels(sys)) {
      if (l['v'] == lv) return l['r'] as int;
    }
    return null;
  }

  static Map<String, dynamic> cfg(String lv) => Map<String, dynamic>.from(_d!['cfg'][lv] ?? _d!['cfg']['other']);
  static Map<String, String> swap(String? sys) => {for (final e in ((_d!['altSwap'][sys] ?? {}) as Map).entries) e.key as String: e.value as String};
  static int? yearOffset(String lv) => _d!['yearOffset'][lv] as int?;

  /// Ladder levels to auto-generate (highest first, SSC-equivalent and above).
  static List<String> milestones(String? sys, String highest) {
    final all = levels(sys);
    final cap = rank(sys, highest);
    if (cap == null || cap >= 99) return [];
    final r = all.where((l) => (l['r'] as int) >= 4 && (l['r'] as int) <= cap && (l['r'] as int) < 99 && (l['v'] != 'diploma' || l['v'] == highest)).toList()
      ..sort((a, b) => (b['r'] as int).compareTo(a['r'] as int));
    return [for (final l in r) l['v'] as String];
  }

  static String opt(dynamic pair) => isBn ? pair[1] as String : pair[0] as String;
}

String _l(String bn, String en) => isBn ? bn : en;

class EducationSection extends StatefulWidget {
  final Map<String, dynamic> v;
  final VoidCallback onChanged;
  const EducationSection({super.key, required this.v, required this.onChanged});
  @override
  State<EducationSection> createState() => _EducationSectionState();
}

class _EducationSectionState extends State<EducationSection> {
  Map<String, dynamic> get v => widget.v;
  String get sys => (v['education_medium'] ?? '') as String;
  String get highest => (v['highest_qualification'] ?? '') as String;
  List<Map<String, dynamic>> get recs => (v['edu_records'] ??= <Map<String, dynamic>>[]) as List<Map<String, dynamic>>;

  @override
  void initState() {
    super.initState();
    EduData.load().then((_) {
      if (mounted) setState(() {});
    });
  }

  void _changed() {
    widget.onChanged();
    setState(() {});
  }

  bool get _laddered => sys.isNotEmpty && sys != 'other';
  int? get _hr => EduData.rank(sys, highest);
  bool get _low => _laddered && highest.isNotEmpty && _hr != null && _hr! < 4;
  bool get _otherHighest => _laddered && highest == 'other';
  bool get _auto => _laddered && highest.isNotEmpty && !_low && !_otherHighest;

  /// Keep one record per milestone level (existing data kept), like the website.
  void _sync() {
    if (!_auto) {
      if (_low || _otherHighest || sys.isEmpty) recs.removeWhere((r) => r['level'] != null);
      return;
    }
    var want = EduData.milestones(sys, highest);
    final sw = EduData.swap(sys);
    // honour a user's HSC <-> Diploma choice
    if (sw.isNotEmpty && highest != 'diploma' && !want.contains('diploma')) {
      final base = sw['diploma'];
      if (base != null && want.contains(base) && recs.any((r) => r['level'] == 'diploma')) want = [for (final l in want) l == base ? 'diploma' : l];
    }
    final old = {for (final r in recs) r['level'] as String? ?? '': r};
    recs
      ..clear()
      ..addAll([for (final lv in want) old[lv] ?? {'level': lv}]);
  }

  @override
  Widget build(BuildContext context) {
    if (!EduData.ready) return const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator()));
    _sync();
    final w = <Widget>[];
    final sysOpts = kOpts['edusys']!;
    w.add(_sel(_l('শিক্ষা ব্যবস্থা', 'Education system'), sysOpts, sys, (x) {
      v['education_medium'] = x;
      if (EduData.rank(x, highest) == null) v.remove('highest_qualification');
      recs.clear();
      _changed();
    }, help: EduData.str('education_system_help')));
    if (_laddered) {
      final lo = [for (final l in EduData.levels(sys)) Opt(l['v'], EduData.str(l['k']), EduData.str(l['k']))];
      w.add(_sel(EduData.str('highest_qualification'), lo, highest, (x) {
        v['highest_qualification'] = x;
        _changed();
      }));
    }
    if (sys.isEmpty) {
      w.add(_note(EduData.str('edu_select_system_first'), Icons.info_outline_rounded, dashed: true));
    } else if (_laddered && highest.isEmpty) {
      w.add(_note(EduData.str('edu_select_highest_first'), Icons.school_outlined, blue: true));
    }
    if (_low || _otherHighest) {
      if (_low) w.add(_note('${EduData.str('edu_low_qual_title')}\n${EduData.str('edu_low_qual_desc')}', Icons.check_circle_outline_rounded, green: true));
      w.add(Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextFormField(
          initialValue: v['edu_note'] as String?,
          onChanged: (x) => v['edu_note'] = x,
          decoration: InputDecoration(labelText: EduData.str('edu_low_qual_note_label'), hintText: EduData.str('edu_low_qual_note_ph'), filled: true, fillColor: Colors.white, border: _ob(), enabledBorder: _ob()),
        ),
      ));
    }
    if (_auto) {
      for (var i = 0; i < recs.length; i++) {
        w.add(_card(i));
      }
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: w);
  }

  OutlineInputBorder _ob() => OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Hm.line, width: 1.4));

  Widget _note(String s, IconData i, {bool dashed = false, bool blue = false, bool green = false}) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: blue ? const Color(0xFFEFF6FF) : (green ? Hm.bg : Hm.bg),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: blue ? const Color(0xFFBFDBFE) : (dashed ? const Color(0xFFCBD5E1) : Hm.line)),
        ),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Icon(i, size: 19, color: blue ? const Color(0xFF1E40AF) : (green ? Hm.emerald600 : Hm.slate400)),
          const SizedBox(width: 10),
          Expanded(child: Text(s, style: TextStyle(fontSize: 13.5, height: 1.45, color: blue ? const Color(0xFF1E40AF) : Hm.stone500))),
        ]),
      );

  Widget _sel(String label, List<Opt> opts, String cur, void Function(String) on, {String? help, bool compact = false}) {
    final c = opts.where((o) => o.v == cur).firstOrNull;
    return Padding(
      padding: EdgeInsets.only(bottom: compact ? 10 : 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        GestureDetector(
          onTap: () async {
            final r = await showPicker(context, label, opts, cur);
            if (r != null) on(r);
          },
          child: Container(
            constraints: const BoxConstraints(minHeight: 60),
            padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: c != null ? Hm.primary200 : Hm.line, width: 1.4)),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                  Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: c != null ? 12 : 15, color: c != null ? Hm.stone500 : Hm.slate500)),
                  if (c != null) Text(optLabel(c), maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                ]),
              ),
              const Icon(Icons.keyboard_arrow_down_rounded, color: Hm.stone500),
            ]),
          ),
        ),
        if (help != null) Padding(padding: const EdgeInsets.fromLTRB(6, 4, 6, 0), child: Text(help, style: const TextStyle(fontSize: 12, color: Hm.stone500))),
      ]),
    );
  }

  List<Opt> _optsFrom(dynamic list) => [
        for (final e in (list as List))
          if (e[0] != 'Other') Opt(e[0] as String, e[1] as String, e[0] as String),
      ];

  Widget _card(int i) {
    final r = recs[i];
    final lv = r['level'] as String;
    final cfg = EduData.cfg(lv);
    final lk = [for (final l in EduData.levels(sys)) if (l['v'] == lv) l['k']].firstOrNull as String?;
    final label = lk != null ? EduData.str(lk) : lv;
    final isCurrent = r['is_current'] == true;
    final results = [for (final x in (cfg['results'] as List)) x as Map];
    final resOpts = [for (final x in results) Opt(x['v'][0] as String, x['v'][1] as String, x['v'][0] as String)];
    final rt = results.where((x) => x['v'][0] == r['result_value']).firstOrNull;
    final hasPoint = !isCurrent && results.any((x) => x['type'] == 'GPA' || x['type'] == 'CGPA');
    final isC = results.any((x) => x['type'] == 'CGPA');
    final range = rt?['range'] as List?;
    String? err;
    if (hasPoint && (r['result_point'] ?? '').toString().length >= 3 && range != null) {
      final pt = double.tryParse(r['result_point'].toString());
      if (pt != null && (pt < (range[0] as num) || pt > (range[1] as num))) {
        err = isBn ? '${r['result_value']} গ্রেডে ${(range[0] as num).toStringAsFixed(2)}–${(range[1] as num).toStringAsFixed(2)} হতে হবে' : 'Grade ${r['result_value']} needs ${(range[0] as num).toStringAsFixed(2)}–${(range[1] as num).toStringAsFixed(2)}';
      }
    }
    final done = (r['passing_year'] ?? '') != '' && (isCurrent || (r['result_value'] ?? '') != '');
    final now = DateTime.now().year;
    final from = isCurrent ? now + 6 : now;
    final years = [for (var y = from; y >= 1970; y--) Opt('$y', num2(y), '$y')];
    final sw = EduData.swap(sys)[lv];
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: done ? Hm.primary200 : Hm.line, width: 1.4)),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          padding: const EdgeInsets.all(12),
          color: done ? Hm.primary50 : Hm.bg,
          child: Row(children: [
            Container(width: 34, height: 34, decoration: BoxDecoration(color: done ? Hm.primary600 : Colors.white, shape: BoxShape.circle, border: Border.all(color: Hm.line)), child: Icon(done ? Icons.check_rounded : Icons.school_outlined, size: 18, color: done ? Colors.white : Hm.stone500)),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(label, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                if (i == 0) Text(_l('সর্বোচ্চ শিক্ষাগত যোগ্যতা', 'Highest qualification'), style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Hm.primary600)),
              ]),
            ),
            if (sw != null && !(i == 0 && lv == 'diploma'))
              GestureDetector(
                onTap: () {
                  r['level'] = sw;
                  r.removeWhere((k, _) => k != 'level');
                  _changed();
                },
                child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.line)), child: Row(children: [const Icon(Icons.swap_horiz_rounded, size: 16, color: Hm.primary600), const SizedBox(width: 4), Text(EduData.str('lvl_$sw'), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Hm.primary600))])),
              ),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.all(12),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (cfg['groups'] != null) ..._free(r, 'subject', EduData.opt(cfg['groupLabel']), _optsFrom(cfg['groups'])),
            if (cfg['boards'] != null) ..._free(r, 'board_university', EduData.opt(cfg['boardLabel']), _optsFrom(cfg['boards'])),
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(child: _sel(isCurrent ? _l('প্রত্যাশিত বছর', 'Expected year') : _l('পাসের সন', 'Year'), years, (r['passing_year'] ?? '') as String, (x) {
                r['passing_year'] = x;
                r['manual'] = true;
                final a = EduData.yearOffset(lv);
                for (final o in recs) {
                  final ol = o['level'] as String;
                  if (o == r || o['manual'] == true) continue;
                  final b = EduData.yearOffset(ol);
                  if (a == null || b == null) continue;
                  final y = int.parse(x) + (b - a);
                  if (y >= 1970 && y <= now + 6) o['passing_year'] = '$y';
                }
                _changed();
              }, compact: true)),
              if (!isCurrent) ...[
                const SizedBox(width: 8),
                Expanded(child: _sel(_l('ফলাফল', 'Result'), resOpts, (r['result_value'] ?? '') as String, (x) {
                  final m = results.where((e) => e['v'][0] == x).firstOrNull;
                  r['result_value'] = x;
                  r['result_type'] = m?['type'] ?? '';
                  final rg = m?['range'] as List?;
                  if (rg != null && rg[0] == rg[1]) {
                    r['result_point'] = (rg[0] as num).toStringAsFixed(2);
                  } else {
                    r.remove('result_point');
                  }
                  _changed();
                }, compact: true)),
              ],
            ]),
            if (hasPoint)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  TextFormField(
                    key: ValueKey('pt-$lv-${r['result_value']}'),
                    initialValue: (r['result_point'] ?? '') as String,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    onChanged: (x) {
                      final max = isC ? 4 : 5;
                      if ((double.tryParse(x) ?? 0) > max) return;
                      r['result_point'] = x;
                      setState(() {});
                      widget.onChanged();
                    },
                    decoration: InputDecoration(labelText: isC ? 'CGPA' : 'GPA', hintText: isC ? '3.85' : '4.85', filled: true, fillColor: err != null ? const Color(0xFFFEF2F2) : Colors.white, border: _ob(), enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: err != null ? Hm.red : Hm.line, width: err != null ? 2 : 1.4))),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(6, 4, 6, 0),
                    child: Text(err ?? '${_l('সর্বোচ্চ', 'Maximum')} ${isC ? '4.00' : '5.00'}', style: TextStyle(fontSize: err != null ? 13.5 : 12, fontWeight: err != null ? FontWeight.w700 : FontWeight.w400, color: err != null ? Hm.red : Hm.stone500)),
                  ),
                ]),
              ),
            if (i == 0)
              InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () {
                  r['is_current'] = !isCurrent;
                  if (r['is_current'] == true) {
                    r.remove('result_value');
                    r.remove('result_type');
                    r.remove('result_point');
                  }
                  _changed();
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                  decoration: BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.circular(12)),
                  child: Row(children: [Checkbox(value: isCurrent, activeColor: Hm.primary600, onChanged: (x) {
                    r['is_current'] = x ?? false;
                    _changed();
                  }), Text(_l('বর্তমানে পড়ছি', 'Currently studying'), style: const TextStyle(fontWeight: FontWeight.w600))]),
                ),
              ),
          ]),
        ),
      ]),
    );
  }

  /// Dropdown that ends with "Other" -> reveals a free-text box.
  List<Widget> _free(Map<String, dynamic> r, String key, String label, List<Opt> opts) {
    final cur = (r[key] ?? '') as String;
    final isOther = cur == 'Other' || (cur.isNotEmpty && !opts.any((o) => o.v == cur));
    final all = [...opts, Opt('Other', 'অন্যান্য', 'Other')];
    return [
      _sel(label, all, isOther ? 'Other' : cur, (x) {
        r[key] = x;
        if (x != 'Other') r.remove('${key}_text');
        _changed();
      }, compact: true),
      if (isOther)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: TextFormField(
            initialValue: (r['${key}_text'] ?? '') as String,
            onChanged: (x) => r['${key}_text'] = x,
            decoration: InputDecoration(labelText: _l('নিজে লিখুন', 'Type your own'), filled: true, fillColor: Colors.white, border: _ob(), enabledBorder: _ob()),
          ),
        ),
    ];
  }
}
