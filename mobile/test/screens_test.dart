import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show Icons;
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/router.dart';
import 'package:heavenlymatch/main.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

Future<void> _font() async {
  final l = FontLoader('HindSiliguri');
  for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
    l.addFont(rootBundle.load('assets/fonts/HindSiliguri-$f.ttf'));
  }
  await l.load();
  final ic = FontLoader('MaterialIcons')
    ..addFont(Future.value(ByteData.sublistView(File('/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf').readAsBytesSync())));
  await ic.load();
}

void main() {
  const routes = {
    'home': '/home',
    'search': '/search',
    'islamic': '/search?mode=islamic',
    'inbox': '/inbox',
    'upgrade': '/upgrade',
    'me': '/me',
    'profile': '/profile/HM000124',
    'profile2': '/profile/HM000131',
    'chat': '/chat/HM000124',
    'chat2': '/chat/HM000156',
    'wizard': '/wizard',
    'wizard2': '/wizard?step=1',
    'wizard4': '/wizard?step=3',
    'wizard5': '/wizard?step=4',
    'wizard6': '/wizard?step=5',
    'wizard7': '/wizard?step=6',
    'wizard8': '/wizard?step=7',
    'wizard3': '/wizard?step=2',
    'notifications': '/notifications',
    'referral': '/referral',
    'settings': '/settings',
    'onboarding': '/onboarding',
    'login': '/login',
    'register': '/register',
  };
  final out = Platform.environment['SHOT_DIR'] ?? 'build/shots';
  for (final lng in ['bn']) {
    for (final e in routes.entries) {
      testWidgets('shot ${e.key}', (tester) async {
        await _font();
        lang.value = lng;
        tester.view.physicalSize = const Size(780, 1688);
        tester.view.devicePixelRatio = 2;
        addTearDown(tester.view.reset);
        await tester.pumpWidget(const ProviderScope(child: HeavenlyMatchApp()));
        await tester.runAsync(() async {
          final ctx = tester.element(find.byType(HeavenlyMatchApp));
          for (final a in ['logo-horizontal', 'logo-stacked']) {
            await precacheImage(AssetImage('assets/images/$a.png'), ctx);
          }
        });
        appRouter.go('/home');
        await tester.pump(const Duration(milliseconds: 50));
        appRouter.go(e.value);
        await tester.pump(const Duration(milliseconds: 100));
        for (var i = 0; i < 12; i++) {
          await tester.pump(const Duration(milliseconds: 400));
        }
        await expectLater(find.byType(HeavenlyMatchApp), matchesGoldenFile('$out/${lng}_${e.key}.png'));
      });
    }
  }
  testWidgets('shot profile scrolled', (tester) async {
    await _font();
    lang.value = 'bn';
    tester.view.physicalSize = const Size(780, 1688);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const ProviderScope(child: HeavenlyMatchApp()));
    appRouter.go('/home');
    await tester.pump(const Duration(milliseconds: 50));
    appRouter.go('/profile/HM000131');
    for (var i = 0; i < 12; i++) {
      await tester.pump(const Duration(milliseconds: 400));
    }
    await tester.dragFrom(const Offset(195, 650), const Offset(0, -500));
    await tester.pump(const Duration(milliseconds: 600));
    await tester.tap(find.textContaining('পারিবারিক').first);
    for (var i = 0; i < 12; i++) {
      await tester.pump(const Duration(milliseconds: 300));
    }
    await expectLater(find.byType(HeavenlyMatchApp), matchesGoldenFile('$out/bn_profile_scrolled.png'));
  });
  testWidgets('shot filter sheet', (tester) async {
    await _font();
    lang.value = 'bn';
    tester.view.physicalSize = const Size(780, 1688);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const ProviderScope(child: HeavenlyMatchApp()));
    appRouter.go('/search');
    for (var i = 0; i < 6; i++) {
      await tester.pump(const Duration(milliseconds: 300));
    }
    await tester.tap(find.byIcon(Icons.tune_rounded, skipOffstage: false), warnIfMissed: false);
    for (var i = 0; i < 8; i++) {
      await tester.pump(const Duration(milliseconds: 300));
    }
    await expectLater(find.byType(HeavenlyMatchApp), matchesGoldenFile('$out/bn_filter.png'));
  });
}
