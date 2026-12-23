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
  @override
  State<UpgradeScreen> createState() => _UpgradeScreenState();
}

class _UpgradeScreenState extends State<UpgradeScreen> {
  Map<String, dynamic>? d;
  List<Map<String, dynamic>> packs = [];
  String? err;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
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
        Column(children: [
          const Icon(Icons.star_border_rounded, size: 50, color: Hm.amber400),
          const SizedBox(height: 10),
          Text(t('choose_plan'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
        ]),
        const SizedBox(height: 18),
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
        for (final p in plans) _planCard(p, '${p['id']}' == '${cur['plan_id']}' && active),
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

  Widget _planCard(Map<String, dynamic> p, bool current) {
    Color col;
    try {
      col = Color(int.parse('FF${'${p['color_hex'] ?? '#4F46E5'}'.replaceAll('#', '')}', radix: 16));
    } catch (_) {
      col = Hm.primary700;
    }
    final feats = [for (final f in (p['features'] as List? ?? [])) '$f'];
    final months = p['duration_months'];
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: current ? col : Hm.slate100, width: current ? 2 : 1.2)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(child: Text('${p['name']}', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: col))),
          if (p['badge'] != null) Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3), decoration: BoxDecoration(color: col.withValues(alpha: .12), borderRadius: BorderRadius.circular(20)), child: Text('${p['badge']}', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: col))),
        ]),
        const SizedBox(height: 4),
        Text('${_money(p['price'])} / ${isBn ? '${_digits(months)} মাস' : '$months months'}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        for (final f in feats)
          Padding(padding: const EdgeInsets.symmetric(vertical: 2), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Icon(Icons.check_rounded, size: 18, color: col), const SizedBox(width: 8), Expanded(child: Text(f, style: const TextStyle(height: 1.4)))])),
        if (current) Padding(padding: const EdgeInsets.only(top: 8), child: Text(t('current_plan'), style: TextStyle(fontWeight: FontWeight.w800, color: col))),
        const SizedBox(height: 10),
        GestureDetector(
          onTap: () { tap(); _buy('${p['name']}', num.tryParse('${p['price']}') ?? 0, {'plan_id': p['id']}); },
          child: Container(height: 46, alignment: Alignment.center, decoration: BoxDecoration(color: col, borderRadius: BorderRadius.circular(14)), child: Text(current ? (isBn ? 'নবায়ন করুন' : 'Renew') : (isBn ? 'এই প্ল্যান নিন' : 'Choose this plan'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 15))),
        ),
      ]),
    );
  }
}
