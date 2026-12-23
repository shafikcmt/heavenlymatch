import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../profile/profile_sections.dart' show Lang;

/// The website's "send message" window (ComposeModal): text box, quick messages,
/// gift grid, send. Returns true when something was sent.
Future<bool> showComposeSheet(BuildContext context, Member m) async {
  await Lang.load();
  if (!context.mounted) return false;
  final r = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
    builder: (_) => _ComposeSheet(m),
  );
  return r == true;
}

class _ComposeSheet extends StatefulWidget {
  final Member m;
  const _ComposeSheet(this.m);
  @override
  State<_ComposeSheet> createState() => _ComposeSheetState();
}

class _ComposeSheetState extends State<_ComposeSheet> {
  final _ctl = TextEditingController();
  List<Map<String, dynamic>> gifts = [];
  int? giftId;
  bool busy = false;
  Map<String, dynamic>? offer;

  String l(String k) => Lang.t('dashboard', k);

  @override
  void initState() {
    super.initState();
    _ctl.addListener(() => setState(() {}));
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

  void _buyInfo(Map<String, dynamic> g) {
    showDialog<void>(
      context: context,
      builder: (_) => AlertDialog(
        title: Text('${g['emoji']}  ${isBn ? g['name_bn'] : g['name_en']}'),
        content: Text(isBn ? 'গিফট কিনতে ৳${g['price']} পেমেন্ট লাগে, যা ওয়েবসাইট থেকে করতে হয়। কেনা হলে এখানে "জমা আছে" দেখাবে।' : 'A gift costs ৳${g['price']}, paid on the website. Once approved it shows here as owned.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: Text(isBn ? 'বন্ধ' : 'Close')),
          TextButton(onPressed: () { Navigator.pop(context); launchUrl(Uri.parse('https://heavenlymatch.net/profile/${widget.m.id}'), mode: LaunchMode.externalApplication); }, child: Text(isBn ? 'ওয়েবসাইট খুলুন' : 'Open website')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final name = isBn ? widget.m.nameBn : widget.m.nameEn;
    final sorted = [...gifts]..sort((a, b) => ((b['owned'] ?? 0) as int).compareTo((a['owned'] ?? 0) as int));
    final picked = gifts.where((g) => g['id'] == giftId).firstOrNull;
    final canSend = !busy && (_ctl.text.trim().isNotEmpty || giftId != null);
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(l('compose_title').replaceAll(':name', name), maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Hm.ink))),
            IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded, color: Hm.slate400)),
          ]),
          const SizedBox(height: 6),
          if (gifts.isNotEmpty) ...[
            Container(
              padding: const EdgeInsets.fromLTRB(12, 12, 0, 12),
              decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFFFFF7ED), Color(0xFFFDF2F8)]), borderRadius: BorderRadius.circular(18), border: Border.all(color: const Color(0xFFFBD5E1))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  const Icon(Icons.card_giftcard_rounded, size: 19, color: Hm.love600),
                  const SizedBox(width: 8),
                  Text(l('compose_gift'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Hm.ink)),
                  const SizedBox(width: 8),
                  Flexible(child: Text(isBn ? 'একটি উপহারে মন জয় করুন' : 'Win a heart with a gift', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Hm.stone500))),
                ]),
                const SizedBox(height: 10),
                SizedBox(
                  height: 118,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.only(right: 12),
                    itemCount: sorted.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (_, i) => SizedBox(width: 96, child: _giftTile(sorted[i])),
                  ),
                ),
              ]),
            ),
            const SizedBox(height: 12),
          ],
          TextField(
            controller: _ctl,
            minLines: 2,
            maxLines: 4,
            maxLength: 2000,
            buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
            decoration: InputDecoration(hintText: l('compose_ph'), contentPadding: const EdgeInsets.all(14), border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFCBD5E1))), enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFCBD5E1)))),
          ),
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
          if (offer != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFFDE68A))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('${offer!['message']}', style: const TextStyle(color: Color(0xFF78350F), fontSize: 13.5, height: 1.45)),
                const SizedBox(height: 8),
                GestureDetector(
                  onTap: () => launchUrl(Uri.parse('${offer!['url']}'), mode: LaunchMode.externalApplication),
                  child: Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9), decoration: BoxDecoration(color: Hm.primary700, borderRadius: BorderRadius.circular(10)), child: Text(l('coupon_buy_btn').replaceAll(':price', '${offer!['price']}'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13))),
                ),
              ]),
            ),
          ],
          const SizedBox(height: 16),
          Opacity(opacity: canSend ? 1 : .5, child: SolidButton(picked == null ? l('compose_send') : '${picked['emoji']}  ${l('compose_send')}', icon: Icons.send_outlined, color: Hm.primary600, height: 50, radius: 14, onTap: canSend ? _send : null)),
        ]),
      ),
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
          _buyInfo(g);
        }
      },
      child: Container(
        padding: const EdgeInsets.fromLTRB(6, 10, 6, 8),
        decoration: BoxDecoration(color: sel ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: sel ? Hm.primary600 : (owned > 0 ? const Color(0xFF86EFAC) : Hm.slate200), width: sel ? 2 : 1.2)),
        child: Column(children: [
          Text('${g['emoji']}', style: const TextStyle(fontSize: 34, height: 1.1)),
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
