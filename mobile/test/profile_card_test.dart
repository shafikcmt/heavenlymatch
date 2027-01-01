import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/data/mock.dart';
import 'package:heavenlymatch/features/profile/profile_sections.dart';
import 'package:heavenlymatch/widgets/common.dart';
import 'package:heavenlymatch/widgets/profile_card.dart';

/// Screenshot: flutter test --update-goldens test/profile_card_test.dart
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final dir = Platform.environment['SHOT_DIR'] ?? 'build/shots';

  test('height never shows 12 inches', () {
    expect(cmToFeetInches(152), "5'0\"");
    expect(cmToFeetInches(157), "5'2\"");
    expect(cmToFeetInches(168), "5'6\"");
  });

  testWidgets('membership label sits above the name without touching it', (tester) async {
    for (final (fam, files) in [
      ('HindSiliguri', [for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) 'assets/fonts/HindSiliguri-$f.ttf']),
      ('BnDigits', [for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) 'assets/fonts/BnDigits-$f.ttf']),
      ('MaterialIcons', ['/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf']),
    ]) {
      final l = FontLoader(fam);
      for (final f in files) {
        l.addFont(Future.value(ByteData.sublistView(File(f).readAsBytesSync())));
      }
      await l.load();
    }
    lang.value = 'bn';
    tester.view.physicalSize = const Size(1080, 1300);
    tester.view.devicePixelRatio = 1080 / 390;
    addTearDown(tester.view.reset);
    final tone = members.first.tone;
    Member m(String id, String name, String? tier, int mins) => Member(id: id, nameBn: name, nameEn: name, female: false, age: 29, height: '5\'2"', occupationBn: 'Software Engineer', occupationEn: 'Software Engineer', locBn: 'Jhalakathi', locEn: 'Jhalakathi', eduBn: '', eduEn: '', premium: tier != null, tier: tier, match: 0, minsAgo: mins, tone: tone);
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(backgroundColor: Hm.bg, body: Column(children: [
      const SizedBox(height: 12),
      ProfileCard(m('HM000001', 'Md Sample Member', 'platinum', 6 * 1440), contacted: true),
      ProfileCard(m('HM000002', 'Plain Member', null, 24 * 1440)),
    ]))));
    for (var i = 0; i < 4; i++) {
      await tester.pump(const Duration(seconds: 1));
    }
    final label = tester.getRect(find.text(tierStyle('platinum').bn.toUpperCase()));
    final name = tester.getRect(find.text('Md Sample Member'));
    expect(name.top - label.bottom, greaterThanOrEqualTo(2));
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('$dir/card.png'));
  });
}
