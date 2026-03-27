import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shimmer/shimmer.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final propertiesProvider = FutureProvider.autoDispose((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/properties?page=1&limit=50');
  return (res.data['data'] as List).cast<Map<String, dynamic>>();
});

class PropertiesScreen extends ConsumerWidget {
  const PropertiesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final propertiesAsync = ref.watch(propertiesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Properties', style: TextStyle(fontWeight: FontWeight.bold))),
      body: propertiesAsync.when(
        loading: () => _shimmer(),
        error: (e, _) => Center(child: Text('Error loading properties: $e')),
        data: (properties) => properties.isEmpty
            ? const Center(child: Text('No properties yet.'))
            : ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: properties.length,
                itemBuilder: (_, i) => _propertyCard(properties[i], context),
              ),
      ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: kPrimary,
        foregroundColor: Colors.white,
        child: const Icon(Icons.add),
        onPressed: () => _showAddPropertySheet(context, ref),
      ),
    );
  }

  Widget _propertyCard(Map<String, dynamic> p, BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: ListTile(
        contentPadding: const EdgeInsets.all(16),
        title: Text(p['name'] as String? ?? '', style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const SizedBox(height: 4),
          Text('${p['city']}, ${p['country']}', style: TextStyle(color: Colors.grey[600], fontSize: 13)),
          Text('${p['total_units']} units · ${p['property_type']?.toString().replaceAll('_', ' ') ?? ''}', style: TextStyle(color: Colors.grey[500], fontSize: 12)),
        ]),
        trailing: const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey),
        onTap: () => context.push('/properties/${p['id']}'),
      ),
    );
  }

  void _showAddPropertySheet(BuildContext context, WidgetRef ref) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => _AddPropertySheet(onSaved: () { ref.invalidate(propertiesProvider); Navigator.pop(context); }),
    );
  }

  Widget _shimmer() => Shimmer.fromColors(
    baseColor: Colors.grey[300]!,
    highlightColor: Colors.grey[100]!,
    child: ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: 5,
      itemBuilder: (_, __) => Container(height: 80, margin: const EdgeInsets.only(bottom: 12), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12))),
    ),
  );
}

class _AddPropertySheet extends ConsumerStatefulWidget {
  final VoidCallback onSaved;
  const _AddPropertySheet({required this.onSaved});

  @override
  ConsumerState<_AddPropertySheet> createState() => _AddPropertySheetState();
}

class _AddPropertySheetState extends ConsumerState<_AddPropertySheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _cityCtrl = TextEditingController();
  final _countryCtrl = TextEditingController(text: 'Canada');
  final _postalCtrl = TextEditingController();
  final _unitsCtrl = TextEditingController();
  String _propertyType = 'apartment_building';
  bool _loading = false;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom, left: 16, right: 16, top: 24),
      child: Form(
        key: _formKey,
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Text('Add Property', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          TextFormField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Property Name'), validator: (v) => v!.isEmpty ? 'Required' : null),
          const SizedBox(height: 12),
          TextFormField(controller: _addressCtrl, decoration: const InputDecoration(labelText: 'Address'), validator: (v) => v!.isEmpty ? 'Required' : null),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(child: TextFormField(controller: _cityCtrl, decoration: const InputDecoration(labelText: 'City'), validator: (v) => v!.isEmpty ? 'Required' : null)),
            const SizedBox(width: 12),
            Expanded(child: TextFormField(controller: _postalCtrl, decoration: const InputDecoration(labelText: 'Postal Code'))),
          ]),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: _propertyType,
            decoration: const InputDecoration(labelText: 'Type'),
            items: ['apartment_building', 'house', 'condo', 'commercial'].map((t) => DropdownMenuItem(value: t, child: Text(t.replaceAll('_', ' ')))).toList(),
            onChanged: (v) => setState(() => _propertyType = v!),
          ),
          const SizedBox(height: 12),
          TextFormField(controller: _unitsCtrl, decoration: const InputDecoration(labelText: 'Total Units'), keyboardType: TextInputType.number, validator: (v) => v!.isEmpty ? 'Required' : null),
          const SizedBox(height: 20),
          ElevatedButton(
            onPressed: _loading ? null : _submit,
            child: _loading ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('Create Property'),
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
      await dio.post('/properties', data: {
        'name': _nameCtrl.text,
        'address': _addressCtrl.text,
        'city': _cityCtrl.text,
        'country': _countryCtrl.text,
        'postal_code': _postalCtrl.text,
        'property_type': _propertyType,
        'total_units': int.parse(_unitsCtrl.text),
      });
      widget.onSaved();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e'), backgroundColor: kError));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }
}
