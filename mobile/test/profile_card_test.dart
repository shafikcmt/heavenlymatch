import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/data/live.dart';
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

  test('reminder note counts, waits and ends after the fifth', () {
    lang.value = 'bn';
    final until = DateTime.now().add(const Duration(hours: 24));
    expect(remindNotice(0, null), isNull);
    expect(remindNotice(4, until), '৪র্থ বার আগ্রহ রিমাইন্ড দেওয়া হয়েছে। ২৪ ঘণ্টা অপেক্ষা করুন।');
    expect(remindNotice(4, DateTime.now().subtract(const Duration(hours: 1))), isNull);
    expect(remindNotice(5, until), 'আপনি মেসেজের মাধ্যমে অথবা সরাসরি যোগাযোগ করুন।');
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
    tester.view.physicalSize = const Size(1080, 1400);
    tester.view.devicePixelRatio = 1080 / 390;
    addTearDown(tester.view.reset);
    final tone = members.first.tone;
    Member m(String id, String name, String? tier, int mins) => Member(id: id, nameBn: name, nameEn: name, female: false, age: 29, height: '5\'2"', occupationBn: 'Software Engineer', occupationEn: 'Software Engineer', locBn: 'Jhalakathi', locEn: 'Jhalakathi', eduBn: '', eduEn: '', premium: tier != null, tier: tier, match: 0, minsAgo: mins, tone: tone);
    Live.raw['HM000001'] = {'message_state': 'read'};
    Live.raw['HM000002'] = {'message_state': 'declined', 'interest_sent': true, 'interest_reminders': 4, 'interest_cooldown': DateTime.now().add(const Duration(hours: 24)).toIso8601String()};
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(backgroundColor: Hm.bg, body: Column(children: [
      const SizedBox(height: 12),
      ProfileCard(m('HM000001', 'Md Sample Member', 'platinum', 6 * 1440), contacted: true),
      ProfileCard(m('HM000002', 'Plain Member', null, 24 * 1440)),
    ]))));
    await tester.pump(const Duration(seconds: 1));
    await tester.tap(find.text('রিমাইন্ড দিন'));
    for (var i = 0; i < 4; i++) {
      await tester.pump(const Duration(seconds: 1));
    }
    final label = tester.getRect(find.text(tierStyle('platinum').bn.toUpperCase()));
    final name = tester.getRect(find.text('Md Sample Member'));
    expect(name.top - label.bottom, greaterThanOrEqualTo(2));
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('$dir/card.png'));
  });

  testWidgets('reminder note shows on tap, stays one line and is gone after the card scrolls away', (tester) async {
    lang.value = 'bn';
    tester.view.physicalSize = const Size(1080, 2000);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    final tone = members.first.tone;
    Member m(int i) => Member(id: 'HM10000$i', nameBn: 'Member $i', nameEn: 'Member $i', female: false, age: 29, height: '5\'2"', occupationBn: 'Teacher', occupationEn: 'Teacher', locBn: 'Dhaka', locEn: 'Dhaka', eduBn: '', eduEn: '', match: 0, minsAgo: 3000, tone: tone);
    Live.raw['HM100000'] = {'message_state': 'waiting', 'interest_sent': true, 'interest_reminders': 1, 'interest_cooldown': DateTime.now().add(const Duration(hours: 24)).toIso8601String()};
    final sc = ScrollController();
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(body: ListView(controller: sc, children: [for (var i = 0; i < 8; i++) ProfileCard(m(i), index: i)]))));
    await tester.pumpAndSettle();
    final note = find.textContaining('একবার আগ্রহ রিমাইন্ড দেওয়া হয়েছে');
    expect(note, findsNothing);
    expect(find.text('ওয়েটিং'), findsOneWidget);
    await tester.tap(find.text('রিমাইন্ড দিন'));
    await tester.pumpAndSettle();
    expect(note, findsOneWidget);
    // Another page on top takes the note away as well.
    final nav = tester.state<NavigatorState>(find.byType(Navigator));
    nav.push(MaterialPageRoute<void>(builder: (_) => const Scaffold()));
    await tester.pumpAndSettle();
    nav.pop();
    await tester.pumpAndSettle();
    expect(note, findsNothing);
    await tester.tap(find.text('রিমাইন্ড দিন'));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -60));
    await tester.pumpAndSettle();
    expect(note, findsOneWidget, reason: 'still in view');
    // Just out of view: the card is still built, and the next card must not jump when the note goes.
    final next = find.text('Member 2');
    final g = await tester.startGesture(const Offset(180, 500));
    await g.moveBy(const Offset(0, -30)); // starts the drag
    await g.moveBy(const Offset(0, -250));
    await tester.pump();
    final y = tester.getTopLeft(next).dy;
    await g.up();
    await tester.pumpAndSettle();
    expect(find.textContaining('একবার আগ্রহ', skipOffstage: false), findsNothing);
    expect(find.text('Member 0', skipOffstage: false), findsOneWidget);
    expect(tester.getTopLeft(next).dy, closeTo(y, 1));
  });
}
