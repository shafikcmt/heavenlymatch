import 'package:material_ui/material_ui.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../data/wizard_schema.dart';
import '../../widgets/common.dart';

/// Searchable single-choice bottom sheet.
Future<String?> showPicker(BuildContext context, String title, List<Opt> opts, String? cur) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _Picker(title, opts, cur),
  );
}

class _Picker extends StatefulWidget {
  final String title;
  final List<Opt> opts;
  final String? cur;
  const _Picker(this.title, this.opts, this.cur);
  @override
  State<_Picker> createState() => _PickerState();
}

class _PickerState extends State<_Picker> {
  String q = '';
  @override
  Widget build(BuildContext context) {
    final list = widget.opts.where((o) => q.isEmpty || o.bn.toLowerCase().contains(q.toLowerCase()) || o.en.toLowerCase().contains(q.toLowerCase())).toList();
    return DraggableScrollableSheet(
      initialChildSize: widget.opts.length > 8 ? .85 : .55,
      minChildSize: .4,
      maxChildSize: .92,
      expand: false,
      builder: (_, sc) => Material(
        color: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        clipBehavior: Clip.antiAlias,
        child: Column(children: [
          const SizedBox(height: 10),
          Container(width: 42, height: 4, decoration: BoxDecoration(color: Hm.slate200, borderRadius: BorderRadius.circular(4))),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 8, 6),
            child: Row(children: [Expanded(child: Text(widget.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))), IconButton(onPressed: () => Navigator.pop(context), icon: const Icon(Icons.close_rounded))]),
          ),
          if (widget.opts.length > 7)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: TextField(onChanged: (x) => setState(() => q = x), decoration: InputDecoration(hintText: pl('খুঁজুন', 'Search'), prefixIcon: const Icon(Icons.search_rounded), filled: true, fillColor: Hm.bg, contentPadding: const EdgeInsets.symmetric(vertical: 12), border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none))),
            ),
          Expanded(
            child: ListView.builder(
              controller: sc,
              itemCount: list.length,
              itemBuilder: (_, i) {
                final o = list[i];
                final on = o.v == widget.cur;
                return ListTile(
                  title: Text(optLabel(o), style: TextStyle(fontWeight: on ? FontWeight.w800 : FontWeight.w500, color: on ? Hm.primary700 : Hm.ink)),
                  trailing: on ? const Icon(Icons.check_circle_rounded, color: Hm.primary700) : null,
                  onTap: () {
                    tap();
                    Navigator.pop(context, o.v);
                  },
                );
              },
            ),
          ),
        ]),
      ),
    );
  }
}


String pl(String bn, String en) => isBn ? bn : en;
String optLabel(Opt o) => isBn ? o.bn : o.en;

/// Multi-choice bottom sheet (checkbox list + Done).
Future<Set<String>?> showMultiPicker(BuildContext context, String title, List<Opt> opts, Set<String> cur) {
  return showModalBottomSheet<Set<String>>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _Multi(title, opts, {...cur}),
  );
}

class _Multi extends StatefulWidget {
  final String title;
  final List<Opt> opts;
  final Set<String> sel;
  const _Multi(this.title, this.opts, this.sel);
  @override
  State<_Multi> createState() => _MultiState();
}

class _MultiState extends State<_Multi> {
  @override
  Widget build(BuildContext context) {
    return DraggableScrollableSheet(
      initialChildSize: .8,
      minChildSize: .4,
      maxChildSize: .92,
      expand: false,
      builder: (_, sc) => Material(
        color: Colors.white,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
        clipBehavior: Clip.antiAlias,
        child: Column(children: [
          const SizedBox(height: 10),
          Container(width: 44, height: 5, decoration: BoxDecoration(color: Hm.line, borderRadius: BorderRadius.circular(3))),
          Padding(padding: const EdgeInsets.all(16), child: Text(widget.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))),
          Expanded(
            child: ListView(controller: sc, children: [
              for (final o in widget.opts)
                CheckboxListTile(
                  value: widget.sel.contains(o.v),
                  activeColor: Hm.primary600,
                  title: Text(isBn ? o.bn : o.en, style: const TextStyle(fontWeight: FontWeight.w600)),
                  onChanged: (x) => setState(() => x == true ? widget.sel.add(o.v) : widget.sel.remove(o.v)),
                ),
            ]),
          ),
          Padding(padding: const EdgeInsets.all(16), child: SolidButton(isBn ? 'নির্বাচন সম্পন্ন' : 'Done', color: Hm.primary700, height: 50, onTap: () => Navigator.pop(context, widget.sel))),
        ]),
      ),
    );
  }
}
