import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:heavenlymatch/core/i18n.dart';
import 'package:heavenlymatch/core/theme.dart';
import 'package:heavenlymatch/features/profile/profile_sections.dart';
import 'package:heavenlymatch/features/wizard/education_section.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('profile sections like the website', (tester) async {
    final l = FontLoader('HindSiliguri');
    for (final f in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
      l.addFont(Future.value(ByteData.sublistView(File('assets/fonts/HindSiliguri-$f.ttf').readAsBytesSync())));
    }
    await l.load();
    final m = FontLoader('MaterialIcons')..addFont(Future.value(ByteData.sublistView(File('/opt/fl/flutter/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf').readAsBytesSync())));
    await m.load();
    lang.value = 'bn';
    await tester.runAsync(() async {
      await Lang.load();
      await EduData.load();
    });
    tester.view.physicalSize = const Size(900, 3400);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final b = <String, dynamic>{
      'marital_status': 'never_married', 'height_cm': 168, 'weight_kg': 70, 'complexion': 'wheatish', 'blood_group': 'B+', 'health_status': 'healthy', 'nationality': 'Bangladeshi',
      'current_upazila': 'Nalchity', 'current_district': 'Jhalakathi', 'current_division': 'Barisal', 'residing_country': 'Bangladesh',
      'village_area': 'x', 'upazila': 'Nalchity', 'district': 'Jhalakathi', 'division': 'Barisal', 'permanent_country': 'Bangladesh',
      'education_medium': 'general', 'highest_qualification': 'bachelor',
      'education_details': [
        {'level': 'bachelor', 'subject': 'History', 'institute': 'সরকারি তিতুমীর কলেজ', 'passing_year': '2017', 'result_value': 'B-', 'result_point': '2.93'},
        {'level': 'hsc', 'subject': 'Humanities', 'board_university': 'Bangladesh Madrasah Education Board', 'passing_year': '2011', 'result_value': 'A', 'result_point': '4.50'},
      ],
      'training_courses': [{'name': 'এয়ার টিকিট রিজার্ভেশন', 'result': 'পাস', 'duration': 'ছয় মাস', 'year': '2020'}],
      'occupation': 'Private Service', 'profession_details': 'ট্রাভেল এজেন্সিতে এয়ার টিকিটের হিসেবে জব করছি',
      'brothers': 1, 'sisters': 0, 'brothers_details': [{'position': 'elder', 'marital_status': 'married', 'profession': 'Business'}],
    };
    final secs = buildSections({'gender': 'male', 'platform_mode': 'islamic', 'profile_created_for': 'self'}, b, 32);
    await tester.pumpWidget(MaterialApp(theme: buildTheme(), home: Scaffold(backgroundColor: Colors.white, body: ListView(padding: const EdgeInsets.all(14), children: [ProfileTypeHeader(islamic: true, onShare: () {}), ProfileTypeHeader(islamic: false, onShare: () {}), for (final s in secs.take(1)) DetailSection(icon: s.$1, title: s.$2, items: s.$3)]))));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 1));
    await expectLater(find.byType(MaterialApp), matchesGoldenFile('${Platform.environment['SHOT_DIR'] ?? 'build/shots'}/profile_sections.png'));
  });
}
