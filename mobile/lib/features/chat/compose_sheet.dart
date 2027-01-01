import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../pay/pay_sheet.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../profile/profile_sections.dart' show Lang;

/// The website's "send message" window (ComposeModal): text box, quick messages,
/// gift grid, send. Returns true when something was sent.
Future<bool> showComposeSheet(BuildContext context, Member m, {Object? chatId}) async {
  await Lang.load();
  if (!context.mounted) return false;
  final r = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
    builder: (_) => _ComposeSheet(m, chatId),
  );
  return r == true;
}

class _ComposeSheet extends StatefulWidget {
  final Member m;
  final Object? chatId;
  const _ComposeSheet(this.m, this.chatId);
  @override
  State<_ComposeSheet> createState() => _ComposeSheetState();
}

class _ComposeSheetState extends State<_ComposeSheet> {
  final _ctl = TextEditingController();
  List<Map<String, dynamic>> gifts = [];
  int? giftId;
  bool busy = false;
  Map<String, dynamic>? offer;
  Map<String, dynamic>? last; // my previous message to this member + read state
  Object? chatId;

  String l(String k) => Lang.t('dashboard', k);

  @override
  void initState() {
    super.initState();
    chatId = widget.chatId;
    _ctl.addListener(() => setState(() {}));
    Api.get('/v1/compose/status/${widget.m.id}').then((r) {
      if (!mounted) return;
      setState(() {
        last = r['last'] == null ? null : Map<String, dynamic>.from(r['last']);
        chatId ??= r['conversation_id'];
      });
    }, onError: (_) {});
    Api.get('/v1/gifts').then((r) {
      if (mounted) setState(() => gifts = [for (final g in r['gifts'] as List) Map<String, dynamic>.from(g)]);
    }, onError: (_) {});
  }

  @override
  void dispose() {
    _ctl.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    setState(() { busy = true; offer = null; });
    try {
      await Api.post('/v1/compose/send', {'target_id': widget.m.id, 'body': _ctl.text.trim(), if (giftId != null) 'gift_id': giftId});
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(l('compose_sent')), behavior: SnackBarBehavior.floating));
      Navigator.pop(context, true);
    } on ApiException catch (e) {
      if (e.status == 402 && e.data is Map && (e.data as Map)['coupon'] != null) {
        if (mounted) setState(() => offer = Map<String, dynamic>.from(e.data as Map));
      } else if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message), behavior: SnackBarBehavior.floating));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> _buyGift(Map<String, dynamic> g) async {
    final ok = await showPaySheet(context, title: '${g['emoji']}  ${isBn ? g['name_bn'] : g['name_en']}', subtitle: isBn ? 'গিফটের মূল্য' : 'Gift price', price: g['price'] as num, giftId: g['id'] as int);
    if (ok && mounted) {
      final r = await Api.get('/v1/gifts');
      if (mounted) setState(() => gifts = [for (final x in r['gifts'] as List) Map<String, dynamic>.from(x)]);
    }
  }

  Future<void> _buyCoupon() async {
    final o = offer!;
    final kind = '${o['coupon'] ?? 'chat'}';
    final ok = await showPaySheet(
      context,
      title: isBn ? (kind == 'chat' ? 'মেসেজ কুপন' : 'কনট্যাক্ট কুপন') : (kind == 'chat' ? 'Message coupon' : 'Contact coupon'),
      subtitle: widget.m.id,
      price: (o['price'] ?? 100) as num,
      checkout: {'coupon': kind, 'target_id': widget.m.id},
    );
    if (ok && mounted) setState(() => offer = null);
  }

  @override
  Widget build(BuildContext context) {
    final name = isBn ? widget.m.nameBn : widget.m.nameEn;
    final picked = gifts.where((g) => g['id'] == giftId).firstOrNull;
    final canSend = !busy && (_ctl.text.trim().isNotEmpty || giftId != null);
    final sheet = Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(l('compose_title').replaceAll(':name', name), maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Hm.ink))),
            IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded, color: Hm.slate400)),
          ]),
          if (chatId != null)
            GestureDetector(
              onTap: () {
                final id = chatId;
                Navigator.pop(context);
                GoRouter.of(context).push('/chat/$id');
              },
              child: Padding(padding: const EdgeInsets.only(bottom: 8), child: Row(mainAxisSize: MainAxisSize.min, children: [const Icon(Icons.history_rounded, size: 16, color: Hm.primary600), const SizedBox(width: 5), Text(isBn ? 'আগের চ্যাট দেখুন' : 'View previous chat', style: const TextStyle(color: Hm.primary600, fontWeight: FontWeight.w700, fontSize: 13.5))])),
            ),
          if (last != null) _lastStatus(),
          const SizedBox(height: 6),
          Stack(children: [
          TextField(
            controller: _ctl,
            minLines: 5,
            maxLines: 8,
            maxLength: 2000,
            buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
            decoration: InputDecoration(hintText: l('compose_ph'), contentPadding: const EdgeInsets.fromLTRB(14, 14, 14, 58), border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFCBD5E1))), enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFCBD5E1)))),
          ),
          Positioned(
            right: 8,
            bottom: 8,
            child: GestureDetector(
              onTap: canSend ? () { tap(); _send(); } : null,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                height: 42,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                decoration: BoxDecoration(color: canSend ? Hm.primary600 : Hm.slate200, borderRadius: BorderRadius.circular(21)),
                child: busy
                    ? const SizedBox(width: 42, child: Center(child: SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))))
                    : Row(mainAxisSize: MainAxisSize.min, children: [
                        Text(picked == null ? l('compose_send') : '${picked['emoji']}  ${l('compose_send')}', style: TextStyle(color: canSend ? Colors.white : Hm.slate400, fontWeight: FontWeight.w700)),
                        const SizedBox(width: 6),
                        Icon(Icons.send_rounded, size: 17, color: canSend ? Colors.white : Hm.slate400),
                      ]),
              ),
            ),
          ),
          ]),
          const SizedBox(height: 14),
          Text(l('compose_suggest'), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Hm.slate400)),
          const SizedBox(height: 8),
          SizedBox(
            height: 74,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: 5,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (_, i) {
                final s = l('sug_${i + 1}');
                return GestureDetector(
                  onTap: () { tap(); _ctl.text = s; _ctl.selection = TextSelection.collapsed(offset: s.length); },
                  child: Container(
                    width: 220,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                    decoration: BoxDecoration(color: Hm.slate50, borderRadius: BorderRadius.circular(14), border: Border.all(color: Hm.slate200)),
                    child: Text(s, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Color(0xFF334155), height: 1.35)),
                  ),
                );
              },
            ),
          ),
          if (gifts.isNotEmpty) ...[
            const SizedBox(height: 14),
            Row(children: [
              const Icon(Icons.card_giftcard_rounded, size: 15, color: Hm.slate400),
              const SizedBox(width: 6),
              Text(l('compose_gift'), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Hm.slate400)),
            ]),
            const SizedBox(height: 8),
            LayoutBuilder(builder: (_, c) {
              final w = (c.maxWidth - 16) / 3;
              return Wrap(spacing: 8, runSpacing: 8, children: [for (final g in gifts) SizedBox(width: w, child: _giftTile(g))]);
            }),
          ],
        ]),
      ),
    );
    return Stack(children: [
      sheet,
      if (offer != null)
        Positioned(
          left: 14,
          right: 14,
          bottom: MediaQuery.of(context).viewInsets.bottom + 78,
          child: Material(
            elevation: 10,
            shadowColor: Colors.black45,
            borderRadius: BorderRadius.circular(16),
            color: const Color(0xFFFFFBEB),
            child: Container(
              padding: const EdgeInsets.fromLTRB(14, 12, 6, 12),
              decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFFDE68A))),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('${offer!['message']}', style: const TextStyle(color: Color(0xFF78350F), fontSize: 13.5, height: 1.45)),
                    const SizedBox(height: 8),
                    GestureDetector(
                      onTap: _buyCoupon,
                      child: Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9), decoration: BoxDecoration(color: Hm.primary700, borderRadius: BorderRadius.circular(10)), child: Text(l('coupon_buy_btn').replaceAll(':price', '${offer!['price']}'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13))),
                    ),
                  ]),
                ),
                IconButton(visualDensity: VisualDensity.compact, onPressed: () => setState(() => offer = null), icon: const Icon(Icons.close_rounded, size: 20, color: Color(0xFF92400E))),
              ]),
            ),
          ),
        ),
    ]);
  }

  Widget _lastStatus() {
    final read = last!['read_at'] != null;
    final body = '${last!['body'] ?? ''}'.trim();
    final c = read ? Hm.emerald600 : Hm.slate400;
    return Container(
      margin: const EdgeInsets.only(bottom: 6, top: 2),
      padding: const EdgeInsets.fromLTRB(12, 9, 12, 9),
      decoration: BoxDecoration(color: read ? const Color(0xFFECFDF5) : Hm.slate50, borderRadius: BorderRadius.circular(12), border: Border.all(color: read ? const Color(0xFFA7F3D0) : Hm.slate200)),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(read ? Icons.done_all_rounded : Icons.done_rounded, size: 18, color: c),
        const SizedBox(width: 8),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(read ? (isBn ? 'আপনার আগের মেসেজটি দেখেছেন' : 'Your last message was read') : (isBn ? 'আগের মেসেজ পাঠানো হয়েছে, এখনও দেখেননি' : 'Last message sent, not read yet'), style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: read ? Hm.emerald700 : const Color(0xFF475569))),
            if (body.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text(body, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Hm.stone500, height: 1.3))),
          ]),
        ),
      ]),
    );
  }

  Widget _giftTile(Map<String, dynamic> g) {
    final owned = (g['owned'] ?? 0) as int, pending = (g['pending'] ?? 0) as int;
    final sel = giftId == g['id'];
    return GestureDetector(
      onTap: () {
        tap();
        if (owned > 0) {
          setState(() => giftId = sel ? null : g['id'] as int);
        } else {
          _buyGift(g);
        }
      },
      child: Container(
        padding: const EdgeInsets.fromLTRB(6, 10, 6, 8),
        decoration: BoxDecoration(color: sel ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: sel ? Hm.primary600 : Hm.slate200, width: sel ? 1.6 : 1)),
        child: Column(children: [
          Text('${g['emoji']}', style: const TextStyle(fontSize: 30, height: 1.1)),
          const SizedBox(height: 4),
          Text(isBn ? '${g['name_bn']}' : '${g['name_en']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF334155))),
          const SizedBox(height: 4),
          if (owned > 0)
            Text(l('gift_owned').replaceAll(':n', num2(owned)), textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Hm.emerald600))
          else
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: const Color(0xFFFEF3C7), borderRadius: BorderRadius.circular(20)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.shopping_bag_outlined, size: 11, color: Color(0xFFB45309)),
                const SizedBox(width: 3),
                Flexible(child: Text('${l('gift_buy')} ৳${num2((g['price'] as num).toInt())}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: Color(0xFFB45309)))),
              ]),
            ),
          if (pending > 0) Padding(padding: const EdgeInsets.only(top: 2), child: Text(l('gift_pending').replaceAll(':n', num2(pending)), style: const TextStyle(fontSize: 9.5, color: Hm.slate400))),
        ]),
      ),
    );
  }
}
