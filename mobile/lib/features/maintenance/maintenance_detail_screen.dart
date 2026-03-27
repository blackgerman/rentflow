import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:image_picker/image_picker.dart';
import 'package:dio/dio.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final maintenanceDetailProvider = FutureProvider.autoDispose.family<Map<String, dynamic>, String>((ref, id) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/maintenance/$id');
  return res.data as Map<String, dynamic>;
});

class MaintenanceDetailScreen extends ConsumerStatefulWidget {
  final String requestId;
  const MaintenanceDetailScreen({super.key, required this.requestId});

  @override
  ConsumerState<MaintenanceDetailScreen> createState() => _MaintenanceDetailScreenState();
}

class _MaintenanceDetailScreenState extends ConsumerState<MaintenanceDetailScreen> {
  bool _updatingStatus = false;
  bool _uploadingImages = false;

  Future<void> _changeStatus(String newStatus) async {
    setState(() => _updatingStatus = true);
    try {
      final dio = ref.read(dioProvider);
      await dio.patch('/maintenance/${widget.requestId}/status', data: {'status': newStatus});
      ref.invalidate(maintenanceDetailProvider(widget.requestId));
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e'), backgroundColor: kError));
    } finally {
      if (mounted) setState(() => _updatingStatus = false);
    }
  }

  Future<void> _addPhotos() async {
    final picker = ImagePicker();
    final images = await picker.pickMultiImage();
    if (images.isEmpty) return;

    setState(() => _uploadingImages = true);
    try {
      final dio = ref.read(dioProvider);
      final formData = FormData();
      for (final img in images) {
        final bytes = await img.readAsBytes();
        formData.files.add(MapEntry('images', MultipartFile.fromBytes(bytes, filename: img.name)));
      }
      await dio.post('/maintenance/${widget.requestId}/images', data: formData);
      ref.invalidate(maintenanceDetailProvider(widget.requestId));
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error uploading: $e'), backgroundColor: kError));
    } finally {
      if (mounted) setState(() => _uploadingImages = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final reqAsync = ref.watch(maintenanceDetailProvider(widget.requestId));

    return Scaffold(
      appBar: AppBar(title: const Text('Request Details')),
      body: reqAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (req) {
          final priority = req['priority'] as String? ?? 'medium';
          final priorityColor = priority == 'urgent' ? kError : priority == 'high' ? kWarning : kPrimary;
          final images = (req['image_urls'] as List?)?.cast<String>() ?? [];

          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: priorityColor.withOpacity(0.1), borderRadius: BorderRadius.circular(6)), child: Text(priority.toUpperCase(), style: TextStyle(color: priorityColor, fontSize: 11, fontWeight: FontWeight.bold))),
                const SizedBox(width: 8),
                Text(req['category'] as String? ?? '', style: TextStyle(color: Colors.grey[600], fontSize: 13)),
              ]),
              const SizedBox(height: 12),
              Text(req['title'] as String? ?? '', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Text(req['description'] as String? ?? '', style: TextStyle(color: Colors.grey[700], fontSize: 14, height: 1.5)),
              const SizedBox(height: 16),
              Row(children: [
                Icon(Icons.apartment, size: 16, color: Colors.grey[500]),
                const SizedBox(width: 4),
                Text('Unit ${req['unit']?['unit_number'] ?? '?'}', style: TextStyle(color: Colors.grey[600])),
                const SizedBox(width: 16),
                Icon(Icons.calendar_today, size: 16, color: Colors.grey[500]),
                const SizedBox(width: 4),
                Text((req['created_at'] as String?)?.substring(0, 10) ?? '', style: TextStyle(color: Colors.grey[600])),
              ]),
              const SizedBox(height: 24),
              const Text('Change Status', style: TextStyle(fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              _updatingStatus
                  ? const LinearProgressIndicator()
                  : Wrap(spacing: 8, children: ['open', 'in_progress', 'resolved', 'closed'].map((s) {
                      final isCurrent = req['status'] == s;
                      return OutlinedButton(
                        onPressed: isCurrent ? null : () => _changeStatus(s),
                        style: OutlinedButton.styleFrom(
                          backgroundColor: isCurrent ? kPrimary : null,
                          foregroundColor: isCurrent ? Colors.white : kPrimary,
                          side: BorderSide(color: kPrimary),
                        ),
                        child: Text(s.replaceAll('_', ' ')),
                      );
                    }).toList()),
              const SizedBox(height: 24),
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                const Text('Photos', style: TextStyle(fontWeight: FontWeight.bold)),
                TextButton.icon(
                  onPressed: _uploadingImages ? null : _addPhotos,
                  icon: _uploadingImages ? const SizedBox(height: 16, width: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.add_photo_alternate),
                  label: Text(_uploadingImages ? 'Uploading...' : 'Add Photos'),
                ),
              ]),
              if (images.isEmpty)
                Text('No photos attached', style: TextStyle(color: Colors.grey[500], fontSize: 13))
              else
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 3, crossAxisSpacing: 8, mainAxisSpacing: 8),
                  itemCount: images.length,
                  itemBuilder: (_, i) => ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: CachedNetworkImage(imageUrl: images[i], fit: BoxFit.cover, placeholder: (_, __) => Container(color: Colors.grey[200])),
                  ),
                ),
            ]),
          );
        },
      ),
    );
  }
}
