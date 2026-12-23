import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';

/// Bottom-nav "Search" page (like the website's find page): find by ID or by keyword.
class FindScreen extends StatefulWidget {
  const FindScreen({super.key});
  @override
  State<FindScreen> createState() => _FindScreenState();
}

class _FindScreenState extends State<FindScreen> {
  final _id = TextEditingController(text: 'HM');
  final _kw = TextEditingController();
  List<Member>? _res;
  bool _busy = false;
  String? _err, _label;

  @override
  void dispose() {
    _id.dispose();
    _kw.dispose();
    super.dispose();
  }

  Future<void> _run(String q, {required bool byId}) async {
    q = q.trim();
    if (q.isEmpty || (byId && q.length <= 2)) return;
    FocusScope.of(context).unfocus();
    setState(() { _busy = true; _err = null; _label = q; });
    try {
      final (r, _) = await Live.browsePage('all', query: {'keyword': q});
      if (!mounted) return;
      if (byId && r.length == 1) {
        setState(() => _res = null);
        context.push('/profile/${r.first.id}');
      } else {
        setState(() => _res = r);
      }
    } on ApiException catch (e) {
      if (mounted) setState(() { _err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message; _res = null; });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _card(String title, String? sub, TextEditingController c, String hint, bool byId) => Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22), border: Border.all(color: Hm.line)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: Hm.ink)),
          if (sub != null) ...[const SizedBox(height: 6), Text(sub, style: const TextStyle(fontSize: 14, color: Hm.stone500))],
          const SizedBox(height: 14),
          Row(children: [
            Expanded(
              child: TextField(
                controller: c,
                textCapitalization: byId ? TextCapitalization.characters : TextCapitalization.none,
                textInputAction: TextInputAction.search,
                onSubmitted: (v) => _run(v, byId: byId),
                decoration: InputDecoration(
                  hintText: hint,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                  border: const OutlineInputBorder(borderRadius: BorderRadius.horizontal(left: Radius.circular(14)), borderSide: BorderSide(color: Color(0xFFA8A29E))),
                  enabledBorder: const OutlineInputBorder(borderRadius: BorderRadius.horizontal(left: Radius.circular(14)), borderSide: BorderSide(color: Color(0xFFA8A29E))),
                ),
              ),
            ),
            GestureDetector(
              onTap: () { tap(); _run(c.text, byId: byId); },
              child: Container(
                width: 62, height: 56,
                decoration: const BoxDecoration(color: Hm.tabBlue, borderRadius: BorderRadius.horizontal(right: Radius.circular(14))),
                child: const Icon(Icons.search_rounded, color: Colors.white, size: 26),
              ),
            ),
          ]),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    return ListView(padding: const EdgeInsets.fromLTRB(14, 16, 14, 24), children: [
      _card(isBn ? 'আইডি দিয়ে খুঁজুন' : 'Find by ID', null, _id, isBn ? 'যেমন: HM000014' : 'e.g. HM000014', true),
      Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Row(children: [
          const Expanded(child: Divider(color: Hm.line)),
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 12),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, border: Border.all(color: Hm.line)),
            child: Text(isBn ? 'অথবা' : 'or', style: const TextStyle(color: Hm.stone500, fontSize: 13)),
          ),
          const Expanded(child: Divider(color: Hm.line)),
        ]),
      ),
      _card(isBn ? 'কীওয়ার্ড দিয়ে খুঁজুন' : 'Find by keyword', isBn ? 'নাম, পেশা, শিক্ষা বা এলাকা লিখুন' : 'Type a name, profession, education or area', _kw, isBn ? 'যেমন: রহিম, ডাক্তার, ঢাকা' : 'e.g. Rahim, doctor, Dhaka', false),
      const SizedBox(height: 14),
      GestureDetector(
        onTap: () { tap(); context.go('/search?mode=general'); },
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
          decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.primary200)),
          child: Row(children: [
            const Icon(Icons.tune_rounded, color: Hm.primary700),
            const SizedBox(width: 12),
            Expanded(child: Text(isBn ? 'ক্যাটাগরি ও ফিল্টার দিয়ে খুঁজুন' : 'Search by category & filters', style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700, fontSize: 15))),
            const Icon(Icons.chevron_right_rounded, color: Hm.primary700),
          ]),
        ),
      ),
      if (_busy) const Padding(padding: EdgeInsets.all(28), child: Center(child: CircularProgressIndicator())),
      if (_err != null) Padding(padding: const EdgeInsets.all(20), child: Text(_err!, textAlign: TextAlign.center, style: const TextStyle(color: Hm.stone500))),
      if (_res != null && !_busy) ...[
        Padding(
          padding: const EdgeInsets.fromLTRB(2, 18, 2, 8),
          child: Text(_res!.isEmpty ? (isBn ? '"$_label" এর কোনো ফলাফল পাওয়া যায়নি' : 'No results for "$_label"') : (isBn ? '${num2(_res!.length)} টি ফলাফল' : '${_res!.length} results'), style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.ink)),
        ),
        for (var i = 0; i < _res!.length; i++) ProfileCard(_res![i], index: i, showMode: false, contacted: Live.raw[_res![i].id]?['contacted'] == true),
      ],
    ]);
  }
}
