import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/api.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/features/home/home_screen.dart';
import 'package:heavenlymatch/features/search/search_screen.dart';

Future<void> _fonts() async {
  final l = FontLoader('HindSiliguri');
  for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
    l.addFont(Future.value(ByteData.sublistView(File('assets/fonts/HindSiliguri-$f.ttf').readAsBytesSync())));
  }
  await l.load();
  final m = FontLoader('MaterialIcons')..addFont(Future.value(ByteData.sublistView(File('/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf').readAsBytesSync())));
  await m.load();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final dir = Platform.environment['SHOT_DIR'] ?? 'build/shots';
  testWidgets('membership card', (tester) async {
    await _fonts();
    lang.value = 'bn';
    Api.me = {'registration_id': 'HM900001', 'membership': {'status': 'active', 'expires': DateTime.now().add(const Duration(days: 53)).toIso8601String(), 'plan_days': 90, 'contacts': {'credits': 0, 'limit': 40, 'used': 2, 'unlimited': false, 'remaining': 38}}};
    tester.view.physicalSize = const Size(780, 1800);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(backgroundColor: Hm.bg, body: SingleChildScrollView(padding: const EdgeInsets.all(12), child: MembershipCard()))));
    for (var i = 0; i < 4; i++) { await tester.pump(const Duration(seconds: 1)); }
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('$dir/member.png'));
  });
  testWidgets('category sheet', (tester) async {
    await _fonts();
    lang.value = 'bn';
    tester.view.physicalSize = const Size(780, 1700);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: const Scaffold(body: CategorySheet(list: 'general'))));
    await tester.pump(const Duration(seconds: 1));
    await tester.tap(find.text('শিক্ষা'));
    await tester.pump(const Duration(seconds: 1));
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('$dir/category.png'));
  });
}
