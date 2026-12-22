import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/features/search/search_screen.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('filter sheet', (tester) async {
    final l = FontLoader('HindSiliguri');
    for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
      l.addFont(Future.value(ByteData.sublistView(File('assets/fonts/HindSiliguri-$f.ttf').readAsBytesSync())));
    }
    await l.load();
    final m = FontLoader('MaterialIcons')..addFont(Future.value(ByteData.sublistView(File('/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf').readAsBytesSync())));
    await m.load();
    lang.value = 'bn';
    tester.view.physicalSize = const Size(780, 2400);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final f = SearchFilters()..division = {'Dhaka'}..complexion = {'fair', 'very_fair'}..education = {'hsc'};
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(body: FilterSheet(initial: f, mode: 'general', count: (_) async => 7))));
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('${Platform.environment['SHOT_DIR'] ?? 'build/shots'}/filter.png'));
  });
}
