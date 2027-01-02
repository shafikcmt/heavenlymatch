import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
import '../features/chat/message_status.dart' show messageState;
import '../features/wizard/education_section.dart';
import 'mock.dart';

const _blueT = [Color(0xFF4D8AEE), Color(0xFF02359E)];
const _pinkT = [Color(0xFF8DB4F5), Color(0xFF0A47B8)];

String _ftIn(num? cm) {
  if (cm == null || cm <= 0) return '';
  final inch = (cm / 2.54).round();
  return '${inch ~/ 12}\'${inch % 12}"';
}

/// Real member data from the Laravel API ("/api/v1/browse/..").
class Live {
  static final Map<String, Member> cache = {};
  static final Map<String, Map<String, dynamic>> raw = {};

  static String _district(Map c) => [c['district'], c['residing_country'] != 'Bangladesh' ? c['residing_country'] : null].whereType<String>().where((e) => e.isNotEmpty).join(', ');

  static String _edu(String? q) {
    if (q == null || q.isEmpty) return '';
    final k = 'lvl_$q';
    final s = EduData.str(k);
    return s == k ? q : s;
  }

  static Member fromCard(Map<String, dynamic> c) {
    final female = c['gender'] == 'female';
    final name = (c['name'] ?? '') as String;
    final loc = _district(c);
    final edu = _edu(c['highest_qualification'] as String?);
    final occ = (c['occupation'] ?? '') as String;
    final mar = switch (c['marital_status']) { 'divorced' => 'divorced', 'widowed' => 'widowed', _ => 'unmarried' };
    final last = DateTime.tryParse((c['last_active_at'] ?? '') as String);
    final m = Member(
      id: c['registration_id'] as String,
      nameBn: name,
      nameEn: name,
      female: female,
      age: (c['age'] ?? 0) as int,
      height: _ftIn(c['height_cm'] as num?),
      maritalKey: mar,
      occupationBn: occ,
      occupationEn: occ,
      locBn: loc,
      locEn: loc,
      eduBn: edu,
      eduEn: edu,
      mode: c['platform_mode'] == 'islamic' ? Mode.islamic : Mode.general,
      premium: c['is_premium'] == true,
      tier: c['premium_tier'] as String?,
      verified: c['is_verified'] == true,
      isNew: c['is_new'] == true,
      match: (c['match_score'] ?? c['completeness_score'] ?? 0) as int,
      minsAgo: last == null ? Member.activeUnknown : DateTime.now().toUtc().difference(last).inMinutes.clamp(0, 99998),
      tone: female ? _pinkT : _blueT,
      photoUrl: c['photo_url'] as String?,
      blurred: c['blurred'] == true,
    );
    cache[m.id] = m;
    // Merge: the chat screen passes a short card, which must not wipe what the lists know.
    raw[m.id] = {...?raw[m.id], ...c};
    if (!c.containsKey('message_state')) _MessageStates.want(m.id);
    return m;
  }

  /// Goes up when a member's message state changes, so cards already on screen repaint.
  static final messageStates = ValueNotifier<int>(0);

  /// [last] is my latest message to them, as the API sends it (null when I never wrote).
  static void setLastMessage(String id, Map? last) => setMessageState(id, last == null ? null : messageState(last));

  static void setMessageState(String id, String? state) {
    if (raw[id]?['message_state'] == state) return;
    raw[id] = {...?raw[id], 'message_state': state};
    messageStates.value++;
  }

  /// list: all | general | islamic | premium
  static Future<List<Member>> browse(String list, {Map<String, dynamic>? query, int page = 1}) async {
    await EduData.load();
    final r = await Api.get('/v1/browse/$list', query: {...?query, 'page': page});
    return [for (final c in (r['data'] as List)) fromCard(Map<String, dynamic>.from(c))];
  }

  /// One page plus the last page number (for infinite scroll).
  static Future<(List<Member>, int)> browsePage(String list, {Map<String, dynamic>? query, int page = 1}) async {
    await EduData.load();
    final r = await Api.get('/v1/browse/$list', query: {...?query, 'page': page});
    return ([for (final c in (r['data'] as List)) fromCard(Map<String, dynamic>.from(c))], (r['meta']?['last_page'] ?? 1) as int);
  }

  static Future<Map<String, dynamic>> profile(String id) async => Map<String, dynamic>.from(await Api.get('/v1/profile/$id'));
}

/// Fills in the message state of cards when the server's lists do not carry it (older server):
/// my conversations tell whom I wrote to, and only those members are asked about.
class _MessageStates {
  static final Set<String> _wanted = {};
  static Timer? _timer;
  static String? _token; // whose conversations [_conv] holds
  static DateTime? _at;
  static final Map<String, Map<String, dynamic>> _conv = {};

  static void want(String id) {
    if (Api.token == null) return;
    _wanted.add(id);
    _timer ??= Timer(const Duration(milliseconds: 50), _run);
  }

  static Future<void> _run() async {
    final ids = {..._wanted};
    _wanted.clear();
    try {
      if (_token != Api.token || _at == null || DateTime.now().difference(_at!).inSeconds > 30) {
        final token = Api.token;
        final found = <String, Map<String, dynamic>>{};
        for (var page = 1, last = 1; page <= last && page <= 3; page++) {
          final r = await Api.get('/v1/conversations', query: {'page': page});
          last = (r['meta']?['last_page'] ?? 1) as int;
          for (final c in r['data'] as List) {
            final o = '${c['other']?['registration_id'] ?? ''}';
            if (o.isNotEmpty) found[o] = {'mine': c['last_message']?['sender_id'] == r['my_id'], 'last': c['last_message']};
          }
        }
        _conv..clear()..addAll(found);
        _token = token;
        _at = DateTime.now();
      }
      for (final id in ids) {
        final c = _conv[id];
        if (c == null || c['last'] == null) continue;
        // Mine and unread: the list says it all. Otherwise ask, for a reaction or my earlier message.
        if (c['mine'] == true && c['last']['read_at'] == null) {
          Live.setLastMessage(id, c['last'] as Map);
        } else {
          Live.setLastMessage(id, (await Api.get('/v1/compose/status/$id'))['last'] as Map?);
        }
      }
    } catch (_) {
      // Only a hint on the card: try again with the next list.
    } finally {
      _timer = null;
      if (_wanted.isNotEmpty) want(_wanted.first);
    }
  }
}

/// Interests + shortlist (website controllers behind /api/v1).
class LiveActions {
  /// Returns the server's message; throws ApiException on failure.
  static Future<String> _msg(Future<dynamic> f) async {
    final r = await f;
    return (r is Map ? (r['message'] ?? '') : '').toString();
  }

  static Future<String> sendInterest(String id) => _msg(Api.post('/v1/interests', {'receiver_id': id}));
  static Future<String> respond(int id, bool accept) => _msg(Api.post('/v1/interests/$id/respond', {'action': accept ? 'accept' : 'reject'}));
  static Future<String> withdraw(int id) => _msg(Api.delete('/v1/interests/$id'));
  /// Reminds a sent interest. Returns {count, cooldown_until, message, limited}; "wait" (429) and
  /// "limit reached" (422 + max) are normal answers, so they are not thrown.
  static Future<Map<String, dynamic>> remind(String receiverId) async {
    try {
      return Map<String, dynamic>.from(await Api.post('/v1/interests/remind', {'receiver_id': receiverId}));
    } on ApiException catch (e) {
      final d = e.data;
      if (d is Map && d['count'] is int) return Map<String, dynamic>.from(d);
      rethrow;
    }
  }

  /// Returns (nowShortlisted, message).
  static Future<(bool, String)> toggleShortlist(String id) async {
    final r = await Api.post('/v1/shortlist/toggle', {'target_id': id});
    return (r['shortlisted'] == true, (r['message'] ?? '').toString());
  }

  static Future<Map<String, dynamic>> interests(String box, String status) async => Map<String, dynamic>.from(await Api.get('/v1/interests/$box', query: {'status': status}));

  /// 'favorites' (my hearts) or 'shortlisted-me' (members who shortlisted me).
  static Future<List<Member>> people(String kind) async {
    await EduData.load();
    final r = await Api.get('/v1/people/$kind');
    return [
      for (final c in (r['data'] as List))
        Live.fromCard({
          ...Map<String, dynamic>.from(c),
          'age': c['birth_date'] == null ? 0 : DateTime.now().difference(DateTime.parse(c['birth_date'])).inDays ~/ 365,
          'is_verified': c['identity_verification_status'] == 'verified',
          'is_favorite': kind == 'favorites',
          'blurred': false,
        }),
    ];
  }

  static Future<List<Member>> shortlist() async {
    await EduData.load();
    final r = await Api.get('/v1/shortlist');
    return [
      for (final c in (r['data'] as List))
        Live.fromCard({
          ...Map<String, dynamic>.from(c),
          'age': c['birth_date'] == null ? 0 : DateTime.now().difference(DateTime.parse(c['birth_date'])).inDays ~/ 365,
          'is_verified': c['identity_verification_status'] == 'verified',
          'is_shortlisted': true,
          'blurred': false,
        }),
    ];
  }
}

/// Inbox + chat (website InboxController behind /api/v1/conversations).
class LiveChat {
  /// Unread messages across all conversations (bottom-nav badge).
  static final unread = ValueNotifier<int>(0);

  static Future<({List<Map<String, dynamic>> rows, String myId})> conversations() async {
    final r = await Api.get('/v1/conversations');
    final rows = [for (final x in r['data'] as List) Map<String, dynamic>.from(x)];
    unread.value = rows.fold<int>(0, (a, x) => a + ((x['unread_count'] ?? 0) as int));
    return (rows: rows, myId: '${r['my_id']}');
  }

  static Future<Map<String, dynamic>> thread(int id) async => Map<String, dynamic>.from(await Api.get('/v1/conversations/$id'));

  static Future<Map<String, dynamic>> send(int id, String body) async => Map<String, dynamic>.from(await Api.post('/v1/conversations/$id/messages', {'body': body}));

  /// New messages + current read/reaction state of recent ones (a server without `states` answers a bare list).
  static Future<({List<Map<String, dynamic>> messages, List<Map<String, dynamic>> states})> poll(int id, int after) async {
    final r = await Api.get('/v1/conversations/$id/poll/$after', query: {'states': 1});
    List<Map<String, dynamic>> rows(dynamic l) => [for (final x in (l as List? ?? const [])) Map<String, dynamic>.from(x)];
    return r is Map ? (messages: rows(r['messages']), states: rows(r['states'])) : (messages: rows(r), states: const <Map<String, dynamic>>[]);
  }

  /// React to a message I received; null removes the reaction.
  static Future<void> react(int messageId, String? reaction) => Api.post('/v1/messages/$messageId/react', {'reaction': reaction});

  /// Finds the conversation id with a member (by registration id), or null.
  static Future<int?> idWith(String registrationId) async {
    final c = await conversations();
    for (final r in c.rows) {
      if ((r['other'] as Map?)?['registration_id'] == registrationId) return r['id'] as int;
    }
    return null;
  }
}

/// Notifications (website NotificationController behind /api/v1/notifications).
class LiveNotif {
  /// Unread count shown on the bell; refreshed on home load and on the notifications screen.
  static final unread = ValueNotifier<int>(0);

  static Future<List<Map<String, dynamic>>> list() async {
    final r = await Api.get('/v1/notifications');
    unread.value = (r['unread_count'] ?? 0) as int;
    return [for (final x in r['data'] as List) Map<String, dynamic>.from(x)];
  }

  static Future<void> refreshCount() async {
    try {
      final r = await Api.get('/v1/notifications');
      unread.value = (r['unread_count'] ?? 0) as int;
    } catch (_) {}
  }

  static Future<void> read(int id) async {
    await Api.post('/v1/notifications/$id/read');
    if (unread.value > 0) unread.value--;
  }

  static Future<void> readAll() async {
    await Api.post('/v1/notifications/read-all');
    unread.value = 0;
  }
}

/// Contact reveal / history / owner requests (website ContactController etc. behind /api/v1).
class LiveContact {
  /// Reveals contact details. Returns (httpStatus, body); 402 (plan/coupon needed) is not thrown.
  static Future<(int, Map<String, dynamic>)> reveal(String id) async {
    try {
      final r = await Api.post('/v1/profile/$id/contact');
      return (200, Map<String, dynamic>.from(r));
    } on ApiException catch (e) {
      if (e.status == 402 && e.data is Map) return (402, Map<String, dynamic>.from(e.data as Map));
      rethrow;
    }
  }

  static Future<List<Map<String, dynamic>>> history(String box) async {
    final r = await Api.get('/v1/contacts/$box');
    return [for (final x in r['data'] as List) Map<String, dynamic>.from(x)];
  }

  static Future<List<Map<String, dynamic>>> requests() async {
    final r = await Api.get('/v1/contact-requests');
    return [for (final x in r['data'] as List) Map<String, dynamic>.from(x)];
  }

  static Future<String> respond(int id, bool approve) async {
    final r = await Api.post('/v1/contact-requests/$id/respond', {'action': approve ? 'approve' : 'reject'});
    return (r is Map ? (r['message'] ?? '') : '').toString();
  }
}
