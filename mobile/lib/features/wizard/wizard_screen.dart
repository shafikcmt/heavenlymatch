import 'dart:convert';
import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/wizard_schema.dart';
import '../../widgets/common.dart';

String _l(String bn, String en) => isBn ? bn : en;
String _optLabel(Opt o) => isBn ? o.bn : o.en;

/// Biodata builder — same steps and fields as the website's wizard
/// (dropdowns open a searchable bottom sheet; address cascades by division →
/// district → upazila; education records; toggles).
class WizardScreen extends StatefulWidget {
  final int initialStep;
  const WizardScreen({super.key, this.initialStep = 0});
  @override
  State<WizardScreen> createState() => _WizardScreenState();
}

class _WizardScreenState extends State<WizardScreen> {
  int step = 0;
  final Map<String, dynamic> v = {'gender': 'male', 'mode': 'general', 'permanent_same_as_present': true, 'present_country': 'Bangladesh', 'permanent_country': 'Bangladesh'};
  List<dynamic> divisions = [], districts = [], upazilas = [];
  final _sc = ScrollController();
  final Map<String, TextEditingController> _tc = {};

  bool get islamic => v['mode'] == 'islamic';
  List<StepDef> get steps => kSteps.where((s) => !s.islamicOnly || islamic).toList();

  @override
  void initState() {
    super.initState();
    step = widget.initialStep;
    () async {
      divisions = jsonDecode(await rootBundle.loadString('assets/data/divisions.json'));
      districts = jsonDecode(await rootBundle.loadString('assets/data/districts.json'));
      upazilas = jsonDecode(await rootBundle.loadString('assets/data/upazilas.json'));
      if (mounted) setState(() {});
    }();
  }

  @override
  void dispose() {
    _sc.dispose();
    for (final c in _tc.values) {
      c.dispose();
    }
    super.dispose();
  }

  TextEditingController _ctl(String k) => _tc.putIfAbsent(k, () => TextEditingController(text: v[k]?.toString() ?? ''));

  void _go(int i) {
    setState(() => step = i);
    if (_sc.hasClients) _sc.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
  }

  double get _pct {
    final filled = v.keys.where((k) => v[k] != null && v[k].toString().isNotEmpty && v[k] != false).length;
    return ((step + 1) / steps.length * .6 + (filled / 60).clamp(0, 1) * .4).clamp(0, 1);
  }

  @override
  Widget build(BuildContext context) {
    final list = steps;
    if (step >= list.length) step = list.length - 1;
    final s = list[step];
    final last = step == list.length - 1;
    return Scaffold(
      backgroundColor: Hm.bg,
      body: Column(children: [
        const _TopBar(),
        Container(
          color: Hm.bg,
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 10),
          child: Column(children: [
            Row(children: [
              Text('${t('step')} ${num2(step + 1)} / ${num2(list.length)}', style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 15)),
              const Spacer(),
              Text('${num2((_pct * 100).round())}%', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
            ]),
            const SizedBox(height: 8),
            Row(children: [
              for (var i = 0; i < list.length; i++)
                Expanded(
                  child: GestureDetector(
                    onTap: () => _go(i),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      height: 7,
                      margin: EdgeInsets.only(right: i == list.length - 1 ? 0 : 5),
                      decoration: BoxDecoration(color: i <= step ? Hm.primary700 : const Color(0xFFE7E5E4), borderRadius: BorderRadius.circular(5)),
                    ),
                  ),
                ),
            ]),
            const SizedBox(height: 14),
            Row(children: [
              Container(width: 52, height: 52, decoration: BoxDecoration(color: Hm.primary600, borderRadius: BorderRadius.circular(16)), child: Icon(_stepIcon(s.id), color: Colors.white, size: 26)),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_l(s.bn, s.en), style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800)),
                  Text(_l(s.hbn, s.hen), maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Hm.stone500, height: 1.3)),
                ]),
              ),
              GestureDetector(
                onTap: () => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('demo_note')))),
                child: Container(width: 46, height: 46, decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: Hm.line, width: 1.4)), child: const Icon(Icons.save_outlined, color: Hm.ink)),
              ),
            ]),
          ]),
        ),
        const Divider(height: 1, color: Hm.line),
        Expanded(
          child: ListView(
            controller: _sc,
            padding: const EdgeInsets.fromLTRB(12, 14, 12, 24),
            children: [
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 280),
                layoutBuilder: (cur, prev) => Stack(alignment: Alignment.topCenter, children: [...prev, ?cur]),
                transitionBuilder: (w, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: const Offset(.04, 0), end: Offset.zero).animate(a), child: w)),
                child: KeyedSubtree(key: ValueKey('${s.id}-${v['gender']}-${v['marital_status']}'), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: _fields(s))),
              ),
            ],
          ),
        ),
        Container(
          padding: EdgeInsets.fromLTRB(12, 10, 12, 10 + MediaQuery.of(context).padding.bottom),
          decoration: BoxDecoration(color: Colors.white, border: const Border(top: BorderSide(color: Hm.line)), boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .05), blurRadius: 12, offset: const Offset(0, -3))]),
          child: Row(children: [
            if (step > 0) ...[
              SizedBox(
                width: 110,
                child: OutlinedButton(
                  onPressed: () => _go(step - 1),
                  style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(52), side: const BorderSide(color: Hm.line, width: 1.5), foregroundColor: Hm.ink, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
                  child: Text(t('back'), style: const TextStyle(fontWeight: FontWeight.w700)),
                ),
              ),
              const SizedBox(width: 10),
            ],
            Expanded(
              child: SolidButton(last ? _l('সম্পন্ন করুন ও জমা দিন', 'Complete & submit') : _l('সংরক্ষণ করুন ও পরবর্তী', 'Save & next'), color: Hm.primary700, height: 52, onTap: () {
                if (last) {
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('demo_note'))));
                  context.pop();
                } else {
                  _go(step + 1);
                }
              }),
            ),
          ]),
        ),
      ]),
    );
  }

  IconData _stepIcon(int id) => const {1: Icons.person_outline_rounded, 2: Icons.place_outlined, 3: Icons.nightlight_outlined, 4: Icons.school_outlined, 6: Icons.groups_outlined, 7: Icons.volunteer_activism_outlined, 8: Icons.search_rounded, 9: Icons.phone_outlined, 10: Icons.fact_check_outlined}[id] ?? Icons.edit_note_rounded;

  List<Widget> _fields(StepDef s) {
    final w = <Widget>[];
    if (s.id == 1) {
      w.add(Container(
        padding: const EdgeInsets.all(14),
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(14), border: Border.all(color: Hm.primary100)),
        child: Text(_l('আপনার প্রয়োজনীয় বায়োডাটা তথ্য দিন।', 'Fill in your biodata details.'), style: const TextStyle(color: Hm.primary700, fontSize: 14.5)),
      ));
      w.add(_choiceCard(_l('এই বায়োডাটা কার?', 'Whose biodata is this?'), _l('সঠিক না হলে বদলে নিন, প্রশ্নগুলো সেই অনুযায়ী আসবে।', 'Change if wrong; questions adapt.'), 'gender', [('male', '👨 ${_l('পাত্র (বর)', 'Groom')}'), ('female', '👩 ${_l('পাত্রী (কনে)', 'Bride')}')]));
      w.add(_choiceCard(_l('প্রোফাইলের ধরন', 'Profile type'), _l('ইসলামিক বা জেনারেল — যেকোনো সময় বদলাতে পারবেন।', 'Islamic or General — change any time.'), 'mode', [('general', '🌐 ${_l('জেনারেল', 'General')}'), ('islamic', '☪️ ${_l('ইসলামিক', 'Islamic')}')]));
    }
    var visibleAlive = true;
    for (final f in s.fields) {
      if (f.only.isNotEmpty && f.only != v['gender']) continue;
      if (f.key == 'permanent' && v['permanent_same_as_present'] == true) continue;
      if (f.key == 'health_issue_details' && (v['health_status'] == null || v['health_status'] == 'healthy')) continue;
      if (visibleAlive == false) continue;
      if (s.id == 7 && f.key == 'marriage_thoughts') w.add(_section(_l('বিবাহ ভাবনা', 'Marriage thoughts')));
      if (s.id == 6 && f.key == 'father_name') w.add(_section(_l('পিতার তথ্য', 'Father')));
      if (s.id == 6 && f.key == 'mother_name') w.add(_section(_l('মাতার তথ্য', 'Mother')));
      if (s.id == 6 && f.key == 'brothers') w.add(_section(_l('ভাই-বোন', 'Siblings')));
      if (s.id == 6 && f.key == 'family_financial_status') w.add(_section(_l('পারিবারিক পটভূমি', 'Family background')));
      if (s.id == 8 && f.key == 'partner_age_min') w.add(_section(_l('বয়স ও আয়', 'Age & income')));
      if (s.id == 8 && f.key == 'partner_marital_status') w.add(_section(_l('জীবনসঙ্গীর প্রোফাইল', 'Partner profile')));
      if (s.id == 7 && f.key == 'wife_in_veil') w.add(_section(_l('বিয়ের পর প্রত্যাশা', 'After marriage')));
      if (s.id == 7 && f.key == 'wants_to_work') w.add(_section(_l('বিয়ের পর পরিকল্পনা', 'After-marriage plans')));
      w.add(_field(f));
    }
    if (s.id == 7 && (v['marital_status'] == 'divorced' || v['marital_status'] == 'widowed')) {
      w.add(_section(v['marital_status'] == 'divorced' ? _l('বিবাহবিচ্ছেদ সংক্রান্ত', 'Divorce details') : _l('বিধবা/বিপত্নীক সংক্রান্ত', 'Widowed details')));
      for (final k in [('previous_marriage_date', 'পূর্ববর্তী বিয়ের তারিখ', 'Previous marriage date'), (v['marital_status'] == 'divorced' ? 'divorce_reason' : 'spouse_death_reason', 'কারণ', 'Reason')]) {
        w.add(_text(k.$1, _l(k.$2, k.$3), area: k.$1.endsWith('reason')));
      }
    }
    if (s.id == 10) w.addAll(_photoStep());
    return w;
  }

  Widget _section(String s) => Padding(
        padding: const EdgeInsets.fromLTRB(2, 14, 2, 8),
        child: Row(children: [
          Text(s, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: Hm.primary700)),
          const SizedBox(width: 10),
          const Expanded(child: Divider(color: Hm.primary100)),
        ]),
      );

  Widget _card(Widget c) => Container(margin: const EdgeInsets.only(bottom: 12), padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: Hm.line)), child: c);

  Widget _choiceCard(String title, String sub, String key, List<(String, String)> opts) => _card(Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15.5)),
        const SizedBox(height: 2),
        Text(sub, style: const TextStyle(color: Hm.stone500, fontSize: 13)),
        const SizedBox(height: 12),
        Row(children: [
          for (var i = 0; i < opts.length; i++)
            Expanded(
              child: GestureDetector(
                onTap: () {
                  tap();
                  setState(() => v[key] = opts[i].$1);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  margin: EdgeInsets.only(right: i == 0 ? 10 : 0),
                  padding: const EdgeInsets.symmetric(vertical: 15),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: v[key] == opts[i].$1 ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: v[key] == opts[i].$1 ? Hm.primary700 : Hm.line, width: 2)),
                  child: Text(opts[i].$2, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                ),
              ),
            ),
        ]),
      ]));

  Widget _field(Fld f) {
    final label = _l(f.bn, f.en);
    switch (f.type) {
      case 'sel':
        return _select(f.key, label, kOpts[f.opt]!);
      case 'txt':
        return _text(f.key, label, number: f.key.contains('income') || f.key.contains('age'));
      case 'area':
        return _text(f.key, label, area: true);
      case 'toggle':
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
          child: Material(
            type: MaterialType.transparency,
            child: SwitchListTile(
            title: Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
            value: v[f.key] == true,
            activeThumbColor: Hm.primary600,
            onChanged: (x) {
              tap();
              setState(() => v[f.key] = x);
            },
          )),
        );
      case 'alive':
        return _card(Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 10),
          Row(children: [
            for (final o in [(true, _l('জীবিত', 'Alive')), (false, _l('প্রয়াত', 'Deceased'))])
              Expanded(
                child: GestureDetector(
                  onTap: () => setState(() => v[f.key] = o.$1),
                  child: Container(
                    margin: EdgeInsets.only(right: o.$1 ? 10 : 0),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: v[f.key] == o.$1 ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: v[f.key] == o.$1 ? Hm.primary700 : Hm.line, width: 2)),
                    child: Text(o.$2, style: const TextStyle(fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
          ]),
        ]));
      case 'dob':
        return Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Row(children: [
            Expanded(child: _select('dob_d', _l('তারিখ', 'Day'), kOpts['day']!, margin: false)),
            const SizedBox(width: 8),
            Expanded(flex: 2, child: _select('dob_m', _l('মাস', 'Month'), kOpts['month']!, margin: false)),
            const SizedBox(width: 8),
            Expanded(child: _select('dob_y', _l('সাল', 'Year'), kOpts['year']!, margin: false)),
          ]),
        );
      case 'addr':
        return _address(f.key, label);
      case 'edu':
        return _education(label);
      default:
        return const SizedBox();
    }
  }

  Widget _text(String k, String label, {bool area = false, bool number = false}) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextField(
          controller: _ctl(k),
          minLines: area ? 3 : 1,
          maxLines: area ? 5 : 1,
          keyboardType: number ? TextInputType.number : null,
          onChanged: (x) => v[k] = x,
          decoration: InputDecoration(labelText: label, alignLabelWithHint: area, filled: true, fillColor: Colors.white, border: _ob(), enabledBorder: _ob()),
        ),
      );

  OutlineInputBorder _ob([Color c = Hm.line]) => OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: c, width: 1.4));

  Widget _select(String k, String label, List<Opt> opts, {bool margin = true, void Function(String)? onPick}) {
    final cur = opts.where((o) => o.v == v[k]?.toString()).firstOrNull;
    return Padding(
      padding: EdgeInsets.only(bottom: margin ? 12 : 0),
      child: GestureDetector(
        onTap: () async {
          tap();
          final r = await showPicker(context, label, opts, v[k]?.toString());
          if (r != null) {
            setState(() => v[k] = r);
            onPick?.call(r);
          }
        },
        child: Container(
          constraints: const BoxConstraints(minHeight: 60),
          padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: cur != null ? Hm.primary200 : Hm.line, width: 1.4)),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: cur != null ? 12 : 15, color: cur != null ? Hm.stone500 : Hm.slate500)),
                if (cur != null) Text(_optLabel(cur), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
              ]),
            ),
            const Icon(Icons.keyboard_arrow_down_rounded, color: Hm.stone500),
          ]),
        ),
      ),
    );
  }

  // ── address ───────────────────────────────────────────────
  Widget _address(String which, String title) {
    final bd = (v['${which}_country'] ?? 'Bangladesh') == 'Bangladesh';
    List<Opt> o(List<dynamic> src, {String? div, String? dist}) => [
          for (final e in src)
            if ((div == null || e['division_id'] == div) && (dist == null || e['district_id'] == dist)) Opt(e['id'].toString(), e['bn_name'], e['name']),
        ];
    final divId = v['${which}_division']?.toString();
    final distId = v['${which}_district']?.toString();
    return _card(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(which == 'present' ? _l('বর্তমান ঠিকানা', 'Present address') : _l('স্থায়ী ঠিকানা', 'Permanent address'), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: Hm.primary700)),
      const SizedBox(height: 12),
      _select('${which}_country', _l('দেশ', 'Country'), kOpts['country']!),
      if (bd) ...[
        _select('${which}_division', _l('বিভাগ', 'Division'), o(divisions), onPick: (_) => setState(() {
              v.remove('${which}_district');
              v.remove('${which}_upazila');
            })),
        _select('${which}_district', _l('জেলা', 'District'), o(districts, div: divId), onPick: (_) => setState(() => v.remove('${which}_upazila'))),
        _select('${which}_upazila', _l('উপজেলা / থানা', 'Upazila / Thana'), o(upazilas, dist: distId)),
      ] else ...[
        _text('${which}_state', _l('রাজ্য / প্রদেশ', 'State / province')),
        _text('${which}_city', _l('শহর', 'City')),
      ],
      _text('${which}_area', _l('এলাকা / বিস্তারিত ঠিকানা', 'Area / street address'), area: true),
    ]));
  }

  // ── education ─────────────────────────────────────────────
  Widget _education(String title) {
    final recs = (v['edu'] as List<Map<String, String>>?) ?? (v['edu'] = <Map<String, String>>[{}]);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _section(title),
      for (var i = 0; i < recs.length; i++)
        _card(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Text('${_l('শিক্ষাগত রেকর্ড', 'Education record')} ${num2(i + 1)}', style: const TextStyle(fontWeight: FontWeight.w800, color: Hm.primary700)),
            const Spacer(),
            if (recs.length > 1) IconButton(onPressed: () => setState(() => recs.removeAt(i)), icon: const Icon(Icons.delete_outline_rounded, color: Hm.red)),
          ]),
          const SizedBox(height: 8),
          _recSel(recs[i], 'level', _l('শিক্ষাগত স্তর', 'Level'), kOpts['edu_level']!),
          _recText(recs[i], 'institute', _l('প্রতিষ্ঠান / বিশ্ববিদ্যালয়', 'Institution')),
          _recText(recs[i], 'subject', _l('বিষয় / গ্রুপ', 'Subject / group')),
          Row(children: [
            Expanded(child: _recSel(recs[i], 'year', _l('পাশের সাল', 'Passing year'), [for (var y = 2030; y >= 1980; y--) Opt('$y', '$y', '$y')])),
            const SizedBox(width: 10),
            Expanded(child: _recText(recs[i], 'result', _l('ফলাফল (GPA)', 'Result (GPA)'))),
          ]),
        ])),
      GestureDetector(
        onTap: () => setState(() => recs.add({})),
        child: Container(
          height: 50,
          margin: const EdgeInsets.only(bottom: 12),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: Hm.primary600, width: 1.6)),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [const Icon(Icons.add_rounded, color: Hm.primary600), const SizedBox(width: 6), Text(_l('আরও শিক্ষাগত রেকর্ড যোগ করুন', 'Add another record'), style: const TextStyle(color: Hm.primary600, fontWeight: FontWeight.w700))]),
        ),
      ),
    ]);
  }

  Widget _recSel(Map<String, String> r, String k, String label, List<Opt> opts) {
    final cur = opts.where((o) => o.v == r[k]).firstOrNull;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: GestureDetector(
        onTap: () async {
          final x = await showPicker(context, label, opts, r[k]);
          if (x != null) setState(() => r[k] = x);
        },
        child: Container(
          constraints: const BoxConstraints(minHeight: 60),
          padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line, width: 1.4)),
          child: Row(children: [
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(label, style: TextStyle(fontSize: cur != null ? 12 : 15, color: Hm.stone500)), if (cur != null) Text(_optLabel(cur), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600))])),
            const Icon(Icons.keyboard_arrow_down_rounded, color: Hm.stone500),
          ]),
        ),
      ),
    );
  }

  Widget _recText(Map<String, String> r, String k, String label) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextFormField(initialValue: r[k], onChanged: (x) => r[k] = x, decoration: InputDecoration(labelText: label, filled: true, fillColor: Colors.white, border: _ob(), enabledBorder: _ob())),
      );

  List<Widget> _photoStep() => [
        _card(Column(children: [
          const Icon(Icons.photo_camera_outlined, size: 46, color: Hm.slate400),
          const SizedBox(height: 8),
          Text(t('no_photo'), style: const TextStyle(color: Hm.stone500)),
          const SizedBox(height: 12),
          SolidButton(t('upload_photo'), icon: Icons.photo_camera_outlined, height: 46, radius: 23, onTap: () => context.push('/photos')),
        ])),
      ];
}

/// Searchable single-choice bottom sheet.
Future<String?> showPicker(BuildContext context, String title, List<Opt> opts, String? cur) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _Picker(title, opts, cur),
  );
}

class _Picker extends StatefulWidget {
  final String title;
  final List<Opt> opts;
  final String? cur;
  const _Picker(this.title, this.opts, this.cur);
  @override
  State<_Picker> createState() => _PickerState();
}

class _PickerState extends State<_Picker> {
  String q = '';
  @override
  Widget build(BuildContext context) {
    final list = widget.opts.where((o) => q.isEmpty || o.bn.toLowerCase().contains(q.toLowerCase()) || o.en.toLowerCase().contains(q.toLowerCase())).toList();
    return DraggableScrollableSheet(
      initialChildSize: widget.opts.length > 8 ? .85 : .55,
      minChildSize: .4,
      maxChildSize: .92,
      expand: false,
      builder: (_, sc) => Material(
        color: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        clipBehavior: Clip.antiAlias,
        child: Column(children: [
          const SizedBox(height: 10),
          Container(width: 42, height: 4, decoration: BoxDecoration(color: Hm.slate200, borderRadius: BorderRadius.circular(4))),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 8, 6),
            child: Row(children: [Expanded(child: Text(widget.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))), IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded))]),
          ),
          if (widget.opts.length > 7)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: TextField(onChanged: (x) => setState(() => q = x), decoration: InputDecoration(hintText: _l('খুঁজুন', 'Search'), prefixIcon: const Icon(Icons.search_rounded), filled: true, fillColor: Hm.bg, contentPadding: const EdgeInsets.symmetric(vertical: 12), border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none))),
            ),
          Expanded(
            child: ListView.builder(
              controller: sc,
              itemCount: list.length,
              itemBuilder: (_, i) {
                final o = list[i];
                final on = o.v == widget.cur;
                return ListTile(
                  title: Text(_optLabel(o), style: TextStyle(fontWeight: on ? FontWeight.w800 : FontWeight.w500, color: on ? Hm.primary700 : Hm.ink)),
                  trailing: on ? const Icon(Icons.check_circle_rounded, color: Hm.primary700) : null,
                  onTap: () {
                    tap();
                    Navigator.pop(context, o.v);
                  },
                );
              },
            ),
          ),
        ]),
      ),
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar();
  @override
  Widget build(BuildContext context) => Container(
        color: Colors.white,
        padding: EdgeInsets.fromLTRB(8, MediaQuery.of(context).padding.top + 4, 14, 6),
        child: Row(children: [
          IconButton(onPressed: () => context.pop(), icon: const Icon(Icons.close_rounded)),
          const Logo(height: 34),
          const Spacer(),
          Text(t('wizard_title'), style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.stone500)),
        ]),
      );
}
