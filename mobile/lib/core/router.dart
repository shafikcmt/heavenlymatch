import 'package:material_ui/material_ui.dart';
import 'package:go_router/go_router.dart';
import '../features/auth/auth_screens.dart';
import '../features/chat/chat_screen.dart';
import '../features/extras/extras_screens.dart';
import '../features/home/home_screen.dart';
import '../features/inbox/inbox_screen.dart';
import '../features/interests/interests_screen.dart';
import '../features/me/me_screen.dart';
import '../features/profile/profile_detail.dart';
import '../features/search/search_screen.dart';
import '../features/search/find_screen.dart';
import '../features/shell/shell.dart';
import '../features/upgrade/upgrade_screen.dart';
import '../features/wizard/wizard_screen.dart';

CustomTransitionPage<void> _fade(GoRouterState s, Widget child) => CustomTransitionPage<void>(
      key: s.pageKey,
      child: child,
      transitionDuration: const Duration(milliseconds: 320),
      transitionsBuilder: (_, a, _, c) => FadeTransition(
        opacity: CurvedAnimation(parent: a, curve: Curves.easeOut),
        child: c,
      ),
    );

CustomTransitionPage<void> _slide(GoRouterState s, Widget child) => CustomTransitionPage<void>(
      key: s.pageKey,
      child: child,
      transitionDuration: const Duration(milliseconds: 340),
      transitionsBuilder: (_, a, _, c) => SlideTransition(
        position: Tween(begin: const Offset(1, 0), end: Offset.zero)
            .animate(CurvedAnimation(parent: a, curve: Curves.easeOutCubic)),
        child: c,
      ),
    );

final appRouter = GoRouter(
  initialLocation: '/splash',
  routes: [
    GoRoute(path: '/splash', pageBuilder: (c, s) => _fade(s, const SplashScreen())),
    GoRoute(path: '/onboarding', pageBuilder: (c, s) => _fade(s, const OnboardingScreen())),
    GoRoute(path: '/login', pageBuilder: (c, s) => _fade(s, const LoginScreen())),
    GoRoute(path: '/register', pageBuilder: (c, s) => _slide(s, const RegisterScreen())),
    GoRoute(path: '/otp', pageBuilder: (c, s) => _slide(s, const OtpScreen())),
    StatefulShellRoute.indexedStack(
      builder: (c, s, nav) => Shell(nav, uri: s.uri),
      branches: [
        StatefulShellBranch(routes: [GoRoute(path: '/home', builder: (c, s) => const HomeScreen())]),
        StatefulShellBranch(routes: [
          GoRoute(path: '/search', builder: (c, s) => s.uri.queryParameters['mode'] == null ? const FindScreen() : SearchScreen(mode: s.uri.queryParameters['mode'])),
        ]),
        StatefulShellBranch(routes: [GoRoute(path: '/inbox', builder: (c, s) => const InboxScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: '/upgrade', builder: (c, s) => const UpgradeScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: '/me', builder: (c, s) => const MeScreen())]),
      ],
    ),
    GoRoute(
        path: '/profile/:id',
        pageBuilder: (c, s) => _slide(s, ProfileDetail(id: s.pathParameters['id']!))),
    GoRoute(path: '/chat/:id', pageBuilder: (c, s) => _slide(s, ChatScreen(id: s.pathParameters['id']!))),
    GoRoute(path: '/wizard', pageBuilder: (c, s) => _slide(s, WizardScreen(initialStep: int.tryParse(s.uri.queryParameters['step'] ?? '') ?? 0))),
    GoRoute(path: '/notifications', pageBuilder: (c, s) => _slide(s, const NotificationsScreen())),
    GoRoute(path: '/interests', pageBuilder: (c, s) => _slide(s, const InterestsScreen())),
    GoRoute(path: '/favorites', pageBuilder: (c, s) => _slide(s, const FavoritesScreen())),
    GoRoute(path: '/referral', pageBuilder: (c, s) => _slide(s, const ReferralScreen())),
    GoRoute(path: '/photos', pageBuilder: (c, s) => _slide(s, const PhotosScreen())),
    GoRoute(path: '/contact-requests', pageBuilder: (c, s) => _slide(s, const ContactRequestsScreen())),
    GoRoute(path: '/who-viewed', pageBuilder: (c, s) => _slide(s, const WhoViewedScreen())),
    GoRoute(path: '/contacts', pageBuilder: (c, s) => _slide(s, ContactHistoryScreen(tab: int.tryParse(s.uri.queryParameters['tab'] ?? '') ?? 0))),
    GoRoute(path: '/settings', pageBuilder: (c, s) => _slide(s, SettingsScreen(section: s.uri.queryParameters['s']))),
  ],
);
