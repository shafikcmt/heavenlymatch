import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:heavenlymatch/core/api.dart';
import 'package:heavenlymatch/data/live.dart';

/// Needs a running backend: flutter test test/api_live_test.dart --dart-define=API_BASE=http://127.0.0.1:8000/api
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('login + browse + profile against the real API', () async {
    HttpOverrides.global = null;
    await Api.login('demo.groom@heavenlymatch.test', 'password123');
    expect(Api.token, isNotNull);
    final list = await Live.browse('general');
    expect(list, isNotEmpty);
    final m = list.first;
    final p = await Live.profile(m.id);
    expect(p['biodata'], isA<Map>());
    // ignore: avoid_print
    print('OK ${list.length} members, first=${m.id} ${m.nameEn} ${m.age} ${m.height} ${m.eduEn} / ${m.locEn}');
    final a = await LiveActions.toggleShortlist(m.id);
    final sl = await LiveActions.shortlist();
    expect(a.$1, isTrue);
    expect(sl.any((x) => x.id == m.id), isTrue);
    final b = await LiveActions.toggleShortlist(m.id);
    expect(b.$1, isFalse);
    final sent = await LiveActions.interests('sent', 'pending');
    expect(sent['data'], isA<List>());
    expect((sent['data'] as List).every((r) => !(r['person'] as Map).containsKey('email')), isTrue);
    final convs = await LiveChat.conversations();
    expect(convs.rows, isA<List>());
    if (convs.rows.isNotEmpty) {
      final id = convs.rows.first['id'] as int;
      final th = await LiveChat.thread(id);
      expect((th['other'] as Map).containsKey('email'), isFalse);
      final sent = await LiveChat.send(id, 'test ${DateTime.now().millisecondsSinceEpoch}');
      expect(sent['id'], isA<int>());
    }
    final nl = await LiveNotif.list();
    expect(nl, isA<List>());
    expect(LiveNotif.unread.value, isA<int>());
    final rv = await LiveContact.reveal(m.id);
    expect([200, 402], contains(rv.$1));
    final ch = await LiveContact.history('mine');
    expect(ch, isA<List>());
    expect(await LiveContact.requests(), isA<List>());
    final jpg = File('/tmp/t.jpg');
    if (jpg.existsSync()) {
      final up = await Api.upload('/v1/photos', 'photo', jpg.readAsBytesSync(), 't.jpg');
      expect(up['ok'], true);
      final ph = await Api.get('/v1/photos');
      final n = (ph['photos'] as List).length;
      expect(n, greaterThan(0));
      expect((ph['photos'] as List).first.containsKey('path'), isFalse);
      await Api.delete('/v1/photos/${n - 1}');
    }
    final fl = await Api.get('/v1/browse-count/general', query: {'age_min': 20, 'age_max': 25});
    expect(fl['count'], isA<int>());
    final filtered = await Live.browse('general', query: {'division': 'Noakhali', 'complexion': 'fair,very_fair'});
    expect(filtered, isA<List>());
    try {
      await Api.post('/v1/biodata/wizard/2', {'weight_kg': 'abc'});
      fail('expected validation error');
    } on ApiException catch (e) {
      expect((e.data as Map)['errors'], isA<Map>());
    }
    final rf = await Api.get('/v1/referral');
    expect('${rf['code']}'.isNotEmpty, true);
    await Api.refreshMe();
    expect(Api.me!['membership']['contacts'], isNotNull);
    final mem = await Api.get('/v1/membership');
    expect((mem['plans'] as List).isNotEmpty, true);
    expect(mem['current'], isA<Map>());
    await Api.post('/v1/settings/mark/ignore', {'target_id': 'HM900012'});
    var st = await Api.get('/v1/settings');
    expect((st['ignored'] as List).length, 1);
    await Api.delete('/v1/settings/mark/HM900012');
    st = await Api.get('/v1/settings');
    expect((st['ignored'] as List).isEmpty, true);
    expect(() => Api.delete('/v1/settings/account', {'password': 'wrong'}), throwsA(isA<ApiException>()));
    expect(() => Api.login('demo.groom@heavenlymatch.test', 'wrong'), throwsA(isA<ApiException>()));
  });
}
