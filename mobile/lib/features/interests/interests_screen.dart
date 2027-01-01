import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';

String _l(String bn, String en) => isBn ? bn : en;

/// Received / Sent interests (same data and rules as the website's Interests pages).
class InterestsScreen extends StatefulWidget {
  const InterestsScreen({super.key});
  @override
  State<InterestsScreen> createState() => _InterestsScreenState();
}

class _InterestsScreenState extends State<InterestsScreen> {
  String box = 'received', status = 'pending';
  List<Map<String, dynamic>> rows = [];
  Map<String, dynamic> counts = {};
  bool loading = true;
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      err = null;
    });
    try {
      final r = await LiveActions.interests(box, status);
      if (!mounted) return;
      setState(() {
        rows = [for (final x in r['data'] as List) Map<String, dynamic>.from(x)];
        counts = Map<String, dynamic>.from(r['counts'] ?? {});
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? _l('ইন্টারনেট সংযোগ নেই', 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> _do(Future<String> Function() f) async {
    try {
      final msg = await f();
      if (mounted && msg.isNotEmpty) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      await _load();
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Widget _seg(List<(String, String)> items, String cur, void Function(String) on) => Row(children: [
        for (final it in items)
          Expanded(
            child: GestureDetector(
              onTap: () {
                tap();
                on(it.$1);
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                margin: const EdgeInsets.all(3),
                padding: const EdgeInsets.symmetric(vertical: 11),
                alignment: Alignment.center,
                decoration: BoxDecoration(color: cur == it.$1 ? Hm.primary700 : Colors.transparent, borderRadius: BorderRadius.circular(22)),
                child: Text(it.$2, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14, color: cur == it.$1 ? Colors.white : Hm.ink)),
              ),
            ),
          ),
      ]);

  @override
  Widget build(BuildContext context) {
    final stLabels = {'pending': _l('অপেক্ষমাণ', 'Pending'), 'accepted': _l('গৃহীত', 'Accepted'), 'declined': _l('প্রত্যাখ্যাত', 'Declined')};
    return Scaffold(
      backgroundColor: Hm.bg,
      appBar: AppBar(backgroundColor: Colors.white, title: Text(_l('আগ্রহ', 'Interests'), style: const TextStyle(fontWeight: FontWeight.w800)), leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: () => context.pop())),
      body: Column(children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(12, 4, 12, 10),
          child: Column(children: [
            Container(decoration: BoxDecoration(color: Hm.slate100, borderRadius: BorderRadius.circular(25)), child: _seg([('received', _l('প্রাপ্ত', 'Received')), ('sent', _l('প্রেরিত', 'Sent'))], box, (v) {
              box = v;
              _load();
            })),
            const SizedBox(height: 8),
            _seg([for (final k in ['pending', 'accepted', 'declined']) (k, '${stLabels[k]} (${num2(counts[k] ?? 0)})')], status, (v) {
              status = v;
              _load();
            }),
          ]),
        ),
        Expanded(
          child: loading
              ? const Center(child: CircularProgressIndicator())
              : err != null
                  ? Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text(err!, style: const TextStyle(color: Hm.stone500)), const SizedBox(height: 8), OutlinedButton(onPressed: _load, child: Text(_l('আবার চেষ্টা করুন', 'Retry')))]))
                  : rows.isEmpty
                      ? Center(child: Text(_l('কিছু নেই', 'Nothing here yet'), style: const TextStyle(color: Hm.stone500)))
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.builder(
                            padding: const EdgeInsets.only(top: 8, bottom: 30),
                            itemCount: rows.length,
                            itemBuilder: (_, i) {
                              final r = rows[i];
                              final p = Map<String, dynamic>.from(r['person']);
                              final m = Live.fromCard({
                                ...p,
                                'is_premium': false,
                                if (box == 'sent') ...{
                                  'interest_sent': true,
                                  'interest_status': r['status'],
                                  'interest_reminders': r['reminder_count'] ?? 0,
                                  'interest_cooldown': DateTime.tryParse('${r['last_reminded_at'] ?? ''}')?.add(const Duration(hours: 24)).toIso8601String(),
                                },
                              });
                              final pending = r['status'] == 'pending';
                              return Column(children: [
                                ProfileCard(m, key: ValueKey('$box-${r['id']}'), index: i, contacted: r['status'] == 'accepted'),
                                if (pending)
                                  Padding(
                                    padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
                                    child: box == 'received'
                                        ? Row(children: [
                                            Expanded(child: SolidButton(_l('গ্রহণ করুন', 'Accept'), color: Hm.emerald600, height: 46, onTap: () => _do(() => LiveActions.respond(r['id'] as int, true)))),
                                            const SizedBox(width: 10),
                                            Expanded(child: OutlinedButton(onPressed: () => _do(() => LiveActions.respond(r['id'] as int, false)), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46), foregroundColor: Hm.red, side: const BorderSide(color: Hm.red), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))), child: Text(_l('প্রত্যাখ্যান', 'Decline')))),
                                          ])
                                        : Row(children: [
                                            Expanded(child: OutlinedButton(onPressed: () => _do(() => LiveActions.withdraw(r['id'] as int)), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(46), foregroundColor: Hm.red, side: const BorderSide(color: Hm.red), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))), child: Text(_l('প্রত্যাহার', 'Withdraw')))),
                                          ]),
                                  ),
                              ]);
                            },
                          ),
                        ),
        ),
      ]),
    );
  }
}
