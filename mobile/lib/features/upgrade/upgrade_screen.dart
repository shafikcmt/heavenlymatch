import 'package:material_ui/material_ui.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';
import '../pay/pay_sheet.dart';

/// Membership page: current plan, contact credits, latest payment, the plan list and contact
/// packs, with in-app purchase (manual payment proof now; online gateways later).
class UpgradeScreen extends StatefulWidget {
  const UpgradeScreen({super.key});
  /// Test hook: renders the page from this data without a network call.
  static Map<String, dynamic>? debugData;
  @override
  State<UpgradeScreen> createState() => _UpgradeScreenState();
}

class _UpgradeScreenState extends State<UpgradeScreen> {
  Map<String, dynamic>? d;
  List<Map<String, dynamic>> packs = [];
  String? err;
  int? _dur;
  int _page = 0;
  PageController _pc = PageController(viewportFraction: .88);

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (UpgradeScreen.debugData != null) {
      if (mounted) setState(() => d = UpgradeScreen.debugData);
      return;
    }
    try {
      final r = await Api.get('/v1/membership');
      try {
        final o = await Api.get('/v1/pay/options');
        packs = [for (final x in (o['packs'] as List? ?? [])) Map<String, dynamic>.from(x)];
      } catch (_) {}
      if (mounted) setState(() { d = Map<String, dynamic>.from(r); err = null; });
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    }
  }

  String _digits(Object s) => isBn ? '$s'.replaceAllMapped(RegExp(r'\d'), (m) => '০১২৩৪৫৬৭৮৯'[int.parse(m[0]!)]) : '$s';
  String _money(dynamic v) => '৳${_digits(num2(num.tryParse('$v') ?? 0))}';

  String _status(String s) => switch (s) {
        'pending' => isBn ? 'যাচাইয়ের অপেক্ষায়' : 'Pending review',
        'completed' || 'approved' || 'paid' => isBn ? 'অনুমোদিত' : 'Approved',
        'rejected' || 'failed' => isBn ? 'বাতিল' : 'Rejected',
        _ => s,
      };

  @override
  Widget build(BuildContext context) {
    if (d == null) {
      return Center(child: err != null ? Padding(padding: const EdgeInsets.all(24), child: Text(err!, style: const TextStyle(color: Hm.stone500))) : const CircularProgressIndicator());
    }
    final cur = Map<String, dynamic>.from(d!['current'] ?? {});
    final active = cur['active'] == true;
    final pay = d!['latest_payment'] == null ? null : Map<String, dynamic>.from(d!['latest_payment']);
    final plans = [for (final x in (d!['plans'] as List? ?? [])) Map<String, dynamic>.from(x)];
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(padding: const EdgeInsets.fromLTRB(12, 22, 12, 24), children: [
        Container(
          padding: const EdgeInsets.fromLTRB(18, 20, 18, 20),
          decoration: BoxDecoration(gradient: const LinearGradient(colors: [Hm.primary900, Hm.primary600], begin: Alignment.topLeft, end: Alignment.bottomRight), borderRadius: BorderRadius.circular(22)),
          child: Row(children: [
            Container(width: 52, height: 52, decoration: BoxDecoration(color: Colors.white.withValues(alpha: .16), shape: BoxShape.circle), child: const CrownIcon(color: Color(0xFFFFD66B), size: 28, filled: true)),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(t('choose_plan'), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Colors.white)),
                const SizedBox(height: 3),
                Text(isBn ? 'আনলিমিটেড মেসেজ ও যোগাযোগ তথ্য দেখুন' : 'Unlimited messages and contact details', style: TextStyle(fontSize: 13, color: Colors.white.withValues(alpha: .85))),
              ]),
            ),
          ]),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: active ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Icon(active ? Icons.check_circle_outline_rounded : Icons.info_outline_rounded, color: Hm.primary700, size: 26),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(active ? '${cur['plan']} — ${t('current_plan')}' : (isBn ? 'কোনো সক্রিয় প্ল্যান নেই' : 'No active plan'), style: const TextStyle(color: Hm.primary700, fontWeight: FontWeight.w800, fontSize: 16)),
                  if (active && cur['expires'] != null) Text(isBn ? '${_digits(cur['expires'])} তারিখে মেয়াদ শেষ' : 'Expires ${cur['expires']}', style: const TextStyle(color: Hm.primary700, fontSize: 13.5)),
                ]),
              ),
            ]),
            const SizedBox(height: 10),
            Text(isBn ? 'অবশিষ্ট কনট্যাক্ট ক্রেডিট: ${_digits(d!['contact_credits'] ?? 0)}' : 'Contact credits left: ${d!['contact_credits'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.w600)),
          ]),
        ),
        if (pay != null) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.slate100)),
            child: Row(children: [
              const Icon(Icons.receipt_long_outlined, color: Hm.stone500),
              const SizedBox(width: 10),
              Expanded(child: Text('${pay['plan_name'] ?? ''} · ${_money(pay['amount'])}\n${isBn ? 'সর্বশেষ পেমেন্ট' : 'Latest payment'}: ${_status('${pay['status']}')}', style: const TextStyle(height: 1.5, fontWeight: FontWeight.w600))),
            ]),
          ),
        ],
        const SizedBox(height: 18),
        ..._planSection(plans, cur, active),
        if (packs.isNotEmpty) ...[
          const SizedBox(height: 6),
          Text(isBn ? 'কনট্যাক্ট প্যাক' : 'Contact packs', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text(isBn ? 'প্ল্যান ছাড়াই নির্দিষ্ট সংখ্যক প্রোফাইলের যোগাযোগ দেখুন।' : 'View a set number of contacts without a plan.', style: const TextStyle(color: Hm.stone500)),
          const SizedBox(height: 10),
          for (final k in packs)
            Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.slate100, width: 1.2)),
              child: Row(children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${k['name']}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  Text(isBn ? '${_digits(k['profile_count'])} টি প্রোফাইল' : '${k['profile_count']} profiles', style: const TextStyle(color: Hm.stone500)),
                ])),
                Text(_money(k['price']), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17)),
                const SizedBox(width: 12),
                _buyBtn(() => _buy('${k['name']}', k['price'] as num, {'pack_id': k['id']})),
              ]),
            ),
        ],
      ]),
    );
  }

  Widget _buyBtn(VoidCallback f) => GestureDetector(
        onTap: () { tap(); f(); },
        child: Container(padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10), decoration: BoxDecoration(color: Hm.primary600, borderRadius: BorderRadius.circular(12)), child: Text(isBn ? 'কিনুন' : 'Buy', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800))),
      );

  Future<void> _buy(String title, num price, Map<String, dynamic> checkout) async {
    final ok = await showPaySheet(context, title: title, price: price, checkout: checkout);
    if (ok) _load();
  }

  List<Widget> _planSection(List<Map<String, dynamic>> plans, Map<String, dynamic> cur, bool active) {
    if (plans.isEmpty) return [];
    final durs = {for (final p in plans) (p['duration_months'] as num).toInt()}.toList()..sort();
    _dur ??= durs.contains(6) ? 6 : durs.first;
    final shown = plans.where((p) => (p['duration_months'] as num).toInt() == _dur).toList();
    final maxFeats = shown.fold<int>(0, (m, p) => ((p['features'] as List?)?.length ?? 0) > m ? (p['features'] as List).length : m);
    return [
      Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(color: Hm.slate100, borderRadius: BorderRadius.circular(16)),
        child: Row(children: [
          for (final dm in durs)
            Expanded(
              child: GestureDetector(
                onTap: () {
                  tap();
                  setState(() { _dur = dm; _page = 0; _pc.dispose(); _pc = PageController(viewportFraction: .88); });
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  height: 40,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: _dur == dm ? Colors.white : Colors.transparent, borderRadius: BorderRadius.circular(12), boxShadow: _dur == dm ? [BoxShadow(color: Colors.black.withValues(alpha: .08), blurRadius: 6, offset: const Offset(0, 2))] : null),
                  child: Text(dm == 12 ? (isBn ? '১ বছর' : '1 Year') : (isBn ? '${_digits(dm)} মাস' : '$dm Months'), style: TextStyle(fontWeight: FontWeight.w800, color: _dur == dm ? Hm.primary700 : Hm.stone500)),
                ),
              ),
            ),
        ]),
      ),
      const SizedBox(height: 14),
      SizedBox(
        height: 262 + maxFeats * 34.0,
        child: PageView.builder(
          controller: _pc,
          padEnds: false,
          itemCount: shown.length,
          onPageChanged: (i) => setState(() => _page = i),
          itemBuilder: (_, i) => Padding(padding: const EdgeInsets.only(right: 10), child: _planCard(shown[i], '${shown[i]['id']}' == '${cur['plan_id']}' && active)),
        ),
      ),
      const SizedBox(height: 10),
      Row(mainAxisAlignment: MainAxisAlignment.center, children: [
        for (var i = 0; i < shown.length; i++)
          AnimatedContainer(duration: const Duration(milliseconds: 180), margin: const EdgeInsets.symmetric(horizontal: 3), width: i == _page ? 20 : 7, height: 7, decoration: BoxDecoration(color: i == _page ? Hm.primary600 : Hm.slate200, borderRadius: BorderRadius.circular(4))),
      ]),
      const SizedBox(height: 22),
    ];
  }

  Widget _planCard(Map<String, dynamic> p, bool current) {
    Color col;
    try {
      col = Color(int.parse('FF${'${p['color_hex'] ?? '#4F46E5'}'.replaceAll('#', '')}', radix: 16));
    } catch (_) {
      col = Hm.primary700;
    }
    final feats = [for (final f in (p['features'] as List? ?? [])) '$f'];
    final months = (p['duration_months'] as num).toInt();
    final price = num.tryParse('${p['price']}') ?? 0;
    final perMonth = months > 0 ? (price / months).round() : price;
    return Container(
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24), border: Border.all(color: current ? col : Hm.slate100, width: current ? 2 : 1.2), boxShadow: [BoxShadow(color: col.withValues(alpha: .12), blurRadius: 18, offset: const Offset(0, 8))]),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
          decoration: BoxDecoration(gradient: LinearGradient(colors: [col, Color.lerp(col, Colors.black, .28)!], begin: Alignment.topLeft, end: Alignment.bottomRight)),
          child: Row(children: [
            CrownIcon(color: Colors.white, size: 22, filled: true),
            const SizedBox(width: 10),
            Expanded(child: Text('${p['name']}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Colors.white))),
            if (p['badge'] != null || p['is_popular'] == true)
              Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4), decoration: BoxDecoration(color: Colors.white.withValues(alpha: .22), borderRadius: BorderRadius.circular(20)), child: Text('${p['badge'] ?? (isBn ? 'জনপ্রিয়' : 'Popular')}', style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w800))),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 0),
          child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text(_money(p['price']), style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: Hm.ink, height: 1)),
            const SizedBox(width: 6),
            Padding(padding: const EdgeInsets.only(bottom: 3), child: Text(isBn ? '/ ${_digits(months)} মাস' : '/ $months mo', style: const TextStyle(color: Hm.stone500, fontWeight: FontWeight.w600))),
            const Spacer(),
            Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4), decoration: BoxDecoration(color: col.withValues(alpha: .1), borderRadius: BorderRadius.circular(10)), child: Text(isBn ? 'মাসে ${_money(perMonth)}' : '${_money(perMonth)}/mo', style: TextStyle(color: col, fontSize: 12, fontWeight: FontWeight.w800))),
          ]),
        ),
        const Padding(padding: EdgeInsets.fromLTRB(18, 14, 18, 6), child: Divider(height: 1, color: Hm.slate100)),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(18, 4, 18, 0),
            child: Column(children: [
              for (final f in feats)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 5),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(width: 20, height: 20, margin: const EdgeInsets.only(top: 1), decoration: BoxDecoration(color: col.withValues(alpha: .12), shape: BoxShape.circle), child: Icon(Icons.check_rounded, size: 14, color: col)),
                    const SizedBox(width: 10),
                    Expanded(child: Text(f, style: const TextStyle(height: 1.35, color: Color(0xFF334155), fontSize: 14))),
                  ]),
                ),
            ]),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 8, 18, 18),
          child: GestureDetector(
            onTap: () { tap(); _buy('${p['name']}', price, {'plan_id': p['id']}); },
            child: Container(
              height: 50,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: col, borderRadius: BorderRadius.circular(16)),
              child: Text(current ? (isBn ? 'নবায়ন করুন' : 'Renew') : (isBn ? 'এই প্ল্যান নিন' : 'Choose plan'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16)),
            ),
          ),
        ),
      ]),
    );
  }
}
