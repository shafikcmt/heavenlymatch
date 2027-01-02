import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';

String _l(String bn, String en) => isBn ? bn : en;

/// In-app purchase (gift, chat/contact coupon, plan, contact pack).
///
/// Works today with the website's manual mobile-money flow: pick a gateway, pay to the merchant
/// number shown, then submit the sender number + TrxID (an admin verifies). Online gateways plug in
/// later through the gateway `type` — anything other than `manual` is shown as "coming soon" until
/// its checkout step is added in [_PaySheetState._submit].
///
/// Give [txn] to finish an order that is still waiting for its payment proof, else [giftId] or [checkout] (`{plan_id}` | `{pack_id}` | `{coupon: chat|contact, target_id}`).
/// Returns true once the payment proof was submitted.
Future<bool> showPaySheet(BuildContext context, {required String title, required num price, int? giftId, Map<String, dynamic>? checkout, String? txn, String? subtitle}) async {
  final r = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
    builder: (_) => _PaySheet(title: title, subtitle: subtitle, price: price, giftId: giftId, checkout: checkout, txn: txn),
  );
  return r == true;
}

class _PaySheet extends StatefulWidget {
  final String title;
  final String? subtitle;
  final num price;
  final int? giftId;
  final Map<String, dynamic>? checkout;
  final String? txn;
  const _PaySheet({required this.title, this.subtitle, required this.price, this.giftId, this.checkout, this.txn});
  @override
  State<_PaySheet> createState() => _PaySheetState();
}

class _PaySheetState extends State<_PaySheet> {
  final _num = TextEditingController();
  final _trx = TextEditingController();
  List<Map<String, dynamic>> gateways = [];
  bool enabled = true, loaded = false, busy = false;
  int? gw;
  String? err;
  Map<String, String> fieldErr = {};

  @override
  void initState() {
    super.initState();
    Api.get('/v1/pay/options').then((r) {
      if (!mounted) return;
      setState(() {
        enabled = r['enabled'] != false;
        gateways = [for (final g in (r['gateways'] as List)) Map<String, dynamic>.from(g)];
        final first = gateways.where((g) => g['type'] == 'manual').firstOrNull;
        gw = first?['id'] as int?;
        loaded = true;
      });
    }, onError: (e) {
      if (mounted) setState(() { loaded = true; err = e is ApiException ? (e.status == 0 ? _l('ইন্টারনেট সংযোগ নেই', 'No internet connection') : e.message) : '$e'; });
    });
  }

  @override
  void dispose() {
    _num.dispose();
    _trx.dispose();
    super.dispose();
  }

  Map<String, dynamic>? get _gw => gateways.where((g) => g['id'] == gw).firstOrNull;

  Future<void> _submit() async {
    final g = _gw;
    if (g == null) return;
    setState(() { busy = true; err = null; fieldErr = {}; });
    try {
      if (widget.giftId != null) {
        await Api.post('/v1/gifts/${widget.giftId}/purchase', {'gateway_name': g['name'], 'sender_number': _num.text.trim(), 'trx_id': _trx.text.trim()});
      } else if (widget.txn != null) {
        await Api.post('/v1/pay/${widget.txn}/submit', {'sender_number': _num.text.trim(), 'external_transaction_id': _trx.text.trim()});
      } else {
        // Manual gateway: create the pending transaction, then attach the payment proof.
        // (Online gateways: create the transaction here and open its checkout instead.)
        final t = await Api.post('/v1/pay/checkout', {...?widget.checkout, 'gateway_id': g['id']});
        if (t['submitted'] != true) {
          await Api.post('/v1/pay/${t['transaction_no']}/submit', {'sender_number': _num.text.trim(), 'external_transaction_id': _trx.text.trim()});
        }
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(_l('পেমেন্ট জমা হয়েছে। যাচাইয়ের পর চালু হবে।', 'Payment submitted. It will be activated after verification.')), behavior: SnackBarBehavior.floating));
      Navigator.pop(context, true);
    } on ApiException catch (e) {
      if (!mounted) return;
      final errs = e.data is Map ? (e.data as Map)['errors'] : null;
      setState(() {
        if (errs is Map) {
          fieldErr = {for (final k in errs.keys) '$k': (errs[k] as List).first.toString()};
        }
        err = e.status == 0 ? _l('ইন্টারনেট সংযোগ নেই', 'No internet connection') : (fieldErr.isEmpty ? e.message : null);
      });
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  InputDecoration _dec(String hint, String? e) => InputDecoration(
        hintText: hint,
        errorText: e,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFCBD5E1))),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFCBD5E1))),
      );

  @override
  Widget build(BuildContext context) {
    final g = _gw;
    final ready = !busy && g != null && _num.text.trim().isNotEmpty && _trx.text.trim().isNotEmpty;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(widget.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Hm.ink))),
            IconButton(onPressed: () => Navigator.pop(context, false), icon: const Icon(Icons.close_rounded, color: Hm.slate400)),
          ]),
          Container(
            margin: const EdgeInsets.only(top: 4, bottom: 14),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFFDE68A))),
            child: Row(children: [
              Expanded(child: Text(widget.subtitle ?? _l('পরিশোধযোগ্য', 'Amount to pay'), style: const TextStyle(color: Color(0xFF78350F), fontSize: 14))),
              Text('৳${num2(widget.price % 1 == 0 ? widget.price.toInt() : widget.price)}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: Color(0xFF92400E))),
            ]),
          ),
          if (!loaded)
            const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()))
          else if (!enabled)
            _note(_l('পেমেন্ট সাময়িকভাবে বন্ধ আছে। কিছুক্ষণ পরে চেষ্টা করুন।', 'Payments are temporarily switched off. Please try again later.'))
          else if (gateways.isEmpty)
            _note(err ?? _l('পেমেন্ট মাধ্যম শীঘ্রই যুক্ত হচ্ছে।', 'Payment methods are coming soon.'))
          else ...[
            Text(_l('পেমেন্ট মাধ্যম', 'Payment method'), style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.stone500)),
            const SizedBox(height: 8),
            for (final x in gateways) _gatewayTile(x),
            if (g != null) ...[
              const SizedBox(height: 6),
              if ('${g['merchant_id'] ?? ''}'.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                  decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(14)),
                  child: Row(children: [
                    Text(_l('এই নম্বরে পাঠান: ', 'Send to: '), style: const TextStyle(color: Hm.stone500)),
                    Expanded(child: SelectableText('${g['merchant_id']}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Hm.primary700))),
                    IconButton(icon: const Icon(Icons.copy_rounded, size: 19), onPressed: () { Clipboard.setData(ClipboardData(text: '${g['merchant_id']}')); ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('copy')))); }),
                  ]),
                ),
              if ('${g['instructions'] ?? ''}'.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text('${g['instructions']}', style: const TextStyle(color: Hm.stone500, fontSize: 13.5, height: 1.45))),
              TextField(controller: _num, keyboardType: TextInputType.phone, onChanged: (_) => setState(() {}), decoration: _dec(_l('যে নম্বর থেকে টাকা পাঠিয়েছেন (01XXXXXXXXX)', 'Number you paid from (01XXXXXXXXX)'), fieldErr['sender_number'])),
              const SizedBox(height: 10),
              TextField(controller: _trx, textCapitalization: TextCapitalization.characters, onChanged: (_) => setState(() {}), decoration: _dec(_l('ট্রানজেকশন আইডি (TrxID)', 'Transaction ID (TrxID)'), fieldErr['external_transaction_id'] ?? fieldErr['trx_id'])),
            ],
            if (err != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(err!, style: const TextStyle(color: Hm.red))),
            const SizedBox(height: 16),
            Opacity(opacity: ready ? 1 : .5, child: SolidButton(busy ? _l('জমা হচ্ছে…', 'Submitting…') : _l('পেমেন্ট জমা দিন', 'Submit payment'), icon: Icons.lock_outline_rounded, color: Hm.primary600, height: 50, radius: 14, onTap: ready ? _submit : null)),
            const SizedBox(height: 8),
            Center(child: Text(_l('অ্যাডমিন যাচাই করার পর আপনার অ্যাকাউন্টে যুক্ত হবে।', 'It is added to your account once an admin verifies it.'), style: const TextStyle(fontSize: 12, color: Hm.slate400))),
          ],
        ]),
      ),
    );
  }

  Widget _note(String s) => Padding(padding: const EdgeInsets.symmetric(vertical: 18), child: Center(child: Text(s, textAlign: TextAlign.center, style: const TextStyle(color: Hm.stone500, height: 1.5))));

  Widget _gatewayTile(Map<String, dynamic> x) {
    final manual = x['type'] == 'manual';
    final sel = gw == x['id'];
    return GestureDetector(
      onTap: manual ? () { tap(); setState(() => gw = x['id'] as int); } : null,
      child: Opacity(
        opacity: manual ? 1 : .55,
        child: Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
          decoration: BoxDecoration(color: sel ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: sel ? Hm.primary600 : Hm.slate200, width: sel ? 2 : 1.2)),
          child: Row(children: [
            Icon(sel ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded, color: sel ? Hm.primary600 : Hm.slate400, size: 22),
            const SizedBox(width: 12),
            Expanded(child: Text('${x['name']}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15.5))),
            if (!manual) Pill(_l('শীঘ্রই আসছে', 'Coming soon'), bg: const Color(0xFFF1F5F9), fg: Hm.slate500),
          ]),
        ),
      ),
    );
  }
}
