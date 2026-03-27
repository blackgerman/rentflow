import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shimmer/shimmer.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final maintenanceFilterProvider = StateProvider<String?>((ref) => null);

final maintenanceListProvider = FutureProvider.autoDispose((ref) async {
  final filter = ref.watch(maintenanceFilterProvider);
  final dio = ref.watch(dioProvider);
  final params = filter != null ? '?status=$filter&limit=50' : '?limit=50';
  final res = await dio.get('/maintenance$params');
  return (res.data['data'] as List).cast<Map<String, dynamic>>();
});

class MaintenanceScreen extends ConsumerWidget {
  const MaintenanceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filter = ref.watch(maintenanceFilterProvider);
    final listAsync = ref.watch(maintenanceListProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Maintenance', style: TextStyle(fontWeight: FontWeight.bold))),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(children: [
              _chip(ref, null, 'All', filter),
              const SizedBox(width: 8),
              _chip(ref, 'open', 'Open', filter),
              const SizedBox(width: 8),
              _chip(ref, 'in_progress', 'In Progress', filter),
              const SizedBox(width: 8),
              _chip(ref, 'resolved', 'Resolved', filter),
              const SizedBox(width: 8),
              _chip(ref, 'closed', 'Closed', filter),
            ]),
          ),
        ),
        Expanded(
          child: listAsync.when(
            loading: () => Shimmer.fromColors(
              baseColor: Colors.grey[300]!,
              highlightColor: Colors.grey[100]!,
              child: ListView.builder(padding: const EdgeInsets.all(16), itemCount: 6, itemBuilder: (_, __) => Container(height: 72, margin: const EdgeInsets.only(bottom: 8), color: Colors.white)),
            ),
            error: (e, _) => Center(child: Text('Error: $e')),
            data: (list) => list.isEmpty
                ? const Center(child: Text('No requests found', style: TextStyle(color: Colors.grey)))
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: list.length,
                    itemBuilder: (_, i) => _requestCard(list[i], context),
                  ),
          ),
        ),
      ]),
      floatingActionButton: FloatingActionButton(
        backgroundColor: kPrimary,
        foregroundColor: Colors.white,
        child: const Icon(Icons.add),
        onPressed: () => _showNewRequestSheet(context, ref),
      ),
    );
  }

  Widget _chip(WidgetRef ref, String? value, String label, String? current) {
    final selected = current == value;
    return FilterChip(
      label: Text(label),
      selected: selected,
      selectedColor: kPrimaryLight,
      checkmarkColor: kPrimary,
      labelStyle: TextStyle(color: selected ? kPrimary : Colors.grey[700], fontWeight: selected ? FontWeight.bold : FontWeight.normal),
      onSelected: (_) => ref.read(maintenanceFilterProvider.notifier).state = value,
    );
  }

  Widget _requestCard(Map<String, dynamic> req, BuildContext context) {
    final priority = req['priority'] as String? ?? 'medium';
    final priorityColor = priority == 'urgent' ? kError : priority == 'high' ? kWarning : priority == 'medium' ? kPrimary : Colors.grey;
    final status = req['status'] as String? ?? 'open';
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: Container(width: 4, height: 40, color: priorityColor, decoration: BoxDecoration(borderRadius: BorderRadius.circular(2))),
        title: Text(req['title'] as String? ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
        subtitle: Text('${req['category'] ?? ''} · Unit ${req['unit']?['unit_number'] ?? '?'}', style: const TextStyle(fontSize: 12)),
        trailing: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(status.replaceAll('_', ' '), style: TextStyle(fontSize: 11, color: status == 'resolved' ? kSuccess : status == 'in_progress' ? kWarning : kPrimary, fontWeight: FontWeight.w600)),
          Text(req['created_at'] != null ? (req['created_at'] as String).substring(0, 10) : '', style: TextStyle(fontSize: 10, color: Colors.grey[500])),
        ]),
        onTap: () => context.push('/maintenance/${req['id']}'),
      ),
    );
  }

  void _showNewRequestSheet(BuildContext context, WidgetRef ref) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => _NewRequestSheet(onSaved: () { ref.invalidate(maintenanceListProvider); Navigator.pop(context); }),
    );
  }
}

class _NewRequestSheet extends ConsumerStatefulWidget {
  final VoidCallback onSaved;
  const _NewRequestSheet({required this.onSaved});

  @override
  ConsumerState<_NewRequestSheet> createState() => _NewRequestSheetState();
}

class _NewRequestSheetState extends ConsumerState<_NewRequestSheet> {
  final _formKey = GlobalKey<FormState>();
  final _titleCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  String _category = 'plumbing';
  String _priority = 'medium';
  String? _unitId;
  List<Map<String, dynamic>> _units = [];
  bool _loading = false;
  bool _loadingUnits = true;

  @override
  void initState() {
    super.initState();
    _loadUnits();
  }

  Future<void> _loadUnits() async {
    try {
      final dio = ref.read(dioProvider);
      final res = await dio.get('/units?limit=100');
      setState(() { _units = (res.data['data'] as List).cast<Map<String, dynamic>>(); _loadingUnits = false; });
    } catch (_) {
      setState(() => _loadingUnits = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom, left: 16, right: 16, top: 24),
      child: Form(
        key: _formKey,
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Text('New Maintenance Request', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          _loadingUnits ? const LinearProgressIndicator() : DropdownButtonFormField<String>(
            value: _unitId,
            decoration: const InputDecoration(labelText: 'Unit'),
            items: _units.map((u) => DropdownMenuItem(value: u['id'] as String, child: Text('Unit ${u['unit_number']} — ${u['property']?['name'] ?? ''}'))).toList(),
            onChanged: (v) => setState(() => _unitId = v),
            validator: (v) => v == null ? 'Select a unit' : null,
          ),
          const SizedBox(height: 12),
          TextFormField(controller: _titleCtrl, decoration: const InputDecoration(labelText: 'Title'), validator: (v) => v!.isEmpty ? 'Required' : null),
          const SizedBox(height: 12),
          TextFormField(controller: _descCtrl, decoration: const InputDecoration(labelText: 'Description'), maxLines: 3, validator: (v) => v!.isEmpty ? 'Required' : null),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(child: DropdownButtonFormField<String>(
              value: _category,
              decoration: const InputDecoration(labelText: 'Category'),
              items: ['plumbing','electrical','heating','appliance','structural','other'].map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
              onChanged: (v) => setState(() => _category = v!),
            )),
            const SizedBox(width: 12),
            Expanded(child: DropdownButtonFormField<String>(
              value: _priority,
              decoration: const InputDecoration(labelText: 'Priority'),
              items: ['low','medium','high','urgent'].map((p) => DropdownMenuItem(value: p, child: Text(p))).toList(),
              onChanged: (v) => setState(() => _priority = v!),
            )),
          ]),
          const SizedBox(height: 20),
          ElevatedButton(
            onPressed: _loading ? null : _submit,
            child: _loading ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('Submit Request'),
          ),
          const SizedBox(height: 16),
        ]),
      ),
    );
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      final dio = ref.read(dioProvider);
      await dio.post('/maintenance', data: {'unit_id': _unitId, 'title': _titleCtrl.text, 'description': _descCtrl.text, 'category': _category, 'priority': _priority});
      widget.onSaved();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e'), backgroundColor: kError));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}
