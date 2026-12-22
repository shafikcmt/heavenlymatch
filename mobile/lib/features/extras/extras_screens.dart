import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/mock.dart';
import '../../widgets/common.dart';
import '../../widgets/profile_card.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('notifications'))),
        body: ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: notifs.length,
          itemBuilder: (_, i) {
            final n = notifs[i];
            return Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: n.unread ? Hm.primary50 : Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: n.unread ? null : Hm.softShadow),
              child: Row(children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
                  child: Icon(n.icon, color: Hm.primary700),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(isBn ? n.bn : n.en, style: TextStyle(fontWeight: n.unread ? FontWeight.w700 : FontWeight.w500, height: 1.35)),
                    const SizedBox(height: 3),
                    Text(isBn ? n.when : n.when.replaceAll('মিনিট', 'min').replaceAll('ঘণ্টা', 'h').replaceAll('দিন', 'd'), style: const TextStyle(fontSize: 12, color: Hm.slate500)),
                  ]),
                ),
                if (n.unread) Container(width: 9, height: 9, decoration: const BoxDecoration(color: Hm.love600, shape: BoxShape.circle)),
              ]),
            ).animate().fadeIn(delay: (60 * i).ms).slideY(begin: .08, end: 0);
          },
        ),
      );
}

class FavoritesScreen extends StatelessWidget {
  const FavoritesScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('favorites'))),
        body: ListView.builder(
          padding: const EdgeInsets.only(top: 8, bottom: 24),
          itemCount: 3,
          itemBuilder: (_, i) => ProfileCard(members[i + 3], index: i),
        ),
      );
}

class ContactHistoryScreen extends StatelessWidget {
  const ContactHistoryScreen({super.key});
  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 2,
        child: Scaffold(
          appBar: AppBar(
            title: Text(t('contact_history')),
            bottom: TabBar(
              labelColor: Hm.primary700,
              indicatorColor: Hm.primary700,
              tabs: [Tab(text: isBn ? 'আমি দেখেছি' : 'I viewed'), Tab(text: isBn ? 'আমার দেখেছেন' : 'Viewed mine')],
            ),
          ),
          body: TabBarView(children: [
            ListView(padding: const EdgeInsets.only(top: 8), children: [ProfileCard(members[2], contacted: true), ProfileCard(members[1], contacted: true)]),
            ListView(padding: const EdgeInsets.only(top: 8), children: [ProfileCard(members[0], index: 0)]),
          ]),
        ),
      );
}

class ReferralScreen extends StatelessWidget {
  const ReferralScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('referral'))),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(gradient: Hm.loveGradient, borderRadius: BorderRadius.circular(26), boxShadow: [BoxShadow(color: Hm.love600.withValues(alpha: .3), blurRadius: 24, offset: const Offset(0, 12))]),
            child: Column(children: [
              const Icon(Icons.card_giftcard_rounded, size: 52, color: Colors.white),
              const SizedBox(height: 10),
              Text(t('refer_title'), style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Text(isBn ? 'প্রতিটি সফল নিবন্ধনে কমিশন পান' : 'Earn commission on every signup', style: const TextStyle(color: Colors.white70)),
              const SizedBox(height: 18),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                child: Row(children: [
                  Expanded(child: Text('SHAFIQ16', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, letterSpacing: 2, color: Hm.love600))),
                  TextButton(
                    onPressed: () {
                      Clipboard.setData(const ClipboardData(text: 'SHAFIQ16'));
                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('copy'))));
                    },
                    child: Text(t('copy')),
                  ),
                ]),
              ),
            ]),
          ),
          const SizedBox(height: 18),
          Row(children: [
            for (final s in [('৫', isBn ? 'আমন্ত্রিত' : 'Invited'), ('৩', isBn ? 'যোগ দিয়েছেন' : 'Joined'), ('৳৩০০', isBn ? 'আয়' : 'Earned')])
              Expanded(
                child: Container(
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), boxShadow: Hm.softShadow),
                  child: Column(children: [
                    Text(isBn ? s.$1 : s.$1.replaceAll('৫', '5').replaceAll('৩', '3').replaceAll('০', '0'), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Hm.primary700)),
                    Text(s.$2, style: const TextStyle(color: Hm.slate500, fontSize: 12.5)),
                  ]),
                ),
              ),
          ]),
        ]),
      );
}

class PhotosScreen extends StatelessWidget {
  const PhotosScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('my_photos'))),
        body: GridView.count(
          padding: const EdgeInsets.all(16),
          crossAxisCount: 2,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          children: [
            for (var i = 0; i < 3; i++) ClipRRect(borderRadius: BorderRadius.circular(20), child: Avatar(members[2 + i], size: 200, radius: 20)),
            Container(
              decoration: BoxDecoration(color: Hm.primary50, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.primary200, width: 1.6)),
              child: const Icon(Icons.add_a_photo_outlined, size: 34, color: Hm.primary600),
            ),
          ],
        ),
      );
}

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool push = true, hide = false;
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(t('settings'))),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          _group(t('language'), [
            Row(children: [
              for (final l in const [('bn', 'বাংলা'), ('en', 'English')])
                Expanded(
                  child: GestureDetector(
                    onTap: () {
                      tap();
                      lang.value = l.$1;
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      margin: const EdgeInsets.only(right: 8),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: lang.value == l.$1 ? Hm.primary700 : Hm.slate50,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Text(l.$2, style: TextStyle(fontWeight: FontWeight.w700, color: lang.value == l.$1 ? Colors.white : Hm.ink)),
                    ),
                  ),
                ),
            ]),
          ]),
          _group(t('privacy'), [
            SwitchListTile(contentPadding: EdgeInsets.zero, value: hide, activeThumbColor: Hm.primary700, onChanged: (v) => setState(() => hide = v), title: Text(isBn ? 'আমার প্রোফাইল লুকান' : 'Hide my profile')),
            ListTile(contentPadding: EdgeInsets.zero, title: Text(isBn ? 'ব্লক করা তালিকা' : 'Blocked list'), trailing: const Icon(Icons.chevron_right_rounded)),
          ]),
          _group(t('notifications'), [
            SwitchListTile(contentPadding: EdgeInsets.zero, value: push, activeThumbColor: Hm.primary700, onChanged: (v) => setState(() => push = v), title: Text(isBn ? 'পুশ নোটিফিকেশন' : 'Push notifications')),
          ]),
          _group(t('help'), [
            ListTile(contentPadding: EdgeInsets.zero, title: Text(isBn ? 'গোপনীয়তা নীতি' : 'Privacy policy'), trailing: const Icon(Icons.chevron_right_rounded)),
            ListTile(contentPadding: EdgeInsets.zero, title: Text(isBn ? 'শর্তাবলী' : 'Terms'), trailing: const Icon(Icons.chevron_right_rounded)),
            ListTile(contentPadding: EdgeInsets.zero, title: Text(t('delete_account'), style: const TextStyle(color: Colors.red)), trailing: const Icon(Icons.chevron_right_rounded, color: Colors.red)),
          ]),
          const SizedBox(height: 10),
          Center(child: Text('HeavenlyMatch 1.0.0', style: const TextStyle(color: Hm.slate400, fontSize: 12.5))),
        ]),
      );

  Widget _group(String title, List<Widget> children) => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: Hm.softShadow),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: const TextStyle(fontWeight: FontWeight.w700, color: Hm.primary700, fontSize: 15.5)),
          const SizedBox(height: 8),
          Material(type: MaterialType.transparency, child: Column(children: children)),
        ]),
      );
}
