import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/data/mock.dart';
import 'package:heavenlymatch/features/chat/compose_sheet.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('compose sheet', (tester) async {
    final l = FontLoader('HindSiliguri');
    for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
      l.addFont(Future.value(ByteData.sublistView(File('assets/fonts/HindSiliguri-$f.ttf').readAsBytesSync())));
    }
    await l.load();
    final m = FontLoader('MaterialIcons')..addFont(Future.value(ByteData.sublistView(File('/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf').readAsBytesSync())));
    await m.load();
    lang.value = 'bn';
    tester.view.physicalSize = const Size(780, 1688);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final mem = Member(id: 'HM900001', nameBn: 'Md Shafiqul Islam', nameEn: 'Md Shafiqul Islam', female: false, age: 28, height: '5\'8"', occupationBn: '', occupationEn: '', locBn: '', locEn: '', eduBn: '', eduEn: '', mode: Mode.general, premium: false, verified: false, isNew: false, match: 0, minsAgo: 5, tone: const [Colors.blue, Colors.blue]);
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Builder(builder: (c) => Scaffold(body: Center(child: ElevatedButton(onPressed: () => showComposeSheet(c, mem), child: const Text('go')))))));
    await tester.tap(find.text('go'));
    await tester.runAsync(() => Future.delayed(const Duration(milliseconds: 300)));
    for (var i = 0; i < 5; i++) { await tester.pump(const Duration(milliseconds: 300)); }
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('${Platform.environment['SHOT_DIR'] ?? 'build/shots'}/compose.png'));
  });
}
