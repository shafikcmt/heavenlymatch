import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../core/api.dart';
import '../../data/live.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';
import '../../data/wizard_schema.dart' show Opt;
import '../wizard/picker.dart';
import 'dart:convert';
import 'package:go_router/go_router.dart';
import 'package:flutter/services.dart' show rootBundle;

/// Browse list. The category (General / Islamic / Premium / Matches / Shortlist)
/// is chosen from the blue tab bar in the shell, passed in as [mode].
class SearchScreen extends StatefulWidget {
  final String? mode;
  const SearchScreen({super.key, this.mode});
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  String _q = '';
  bool _idMode = false;
  SearchFilters f = SearchFilters();

  String get _mode => widget.mode ?? 'general';

  List<Member> _items = [];
  bool _loading = true;
  String? _err;
  Timer? _deb;
  int _gen = 0;
  int _page = 1, _last = 1;
  bool _more = false;
  final _sc = ScrollController();
  final _firstKey = GlobalKey();
  final _passed = ValueNotifier<int>(0);
  bool _showCount = false;
  Timer? _hideCount;
  double _lastOff = 0;

  @override
  void initState() {
    super.initState();
    _sc.addListener(() {
      if (!_sc.hasClients) return;
      if (_sc.position.pixels > _sc.position.maxScrollExtent - 400) _loadMore();
      // Floating "profiles scrolled past" counter: shows while scrolling down, fades when idle.
      final off = _sc.position.pixels;
      final h = ((_firstKey.currentContext?.size?.height ?? 238) + 12);
      final n = (off / h).floor();
      final down = off > _lastOff;
      _lastOff = off;
      if (n != _passed.value) _passed.value = n;
      if (down && n > 0) {
        if (!_showCount) setState(() => _showCount = true);
        _hideCount?.cancel();
        _hideCount = Timer(const Duration(milliseconds: 1100), () { if (mounted) setState(() => _showCount = false); });
      } else if (!down && _showCount) {
        setState(() => _showCount = false);
      }
    });
    _load();
  }

  @override
  void didUpdateWidget(covariant SearchScreen old) {
    super.didUpdateWidget(old);
    if (old.mode != widget.mode) _load();
  }

  @override
  void dispose() {
    _deb?.cancel();
    _hideCount?.cancel();
    _passed.dispose();
    _sc.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final gen = ++_gen;
    setState(() {
      _loading = true;
      _err = null;
    });
    try {
      final list = switch (_mode) { 'general' => 'general', 'islamic' => 'islamic', 'premium' => 'premium', _ => 'all' };
      final q = <String, dynamic>{if (_q.trim().isNotEmpty) 'keyword': _q.trim(), ...f.toQuery()};
      if (_mode == 'shortlist') {
        final r = await LiveActions.shortlist();
        if (mounted && gen == _gen) setState(() { _items = r; _page = 1; _last = 1; });
      } else {
        final (r, last) = await Live.browsePage(list, query: q);
        if (mounted && gen == _gen) setState(() { _items = r; _page = 1; _last = last; });
      }
    } on ApiException catch (e) {
      if (mounted && gen == _gen) setState(() => _err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted && gen == _gen) setState(() => _loading = false);
    }
  }

  List<Member> get _list => _items;

  Future<void> _loadMore() async {
    if (_more || _loading || _mode == 'shortlist' || _page >= _last) return;
    final gen = _gen;
    setState(() => _more = true);
    try {
      final list = switch (_mode) { 'general' => 'general', 'islamic' => 'islamic', 'premium' => 'premium', _ => 'all' };
      final (r, last) = await Live.browsePage(list, query: {if (_q.trim().isNotEmpty) 'keyword': _q.trim(), ...f.toQuery()}, page: _page + 1);
      if (mounted && gen == _gen) {
        final seen = _items.map((m) => m.id).toSet();
        setState(() { _items = [..._items, for (final m in r) if (!seen.contains(m.id)) m]; _page++; _last = last; });
      }
    } on ApiException {
      // keep what we have; the next scroll retries
    } finally {
      if (mounted) setState(() => _more = false);
    }
  }

  Future<void> _openCategory() async {
    tap();
    final list = switch (_mode) { 'general' => 'general', 'islamic' => 'islamic', 'premium' => 'premium', _ => 'all' };
    final r = await showModalBottomSheet<SearchFilters>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => CategorySheet(list: list),
    );
    if (r != null) {
      setState(() => f = r);
      _load();
    }
  }

  Future<void> _openFilter() async {
    tap();
    final r = await showModalBottomSheet<SearchFilters>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => FilterSheet(initial: f, mode: _mode, count: (x) async {
        final r = await Api.get('/v1/browse-count/${switch (_mode) { 'general' => 'general', 'islamic' => 'islamic', 'premium' => 'premium', _ => 'all' }}', query: {if (_q.trim().isNotEmpty) 'keyword': _q.trim(), ...x.toQuery()});
        return (r['count'] ?? 0) as int;
      }),
    );
    if (r != null) {
      setState(() => f = r);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = _list;
    return Stack(children: [
      Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
          child: _idMode
              ? TextField(
                  autofocus: true,
                  onChanged: (v) {
                    _q = v;
                    _deb?.cancel();
                    _deb = Timer(const Duration(milliseconds: 450), _load);
                  },
                  decoration: InputDecoration(
                    hintText: t('search_id'),
                    hintStyle: const TextStyle(color: Hm.stone500),
                    prefixIcon: const Icon(Icons.badge_outlined, color: Hm.stone500),
                    suffixIcon: IconButton(
                      icon: const Icon(Icons.close_rounded, color: Hm.stone500),
                      onPressed: () {
                        setState(() { _idMode = false; if (_q.isNotEmpty) { _q = ''; _load(); } });
                      },
                    ),
                    contentPadding: const EdgeInsets.symmetric(vertical: 16),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(32), borderSide: const BorderSide(color: Hm.primary600, width: 1.5)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(32), borderSide: const BorderSide(color: Hm.primary600, width: 1.5)),
                  ),
                )
              : Row(children: [
                  Expanded(
                    child: GestureDetector(
                      onTap: _openCategory,
                      child: Container(
                        height: 52,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(32), border: Border.all(color: const Color(0xFFD6D3D1))),
                        child: Row(children: [
                          const Icon(Icons.search_rounded, color: Hm.stone500),
                          const SizedBox(width: 12),
                          Expanded(child: Text(isBn ? 'ক্যাটাগরি অনুযায়ী খুঁজুন' : 'Search by category', style: const TextStyle(color: Hm.stone500, fontSize: 15.5))),
                          if (_q.isNotEmpty) Text(_q, style: const TextStyle(color: Hm.primary700, fontSize: 12, fontWeight: FontWeight.w700)),
                        ]),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Tooltip(
                    message: t('search_id'),
                    child: GestureDetector(
                      onTap: () { tap(); setState(() => _idMode = true); },
                      child: Container(
                        width: 52, height: 52,
                        decoration: BoxDecoration(color: Hm.primary50, shape: BoxShape.circle, border: Border.all(color: Hm.primary200)),
                        child: const Icon(Icons.badge_outlined, color: Hm.primary700, size: 22),
                      ),
                    ),
                  ),
                ]),
        ),
        if (_mode == 'matches')
          Container(
            margin: const EdgeInsets.fromLTRB(12, 2, 12, 6),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: Hm.primary50, border: Border.all(color: Hm.primary200), borderRadius: BorderRadius.circular(16)),
            child: Row(children: [
              Container(width: 40, height: 40, decoration: const BoxDecoration(color: Hm.tabBlue, shape: BoxShape.circle), child: const Icon(Icons.auto_awesome_rounded, color: Colors.white, size: 20)),
              const SizedBox(width: 12),
              Expanded(child: Text(isBn ? 'আপনার জন্য আজ ${num2(list.length)} টি নতুন ম্যাচ' : '${num2(list.length)} new matches for you today', style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.tabBlue, fontSize: 15))),
            ]),
          ).animate().fadeIn().slideY(begin: -.2, end: 0),
        Padding(
          padding: const EdgeInsets.fromLTRB(14, 6, 14, 6),
          child: Row(children: [
            Expanded(child: Text(_mode == 'matches' ? (isBn ? '${num2(list.length)} সদস্য আপনার পছন্দ অনুযায়ী' : '${num2(list.length)} members match your preference') : '${num2(list.length)} ${t('found_n')}', style: const TextStyle(color: Hm.stone500, fontSize: 14, fontWeight: FontWeight.w500))),
            if (_mode == 'matches')
              OutlinedButton.icon(
                onPressed: _openFilter,
                icon: const Icon(Icons.edit_outlined, size: 15),
                label: Text(isBn ? 'সম্পাদনা করুন' : 'Edit', style: const TextStyle(fontSize: 12.5)),
                style: OutlinedButton.styleFrom(foregroundColor: Hm.tabBlue, side: const BorderSide(color: Hm.tabBlue), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)), visualDensity: VisualDensity.compact),
              ),
          ]),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _err != null
                  ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.wifi_off_rounded, size: 56, color: Hm.slate400),
                      const SizedBox(height: 10),
                      Text(_err!, style: const TextStyle(color: Hm.stone500)),
                      const SizedBox(height: 10),
                      OutlinedButton(onPressed: _load, child: Text(isBn ? 'আবার চেষ্টা করুন' : 'Retry')),
                    ]))
                  : list.isEmpty
              ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                  const Icon(Icons.search_off_rounded, size: 64, color: Hm.slate400),
                  const SizedBox(height: 10),
                  Text(isBn ? 'কোনো প্রোফাইল পাওয়া যায়নি' : 'No profiles found', style: const TextStyle(color: Hm.stone500)),
                ]))
              : ListView.builder(
                  key: ValueKey(_mode),
                  controller: _sc,
                  padding: const EdgeInsets.only(bottom: 96),
                  itemCount: list.length + (_more ? 1 : 0),
                  itemBuilder: (_, i) => i >= list.length ? const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator())) : KeyedSubtree(key: i == 0 ? _firstKey : null, child: ProfileCard(list[i], index: i, showMode: _mode == 'premium', contacted: Live.raw[list[i].id]?['contacted'] == true)),
                ),
        ),
      ]),
      Positioned(
        right: 0,
        top: 96,
        child: IgnorePointer(
          child: AnimatedOpacity(
            opacity: _showCount ? 1 : 0,
            duration: const Duration(milliseconds: 220),
            child: ValueListenableBuilder<int>(
              valueListenable: _passed,
              builder: (_, n, _) => Container(
                constraints: const BoxConstraints(minWidth: 40),
                padding: const EdgeInsets.fromLTRB(12, 8, 10, 8),
                decoration: BoxDecoration(color: Colors.black.withValues(alpha: .62), borderRadius: const BorderRadius.horizontal(left: Radius.circular(20))),
                child: Text(num2(n), textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700, height: 1.1)),
              ),
            ),
          ),
        ),
      ),
      Positioned(
        right: 12,
        bottom: 14,
        child: GestureDetector(
          onTap: _openFilter,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 15),
            decoration: BoxDecoration(color: Hm.primary600, borderRadius: BorderRadius.circular(30), boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .35), blurRadius: 18, offset: const Offset(0, 8))]),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Stack(clipBehavior: Clip.none, children: [
                const Icon(Icons.tune_rounded, color: Colors.white, size: 22),
                if (f.active) Positioned(right: -3, top: -3, child: Container(width: 9, height: 9, decoration: BoxDecoration(color: Hm.amber400, shape: BoxShape.circle, border: Border.all(color: Hm.primary600, width: 1.5)))),
              ]),
              const SizedBox(width: 9),
              Text(t('filter'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 16)),
            ]),
          ),
        ).animate().fadeIn(delay: 300.ms).scale(begin: const Offset(.8, .8), curve: Curves.easeOutBack),
      ),
    ]);
  }
}

class SearchFilters {
  RangeValues age;
  RangeValues height; // inches
  bool withPhoto, hideContacted;
  Set<String> marital, division, district, complexion, education, occupation, familyType, financial, religion, sect, country;
  SearchFilters({
    this.age = const RangeValues(18, 60),
    this.height = const RangeValues(48, 84),
    this.withPhoto = false,
    this.hideContacted = false,
    Set<String>? marital, Set<String>? division, Set<String>? district, Set<String>? complexion, Set<String>? education, Set<String>? occupation,
    Set<String>? familyType, Set<String>? financial, Set<String>? religion, Set<String>? sect, Set<String>? country,
  })  : marital = marital ?? {}, division = division ?? {}, district = district ?? {}, complexion = complexion ?? {}, education = education ?? {}, occupation = occupation ?? {},
        familyType = familyType ?? {}, financial = financial ?? {}, religion = religion ?? {}, sect = sect ?? {}, country = country ?? {};

  bool get _ageSet => age.start > 18 || age.end < 60;
  bool get _hSet => height.start > 48 || height.end < 84;
  bool get active => _ageSet || _hSet || withPhoto || hideContacted || [marital, division, district, complexion, education, occupation, familyType, financial, religion, sect, country].any((x) => x.isNotEmpty);

  SearchFilters copy() => SearchFilters(
        age: age, height: height, withPhoto: withPhoto, hideContacted: hideContacted,
        marital: {...marital}, division: {...division}, district: {...district}, complexion: {...complexion}, education: {...education}, occupation: {...occupation},
        familyType: {...familyType}, financial: {...financial}, religion: {...religion}, sect: {...sect}, country: {...country},
      );

  Map<String, dynamic> toQuery() {
    String j(Set<String> x) => x.join(',');
    return {
      if (age.start > 18) 'age_min': age.start.round(),
      if (age.end < 60) 'age_max': age.end.round(),
      if (height.start > 48) 'height_cm_min': (height.start * 2.54).round(),
      if (height.end < 84) 'height_cm_max': (height.end * 2.54).round(),
      if (marital.isNotEmpty) 'marital_status': j(marital),
      if (division.isNotEmpty) 'division': j(division),
      if (district.isNotEmpty) 'district': j(district),
      if (complexion.isNotEmpty) 'complexion': j(complexion),
      if (education.isNotEmpty) 'education': j(education),
      if (occupation.isNotEmpty) 'occupation_category': j(occupation),
      if (familyType.isNotEmpty) 'family_type': j(familyType),
      if (financial.isNotEmpty) 'family_financial_status': j(financial),
      if (religion.isNotEmpty) 'religion': j(religion),
      if (sect.isNotEmpty) 'sect': j(sect),
      if (country.isNotEmpty) 'residing_country': j(country),
      if (withPhoto) 'with_photo': 1,
      if (hideContacted) 'hide_contacted': 1,
    };
  }
}

// Option lists mirror the website's ProfileFilterBar (values are what the server filters on).
const _optMarital = [Opt('never_married', 'অবিবাহিত', 'Never married'), Opt('divorced', 'ডিভোর্সড', 'Divorced'), Opt('widowed', 'বিধবা / বিপত্নীক', 'Widowed')];
const _optEdu = [Opt('hsc', 'এইচএসসি / এ-লেভেল', 'HSC / A-Level'), Opt('graduation', 'স্নাতক (ব্যাচেলর)', 'Graduation'), Opt('post_graduation', 'স্নাতকোত্তর (মাস্টার্স)', 'Post graduation'), Opt('phd', 'পিএইচডি / ডক্টরেট', 'PhD')];
const _optOcc = [
  Opt('business', 'ব্যবসা / উদ্যোক্তা', 'Business'), Opt('service_govt', 'সরকারি চাকরি', 'Government service'), Opt('service_private', 'বেসরকারি চাকরি', 'Private service'),
  Opt('medical', 'চিকিৎসা / স্বাস্থ্যসেবা', 'Medical'), Opt('engineering', 'প্রকৌশল', 'Engineering'), Opt('it', 'আইটি / প্রযুক্তি', 'IT'), Opt('abroad_job', 'বিদেশে কর্মরত', 'Working abroad'),
];
const _optComp = [Opt('very_fair', 'উজ্জ্বল ফর্সা', 'Very fair'), Opt('fair', 'ফর্সা', 'Fair'), Opt('wheatish', 'উজ্জ্বল শ্যামলা', 'Wheatish'), Opt('medium', 'শ্যামলা', 'Medium'), Opt('dark', 'কালো', 'Dark')];
const _optFam = [Opt('joint', 'যৌথ পরিবার', 'Joint family'), Opt('nuclear', 'একক পরিবার', 'Nuclear family'), Opt('flexible', 'নমনীয়', 'Flexible')];
const _optFin = [Opt('upper', 'উচ্চবিত্ত', 'Upper'), Opt('upper_middle', 'উচ্চ-মধ্যবিত্ত', 'Upper-middle'), Opt('middle', 'মধ্যবিত্ত', 'Middle'), Opt('lower_middle', 'নিম্ন-মধ্যবিত্ত', 'Lower-middle'), Opt('lower', 'নিম্নবিত্ত', 'Lower')];
const _optRel = [Opt('Islam', 'ইসলাম', 'Islam'), Opt('Hindu', 'হিন্দু', 'Hindu'), Opt('Other', 'অন্যান্য', 'Other')];
const _optSect = [Opt('sunni', 'সুন্নি', 'Sunni'), Opt('hanafi', 'হানাফি', 'Hanafi'), Opt('shafi', 'শাফেয়ি', "Shafi'i"), Opt('maliki', 'মালিকি', 'Maliki'), Opt('hanbali', 'হাম্বলি', 'Hanbali'), Opt('ahle_hadis', 'আহলে হাদীস', 'Ahle Hadis')];
const _optCountry = [Opt('Bangladesh', 'বাংলাদেশ', 'Bangladesh'), Opt('UK', 'যুক্তরাজ্য', 'UK'), Opt('USA', 'যুক্তরাষ্ট্র', 'USA'), Opt('Canada', 'কানাডা', 'Canada'), Opt('Australia', 'অস্ট্রেলিয়া', 'Australia'), Opt('UAE', 'সংযুক্ত আরব আমিরাত', 'UAE'), Opt('Qatar', 'কাতার', 'Qatar'), Opt('Saudi Arabia', 'সৌদি আরব', 'Saudi Arabia')];

String _ftIn(num inch) {
  final r = inch.round();
  final s = "${r ~/ 12}'${r % 12}\"";
  return isBn ? s.replaceAllMapped(RegExp(r'\d'), (m) => '০১২৩৪৫৬৭৮৯'[int.parse(m[0]!)]) : s;
}

/// Full-height filter sheet — same filters as the website, with a live server-side count.
class FilterSheet extends StatefulWidget {
  final SearchFilters initial;
  final String mode;
  final Future<int> Function(SearchFilters) count;
  const FilterSheet({super.key, required this.initial, required this.count, required this.mode});
  @override
  State<FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<FilterSheet> {
  late SearchFilters f = widget.initial.copy();
  List<Opt> _divs = [], _dists = [];
  Map<String, String> _distDiv = {}; // district name -> division name
  int? _n;
  Timer? _deb;

  @override
  void initState() {
    super.initState();
    _loadPlaces();
    _recount();
  }

  @override
  void dispose() {
    _deb?.cancel();
    super.dispose();
  }

  Future<void> _loadPlaces() async {
    final dv = jsonDecode(await rootBundle.loadString('assets/data/divisions.json')) as List;
    final ds = jsonDecode(await rootBundle.loadString('assets/data/districts.json')) as List;
    final divName = {for (final d in dv) '${d['id']}': '${d['name']}'};
    if (!mounted) return;
    setState(() {
      _divs = [for (final d in dv) Opt('${d['name']}', '${d['bn_name']}', '${d['name']}')];
      _dists = [for (final d in ds) Opt('${d['name']}', '${d['bn_name']}', '${d['name']}')];
      _distDiv = {for (final d in ds) '${d['name']}': divName['${d['division_id']}'] ?? ''};
    });
  }

  void _recount() {
    _deb?.cancel();
    _deb = Timer(const Duration(milliseconds: 350), () async {
      try {
        final n = await widget.count(f);
        if (mounted) setState(() => _n = n);
      } on ApiException {
        if (mounted) setState(() => _n = null);
      }
    });
  }

  void _upd(VoidCallback fn) {
    setState(fn);
    _recount();
  }

  String _summary(Set<String> sel, List<Opt> opts) {
    if (sel.isEmpty) return t('any');
    return sel.map((v) => opts.where((o) => o.v == v).map((o) => isBn ? o.bn : o.en).firstOrNull ?? v).join(', ');
  }

  Widget _row(String title, Set<String> sel, List<Opt> opts, {void Function()? after}) => ListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500)),
        subtitle: Text(_summary(sel, opts), maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: sel.isEmpty ? Hm.slate400 : Hm.primary700, fontWeight: sel.isEmpty ? FontWeight.w400 : FontWeight.w700)),
        trailing: const Icon(Icons.chevron_right_rounded, color: Hm.slate400),
        onTap: () async {
          final r = await showMultiPicker(context, title, opts, sel);
          if (r != null) {
            _upd(() {
              sel
                ..clear()
                ..addAll(r);
              after?.call();
            });
          }
        },
      );

  @override
  Widget build(BuildContext context) {
    final islamic = widget.mode == 'islamic';
    final badge = islamic ? t('islamic_profiles') : (widget.mode == 'general' ? t('general_profiles') : t('all_profiles'));
    // districts limited to chosen divisions (same as the website)
    final dOpts = f.division.isEmpty ? _dists : [for (final o in _dists) if (f.division.contains(_distDiv[o.v])) o];
    return DraggableScrollableSheet(
      initialChildSize: .94,
      minChildSize: .5,
      maxChildSize: .94,
      expand: false,
      builder: (_, sc) => Material(
        color: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
        clipBehavior: Clip.antiAlias,
        child: Column(children: [
          const SizedBox(height: 10),
          Container(width: 42, height: 4, decoration: BoxDecoration(color: Hm.slate200, borderRadius: BorderRadius.circular(4))),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 12, 8),
            child: Row(children: [
              Text(t('filter'), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
              const SizedBox(width: 10),
              Pill(badge, bg: islamic ? Hm.emerald50 : Hm.primary50, fg: islamic ? Hm.emerald700 : Hm.primary700),
              const Spacer(),
              TextButton(onPressed: () => _upd(() => f = SearchFilters()), child: Text(t('clear'), style: const TextStyle(color: Colors.red))),
              IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded)),
            ]),
          ),
          Expanded(
            child: ListView(controller: sc, padding: const EdgeInsets.symmetric(horizontal: 20), children: [
              _row(isBn ? 'বৈবাহিক অবস্থা' : 'Marital status', f.marital, _optMarital),
              _label('${t('age')}: ${num2(f.age.start.round())} – ${num2(f.age.end.round())}'),
              SliderTheme(data: SliderTheme.of(context).copyWith(rangeTickMarkShape: const RoundRangeSliderTickMarkShape(tickMarkRadius: 0)), child: RangeSlider(values: f.age, min: 18, max: 60, divisions: 42, activeColor: Hm.primary600, onChanged: (v) => _upd(() => f.age = v))),
              _label('${isBn ? 'উচ্চতা' : 'Height'}: ${_ftIn(f.height.start)} – ${_ftIn(f.height.end)}'),
              SliderTheme(data: SliderTheme.of(context).copyWith(rangeTickMarkShape: const RoundRangeSliderTickMarkShape(tickMarkRadius: 0)), child: RangeSlider(values: f.height, min: 48, max: 84, divisions: 36, activeColor: Hm.primary600, onChanged: (v) => _upd(() => f.height = v))),
              _row(t('division'), f.division, _divs, after: () => f.district.removeWhere((d) => f.division.isNotEmpty && !f.division.contains(_distDiv[d]))),
              _row(t('district'), f.district, dOpts),
              _row(t('complexion'), f.complexion, _optComp),
              _row(t('education'), f.education, _optEdu),
              _row(t('occupation'), f.occupation, _optOcc),
              _switch(t('hide_contacted'), f.hideContacted, (v) => _upd(() => f.hideContacted = v)),
              _label(t('more')),
              _row(isBn ? 'পরিবারের ধরন' : 'Family type', f.familyType, _optFam),
              _row(isBn ? 'পারিবারিক আর্থিক অবস্থা' : 'Family financial status', f.financial, _optFin),
              _row(isBn ? 'ধর্ম' : 'Religion', f.religion, _optRel),
              _row(isBn ? 'মাযহাব' : 'Sect', f.sect, _optSect),
              _row(isBn ? 'বসবাসের দেশ' : 'Country of residence', f.country, _optCountry),
              _switch(t('with_photo'), f.withPhoto, (v) => _upd(() => f.withPhoto = v)),
              const SizedBox(height: 90),
            ]),
          ),
          Container(
            padding: EdgeInsets.fromLTRB(20, 12, 20, 12 + MediaQuery.of(context).padding.bottom),
            decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: Hm.slate100))),
            child: SolidButton(_n == null ? (isBn ? 'প্রোফাইল দেখুন' : 'Show profiles') : (isBn ? '${num2(_n!)} ${t('show_n')}' : '${t('show_n')} ${num2(_n!)}'), color: Hm.primary600, height: 54, radius: 30, onTap: () => Navigator.pop(context, f)),
          ),
        ]),
      ),
    );
  }

  Widget _label(String s) => Padding(padding: const EdgeInsets.only(top: 18, bottom: 6), child: Text(s, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: Hm.ink)));
  Widget _switch(String s, bool v, ValueChanged<bool> fn) => SwitchListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(s),
        value: v,
        activeThumbColor: Hm.primary600,
        onChanged: (x) {
          tap();
          fn(x);
        },
      );
}


/// "Search by category" panel — same idea as the website's header panel: pick one
/// category, then one value, see the live match count and a preview, then open all results.
class CategorySheet extends StatefulWidget {
  final String list;
  const CategorySheet({super.key, required this.list});
  @override
  State<CategorySheet> createState() => _CategorySheetState();
}

class _CategorySheetState extends State<CategorySheet> {
  static const _cats = [('religion', 'ধর্মীয়', 'Religious'), ('education', 'শিক্ষা', 'Education'), ('occupation_category', 'পেশা', 'Profession'), ('division', 'অবস্থান', 'Location')];
  int? _cat;
  String? _val;
  List<Opt> _divs = [];
  List<Member> _res = [];
  int _count = 0;
  bool _loading = false;
  int _gen = 0;

  @override
  void initState() {
    super.initState();
    rootBundle.loadString('assets/data/divisions.json').then((x) {
      if (!mounted) return;
      setState(() => _divs = [for (final d in jsonDecode(x) as List) Opt('${d['name']}', '${d['bn_name']}', '${d['name']}')]);
    });
  }

  List<Opt> get _opts => switch (_cat) {
        0 => const [Opt('Islam', 'ইসলাম', 'Islam'), Opt('Hinduism', 'হিন্দু', 'Hinduism'), Opt('Christianity', 'খ্রিস্টান', 'Christianity'), Opt('Buddhism', 'বৌদ্ধ', 'Buddhism'), Opt('Other', 'অন্যান্য', 'Other')],
        1 => _optEdu,
        2 => _optOcc,
        3 => _divs,
        _ => const [],
      };

  Future<void> _fetch() async {
    final gen = ++_gen;
    if (_cat == null || _val == null) return;
    setState(() => _loading = true);
    final q = {_cats[_cat!].$1: _val!};
    try {
      final (r, _) = await Live.browsePage(widget.list, query: q);
      final c = await Api.get('/v1/browse-count/${widget.list}', query: q);
      if (mounted && gen == _gen) setState(() { _res = r; _count = (c['count'] ?? r.length) as int; });
    } on ApiException {
      if (mounted && gen == _gen) setState(() { _res = []; _count = 0; });
    } finally {
      if (mounted && gen == _gen) setState(() => _loading = false);
    }
  }

  SearchFilters _asFilter() {
    final v = {_val!};
    return switch (_cat) {
      0 => SearchFilters(religion: v),
      1 => SearchFilters(education: v),
      2 => SearchFilters(occupation: v),
      _ => SearchFilters(division: v),
    };
  }

  Widget _chip(String label, bool on, VoidCallback tapIt, {double h = 40}) => GestureDetector(
        onTap: () { tap(); tapIt(); },
        child: Container(
          height: h,
          padding: const EdgeInsets.symmetric(horizontal: 18),
          decoration: BoxDecoration(color: on ? Hm.primary600 : const Color(0xFFF1F1F0), borderRadius: BorderRadius.circular(30)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Text(label, style: TextStyle(color: on ? Colors.white : const Color(0xFF475569), fontWeight: FontWeight.w700, fontSize: 14.5)),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final filtered = _cat != null && _val != null;
    return DraggableScrollableSheet(
      initialChildSize: .86,
      minChildSize: .5,
      maxChildSize: .95,
      expand: false,
      builder: (_, sc) => Container(
        decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 12, 10),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(isBn ? 'বিভাগ অনুসারে খুঁজুন' : 'Search by category', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: Hm.ink)),
                const SizedBox(height: 3),
                Text(isBn ? 'সন্ধান সংকুচিত করতে একটি বিভাগে ট্যাপ করুন' : 'Tap a category to narrow your search', style: const TextStyle(fontSize: 13, color: Hm.stone500)),
              ])),
              IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded, color: Hm.stone500)),
            ]),
          ),
          const Divider(height: 1, color: Hm.line),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 12),
            child: SizedBox(
              height: 42,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _cats.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, i) => _chip(isBn ? _cats[i].$2 : _cats[i].$3, _cat == i, () {
                  setState(() { _cat = _cat == i ? null : i; _val = null; _res = []; });
                }, h: 42),
              ),
            ),
          ),
          if (_cat != null)
            Container(
              width: double.infinity,
              color: const Color(0xFFF8FAFC),
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
              child: _opts.isEmpty
                  ? const Center(child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5)))
                  : Wrap(spacing: 8, runSpacing: 8, children: [
                      for (final o in _opts)
                        _chip(isBn ? o.bn : o.en, _val == o.v, () {
                          setState(() => _val = _val == o.v ? null : o.v);
                          _fetch();
                        }, h: 36),
                    ]),
            ),
          const Divider(height: 1, color: Hm.line),
          if (filtered && !_loading)
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 2),
              child: Text(isBn ? '${num2(_count)} জন সদস্য মিলছে' : '$_count members match', style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700, fontSize: 14.5)),
            ),
          Expanded(
            child: !filtered
                ? Center(child: Padding(padding: const EdgeInsets.all(28), child: Column(mainAxisSize: MainAxisSize.min, children: [
                    Icon(Icons.category_outlined, size: 52, color: Hm.slate400.withValues(alpha: .7)),
                    const SizedBox(height: 10),
                    Text(isBn ? 'উপরে একটি বিভাগ বেছে নিন' : 'Pick a category above', textAlign: TextAlign.center, style: const TextStyle(color: Hm.stone500, fontSize: 15)),
                  ])))
                : _loading
                    ? const Center(child: CircularProgressIndicator())
                    : _res.isEmpty
                        ? Center(child: Text(isBn ? 'কোনো প্রোফাইল পাওয়া যায়নি' : 'No profiles found', style: const TextStyle(color: Hm.stone500)))
                        : ListView.builder(
                            controller: sc,
                            padding: const EdgeInsets.fromLTRB(8, 4, 8, 8),
                            itemCount: _res.length > 8 ? 8 : _res.length,
                            itemBuilder: (_, i) {
                              final m = _res[i];
                              return ListTile(
                                onTap: () { Navigator.pop(context); context.push('/profile/${m.id}'); },
                                leading: Avatar(m, size: 48, radius: 24, blurred: m.blurred),
                                title: Text(isBn ? m.nameBn : m.nameEn, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15.5)),
                                subtitle: Text('${num2(m.age)} · ${isBn ? m.locBn : m.locEn} · ${m.id}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5)),
                                trailing: const Icon(Icons.chevron_right_rounded, color: Hm.slate400),
                              );
                            },
                          ),
          ),
          Container(
            padding: EdgeInsets.fromLTRB(16, 10, 16, 12 + MediaQuery.of(context).padding.bottom * 0),
            decoration: const BoxDecoration(border: Border(top: BorderSide(color: Hm.line))),
            child: Align(
              alignment: Alignment.centerRight,
              child: SolidButton(isBn ? 'সব ফলাফল দেখুন' : 'View all results', color: Hm.primary600, height: 46, radius: 14, onTap: filtered ? () => Navigator.pop(context, _asFilter()) : () => Navigator.pop(context)),
            ),
          ),
        ]),
      ),
    );
  }
}
