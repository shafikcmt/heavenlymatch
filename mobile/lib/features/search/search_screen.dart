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
  SearchFilters f = SearchFilters();

  String get _mode => widget.mode ?? 'general';

  List<Member> _items = [];
  bool _loading = true;
  String? _err;
  Timer? _deb;
  int _gen = 0;

  @override
  void initState() {
    super.initState();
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
      final q = <String, dynamic>{
        if (_q.trim().isNotEmpty) 'keyword': _q.trim(),
        if (f.age.start > 18) 'age_min': f.age.start.round(),
        if (f.age.end < 60) 'age_max': f.age.end.round(),
        if (f.withPhoto) 'with_photo': 1,
      };
      var r = await Live.browse(list, query: q);
      if (_mode == 'shortlist') r = r.where((m) => Live.raw[m.id]?['is_shortlisted'] == true).toList();
      if (mounted && gen == _gen) setState(() => _items = r);
    } on ApiException catch (e) {
      if (mounted && gen == _gen) setState(() => _err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    } finally {
      if (mounted && gen == _gen) setState(() => _loading = false);
    }
  }

  List<Member> get _list => _items;

  Future<void> _openFilter() async {
    tap();
    final r = await showModalBottomSheet<SearchFilters>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => FilterSheet(initial: f, mode: _mode, count: (x) => _items.where((m) => m.age >= x.age.start && m.age <= x.age.end).length),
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
          child: TextField(
            onChanged: (v) {
              _q = v;
              _deb?.cancel();
              _deb = Timer(const Duration(milliseconds: 450), _load);
            },
            decoration: InputDecoration(
              hintText: t('search_id'),
              hintStyle: const TextStyle(color: Hm.stone500),
              prefixIcon: const Icon(Icons.search_rounded, color: Hm.stone500),
              contentPadding: const EdgeInsets.symmetric(vertical: 16),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(32), borderSide: const BorderSide(color: Color(0xFFD6D3D1))),
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(32), borderSide: const BorderSide(color: Color(0xFFD6D3D1))),
            ),
          ),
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
                  padding: const EdgeInsets.only(bottom: 96),
                  itemCount: list.length,
                  itemBuilder: (_, i) => ProfileCard(list[i], index: i, showMode: _mode == 'premium', contacted: Live.raw[list[i].id]?['contacted'] == true),
                ),
        ),
      ]),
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
  bool withPhoto, hideContacted;
  String marital;
  SearchFilters({this.age = const RangeValues(18, 45), this.withPhoto = false, this.hideContacted = false, this.marital = 'any'});
  bool get active => age.start != 18 || age.end != 45 || withPhoto || hideContacted || marital != 'any';
  SearchFilters copy() => SearchFilters(age: age, withPhoto: withPhoto, hideContacted: hideContacted, marital: marital);
}

/// Full-height filter sheet: header badge (which list), essential filters,
/// "More" list, live count on the apply button.
class FilterSheet extends StatefulWidget {
  final SearchFilters initial;
  final String mode;
  final int Function(SearchFilters) count;
  const FilterSheet({super.key, required this.initial, required this.count, required this.mode});
  @override
  State<FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<FilterSheet> {
  late SearchFilters f = widget.initial.copy();
  static const _more = ['division', 'district', 'complexion', 'education', 'occupation', 'religion_sect'];

  @override
  Widget build(BuildContext context) {
    final n = widget.count(f);
    final islamic = widget.mode == 'islamic';
    final badge = islamic ? t('islamic_profiles') : (widget.mode == 'general' ? t('general_profiles') : t('all_profiles'));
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
              TextButton(onPressed: () => setState(() => f = SearchFilters()), child: Text(t('clear'), style: const TextStyle(color: Colors.red))),
              IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded)),
            ]),
          ),
          Expanded(
            child: ListView(controller: sc, padding: const EdgeInsets.symmetric(horizontal: 20), children: [
              _label(t('marital')),
              Wrap(spacing: 8, children: [
                for (final k in const ['any', 'unmarried', 'divorced', 'widowed'])
                  ChoiceChip(
                    label: Text(t(k)),
                    selected: f.marital == k,
                    showCheckmark: false,
                    selectedColor: Hm.primary600,
                    labelStyle: TextStyle(color: f.marital == k ? Colors.white : Hm.ink, fontWeight: FontWeight.w600),
                    side: const BorderSide(color: Hm.slate200),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                    onSelected: (_) => setState(() => f.marital = k),
                  ),
              ]),
              _label('${t('age')}: ${num2(f.age.start.round())} – ${num2(f.age.end.round())}'),
              SliderTheme(
                data: SliderTheme.of(context).copyWith(rangeTickMarkShape: const RoundRangeSliderTickMarkShape(tickMarkRadius: 0)),
                child: RangeSlider(values: f.age, min: 18, max: 60, divisions: 42, activeColor: Hm.primary600, onChanged: (v) => setState(() => f.age = v)),
              ),
              _switch(t('with_photo'), f.withPhoto, (v) => setState(() => f.withPhoto = v)),
              _switch(t('hide_contacted'), f.hideContacted, (v) => setState(() => f.hideContacted = v)),
              _label(t('more')),
              for (final k in _more)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text('${t(k)} : ${t('any')}', style: const TextStyle(fontWeight: FontWeight.w500)),
                  trailing: const Icon(Icons.chevron_right_rounded, color: Hm.slate400),
                  onTap: () => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('demo_note')))),
                ),
              const SizedBox(height: 90),
            ]),
          ),
          Container(
            padding: EdgeInsets.fromLTRB(20, 12, 20, 12 + MediaQuery.of(context).padding.bottom),
            decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: Hm.slate100))),
            child: SolidButton(isBn ? '${num2(n)} ${t('show_n')}' : '${t('show_n')} ${num2(n)}', color: Hm.primary600, height: 54, radius: 30, onTap: () => Navigator.pop(context, f)),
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
