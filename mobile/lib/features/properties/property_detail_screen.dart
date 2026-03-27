import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:shimmer/shimmer.dart';
import '../../core/api/api_client.dart';
import '../../core/theme/theme.dart';

final propertyDetailProvider = FutureProvider.autoDispose.family<Map<String, dynamic>, String>((ref, id) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/properties/$id');
  return res.data as Map<String, dynamic>;
});

final propertyUnitsProvider = FutureProvider.autoDispose.family<List<Map<String, dynamic>>, String>((ref, id) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/properties/$id/units');
  return (res.data as List).cast<Map<String, dynamic>>();
});

final propertyStatsProvider = FutureProvider.autoDispose.family<Map<String, dynamic>, String>((ref, id) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/properties/$id/stats');
  return res.data as Map<String, dynamic>;
});

class PropertyDetailScreen extends ConsumerStatefulWidget {
  final String propertyId;
  const PropertyDetailScreen({super.key, required this.propertyId});

  @override
  ConsumerState<PropertyDetailScreen> createState() => _PropertyDetailScreenState();
}

class _PropertyDetailScreenState extends ConsumerState<PropertyDetailScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final propertyAsync = ref.watch(propertyDetailProvider(widget.propertyId));

    return Scaffold(
      body: propertyAsync.when(
        loading: () => Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator())),
        error: (e, _) => Scaffold(appBar: AppBar(), body: Center(child: Text('Error: $e'))),
        data: (property) => _buildContent(property),
      ),
    );
  }

  Widget _buildContent(Map<String, dynamic> property) {
    return NestedScrollView(
      headerSliverBuilder: (context, _) => [
        SliverAppBar(
          expandedHeight: property['cover_image_url'] != null ? 200 : 80,
          pinned: true,
          flexibleSpace: FlexibleSpaceBar(
            title: Text(property['name'] as String? ?? '', style: const TextStyle(color: Colors.white, shadows: [Shadow(blurRadius: 4, color: Colors.black54)])),
            background: property['cover_image_url'] != null
                ? CachedNetworkImage(imageUrl: property['cover_image_url'] as String, fit: BoxFit.cover, placeholder: (_, __) => Container(color: Colors.grey[200]))
                : Container(color: kPrimary),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Text('${property['address']}, ${property['city']}', style: TextStyle(color: Colors.grey[600])),
          ),
        ),
        SliverPersistentHeader(
          delegate: _SliverTabBarDelegate(TabBar(controller: _tabController, tabs: const [Tab(text: 'Units'), Tab(text: 'Stats')], labelColor: kPrimary, unselectedLabelColor: Colors.grey)),
          pinned: true,
        ),
      ],
      body: TabBarView(
        controller: _tabController,
        children: [
          _UnitsTab(propertyId: widget.propertyId),
          _StatsTab(propertyId: widget.propertyId),
        ],
      ),
    );
  }
}

class _SliverTabBarDelegate extends SliverPersistentHeaderDelegate {
  final TabBar tabBar;
  _SliverTabBarDelegate(this.tabBar);
  @override double get minExtent => tabBar.preferredSize.height;
  @override double get maxExtent => tabBar.preferredSize.height;
  @override Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) => Container(color: Colors.white, child: tabBar);
  @override bool shouldRebuild(_SliverTabBarDelegate old) => false;
}

class _UnitsTab extends ConsumerWidget {
  final String propertyId;
  const _UnitsTab({required this.propertyId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final unitsAsync = ref.watch(propertyUnitsProvider(propertyId));
    return unitsAsync.when(
      loading: () => Shimmer.fromColors(
        baseColor: Colors.grey[300]!,
        highlightColor: Colors.grey[100]!,
        child: ListView.builder(padding: const EdgeInsets.all(16), itemCount: 4, itemBuilder: (_, __) => Container(height: 60, margin: const EdgeInsets.only(bottom: 8), color: Colors.white)),
      ),
      error: (e, _) => Center(child: Text('Error: $e')),
      data: (units) => ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: units.length,
        itemBuilder: (_, i) {
          final u = units[i];
          final status = u['status'] as String? ?? 'vacant';
          final statusColor = status == 'occupied' ? kSuccess : status == 'maintenance' ? kWarning : Colors.grey;
          return Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              title: Text('Unit ${u['unit_number']}', style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text('${u['bedrooms']} bed · ${u['bathrooms']} bath'),
              trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text('CA\$ ${double.tryParse(u['base_rent']?.toString() ?? '0')?.toStringAsFixed(0) ?? '0'}/mo', style: const TextStyle(fontWeight: FontWeight.bold)),
                Container(margin: const EdgeInsets.only(top: 4), padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2), decoration: BoxDecoration(color: statusColor.withOpacity(0.1), borderRadius: BorderRadius.circular(12)), child: Text(status, style: TextStyle(fontSize: 10, color: statusColor, fontWeight: FontWeight.w600))),
              ]),
            ),
          );
        },
      ),
    );
  }
}

class _StatsTab extends ConsumerWidget {
  final String propertyId;
  const _StatsTab({required this.propertyId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final statsAsync = ref.watch(propertyStatsProvider(propertyId));
    return statsAsync.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(child: Text('Error: $e')),
      data: (stats) => SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            _statChip('Total Units', '${stats['total_units']}'),
            const SizedBox(width: 12),
            _statChip('Occupied', '${stats['occupied_units']}'),
            const SizedBox(width: 12),
            _statChip('Vacancy', '${stats['vacancy_rate']}%'),
          ]),
          const SizedBox(height: 24),
          const Text('Monthly Revenue', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 12),
          SizedBox(
            height: 200,
            child: BarChart(
              BarChartData(
                barGroups: List.generate(6, (i) => BarChartGroupData(x: i, barRods: [BarChartRodData(toY: (double.tryParse(stats['monthly_revenue']?.toString() ?? '0') ?? 0) * (0.6 + i * 0.1), color: kPrimary, width: 20, borderRadius: BorderRadius.circular(4))])),
                borderData: FlBorderData(show: false),
                gridData: const FlGridData(show: false),
                titlesData: const FlTitlesData(show: false),
              ),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _statChip(String label, String value) => Expanded(
    child: Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: kPrimaryLight, borderRadius: BorderRadius.circular(8)),
      child: Column(children: [
        Text(value, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: kPrimary)),
        Text(label, style: TextStyle(fontSize: 11, color: Colors.grey[600])),
      ]),
    ),
  );
}
