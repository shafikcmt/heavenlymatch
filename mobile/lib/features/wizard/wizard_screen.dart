import 'dart:convert';
import 'package:flutter/services.dart' show rootBundle;
import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/wizard_schema.dart';
import '../../data/wizard_sync.dart';
import '../../widgets/common.dart';
import 'picker.dart';
import 'education_section.dart';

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
  late WizardSync sync;
  bool loading = true, saving = false;
  String? loadErr;
  int serverPct = 0;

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
      sync = WizardSync(divisions, districts, upazilas);
      await _loadServer();
    }();
  }

  Future<void> _loadServer() async {
    if (mounted) {
      setState(() {
        loading = true;
        loadErr = null;
      });
    }
    try {
      final r = await Api.get('/v1/biodata/wizard/1');
      final u = Map<String, dynamic>.from(r['user'] ?? {});
      v['gender'] = u['gender'] ?? 'male';
      v['mode'] = u['mode'] ?? 'general';
      final b = Map<String, dynamic>.from(r['biodata'] ?? {});
      serverPct = (b['completeness_score'] ?? 0) as int;
      sync.load(b, v);
      for (final c in _tc.values) {
        c.dispose();
      }
      _tc.clear();
    } on ApiException catch (e) {
      loadErr = e.status == 0 ? _l('ইন্টারনেট সংযোগ নেই', 'No internet connection') : e.message;
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  void _snack(String m) {
    if (m.isNotEmpty && mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));
  }

  /// Saves the current step on the server. `draft` = lenient save (nothing required).
  /// Returns true when the server accepted it.
  /// Field errors from the last failed save, keyed by the app's local field key.
  final Map<String, String> errs = {};
  static const _errKey = {
    'current_division': 'present_division', 'current_district': 'present_district', 'current_upazila': 'present_upazila', 'current_area': 'present_area',
    'residing_country': 'present_country', 'residing_city': 'present_city',
    'division': 'permanent_division', 'district': 'permanent_district', 'upazila': 'permanent_upazila', 'village_area': 'permanent_area',
  };

  void _clearErr(String k) {
    if (errs.containsKey(k)) setState(() => errs.remove(k));
  }

  Future<bool> _save({bool draft = false}) async {
    if (saving) return false;
    final s = steps[step];
    setState(() {
      saving = true;
      errs.clear();
    });
    try {
      // The website shows step 7 (marriage) and 8 (partner) on one page and validates them together;
      // the app has them as two pages, so step 7 is saved leniently and step 8 enforces its own fields.
      final body = sync.payload(s, v, _ok)..['save_draft'] = draft || s.id == 7;
      final r = await Api.post('/v1/biodata/wizard/${s.id}', body);
      serverPct = (r['completeness'] ?? serverPct) as int;
      if (draft) _snack(_l('খসড়া সংরক্ষিত হয়েছে', 'Draft saved'));
      return true;
    } on ApiException catch (e) {
      final fe = e.data is Map ? (e.data as Map)['errors'] : null;
      if (fe is Map && fe.isNotEmpty) {
        setState(() {
          errs.clear();
          fe.forEach((k, m) {
            final key = _errKey['$k'] ?? '$k'.split('.').first;
            errs[key] = (m is List && m.isNotEmpty) ? '${m.first}' : '$m';
          });
        });
        if (_sc.hasClients) _sc.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
      }
      final goTo = e.data is Map ? (e.data as Map)['go_to_step'] : null;
      _snack(e.status == 0 ? _l('ইন্টারনেট সংযোগ নেই', 'No internet connection') : e.message);
      if (goTo is int) {
        final i = steps.indexWhere((x) => x.id == goTo);
        if (i >= 0) _go(i);
      }
      return false;
    } finally {
      if (mounted) setState(() => saving = false);
    }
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
    if (serverPct > 0) return (serverPct / 100).clamp(0, 1).toDouble();
    final filled = v.keys.where((k) => v[k] != null && v[k].toString().isNotEmpty && v[k] != false).length;
    return ((step + 1) / steps.length * .6 + (filled / 60).clamp(0, 1) * .4).clamp(0, 1);
  }

  @override
  Widget build(BuildContext context) {
    if (loading) return const Scaffold(backgroundColor: Hm.bg, body: Column(children: [_TopBar(), Expanded(child: Center(child: CircularProgressIndicator()))]));
    if (loadErr != null) {
      return Scaffold(
        backgroundColor: Hm.bg,
        body: Column(children: [
          const _TopBar(),
          Expanded(child: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(loadErr!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _loadServer, child: Text(_l('আবার চেষ্টা করুন', 'Retry')))]))),
        ]),
      );
    }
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
                onTap: () => _save(draft: true),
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
              child: SolidButton(saving ? '…' : (last ? _l('সম্পন্ন করুন ও জমা দিন', 'Complete & submit') : _l('সংরক্ষণ করুন ও পরবর্তী', 'Save & next')), color: Hm.primary700, height: 52, onTap: () async {
                if (saving) return;
                if (!await _save()) return;
                if (!context.mounted) return;
                if (last) {
                  _snack(_l('বায়োডাটা জমা হয়েছে। অনুমোদনের অপেক্ষায়।', 'Biodata submitted. Awaiting approval.'));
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
    for (final f in s.fields) {
      if (!_ok(f.only)) continue;
      if (f.key == 'permanent' && v['permanent_same_as_present'] == true) continue;
      if (f.key == 'education_medium') continue;
      w.add(_field(f));
    }
    return w;
  }

  bool _ok(String only) {
    if (only.isEmpty) return true;
    final mar = v['marital_status'] as String?;
    for (final c in only.split(' ')) {
      final ok = switch (c) {
        'male' || 'female' => v['gender'] == c,
        'islamic' => islamic,
        'islam' => v['religion'] == null || v['religion'] == 'Islam',
        'never_married' || 'married' || 'divorced' || 'widowed' => mar == c,
        'prev' => mar != null && mar != 'never_married',
        'kids' => v['has_children'] == true,
        'health' => v['health_status'] == 'minor_condition' || v['health_status'] == 'disability',
        'gift' => (v['expect_gift_from_bride'] ?? '').toString().trim().isNotEmpty,
        _ => true,
      };
      if (!ok) return false;
    }
    return true;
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

  Future<void> _pickChoice(String key, String val) async {
    if (v[key] == val) return;
    final old = v[key];
    setState(() => v[key] = val);
    try {
      await Api.post('/v1/biodata/$key', {key: val});
    } on ApiException catch (e) {
      if (mounted) setState(() => v[key] = old);
      _snack(e.message);
    }
  }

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
                  _pickChoice(key, opts[i].$1);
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
        return _text(f.key, label);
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
      case 'sec':
        return _section(label);
      case 'num':
        return _text(f.key, label, number: true);
      case 'phone':
        return _text(f.key, label, phone: true);
      case 'date':
        return _date(f.key, label);
      case 'radio':
        return _card(Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          for (final o in kOpts[f.opt]!)
            GestureDetector(
              onTap: () {
                tap();
                setState(() => v[f.key] = o.v);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                decoration: BoxDecoration(color: v[f.key] == o.v ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: v[f.key] == o.v ? Hm.primary700 : Hm.line, width: 1.6)),
                child: Row(children: [
                  Icon(v[f.key] == o.v ? Icons.radio_button_checked : Icons.radio_button_off, color: v[f.key] == o.v ? Hm.primary700 : Hm.stone500, size: 22),
                  const SizedBox(width: 10),
                  Expanded(child: Text(_optLabel(o), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15))),
                ]),
              ),
            ),
        ]));
      case 'check':
        return Container(
          margin: const EdgeInsets.only(bottom: 10),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: v[f.key] == true ? Hm.primary200 : Hm.line, width: 1.4)),
          child: Material(
            type: MaterialType.transparency,
            child: CheckboxListTile(
              value: v[f.key] == true,
              activeColor: Hm.primary600,
              controlAffinity: ListTileControlAffinity.leading,
              title: Text(label, style: const TextStyle(fontSize: 14.5, height: 1.4)),
              onChanged: (x) => setState(() => v[f.key] = x ?? false),
            ),
          ),
        );
      case 'courses':
        return _courses(label);
      case 'sib':
        return _siblings(f, label);
      case 'ploc':
        return _partnerLoc();
      case 'photo':
        return Column(children: _photoStep());
      case 'addr':
        return _address(f.key, label);
      case 'edu':
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [_section(label), EducationSection(v: v, onChanged: () {})]);
      default:
        return const SizedBox();
    }
  }

  Widget _text(String k, String label, {bool area = false, bool number = false, bool phone = false}) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextField(
          controller: _ctl(k),
          minLines: area ? 3 : 1,
          maxLines: area ? 5 : 1,
          keyboardType: phone ? TextInputType.phone : (number ? TextInputType.number : null),
          onChanged: (x) {
            v[k] = x;
            _clearErr(k);
          },
          decoration: InputDecoration(labelText: label, alignLabelWithHint: area, filled: true, fillColor: Colors.white, border: _ob(errs.containsKey(k) ? Colors.red : Hm.line), enabledBorder: _ob(errs.containsKey(k) ? Colors.red : Hm.line), errorText: errs[k], errorMaxLines: 3),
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
            setState(() {
              v[k] = r;
              errs.remove(k);
            });
            onPick?.call(r);
          }
        },
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(
          constraints: const BoxConstraints(minHeight: 60),
          padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: errs.containsKey(k) ? Colors.red : (cur != null ? Hm.primary200 : Hm.line), width: 1.4)),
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
          if (errs[k] != null) Padding(padding: const EdgeInsets.fromLTRB(14, 4, 8, 0), child: Text(errs[k]!, style: const TextStyle(color: Colors.red, fontSize: 12.5))),
        ]),
      ),
    );
  }

  Widget _date(String k, String label) {
    final cur = v[k] as String?;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: GestureDetector(
        onTap: () async {
          tap();
          final now = DateTime.now();
          final d = await showDatePicker(context: context, initialDate: DateTime.tryParse(cur ?? '') ?? now, firstDate: DateTime(1960), lastDate: now);
          if (d != null) setState(() { v[k] = '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}'; errs.remove(k); });
        },
        child: Container(
          constraints: const BoxConstraints(minHeight: 60),
          padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: errs.containsKey(k) ? Colors.red : (cur != null ? Hm.primary200 : Hm.line), width: 1.4)),
          child: Row(children: [
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: cur != null ? 12 : 15, color: cur != null ? Hm.stone500 : Hm.slate500)),
              if (cur != null) Text(cur, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
              if (errs.containsKey(k)) Padding(padding: const EdgeInsets.only(top: 2), child: Text('${errs[k]}', style: const TextStyle(fontSize: 12, color: Colors.red))),
            ])),
            const Icon(Icons.calendar_month_outlined, color: Hm.stone500),
          ]),
        ),
      ),
    );
  }

  // ── training courses (list of cards) ──
  Widget _courses(String label) {
    final list = (v['training_courses'] ??= <Map<String, dynamic>>[]) as List<Map<String, dynamic>>;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _section(label),
      Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(_l('ছোট কোর্স বা প্রশিক্ষণ যোগ করুন, যেমন কম্পিউটার, IELTS, গ্রাফিক্স।', 'Add short courses or trainings, e.g. computer, IELTS, graphics.'), style: const TextStyle(fontSize: 12.5, color: Hm.stone500))),
      for (var i = 0; i < list.length; i++)
        _card(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(child: Text('${_l('কোর্স', 'Course')} ${num2(i + 1)}', style: const TextStyle(fontWeight: FontWeight.w800))),
            GestureDetector(onTap: () => setState(() => list.removeAt(i)), child: Text(_l('মুছুন', 'Remove'), style: const TextStyle(color: Hm.red, fontWeight: FontWeight.w700))),
          ]),
          const SizedBox(height: 10),
          for (final f in [('name', _l('কোর্সের নাম', 'Course name')), ('institute', _l('প্রতিষ্ঠান', 'Institute')), ('duration', _l('মেয়াদ', 'Duration')), ('year', _l('সাল', 'Year')), ('result', _l('ফলাফল / স্কোর', 'Result / score'))])
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: TextFormField(
                key: ValueKey('tc$i${f.$1}'),
                initialValue: (list[i][f.$1] ?? '') as String,
                onChanged: (x) => list[i][f.$1] = x,
                decoration: InputDecoration(labelText: f.$2, filled: true, fillColor: Colors.white, border: _ob(), enabledBorder: _ob()),
              ),
            ),
        ])),
      OutlinedButton.icon(
        onPressed: () => setState(() => list.add({})),
        icon: const Icon(Icons.add_rounded),
        label: Text(_l('আরও কোর্স / প্রশিক্ষণ যোগ করুন', 'Add another course / training')),
        style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(50), foregroundColor: Hm.primary700, side: const BorderSide(color: Hm.primary200, width: 1.6), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
      ),
    ]);
  }

  // ── siblings: count dropdown + one detail card each ──
  Widget _siblings(Fld f, String label) {
    final dk = '${f.key}_details';
    final list = (v[dk] ??= <Map<String, dynamic>>[]) as List<Map<String, dynamic>>;
    final isBro = f.key == 'brothers';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _select(f.key, label, kOpts[f.opt]!, onPick: (x) {
        final n = int.tryParse(x) ?? 0;
        while (list.length < n) {
          list.add({});
        }
        while (list.length > n) {
          list.removeLast();
        }
      }),
      for (var i = 0; i < list.length; i++) _sibCard(list, i, isBro),
    ]);
  }

  Widget _sibCard(List<Map<String, dynamic>> list, int i, bool isBro) {
    final r = list[i];
    final k = isBro ? 'b' : 's';
    Widget sel(String key, String label, String opt) {
      final opts = kOpts[opt]!;
      final cur = opts.where((o) => o.v == r[key]).firstOrNull;
      return Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: GestureDetector(
          onTap: () async {
            final x = await showPicker(context, label, opts, r[key] as String?);
            if (x != null) setState(() => r[key] = x);
          },
          child: Container(
            constraints: const BoxConstraints(minHeight: 56),
            padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: cur != null ? Hm.primary200 : Hm.line, width: 1.4)),
            child: Row(children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                Text(label, style: TextStyle(fontSize: cur != null ? 12 : 15, color: cur != null ? Hm.stone500 : Hm.slate500)),
                if (cur != null) Text(_optLabel(cur), style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
              ])),
              const Icon(Icons.keyboard_arrow_down_rounded, color: Hm.stone500),
            ]),
          ),
        ),
      );
    }

    Widget txt(String key, String label) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: TextFormField(
            key: ValueKey('$k$i$key'),
            initialValue: (r[key] ?? '') as String,
            onChanged: (x) => r[key] = x,
            decoration: InputDecoration(labelText: label, filled: true, fillColor: Colors.white, border: _ob(), enabledBorder: _ob()),
          ),
        );
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Hm.bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('${isBro ? _l('ভাই', 'Brother') : _l('বোন', 'Sister')} ${num2(i + 1)}', style: const TextStyle(fontWeight: FontWeight.w800, color: Hm.primary700)),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: sel('position', _l('ক্রম', 'Position'), 'sibpos')),
          const SizedBox(width: 8),
          Expanded(child: sel('marital_status', _l('বৈবাহিক অবস্থা', 'Marital status'), 'sibmar')),
        ]),
        sel('education', _l('শিক্ষা', 'Education'), 'sibedu'),
        sel('profession', _l('পেশা', 'Profession'), 'occupation'),
        if (r['marital_status'] == 'married') ...[
          if (!isBro) txt('spouse_profession', _l('স্বামীর পেশা', "Husband's profession")),
          txt('children_count', _l('ছেলেমেয়ে কয়জন', 'Number of children')),
        ],
      ]),
    );
  }

  // ── partner preferred location (divisions → districts, multi-select) ──
  Widget _partnerLoc() {
    List<Opt> divOpts() => [for (final e in divisions) Opt(e['id'].toString(), e['bn_name'], e['name'])];
    final selDivs = ((v['partner_division'] ?? '') as String).split(',').where((x) => x.isNotEmpty).toSet();
    final selDists = ((v['partner_districts'] ?? <String>[]) as List).cast<String>().toSet();
    String nameOf(List<dynamic> src, String id) {
      final e = src.where((x) => x['id'].toString() == id).firstOrNull;
      return e == null ? id : (isBn ? e['bn_name'] : e['name']) as String;
    }

    Widget chips(Set<String> s, List<dynamic> src, void Function(String) rm) => Wrap(spacing: 8, runSpacing: 8, children: [
          for (final id in s)
            Chip(label: Text(nameOf(src, id)), onDeleted: () => setState(() => rm(id)), backgroundColor: Hm.primary50, side: const BorderSide(color: Hm.primary100), labelStyle: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w700)),
        ]);
    Widget btn(String text, VoidCallback on) => GestureDetector(
          onTap: on,
          child: Container(
            constraints: const BoxConstraints(minHeight: 56),
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.symmetric(horizontal: 14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.line, width: 1.4)),
            child: Row(children: [Expanded(child: Text(text, style: const TextStyle(fontSize: 15, color: Hm.slate500))), const Icon(Icons.add_circle_outline_rounded, color: Hm.primary600)]),
          ),
        );
    return _card(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      btn(_l('বিভাগ বাছাই করুন', 'Choose divisions'), () async {
        final r = await showMultiPicker(context, _l('পছন্দের বিভাগ', 'Preferred divisions'), divOpts(), selDivs);
        if (r != null) {
          setState(() {
            v['partner_division'] = r.join(',');
            final okIds = {for (final d in districts) if (r.contains(d['division_id'])) d['id'].toString()};
            v['partner_districts'] = selDists.where(okIds.contains).toList();
          });
        }
      }),
      if (selDivs.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: chips(selDivs, divisions, (id) {
            selDivs.remove(id);
            v['partner_division'] = selDivs.join(',');
          })),
      if (selDivs.isNotEmpty)
        btn(_l('জেলা বাছাই করুন', 'Choose districts'), () async {
          final opts = [for (final d in districts) if (selDivs.contains(d['division_id'])) Opt(d['id'].toString(), d['bn_name'], d['name'])];
          final r = await showMultiPicker(context, _l('পছন্দের জেলা', 'Preferred districts'), opts, selDists);
          if (r != null) setState(() => v['partner_districts'] = r.toList());
        }),
      if (selDists.isNotEmpty) chips(selDists, districts, (id) {
            selDists.remove(id);
            v['partner_districts'] = selDists.toList();
          }),
    ]));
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

  List<Widget> _photoStep() => [
        _card(FutureBuilder<Map<String, dynamic>>(
          key: ValueKey(_photoTick),
          future: Api.get('/v1/photos').then((r) => Map<String, dynamic>.from(r)),
          builder: (ctx, snap) {
            final list = snap.hasData ? [for (final x in (snap.data!['photos'] as List? ?? [])) Map<String, dynamic>.from(x)] : <Map<String, dynamic>>[];
            return Column(children: [
              if (snap.connectionState == ConnectionState.waiting)
                const Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator())
              else if (list.isEmpty) ...[
                const Icon(Icons.photo_camera_outlined, size: 46, color: Hm.slate400),
                const SizedBox(height: 8),
                Text(t('no_photo'), style: const TextStyle(color: Hm.stone500)),
              ] else
                SizedBox(
                  height: 92,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (_, i) => ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: AspectRatio(aspectRatio: 1, child: Image.network('${list[i]['url']}', fit: BoxFit.cover, errorBuilder: (_, _, _) => Container(color: Hm.slate100, child: const Icon(Icons.broken_image_outlined)))),
                    ),
                  ),
                ),
              const SizedBox(height: 12),
              SolidButton(list.isEmpty ? t('upload_photo') : (isBn ? 'ছবি পরিচালনা করুন' : 'Manage photos'), icon: Icons.photo_camera_outlined, height: 46, radius: 23, onTap: () async {
                await context.push('/photos');
                if (mounted) setState(() => _photoTick++);
              }),
            ]);
          },
        )),
      ];
  int _photoTick = 0;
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
