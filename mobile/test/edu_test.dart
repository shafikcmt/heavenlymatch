import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/features/wizard/education_section.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  Future<void> font() async {
    final l = FontLoader('HindSiliguri');
    for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
      l.addFont(Future.value(ByteData.sublistView(File('assets/fonts/HindSiliguri-$f.ttf').readAsBytesSync())));
    }
    await l.load();
    final m = FontLoader('MaterialIcons')..addFont(Future.value(ByteData.sublistView(File('/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf').readAsBytesSync())));
    await m.load();
  }

  final out = Platform.environment['SHOT_DIR'] ?? 'build/shots';
  for (final c in [('qawmi', 'takmil'), ('general', 'bachelor'), ('general', 'class8'), ('', '')]) {
    testWidgets('edu ${c.$1}-${c.$2}', (tester) async {
      await font();
      lang.value = 'bn';
      await tester.runAsync(EduData.load);
      tester.view.physicalSize = const Size(780, 1688);
      tester.view.devicePixelRatio = 2;
      addTearDown(tester.view.reset);
      final v = <String, dynamic>{if (c.$1.isNotEmpty) 'education_medium': c.$1, if (c.$2.isNotEmpty) 'highest_qualification': c.$2};
      await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(backgroundColor: Hm.bg, body: ListView(padding: const EdgeInsets.all(12), children: [EducationSection(v: v, onChanged: () {})]))));
      await tester.pump(const Duration(milliseconds: 300));
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('$out/edu_${c.$1}_${c.$2}.png'));
    });
  }
}
