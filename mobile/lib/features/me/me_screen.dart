import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';

class MeScreen extends StatelessWidget {
  const MeScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.edit_note_rounded, 'edit_biodata', '/wizard', Hm.primary700),
      (Icons.mail_outline_rounded, 'tab_interests', '/interests', Hm.love600),
      (Icons.photo_library_outlined, 'my_photos', '/photos', Hm.primary700),
      (Icons.favorite_border_rounded, 'favorites', '/favorites', Hm.love600),
      (Icons.visibility_outlined, 'who_viewed', '/who-viewed', Hm.primary700),
      (Icons.history_rounded, 'contact_history', '/contacts', Hm.primary700),
      (Icons.lock_open_rounded, 'contact_requests', '/contact-requests', Hm.primary700),
      (Icons.card_giftcard_rounded, 'referral', '/referral', Hm.love600),
      (Icons.notifications_none_rounded, 'notifications', '/notifications', Hm.primary700),
      (Icons.settings_outlined, 'settings', '/settings', Hm.slate500),
    ];
    return ListView(padding: const EdgeInsets.fromLTRB(0, 8, 0, 0), children: [
        Padding(padding: const EdgeInsets.fromLTRB(14, 14, 14, 12), child: Text(t('my_profile'), style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800))),
        Container(
          decoration: const BoxDecoration(color: Colors.white, border: Border.symmetric(horizontal: BorderSide(color: Hm.line))),
          clipBehavior: Clip.antiAlias,
          child: Column(children: [
            Container(
              height: 250,
              width: double.infinity,
              color: const Color(0xFFF5F5F4),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                const Icon(Icons.photo_camera_outlined, size: 44, color: Hm.slate400),
                const SizedBox(height: 10),
                Text(t('no_photo'), style: const TextStyle(color: Hm.stone500, fontSize: 14)),
                const SizedBox(height: 14),
                SizedBox(width: 200, child: SolidButton(t('upload_photo'), icon: Icons.photo_camera_outlined, height: 46, radius: 23, onTap: () => context.push('/photos'))),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Row(children: [
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${Api.me?['name'] ?? ''}', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  Text('${Api.me?['registration_id'] ?? ''}', style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700)),
                ])),
                if (Api.me?['identity_status'] == 'verified')
                  Pill(t('verified'), icon: Icons.verified_rounded)
                else
                  GestureDetector(
                    onTap: () => launchUrl(Uri.parse('https://heavenlymatch.net/verify/identity'), mode: LaunchMode.externalApplication),
                    child: Pill(isBn ? 'যাচাই করুন' : 'Verify ID', icon: Icons.shield_outlined),
                  ),
              ]),
            ),
          ]),
        ).animate().fadeIn(duration: 400.ms).slideY(begin: .06, end: 0),
        const SizedBox(height: 10),
        for (var i = 0; i < items.length; i++)
          GestureDetector(
            onTap: () {
              tap();
              context.push(items[i].$3);
            },
            child: Container(
              margin: EdgeInsets.zero,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
              decoration: const BoxDecoration(color: Colors.white, border: Border(bottom: BorderSide(color: Hm.slate100))),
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
          padding: const EdgeInsets.fromLTRB(12, 14, 12, 24),
          child: OutlinedButton.icon(
            onPressed: () async {
              await Api.logout();
              if (context.mounted) context.go('/login');
            },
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
    ]);
  }
}
