import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';

/// Bottom navigation with an animated pill indicator (5 tabs, like the website).
class Shell extends StatelessWidget {
  final StatefulNavigationShell nav;
  const Shell(this.nav, {super.key});

  static const _items = [
    (Icons.home_outlined, Icons.home_rounded, 'nav_home'),
    (Icons.search_rounded, Icons.search_rounded, 'nav_search'),
    (Icons.mail_outline_rounded, Icons.mail_rounded, 'nav_inbox'),
    (Icons.workspace_premium_outlined, Icons.workspace_premium_rounded, 'nav_upgrade'),
    (Icons.person_outline_rounded, Icons.person_rounded, 'nav_profile'),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: nav,
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [BoxShadow(color: Hm.primary900.withValues(alpha: .08), blurRadius: 20, offset: const Offset(0, -4))],
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 66,
            child: Row(children: [
              for (var i = 0; i < _items.length; i++)
                Expanded(
                  child: InkWell(
                    onTap: () {
                      tap();
                      nav.goBranch(i, initialLocation: i == nav.currentIndex);
                    },
                    child: _NavItem(
                      icon: nav.currentIndex == i ? _items[i].$2 : _items[i].$1,
                      label: t(_items[i].$3),
                      active: nav.currentIndex == i,
                      badge: i == 2 ? 3 : 0,
                    ),
                  ),
                ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final int badge;
  const _NavItem({required this.icon, required this.label, required this.active, required this.badge});
  @override
  Widget build(BuildContext context) {
    return Column(mainAxisAlignment: MainAxisAlignment.center, children: [
      AnimatedContainer(
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 4),
        decoration: BoxDecoration(
          color: active ? Hm.primary50 : Colors.transparent,
          borderRadius: BorderRadius.circular(18),
        ),
        child: Stack(clipBehavior: Clip.none, children: [
          AnimatedScale(
            scale: active ? 1.12 : 1,
            duration: const Duration(milliseconds: 260),
            child: Icon(icon, size: 25, color: active ? Hm.primary700 : Hm.slate500),
          ),
          if (badge > 0)
            Positioned(
              right: -7,
              top: -3,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(color: Hm.love600, borderRadius: BorderRadius.circular(10)),
                child: Text(num2(badge),
                    style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700)),
              ),
            ),
        ]),
      ),
      const SizedBox(height: 2),
      Text(label,
          style: TextStyle(
              fontSize: 11.5,
              fontWeight: active ? FontWeight.w700 : FontWeight.w500,
              color: active ? Hm.primary700 : Hm.slate500)),
    ]);
  }
}
