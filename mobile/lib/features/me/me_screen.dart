import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';

class MeScreen extends StatelessWidget {
  const MeScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.edit_note_rounded, 'edit_biodata', '/wizard', Hm.primary700),
      (Icons.photo_library_outlined, 'my_photos', '/photos', Hm.primary700),
      (Icons.favorite_border_rounded, 'favorites', '/favorites', Hm.love600),
      (Icons.history_rounded, 'contact_history', '/contacts', Hm.primary700),
      (Icons.card_giftcard_rounded, 'referral', '/referral', Hm.love600),
      (Icons.notifications_none_rounded, 'notifications', '/notifications', Hm.primary700),
      (Icons.settings_outlined, 'settings', '/settings', Hm.slate500),
    ];
    return Scaffold(
      body: ListView(padding: EdgeInsets.zero, children: [
        Container(
          padding: EdgeInsets.fromLTRB(20, MediaQuery.of(context).padding.top + 20, 20, 28),
          decoration: const BoxDecoration(
            gradient: Hm.brandGradient,
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(32)),
          ),
          child: Column(children: [
            Row(children: [
              Stack(children: [
                Container(
                  padding: const EdgeInsets.all(3),
                  decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                  child: Avatar(members[2], size: 78, radius: 39),
                ),
                Positioned(
                  right: 0,
                  bottom: 0,
                  child: Container(
                    padding: const EdgeInsets.all(5),
                    decoration: const BoxDecoration(color: Hm.love600, shape: BoxShape.circle),
                    child: const Icon(Icons.camera_alt_rounded, size: 14, color: Colors.white),
                  ),
                ),
              ]),
              const SizedBox(width: 16),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(isBn ? 'শফিকুল ইসলাম' : 'Shafiqul Islam', style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 3),
                  Text('HM000016', style: TextStyle(color: Colors.white.withValues(alpha: .85), letterSpacing: .8, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  Row(children: [
                    Pill(t('verified'), bg: Colors.white.withValues(alpha: .2), fg: Colors.white, icon: Icons.verified_rounded),
                    const SizedBox(width: 6),
                    Pill(t('mode_general'), bg: Colors.white.withValues(alpha: .2), fg: Colors.white),
                  ]),
                ]),
              ),
            ]),
            const SizedBox(height: 20),
            Row(children: [
              _stat(num2(128), isBn ? 'প্রোফাইল ভিউ' : 'Views'),
              _stat(num2(14), isBn ? 'আগ্রহ' : 'Interests'),
              _stat('${num2(68)}%', isBn ? 'সম্পূর্ণ' : 'Complete'),
            ]),
          ]),
        ),
        const SizedBox(height: 14),
        for (var i = 0; i < items.length; i++)
          GestureDetector(
            onTap: () {
              tap();
              context.push(items[i].$3);
            },
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 5),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: Hm.softShadow),
              child: Row(children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(color: items[i].$4.withValues(alpha: .1), borderRadius: BorderRadius.circular(12)),
                  child: Icon(items[i].$1, color: items[i].$4, size: 22),
                ),
                const SizedBox(width: 14),
                Expanded(child: Text(t(items[i].$2), style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600))),
                const Icon(Icons.chevron_right_rounded, color: Hm.slate400),
              ]),
            ),
          ).animate().fadeIn(delay: (50 * i).ms).slideX(begin: .06, end: 0),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
          child: OutlinedButton.icon(
            onPressed: () => context.go('/login'),
            icon: const Icon(Icons.logout_rounded),
            label: Text(t('logout')),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size.fromHeight(52),
              foregroundColor: Colors.red,
              side: const BorderSide(color: Color(0xFFFECACA)),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            ),
          ),
        ),
      ]),
    );
  }

  Widget _stat(String v, String l) => Expanded(
        child: Column(children: [
          Text(v, style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w700)),
          Text(l, style: TextStyle(color: Colors.white.withValues(alpha: .8), fontSize: 12.5)),
        ]),
      );
}
