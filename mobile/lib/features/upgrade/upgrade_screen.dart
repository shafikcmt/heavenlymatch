import 'package:material_ui/material_ui.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';
import '../pay/pay_sheet.dart';
import '../profile/profile_sections.dart' show Lang;

// The website folds its "emerald" classes into the brand blue (tailwind.config.js).
const _ok50 = Color(0xFFEEF4FF), _ok100 = Color(0xFFDCE8FF), _ok200 = Color(0xFFBAD2FF), _ok400 = Color(0xFF4D8AEE), _ok500 = Color(0xFF1D68DC), _ok600 = Color(0xFF0A47B8), _ok800 = Color(0xFF022A7D);
const _amber50 = Color(0xFFFFFBEB), _amber200 = Color(0xFFFDE68A), _amber300 = Color(0xFFFCD34D), _amber400 = Color(0xFFFBBF24), _amber500 = Color(0xFFF59E0B), _amber600 = Color(0xFFD97706), _amber800 = Color(0xFF92400E);
const _slate500 = Color(0xFF64748B), _slate600 = Color(0xFF475569), _slate700 = Color(0xFF334155), _slate900 = Color(0xFF0F172A);

/// Membership page: the same layout as the website's `Upgrade/Plans.tsx` (banners, duration tabs,
/// plan cards, comparison table, contact packs). Payment opens the in-app sheet.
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
  bool payOn = true;
  String? err;
  int? _dur;
  Map<String, dynamic>? _plan, _pack; // the selected card (one at a time)

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    await Lang.load();
    if (UpgradeScreen.debugData != null) {
      if (mounted) setState(() => d = UpgradeScreen.debugData);
      return;
    }
    try {
      final r = await Api.get('/v1/membership');
      try {
        final o = await Api.get('/v1/pay/options');
        packs = [for (final x in (o['packs'] as List? ?? [])) Map<String, dynamic>.from(x)];
        payOn = o['enabled'] != false;
      } catch (_) {}
      if (mounted) setState(() { d = Map<String, dynamic>.from(r); err = null; });
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? (isBn ? 'ইন্টারনেট সংযোগ নেই' : 'No internet connection') : e.message);
    }
  }

  String _l(String k) => Lang.t('pricing', k);
  static num _n(dynamic v) => num.tryParse('$v') ?? 0;

  /// 6900.00 → ৳৬,৯০০ and 129000 → ৳১,২৯,০০০ (grouping as used in Bangladesh).
  String _money(dynamic v) {
    final x = _n(v);
    final parts = (x % 1 == 0 ? x.toStringAsFixed(0) : x.toStringAsFixed(2)).split('.');
    final grouped = parts[0].replaceAllMapped(RegExp(r'(\d)(?=(\d\d)*\d{3}$)'), (m) => '${m[1]},');
    return '৳${num2([grouped, ...parts.skip(1)].join('.'))}';
  }

  String _duration(int months) => switch (months) {
        1 => _l('duration_monthly'),
        3 => _l('duration_quarterly'),
        6 => _l('duration_biannual'),
        12 => _l('duration_annual'),
        _ => isBn ? '${num2(months)} মাস' : '$months months',
      };

  String _limit(dynamic v) => _n(v) == 0 ? _l('unlimited') : num2(_n(v).toInt());

  Future<void> _buy(String title, num price, {Map<String, dynamic>? checkout, String? txn}) async {
    if (await showPaySheet(context, title: title, price: price, checkout: checkout, txn: txn)) {
      if (mounted) setState(() => _plan = _pack = null);
      await _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (d == null) {
      return Center(child: err != null ? Padding(padding: const EdgeInsets.all(24), child: Text(err!, style: const TextStyle(color: Hm.stone500))) : const CircularProgressIndicator());
    }
    final cur = Map<String, dynamic>.from(d!['current'] ?? {});
    final active = cur['active'] == true;
    final pay = d!['latest_payment'] as Map?;
    final carry = d!['carryover'] as Map?;
    final credits = _n(d!['contact_credits']).toInt();
    final plans = [for (final x in (d!['plans'] as List? ?? [])) Map<String, dynamic>.from(x)];
    final durs = {for (final p in plans) _n(p['duration_months']).toInt()}.toList()..sort();
    if (!durs.contains(_dur)) _dur = durs.firstOrNull;
    final shown = plans.where((p) => _n(p['duration_months']) == _dur).toList();
    bool isCur(Map p) => active && '${p['id']}' == '${cur['plan_id']}';

    return Column(children: [
      Expanded(
        child: RefreshIndicator(
          onRefresh: _load,
          child: ListView(padding: const EdgeInsets.fromLTRB(20, 26, 20, 28), children: [
            const Icon(Icons.star_border_rounded, size: 40, color: _amber400),
            const SizedBox(height: 8),
            Text(_l('page_title'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 24, height: 1.3, fontWeight: FontWeight.w800, color: _slate900)),
            const SizedBox(height: 6),
            Text(_l('page_subtitle'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, color: _slate500)),
            const SizedBox(height: 32),
            if (!payOn) _banner(Icons.error_outline_rounded, _slate500, Hm.slate50, Hm.slate200, Lang.t('dashboard', 'membership_payment_disabled'), _slate700),
            if (carry?['enabled'] == true && _n(carry?['count']) > 0)
              _banner(Icons.card_giftcard_rounded, _amber600, _amber50, _amber300, _l(carry!['is_active'] == true ? 'carryover_active' : 'carryover_expired').replaceAll(':n', num2(_n(carry['count']).toInt())), const Color(0xFF78350F)),
            if (active)
              _banner(Icons.check_circle_outline_rounded, _ok600, _ok50, _ok200, '${cur['plan'] ?? ''} — ${_l('cta_current_plan')}', _ok800,
                  sub: cur['expires'] == null ? null : Lang.t('dashboard', 'plan_expires').replaceAll(':date', num2(cur['expires'])), subColor: _ok600),
            if (pay?['status'] == 'pending')
              _banner(Icons.schedule_rounded, _amber600, _amber50, _amber200, _l('payment_pending'), _amber800,
                  sub: '${pay!['plan_name']} — ${_money(pay['amount'])}',
                  subColor: const Color(0xFFB45309),
                  action: pay['is_submitted'] == true ? null : OutlinedButton(
                    onPressed: () { tap(); _buy('${pay['plan_name']}', _n(pay['amount']), txn: '${pay['transaction_no']}'); },
                    style: OutlinedButton.styleFrom(foregroundColor: _slate700, backgroundColor: Colors.white, side: const BorderSide(color: Color(0xFFCBD5E1)), shape: const StadiumBorder(), padding: const EdgeInsets.symmetric(horizontal: 14)),
                    child: Text(_l('complete_payment'), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  )),
            if (plans.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 48),
                child: Column(children: [const Icon(Icons.star_border_rounded, size: 40, color: Hm.slate200), const SizedBox(height: 12), Text(_l('plans_empty'), textAlign: TextAlign.center, style: const TextStyle(color: _slate500))]),
              )
            else ...[
              if (durs.length > 1) _tabs(durs),
              for (final p in shown) _planCard(p, isCur(p)),
              const SizedBox(height: 8),
              _matrix(shown, isCur),
              if (_plan == null)
                Padding(
                  padding: const EdgeInsets.only(top: 24),
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [const Icon(Icons.error_outline_rounded, size: 16, color: _slate500), const SizedBox(width: 6), Flexible(child: Text(_l('select_plan_hint'), style: const TextStyle(fontSize: 14, color: _slate500)))]),
                ),
            ],
            if (packs.isNotEmpty || credits > 0) ..._packSection(credits),
          ]),
        ),
      ),
      if (_plan != null || _pack != null) _checkoutBar(isCur, active),
    ]);
  }

  Widget _banner(IconData icon, Color iconColor, Color bg, Color line, String text, Color color, {String? sub, Color? subColor, Widget? action}) => Container(
        margin: const EdgeInsets.only(bottom: 24),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 15),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: line)),
        child: Row(children: [
          Icon(icon, size: 22, color: iconColor),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(text, style: TextStyle(fontSize: 14.5, height: 1.45, fontWeight: FontWeight.w600, color: color)),
              if (sub != null) Padding(padding: const EdgeInsets.only(top: 1), child: Text(sub, style: TextStyle(fontSize: 12.5, color: subColor))),
              if (action != null) Padding(padding: const EdgeInsets.only(top: 8), child: action),
            ]),
          ),
        ]),
      );

  Widget _tabs(List<int> durs) => Center(
        child: Container(
          margin: const EdgeInsets.only(bottom: 30),
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: Hm.slate50, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.slate200)),
          child: FittedBox(fit: BoxFit.scaleDown, child: Row(mainAxisSize: MainAxisSize.min, children: [
            for (final m in durs)
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () {
                  tap();
                  setState(() {
                    _dur = m;
                    if (_plan != null && _n(_plan!['duration_months']) != m) _plan = null;
                  });
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 160),
                  margin: const EdgeInsets.symmetric(horizontal: 2),
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 9),
                  decoration: BoxDecoration(color: _dur == m ? Colors.white : Colors.transparent, borderRadius: BorderRadius.circular(12), boxShadow: _dur == m ? [BoxShadow(color: Colors.black.withValues(alpha: .1), blurRadius: 4, offset: const Offset(0, 1))] : null),
                  child: Text(_duration(m), style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: _dur == m ? _slate900 : _slate500)),
                ),
              ),
          ])),
        ),
      );

  Widget _planCard(Map<String, dynamic> p, bool current) {
    final sel = _plan?['id'] == p['id'], popular = p['is_popular'] == true;
    final custom = [for (final f in (p['features'] as List? ?? [])) if ('${f ?? ''}'.trim().isNotEmpty) '$f'];
    final boost = _n(p['profile_boost_hours']).toInt();
    final feats = custom.isNotEmpty ? custom : [
      '${_limit(p['contact_view_limit'])} ${_l('feature_contacts')}',
      '${_limit(p['message_limit'])} ${_l('feature_messages')}',
      if (p['priority_placement'] == true) _l('feature_priority_placement'),
      if (p['family_support'] == true) _l('feature_family_support'),
      if (boost > 0) '${num2(boost)}h ${_l('feature_boost_hours')}',
    ];
    final badge = '${p['badge'] ?? ''}';
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Stack(clipBehavior: Clip.none, children: [
        GestureDetector(
          onTap: () {
            tap();
            setState(() { _plan = sel ? null : p; _pack = null; });
          },
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: double.infinity,
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: sel ? const Color(0xFFFAFCFF) : Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(width: 2, color: sel ? Hm.primary600 : current ? _ok400 : popular ? _amber300 : Hm.slate200),
              boxShadow: sel ? [BoxShadow(color: Hm.primary600.withValues(alpha: .12), blurRadius: 14, offset: const Offset(0, 8))] : null,
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text('${p['name']}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: _slate900))),
                if (sel)
                  Container(width: 22, height: 22, decoration: const BoxDecoration(color: Hm.primary600, shape: BoxShape.circle), child: const Icon(Icons.check_rounded, size: 15, color: Colors.white))
                else if (current)
                  Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 2), decoration: BoxDecoration(color: _ok100, borderRadius: BorderRadius.circular(20)), child: Text(_l('cta_current_plan'), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF02359E)))),
              ]),
              const SizedBox(height: 14),
              FittedBox(fit: BoxFit.scaleDown, child: Row(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.baseline, textBaseline: TextBaseline.alphabetic, children: [
                Text(_money(p['price']), style: TextStyle(fontSize: 30, height: 1.2, fontWeight: FontWeight.w800, color: sel ? Hm.primary600 : current ? _ok600 : _slate900)),
                const SizedBox(width: 5),
                Text('/ ${_duration(_n(p['duration_months']).toInt())}', style: const TextStyle(fontSize: 13, color: _slate500)),
              ])),
              const SizedBox(height: 16),
              for (final f in feats)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Padding(padding: EdgeInsets.only(top: 2), child: Icon(Icons.check_circle_outline_rounded, size: 16, color: _ok500)),
                    const SizedBox(width: 8),
                    Expanded(child: Text(f, style: const TextStyle(fontSize: 13.5, height: 1.4, color: _slate600))),
                  ]),
                ),
            ]),
          ),
        ),
        if (badge.isNotEmpty)
          Positioned(
            top: -12,
            left: 0,
            right: 0,
            child: Center(
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 3),
                decoration: BoxDecoration(color: popular ? _amber500 : Hm.primary600, borderRadius: BorderRadius.circular(20)),
                child: Text(badge, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
              ),
            ),
          ),
      ]),
    );
  }

  Widget _matrix(List<Map<String, dynamic>> plans, bool Function(Map) isCur) {
    Widget cell(Widget w) => Padding(padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 12), child: Center(child: w));
    Widget limit(dynamic v) => Text(_limit(v), textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: _n(v) == 0 ? _ok600 : _slate700));
    Widget yes(dynamic v) => v == true ? const Icon(Icons.check_rounded, size: 17, color: _ok500) : const Icon(Icons.close_rounded, size: 16, color: Color(0xFFCBD5E1));
    TableRow row(String label, Widget Function(Map p) render, {bool last = false}) => TableRow(
          decoration: last ? null : const BoxDecoration(border: Border(bottom: BorderSide(color: Hm.slate100))),
          children: [
            Padding(padding: const EdgeInsets.fromLTRB(16, 12, 4, 12), child: Text(label, style: const TextStyle(fontSize: 12.5, height: 1.35, fontWeight: FontWeight.w500, color: _slate600))),
            for (final p in plans) cell(render(p)),
          ],
        );
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Hm.slate200)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: const BoxDecoration(color: Hm.slate50, border: Border(bottom: BorderSide(color: Hm.slate100))),
          child: Text(_l('matrix_title'), style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: _slate700)),
        ),
        Table(
          defaultVerticalAlignment: TableCellVerticalAlignment.middle,
          columnWidths: const {0: FlexColumnWidth(1.5)},
          children: [
            TableRow(decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Hm.slate100))), children: [
              Padding(padding: const EdgeInsets.fromLTRB(16, 12, 4, 12), child: Text(_l('matrix_feature'), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: _slate500))),
              for (final p in plans)
                cell(Column(children: [
                  Text('${p['name']}', textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: isCur(p) ? const Color(0xFF02359E) : _slate500)),
                  if (isCur(p)) Text('(${_l('cta_current_plan')})', textAlign: TextAlign.center, style: const TextStyle(fontSize: 10.5, color: _ok600)),
                ])),
            ]),
            row(_l('feature_contacts'), (p) => limit(p['contact_view_limit'])),
            row(_l('feature_messages'), (p) => limit(p['message_limit'])),
            row(_l('feature_boost_hours'), (p) => _n(p['profile_boost_hours']) > 0 ? Text('${num2(_n(p['profile_boost_hours']).toInt())}h', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: _slate700)) : yes(false)),
            row(_l('feature_priority_placement'), (p) => yes(p['priority_placement'])),
            row(_l('feature_family_support'), (p) => yes(p['family_support']), last: true),
          ],
        ),
      ]),
    );
  }

  /// Pay-per-profile packs: contact views without a membership.
  List<Widget> _packSection(int credits) => [
        const SizedBox(height: 44),
        const Divider(height: 1, color: Hm.slate200),
        const SizedBox(height: 32),
        Text(_l('packs_title'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: _slate900)),
        const SizedBox(height: 4),
        Text(_l('packs_subtitle'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, height: 1.5, color: _slate500)),
        const SizedBox(height: 22),
        if (credits > 0)
          Container(
            margin: const EdgeInsets.only(bottom: 20),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(color: _ok50, borderRadius: BorderRadius.circular(12), border: Border.all(color: _ok200)),
            child: Text(_l('pack_credits_banner').replaceAll(':n', num2(credits)), textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: _ok800)),
          ),
        for (final k in packs) _packCard(k),
      ];

  Widget _packCard(Map<String, dynamic> k) {
    final on = _pack?['id'] == k['id'], popular = k['is_popular'] == true;
    final n = _n(k['profile_count']).toInt(), price = _n(k['price']);
    Widget line(String s) => Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Row(children: [const Icon(Icons.check_rounded, size: 17, color: _ok500), const SizedBox(width: 6), Expanded(child: Text(s, style: const TextStyle(fontSize: 13.5, color: _slate600)))]),
        );
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Stack(clipBehavior: Clip.none, children: [
        GestureDetector(
          onTap: () {
            tap();
            setState(() { _pack = on ? null : k; _plan = null; });
          },
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(width: 2, color: on ? Hm.primary600 : popular ? _amber300 : Hm.slate200)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${k['name']}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: _slate500)),
              const SizedBox(height: 2),
              Text(n == 1 ? _l('pack_one_profile') : _l('pack_profiles_label').replaceAll(':n', num2(n)), style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w800, color: _slate900)),
              const SizedBox(height: 4),
              Text(_money(price), style: const TextStyle(fontSize: 29, height: 1.2, fontWeight: FontWeight.w800, color: Hm.primary700)),
              if (n > 1) Text(_l('pack_per_profile').replaceAll(':p', num2((price / n).round())), style: const TextStyle(fontSize: 12.5, color: _slate500)),
              const SizedBox(height: 8),
              line(_l('pack_contact_all')),
              line(_l('pack_no_expiry')),
              if ('${k['description'] ?? ''}'.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text('${k['description']}', style: const TextStyle(fontSize: 13.5, color: _slate500))),
              Container(
                width: double.infinity,
                margin: const EdgeInsets.only(top: 16),
                padding: const EdgeInsets.symmetric(vertical: 9),
                decoration: BoxDecoration(color: on ? Hm.primary600 : Hm.slate100, borderRadius: BorderRadius.circular(8)),
                child: Text(_l(on ? 'pack_selected' : 'pack_buy'), textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: on ? Colors.white : _slate700)),
              ),
            ]),
          ),
        ),
        if (popular)
          Positioned(top: -10, left: 16, child: Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 3), decoration: BoxDecoration(color: _amber500, borderRadius: BorderRadius.circular(20)), child: const Icon(Icons.star_rounded, size: 14, color: Colors.white))),
      ]),
    );
  }

  /// The website's checkout button, kept in view at the bottom once something is selected.
  Widget _checkoutBar(bool Function(Map) isCur, bool active) {
    final item = (_plan ?? _pack)!;
    final price = _n(item['price']);
    final label = _plan == null ? _l('pack_buy') : _l(isCur(item) ? 'cta_renew_plan' : active ? 'cta_upgrade_now' : 'cta_choose_plan');
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 10),
      decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: Hm.slate200))),
      child: Opacity(
        opacity: payOn ? 1 : .5,
        child: GestureDetector(
          onTap: payOn ? () { tap(); _buy('${item['name']}', price, checkout: {_plan == null ? 'pack_id' : 'plan_id': item['id']}); } : null,
          child: Container(
            height: 52,
            alignment: Alignment.center,
            decoration: BoxDecoration(gradient: const LinearGradient(colors: [_amber500, Color(0xFFF97316)]), borderRadius: BorderRadius.circular(26), boxShadow: [BoxShadow(color: _amber500.withValues(alpha: .25), blurRadius: 12, offset: const Offset(0, 5))]),
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: FittedBox(fit: BoxFit.scaleDown, child: Text('$label — ${_money(price)}', style: const TextStyle(color: Colors.white, fontSize: 16.5, fontWeight: FontWeight.w700))),
          ),
        ),
      ),
    );
  }
}
