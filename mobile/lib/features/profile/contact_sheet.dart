import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../pay/pay_sheet.dart';
import 'package:go_router/go_router.dart';
import '../../data/live.dart';
import '../../widgets/common.dart';

String _l(String bn, String en) => isBn ? bn : en;

/// Contact-details flow: confirm (a reveal uses quota) → reveal → show numbers / request status / upgrade notice.
/// [onRevealed] runs once the numbers are shown, so the profile page can keep them open.
Future<void> showContactSheet(BuildContext context, String registrationId, {VoidCallback? onRevealed}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _ContactSheet(registrationId, onRevealed: onRevealed),
  );
}

/// Contact details kept open on the profile page. Use it ONLY for profiles whose contact
/// was already viewed (`contactViewed`): loading it for any other profile would spend a
/// contact view / coupon without asking the member.
class ContactDetailsCard extends StatelessWidget {
  final String id;
  const ContactDetailsCard(this.id, {super.key});
  @override
  Widget build(BuildContext context) => _ContactSheet(id, inline: true);
}

class _ContactSheet extends StatefulWidget {
  final String id;
  final bool inline;
  final VoidCallback? onRevealed;
  const _ContactSheet(this.id, {this.inline = false, this.onRevealed});
  @override
  State<_ContactSheet> createState() => _ContactSheetState();
}

class _ContactSheetState extends State<_ContactSheet> {
  bool asked = false, busy = false;
  int status = 0;
  Map<String, dynamic>? res;
  String? err;

  @override
  void initState() {
    super.initState();
    if (widget.inline) _go();
  }

  void _close() {
    if (!widget.inline) Navigator.pop(context);
  }

  Future<void> _go() async {
    setState(() {
      asked = true;
      busy = true;
      err = null;
    });
    try {
      final r = await LiveContact.reveal(widget.id);
      if (mounted) {
        setState(() {
          status = r.$1;
          res = r.$2;
        });
        if (r.$1 == 200 && r.$2['request'] == null) widget.onRevealed?.call();
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => err = e.status == 0 ? _l('ইন্টারনেট সংযোগ নেই', 'No internet connection') : e.message);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget _body() {
    if (!asked) {
      return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(_l('যোগাযোগের তথ্য দেখতে আপনার প্ল্যানের একটি কোটা খরচ হবে। একবার দেখলে সেই প্রোফাইল আবার দেখতে খরচ লাগে না।', 'Viewing contact details uses one of your plan\'s contact views. Once viewed, you can see it again for free.'), style: const TextStyle(color: Hm.stone500, height: 1.4)),
        const SizedBox(height: 16),
        SolidButton(t('unlock_contact'), color: Hm.primary700, onTap: _go),
      ]);
    }
    if (busy) return const Padding(padding: EdgeInsets.symmetric(vertical: 30), child: Center(child: CircularProgressIndicator()));
    if (err != null) {
      return Column(children: [Text(err!, style: const TextStyle(color: Hm.red)), const SizedBox(height: 12), SolidButton(_l('আবার চেষ্টা করুন', 'Retry'), color: Hm.primary700, onTap: _go)]);
    }
    final r = res!;
    if (status == 402) {
      final limit = r['limit_reached'] == true;
      return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [const Icon(Icons.lock_rounded, color: Hm.amber500), const SizedBox(width: 8), Expanded(child: Text(limit ? _l('আপনার প্ল্যানের কনট্যাক্ট দেখার সীমা শেষ।', 'You have reached your plan\'s contact-view limit.') : '${r['message'] ?? t('contact_locked')}', style: const TextStyle(height: 1.4)))]),
        const SizedBox(height: 14),
        if (!limit && r['coupon'] == 'contact')
          SolidButton(_l('কুপন কিনুন ৳${num2(r['price'] ?? 200)}', 'Buy coupon ৳${r['price'] ?? 200}'), icon: Icons.shopping_bag_outlined, color: Hm.primary700, onTap: () async {
            final ok = await showPaySheet(context, title: _l('কনট্যাক্ট কুপন', 'Contact coupon'), subtitle: widget.id, price: (r['price'] ?? 200) as num, checkout: {'coupon': 'contact', 'target_id': widget.id});
            if (ok && mounted) _close();
          })
        else
          SolidButton(_l('প্ল্যান দেখুন', 'See plans'), icon: Icons.workspace_premium_outlined, color: Hm.primary700, onTap: () {
            _close();
            GoRouter.of(context).go('/upgrade');
          }),
      ]);
    }
    if (r['request'] != null) {
      return Row(children: [const Icon(Icons.hourglass_top_rounded, color: Hm.primary700), const SizedBox(width: 10), Expanded(child: Text('${r['notice'] ?? ''}', style: const TextStyle(height: 1.4)))]);
    }
    final groups = (r['groups'] as List?) ?? [];
    if (groups.isEmpty) return Text(_l('কোনো যোগাযোগের তথ্য পাওয়া যায়নি।', 'No contact details available.'), style: const TextStyle(color: Hm.stone500));
    final q = r['quota'] as Map?;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      for (final g in groups) ...[
        if ((g['title'] ?? '').toString().isNotEmpty || (g['subtitle'] ?? '').toString().isNotEmpty)
          Padding(padding: const EdgeInsets.only(bottom: 6), child: Text([g['title'], g['subtitle']].where((x) => x != null && '$x'.isNotEmpty).join(' · '), style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.stone500))),
        for (final c in (g['contacts'] as List))
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
            decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(14)),
            child: Row(children: [
              Icon(c['kind'] == 'email' ? Icons.mail_outline_rounded : c['kind'] == 'whatsapp' ? Icons.chat_rounded : Icons.phone_outlined, color: Hm.primary700, size: 20),
              const SizedBox(width: 10),
              Expanded(child: SelectableText('${c['value']}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600))),
              IconButton(
                icon: const Icon(Icons.copy_rounded, size: 19),
                onPressed: () {
                  Clipboard.setData(ClipboardData(text: '${c['value']}'));
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('copy'))));
                },
              ),
            ]),
          ),
      ],
      if (q != null && q['unlimited'] != true && q['remaining'] != null) Text(_l('এই প্ল্যানে আর ${num2(q['remaining'])}টি কনট্যাক্ট দেখা বাকি', '${q['remaining']} contact views left on your plan'), style: const TextStyle(fontSize: 12.5, color: Hm.stone500)),
    ]);
  }

  @override
  Widget build(BuildContext context) => widget.inline ? _card() : Container(
        padding: EdgeInsets.fromLTRB(20, 20, 20, 24 + MediaQuery.of(context).padding.bottom),
        decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t('contact_sec'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          _body(),
        ]),
      );

  Widget _card() => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const Icon(Icons.check_circle_outline_rounded, color: Hm.primary700, size: 22),
            const SizedBox(width: 10),
            Expanded(child: Text(t('contact_sec'), style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800, color: Hm.ink))),
          ]),
          const SizedBox(height: 12),
          _body(),
        ]),
      );
}
