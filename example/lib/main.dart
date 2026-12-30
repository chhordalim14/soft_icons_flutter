import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

void main() => runApp(const SoftIconsDemoApp());

class SoftIconsDemoApp extends StatelessWidget {
  const SoftIconsDemoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'SoftIcons Demo',
      theme: ThemeData(
        scaffoldBackgroundColor: const Color(0xFFE9E9EB),
        useMaterial3: true,
      ),
      home: const DemoHomePage(),
    );
  }
}

class _NavItem {
  const _NavItem(this.label, this.outline, this.solid);
  final String label;
  final IconData outline;
  final IconData solid;
}

class DemoHomePage extends StatefulWidget {
  const DemoHomePage({super.key});

  @override
  State<DemoHomePage> createState() => _DemoHomePageState();
}

class _DemoHomePageState extends State<DemoHomePage> {
  int _index = 0;
  bool _useSolidActive = false;
  int _weight = 0; // 0: Regular, 1: Light, 2: Thin

  List<SoftIconInfo> get _catalog => switch (_weight) {
        1 => SoftIconsLight.all,
        2 => SoftIconsThin.all,
        _ => SoftIcons.all,
      };

  IconData _navIcon(_NavItem item, bool selected) {
    if (selected && _useSolidActive) return item.solid;
    return switch (_weight) {
      1 => SoftIconsLight.byName[item.label.toLowerCase()] ?? item.outline,
      2 => SoftIconsThin.byName[item.label.toLowerCase()] ?? item.outline,
      _ => item.outline,
    };
  }

  static const _items = <_NavItem>[
    _NavItem('Home', SoftIcons.home, SoftIcons.homeSolid),
    _NavItem('Cart', SoftIcons.cart, SoftIcons.cartSolid),
    _NavItem('Orders', SoftIcons.orders, SoftIcons.ordersSolid),
    _NavItem('Profile', SoftIcons.profile, SoftIcons.profileSolid),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'SoftIcons',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: Color(0xFF181818),
                    ),
                  ),
                  FilterChip(
                    label: const Text('Solid active'),
                    selected: _useSolidActive,
                    onSelected: (v) => setState(() => _useSolidActive = v),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SegmentedButton<int>(
                segments: const [
                  ButtonSegment(value: 0, label: Text('Regular')),
                  ButtonSegment(value: 1, label: Text('Light')),
                  ButtonSegment(value: 2, label: Text('Thin')),
                ],
                selected: {_weight},
                onSelectionChanged: (s) => setState(() => _weight = s.first),
              ),
              const SizedBox(height: 16),
              Expanded(
                child: GridView.builder(
                  itemCount: _catalog.length,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 4,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 12,
                    childAspectRatio: 0.92,
                  ),
                  itemBuilder: (context, i) {
                    final info = _catalog[i];
                    return Container(
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      padding: const EdgeInsets.all(8),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(info.icon, size: 28, color: const Color(0xFF181818)),
                          const SizedBox(height: 8),
                          Text(
                            info.name,
                            textAlign: TextAlign.center,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 11,
                              color: Color(0xFF6C6C70),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 16),
              // Floating rounded pill bottom navigation bar matching the reference design
              Container(
                padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(34),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x14000000),
                      blurRadius: 24,
                      offset: Offset(0, 8),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: List.generate(_items.length, (i) {
                    final item = _items[i];
                    final selected = i == _index;
                    final color =
                        selected ? const Color(0xFF181818) : const Color(0xFF8E8E93);
                    return GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => setState(() => _index = i),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              _navIcon(item, selected),
                              size: 26,
                              color: color,
                            ),
                            const SizedBox(height: 6),
                            Text(
                              item.label,
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight:
                                    selected ? FontWeight.w500 : FontWeight.w400,
                                color: color,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
