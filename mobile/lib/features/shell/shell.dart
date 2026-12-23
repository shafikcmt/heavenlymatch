import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/live.dart';
import '../../widgets/common.dart';

/// Layout of the website's mobile view: white header (logo, language, bell),
/// royal-blue scrolling tab bar on browse pages, bottom navigation.
class Shell extends StatelessWidget {
  final StatefulNavigationShell nav;
  final Uri uri;
  const Shell(this.nav, {super.key, required this.uri});

  bool get _showTabs => nav.currentIndex == 0 || (nav.currentIndex == 1 && uri.queryParameters['mode'] != null);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Hm.bg,
      body: Column(children: [
        const AppHeader(),
        if (_showTabs) BrowseTabs(uri: uri, index: nav.currentIndex),
        Expanded(child: nav),
      ]),
      bottomNavigationBar: _BottomNav(nav),
    );
  }
}

class AppHeader extends StatelessWidget {
  const AppHeader({super.key});
  @override
  Widget build(BuildContext context) {
    return Container(
      color: Colors.white,
      padding: EdgeInsets.fromLTRB(16, MediaQuery.of(context).padding.top + 4, 10, 4),
      child: Row(children: [
        const Logo(height: 34),
        const Spacer(),
        PopupMenuButton<String>(
          onSelected: (v) {
            tap();
            lang.value = v;
          },
          offset: const Offset(0, 48),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          itemBuilder: (_) => const [
            PopupMenuItem(value: 'bn', child: Text('বাংলা')),
            PopupMenuItem(value: 'en', child: Text('English')),
          ],
          child: Container(
            height: 36,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(color: Hm.slate50, borderRadius: BorderRadius.circular(20), border: Border.all(color: Hm.line)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.language_rounded, size: 18, color: Hm.stone500),
              const SizedBox(width: 6),
              Text(isBn ? 'বাংলা' : 'English', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14, color: Hm.ink)),
              const SizedBox(width: 2),
              const Icon(Icons.keyboard_arrow_down_rounded, size: 18, color: Hm.stone500),
            ]),
          ),
        ),
        const SizedBox(width: 6),
        GestureDetector(
          onTap: () {
            tap();
            context.push('/notifications');
          },
          child: SizedBox(
            width: 46,
            height: 46,
            child: Stack(alignment: Alignment.center, children: [
              const Icon(Icons.notifications_none_rounded, size: 25, color: Hm.stone500),
              ValueListenableBuilder<int>(
                valueListenable: LiveNotif.unread,
                builder: (_, n, _) => n == 0
                    ? const SizedBox.shrink()
                    : Positioned(
                        right: 2,
                        top: 2,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 1.5),
                          decoration: BoxDecoration(color: Hm.red, borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.white, width: 1.5)),
                          child: Text(n > 99 ? (isBn ? '৯৯+' : '99+') : num2(n), style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w700, height: 1.2)),
                        ),
                      ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }
}

/// Royal-blue tab strip (Dashboard / General / Islamic / Premium / Matches / Shortlist).
class BrowseTabs extends StatefulWidget {
  final Uri uri;
  final int index;
  const BrowseTabs({super.key, required this.uri, required this.index});
  @override
  State<BrowseTabs> createState() => _BrowseTabsState();

  static const tabs = [
    ('dashboard', 'tab_dashboard', '/home'),
    ('general', 'general_profiles', '/search?mode=general'),
    ('islamic', 'islamic_profiles', '/search?mode=islamic'),
    ('premium', 'premium_members', '/search?mode=premium'),
    ('matches', 'tab_matches', '/search?mode=matches'),
    ('shortlist', 'tab_shortlist', '/search?mode=shortlist'),
    ('favorites', 'tab_favorites', '/search?mode=favorites'),
    ('shortlisted_me', 'tab_shortlisted_me', '/search?mode=shortlisted_me'),
    ('nearby', 'tab_nearby', '/search?mode=nearby'),
  ];

}

class _BrowseTabsState extends State<BrowseTabs> {
  Uri get uri => widget.uri;
  int get index => widget.index;
  static const tabs = BrowseTabs.tabs;
  final _keys = List.generate(BrowseTabs.tabs.length, (_) => GlobalKey());

  String get _active {
    if (index == 1) return uri.queryParameters['mode'] ?? 'find';
    return 'dashboard';
  }

  @override
  void didUpdateWidget(covariant BrowseTabs old) {
    super.didUpdateWidget(old);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final i = tabs.indexWhere((x) => x.$1 == _active);
      final c = i < 0 ? null : _keys[i].currentContext;
      if (c != null) Scrollable.ensureVisible(c, duration: const Duration(milliseconds: 280), alignment: .5);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 46,
      color: Hm.tabBlue,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        itemCount: tabs.length,
        itemBuilder: (_, i) {
          final on = tabs[i].$1 == _active;
          return GestureDetector(
            key: _keys[i],
            behavior: HitTestBehavior.opaque,
            onTap: () {
              tap();
              context.go(tabs[i].$3);
            },
            child: Container(
              margin: const EdgeInsets.symmetric(horizontal: 3, vertical: 7),
              padding: const EdgeInsets.symmetric(horizontal: 14),
              alignment: Alignment.center,
              decoration: BoxDecoration(color: on ? Colors.white.withValues(alpha: .18) : Colors.transparent, borderRadius: BorderRadius.circular(22)),
              child: Stack(alignment: Alignment.bottomCenter, children: [
                Padding(
                  padding: const EdgeInsets.only(bottom: 3),
                  child: Text(t(tabs[i].$2), style: TextStyle(color: Colors.white.withValues(alpha: on ? 1 : .72), fontWeight: on ? FontWeight.w800 : FontWeight.w500, fontSize: 14.5)),
                ),
                Positioned(
                  left: 0, right: 0, bottom: 0,
                  child: AnimatedOpacity(duration: const Duration(milliseconds: 250), opacity: on ? 1 : 0, child: Container(height: 3.5, decoration: BoxDecoration(color: const Color(0xFFFFD54F), borderRadius: BorderRadius.circular(3)))),
                ),
              ]),
            ),
          );
        },
      ),
    );
  }
}

class _BottomNav extends StatelessWidget {
  final StatefulNavigationShell nav;
  const _BottomNav(this.nav);

  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.home_outlined, Icons.home_rounded, 'nav_home'),
      (Icons.search_rounded, Icons.search_rounded, 'nav_search'),
      (Icons.mail_outline_rounded, Icons.mail_rounded, 'nav_inbox'),
      (null, null, 'nav_upgrade'),
      (null, null, 'nav_profile'),
    ];
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(top: BorderSide(color: Hm.line, width: .8)),
        
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 64,
          child: Row(children: [
            for (var i = 0; i < items.length; i++)
              Expanded(
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () {
                    tap();
                    nav.goBranch(i, initialLocation: i == nav.currentIndex);
                  },
                  child: Center(child: _item(i, items[i])),
                ),
              ),
          ]),
        ),
      ),
    );
  }

  Widget _item(int i, (IconData?, IconData?, String) it) {
    final active = nav.currentIndex == i;
    final c = active ? Hm.tabBlue : Hm.stone500;
    Widget icon;
    if (i == 3) {
      icon = CrownIcon(color: c, filled: active, size: 26);
    } else if (i == 4) {
      icon = Container(
        padding: const EdgeInsets.all(2),
        decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: active ? Hm.tabBlue : Colors.transparent, width: 2)),
        child: const Silhouette(size: 30),
      );
    } else {
      icon = Icon(active ? it.$2 : it.$1, size: 24, color: c);
    }
    return Column(mainAxisSize: MainAxisSize.min, children: [
      AnimatedContainer(
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutCubic,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 3),
        decoration: BoxDecoration(color: active && i != 4 ? Hm.primary50 : Colors.transparent, borderRadius: BorderRadius.circular(18)),
        child: Stack(clipBehavior: Clip.none, children: [
          icon,
          if (i == 2)
            Positioned(
              right: -10,
              top: -6,
              child: ValueListenableBuilder<int>(
                valueListenable: LiveChat.unread,
                builder: (_, n, _) => n == 0
                    ? const SizedBox.shrink()
                    : Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5.5, vertical: 1),
                        decoration: BoxDecoration(color: Hm.red, borderRadius: BorderRadius.circular(10)),
                        child: Text(n > 99 ? '99+' : num2(n), style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w700)),
                      ),
              ),
            ),
        ]),
      ),
      const SizedBox(height: 1),
      Text(t(it.$3), style: TextStyle(fontSize: 11, fontWeight: active ? FontWeight.w700 : FontWeight.w500, color: c)),
    ]);
  }
}
