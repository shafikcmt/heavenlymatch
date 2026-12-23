import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/api.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart' show tap, TierCrown, tierStyle;

class MeScreen extends StatelessWidget {
  const MeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final me = Api.me ?? const {};
    final name = '${me['name'] ?? ''}';
    final rid = '${me['registration_id'] ?? ''}';
    final premium = (me['membership'] is Map) && me['membership']['status'] == 'active';
    // Same list and order as the website's account drawer.
    final account = <(IconData, String, String)>[
      (Icons.person_outline_rounded, t('my_profile'), '/profile/$rid'),
      (Icons.phone_outlined, isBn ? 'আমি যাদের দেখেছি' : 'People I viewed', '/contacts?tab=0'),
      (Icons.phone_callback_outlined, isBn ? 'যারা আমার দেখেছে' : 'Viewed my contact', '/contacts?tab=1'),
      (Icons.manage_accounts_outlined, isBn ? 'অ্যাকাউন্ট তথ্য' : 'Account info', '/settings?s=account'),
      (Icons.shield_outlined, isBn ? 'প্রাইভেসি সেটিংস' : 'Privacy settings', '/settings?s=privacy'),
      (Icons.block_rounded, isBn ? 'ব্লক করা প্রোফাইল' : 'Blocked profiles', '/settings?s=privacy'),
      (Icons.cancel_outlined, isBn ? 'উপেক্ষা করা প্রোফাইল' : 'Ignored profiles', '/settings?s=privacy'),
      (Icons.lock_outline_rounded, isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change password', '/settings?s=password'),
      (Icons.visibility_off_outlined, isBn ? 'ডিঅ্যাক্টিভেট / প্রোফাইল হাইড' : 'Deactivate / hide profile', '/settings?s=privacy'),
    ];
    final more = <(IconData, String, String)>[
      (Icons.edit_note_rounded, t('edit_biodata'), '/wizard'),
      (Icons.mail_outline_rounded, t('tab_interests'), '/interests'),
      (Icons.favorite_border_rounded, t('favorites'), '/favorites'),
      (Icons.lock_open_rounded, t('contact_requests'), '/contact-requests'),
      (Icons.card_giftcard_rounded, t('referral'), '/referral'),
      (Icons.settings_outlined, t('settings'), '/settings'),
    ];

    Widget row(IconData i, String label, String path, {Color? color}) => InkWell(
          onTap: () { tap(); context.push(path); },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
            child: Row(children: [
              Icon(i, size: 22, color: color ?? Hm.slate400),
              const SizedBox(width: 18),
              Expanded(child: Text(label, style: TextStyle(fontSize: 15.5, color: color ?? const Color(0xFF334155)))),
            ]),
          ),
        );
    Widget head(String s) => Padding(padding: const EdgeInsets.fromLTRB(18, 18, 18, 4), child: Text(s, style: const TextStyle(fontSize: 12.5, color: Hm.slate400)));

    return ListView(padding: EdgeInsets.zero, children: [
      InkWell(
        onTap: () { tap(); context.push('/profile/$rid'); },
        child: Container(
          color: const Color(0xFFF3F7FF),
          padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
          child: Row(children: [
            GestureDetector(
              onTap: () { tap(); context.push('/photos'); },
              child: Stack(clipBehavior: Clip.none, children: [
              Container(
                width: 64, height: 64,
                margin: const EdgeInsets.only(top: 8),
                decoration: BoxDecoration(shape: BoxShape.circle, gradient: const LinearGradient(colors: [Hm.primary200, Hm.primary700]), border: Border.all(color: Colors.white, width: 2.5)),
                alignment: Alignment.center,
                clipBehavior: Clip.antiAlias,
                child: me['photo_url'] != null
                    ? Image.network('${me['photo_url']}', width: 64, height: 64, fit: BoxFit.cover, errorBuilder: (_, _, _) => Text(name.isEmpty ? '' : name.characters.first.toUpperCase(), style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w800)))
                    : Text(name.isEmpty ? '' : name.characters.first.toUpperCase(), style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w800)),
              ),
              if (premium) Positioned(top: -10, left: 16, child: TierCrown('${me['premium_tier'] ?? 'gold'}', size: 32)),
            ])),
            const SizedBox(width: 14),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (premium) Row(children: [TierCrown('${me['premium_tier'] ?? 'gold'}', size: 15), const SizedBox(width: 4), Text(isBn ? tierStyle(me['premium_tier'] as String?).bn : tierStyle(me['premium_tier'] as String?).en, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: tierStyle(me['premium_tier'] as String?).color))]),
              Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Hm.ink)),
              Text(rid, style: const TextStyle(fontSize: 14, color: Hm.stone500, letterSpacing: .5)),
            ])),
            if (me['identity_status'] == 'verified') const Icon(Icons.verified_rounded, color: Hm.primary600),
          ]),
        ),
      ),
      const Divider(height: 1, color: Hm.line),
      head(t('my_profile')),
      for (final x in account) row(x.$1, x.$2, x.$3),
      InkWell(
        onTap: () { tap(); context.push('/settings?s=delete'); },
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
          child: Row(children: [
            const Icon(Icons.delete_outline_rounded, size: 22, color: Colors.red),
            const SizedBox(width: 18),
            Text(isBn ? 'অ্যাকাউন্ট ডিলিট' : 'Delete account', style: const TextStyle(fontSize: 15.5, color: Colors.red)),
          ]),
        ),
      ),
      const Divider(height: 24, color: Hm.line),
      head(isBn ? 'আরও' : 'More'),
      for (final x in more) row(x.$1, x.$2, x.$3),
      const Divider(height: 24, color: Hm.line),
      InkWell(
        onTap: () async {
          await Api.logout();
          if (context.mounted) context.go('/login');
        },
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 14, 18, 28),
          child: Row(children: [
            const Icon(Icons.logout_rounded, size: 22, color: Hm.slate400),
            const SizedBox(width: 18),
            Text(t('logout'), style: const TextStyle(fontSize: 15.5, color: Color(0xFF334155))),
          ]),
        ),
      ),
    ]);
  }
}
