import 'wizard_schema.dart';

/// Maps the wizard's local form state (`v`) to/from the server's biodata columns
/// (website BiodataWizardController behind /api/v1/biodata/wizard/{step}).
///
/// The app keeps location pickers as local ids and a few composite fields under
/// app-side keys; the server stores names and its own column names.
class WizardSync {
  final List<dynamic> divisions, districts, upazilas;
  WizardSync(this.divisions, this.districts, this.upazilas);

  Map? _byId(List<dynamic> src, Object? id) => src.cast<Map?>().firstWhere((e) => e!['id'].toString() == '$id', orElse: () => null);
  String? _nameOf(List<dynamic> src, Object? id) => id == null ? null : (_byId(src, id)?['name'] as String?);
  String? _idByName(List<dynamic> src, Object? name, {String? divId, String? distId}) {
    if (name == null || '$name'.isEmpty) return null;
    for (final e in src) {
      if (e['name'] != name) continue;
      if (divId != null && e['division_id']?.toString() != divId) continue;
      if (distId != null && e['district_id']?.toString() != distId) continue;
      return e['id'].toString();
    }
    return null;
  }

  static const _bools = {'toggle', 'alive', 'check'};

  /// Server → local state.
  void load(Map<String, dynamic> b, Map<String, dynamic> v) {
    final types = {for (final s in kSteps) for (final f in s.fields) if (f.key.isNotEmpty) f.key: f.type};
    b.forEach((k, val) {
      if (val == null) return;
      if (_bools.contains(types[k])) {
        v[k] = val == true || val == 1 || val == '1';
      } else if (val is! Map && val is! List) {
        v[k] = val;
      }
    });

    // Date of birth → three pickers.
    final bd = DateTime.tryParse('${b['birth_date'] ?? ''}');
    if (bd != null) {
      v['dob_d'] = '${bd.day}';
      v['dob_m'] = '${bd.month}';
      v['dob_y'] = '${bd.year}';
    }

    // Present address.
    final pc = (b['residing_country'] ?? 'Bangladesh') as String;
    v['present_country'] = pc;
    if (pc == 'Bangladesh') {
      // Older profiles only have the permanent-style columns; treat those as the present address.
      final legacy = b['current_division'] == null && b['current_district'] == null;
      final dv = _idByName(divisions, legacy ? b['division'] : b['current_division']);
      final ds = _idByName(districts, legacy ? b['district'] : b['current_district'], divId: dv);
      v['present_division'] = dv;
      v['present_district'] = ds;
      v['present_upazila'] = _idByName(upazilas, legacy ? b['upazila'] : b['current_upazila'], distId: ds);
    } else {
      v['present_state'] = b['current_division'];
      v['present_city'] = b['residing_city'];
    }
    v['present_area'] = b['current_area'] ?? ((b['current_division'] == null && b['current_district'] == null) ? b['village_area'] : null);

    // Permanent address ("same as present" when nothing separate is stored).
    final permCountry = (b['permanent_country'] ?? pc) as String;
    final noPresent = b['current_division'] == null && b['current_district'] == null;
    final same = (b['division'] == null && b['district'] == null && b['village_area'] == null) || noPresent || (b['division'] == b['current_division'] && b['district'] == b['current_district'] && b['village_area'] == b['current_area']);
    v['permanent_same_as_present'] = same;
    v['permanent_country'] = permCountry;
    if (!same) {
      if (permCountry == 'Bangladesh') {
        final dv = _idByName(divisions, b['division']);
        final ds = _idByName(districts, b['district'], divId: dv);
        v['permanent_division'] = dv;
        v['permanent_district'] = ds;
        v['permanent_upazila'] = _idByName(upazilas, b['upazila'], distId: ds);
      } else {
        v['permanent_state'] = b['division'];
        v['permanent_city'] = b['district'];
      }
      v['permanent_area'] = b['village_area'];
    }

    // Education.
    final recs = <Map<String, dynamic>>[];
    for (final r in (b['education_details'] as List? ?? [])) {
      final m = Map<String, dynamic>.from(r as Map);
      if (m['level'] == null && m['note'] != null) {
        v['edu_note'] = m['note'];
      } else {
        recs.add(m);
      }
    }
    v['edu_records'] = recs;
    v['training_courses'] = [for (final c in (b['training_courses'] as List? ?? [])) Map<String, dynamic>.from(c as Map)];
    v['brothers_details'] = [for (final c in (b['brothers_details'] as List? ?? [])) Map<String, dynamic>.from(c as Map)];
    v['sisters_details'] = [for (final c in (b['sisters_details'] as List? ?? [])) Map<String, dynamic>.from(c as Map)];

    // Partner location: names → local ids.
    final pdv = '${b['partner_division'] ?? ''}'.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty);
    v['partner_division'] = [for (final n in pdv) ?_idByName(divisions, n)].join(',');
    v['partner_districts'] = [for (final n in (b['partner_districts'] as List? ?? [])) ?_idByName(districts, n)];
  }

  /// Local state → payload for one wizard step (only that step's fields).
  Map<String, dynamic> payload(StepDef s, Map<String, dynamic> v, bool Function(String only) visible) {
    final out = <String, dynamic>{};
    for (final f in s.fields) {
      if (f.key.isEmpty || !visible(f.only)) continue;
      switch (f.type) {
        case 'dob':
          final d = v['dob_d'], m = v['dob_m'], y = v['dob_y'];
          if (d != null && m != null && y != null) out['birth_date'] = '$y-${'$m'.padLeft(2, '0')}-${'$d'.padLeft(2, '0')}';
        case 'addr' || 'ploc' || 'edu' || 'photo' || 'sib' || 'courses':
          break; // handled below
        default:
          out[f.key] = v[f.key];
      }
    }

    if (s.id == 2) {
      final pc = (v['present_country'] ?? 'Bangladesh') as String;
      out['residing_country'] = pc;
      out['current_area'] = v['present_area'];
      if (pc == 'Bangladesh') {
        out['current_division'] = _nameOf(divisions, v['present_division']);
        out['current_district'] = _nameOf(districts, v['present_district']);
        out['current_upazila'] = _nameOf(upazilas, v['present_upazila']);
      } else {
        out['current_division'] = v['present_state'];
        out['residing_city'] = v['present_city'];
      }
      final same = v['permanent_same_as_present'] == true;
      out['same_as_permanent'] = same;
      if (!same) {
        final c = (v['permanent_country'] ?? 'Bangladesh') as String;
        out['permanent_country'] = c;
        out['village_area'] = v['permanent_area'];
        if (c == 'Bangladesh') {
          out['division'] = _nameOf(divisions, v['permanent_division']);
          out['district'] = _nameOf(districts, v['permanent_district']);
          out['upazila'] = _nameOf(upazilas, v['permanent_upazila']);
        } else {
          out['division'] = v['permanent_state'];
          out['district'] = v['permanent_city'];
        }
      }
      out.remove('permanent_same_as_present');
    }
    if (s.id == 4) {
      final recs = [
        for (final r in (v['edu_records'] as List? ?? [])) {for (final e in (r as Map).entries) if (e.key != 'manual') e.key: e.value},
        if ('${v['edu_note'] ?? ''}'.isNotEmpty) {'note': v['edu_note']},
      ];
      out['education_details'] = recs;
      out['highest_qualification'] = v['highest_qualification'];
      out['training_courses'] = [for (final c in (v['training_courses'] as List? ?? [])) if ((c as Map).values.any((x) => '$x'.isNotEmpty)) c];
    }
    if (s.id == 6) {
      for (final k in ['brothers', 'sisters']) {
        out['${k}_details'] = v['${k}_details'] ?? [];
      }
    }
    if (s.id == 8) {
      out['partner_division'] = [for (final id in '${v['partner_division'] ?? ''}'.split(',')) ?_nameOf(divisions, id.isEmpty ? null : id)].join(',');
      out['partner_districts'] = [for (final id in (v['partner_districts'] as List? ?? [])) ?_nameOf(districts, id)];
    }
    return out;
  }
}
