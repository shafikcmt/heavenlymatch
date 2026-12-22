import 'package:material_ui/material_ui.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';

class SearchScreen extends StatefulWidget {
  final String? mode; // general | islamic | premium | null
  const SearchScreen({super.key, this.mode});
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  String _tab = 'all';
  String _q = '';
  SearchFilters f = SearchFilters();

  @override
  void didUpdateWidget(SearchScreen old) {
    super.didUpdateWidget(old);
    if (widget.mode != old.mode && widget.mode != null) _tab = widget.mode!;
  }

  @override
  void initState() {
    super.initState();
    _tab = widget.mode ?? 'all';
  }

  List<Member> get _list {
    return members.where((m) {
      if (_tab == 'general' && m.mode != Mode.general) return false;
      if (_tab == 'islamic' && m.mode != Mode.islamic) return false;
      if (_tab == 'premium' && !m.premium) return false;
      if (_q.isNotEmpty && !(m.id.toLowerCase().contains(_q.toLowerCase()) || m.nameEn.toLowerCase().contains(_q.toLowerCase()) || m.nameBn.contains(_q))) return false;
      if (m.age < f.age.start || m.age > f.age.end) return false;
      if (f.withPhoto && m.mode == Mode.islamic) return false;
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final list = _list;
    final tabs = const ['all', 'general', 'islamic', 'premium'];
    final labels = {
      'all': t('all_profiles'),
      'general': t('general_profiles'),
      'islamic': t('islamic_profiles'),
      'premium': t('premium_members'),
    };
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
            child: Row(children: [
              Expanded(
                child: TextField(
                  onChanged: (v) => setState(() => _q = v),
                  decoration: InputDecoration(
                    hintText: t('search_id'),
                    prefixIcon: const Icon(Icons.search_rounded),
                    contentPadding: const EdgeInsets.symmetric(vertical: 14),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(30), borderSide: const BorderSide(color: Hm.slate200)),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(30), borderSide: const BorderSide(color: Hm.slate200)),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              GestureDetector(
                onTap: () async {
                  tap();
                  final r = await showModalBottomSheet<SearchFilters>(
                    context: context,
                    isScrollControlled: true,
                    useSafeArea: true,
                    backgroundColor: Colors.transparent,
                    builder: (_) => FilterSheet(initial: f, count: (x) => members.where((m) => m.age >= x.age.start && m.age <= x.age.end).length),
                  );
                  if (r != null) setState(() => f = r);
                },
                child: Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(gradient: Hm.brandGradient, shape: BoxShape.circle, boxShadow: [BoxShadow(color: Hm.primary700.withValues(alpha: .3), blurRadius: 14, offset: const Offset(0, 6))]),
                  child: Stack(alignment: Alignment.center, children: [
                    const Icon(Icons.tune_rounded, color: Colors.white),
                    if (f.active)
                      Positioned(right: 12, top: 12, child: Container(width: 9, height: 9, decoration: BoxDecoration(color: Hm.amber400, shape: BoxShape.circle, border: Border.all(color: Hm.primary700, width: 1.5)))),
                  ]),
                ),
              ),
            ]),
          ),
          SizedBox(
            height: 46,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: tabs.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final on = _tab == tabs[i];
                return GestureDetector(
                  onTap: () {
                    tap();
                    setState(() => _tab = tabs[i]);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(horizontal: 18),
                    decoration: BoxDecoration(
                      color: on ? Hm.primary700 : Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: on ? Hm.primary700 : Hm.slate200),
                    ),
                    child: Text(labels[tabs[i]]!, style: TextStyle(fontWeight: FontWeight.w600, color: on ? Colors.white : Hm.ink)),
                  ),
                );
              },
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 2),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text('${num2(list.length)} ${t('found_n')}', style: const TextStyle(color: Hm.slate500, fontSize: 13.5)),
            ),
          ),
          Expanded(
            child: list.isEmpty
                ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                    const Icon(Icons.search_off_rounded, size: 64, color: Hm.slate400),
                    const SizedBox(height: 10),
                    Text(isBn ? 'কোনো প্রোফাইল পাওয়া যায়নি' : 'No profiles found', style: const TextStyle(color: Hm.slate500)),
                  ]))
                : ListView.builder(
                    padding: const EdgeInsets.only(bottom: 24),
                    itemCount: list.length,
                    itemBuilder: (_, i) => ProfileCard(list[i], index: i, contacted: list[i].id == 'HM000142'),
                  ),
          ),
        ]),
      ),
    );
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

/// Full-height filter sheet: essential filters on top, "More" list below,
/// live count on the apply button.
class FilterSheet extends StatefulWidget {
  final SearchFilters initial;
  final int Function(SearchFilters) count;
  const FilterSheet({super.key, required this.initial, required this.count});
  @override
  State<FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<FilterSheet> {
  late SearchFilters f = widget.initial.copy();
  static const _more = ['division', 'district', 'complexion', 'education', 'occupation', 'religion_sect'];

  @override
  Widget build(BuildContext context) {
    final n = widget.count(f);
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
                    selectedColor: Hm.primary700,
                    labelStyle: TextStyle(color: f.marital == k ? Colors.white : Hm.ink, fontWeight: FontWeight.w600),
                    side: const BorderSide(color: Hm.slate200),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                    onSelected: (_) => setState(() => f.marital = k),
                  ),
              ]),
              _label('${t('age')}: ${num2(f.age.start.round())} – ${num2(f.age.end.round())}'),
              SliderTheme(
                data: SliderTheme.of(context).copyWith(rangeTickMarkShape: const RoundRangeSliderTickMarkShape(tickMarkRadius: 0)),
                child: RangeSlider(
                  values: f.age,
                  min: 18,
                  max: 60,
                  divisions: 42,
                  activeColor: Hm.primary700,
                  onChanged: (v) => setState(() => f.age = v),
                ),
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
            child: GradientButton(isBn ? '${num2(n)} ${t('show_n')}' : '${t('show_n')} ${num2(n)}', onTap: () => Navigator.pop(context, f)),
          ),
        ]),
      ),
    );
  }

  Widget _label(String s) => Padding(
        padding: const EdgeInsets.only(top: 18, bottom: 6),
        child: Text(s, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15, color: Hm.ink)),
      );
  Widget _switch(String s, bool v, ValueChanged<bool> f) => SwitchListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(s),
        value: v,
        activeThumbColor: Hm.primary700,
        onChanged: (x) {
          tap();
          f(x);
        },
      );
}
