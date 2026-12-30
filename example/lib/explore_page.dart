import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'downloads.dart';
import 'hero_art.dart';
import 'widgets.dart';

class ExplorePage extends StatelessWidget {
  const ExplorePage({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final wide = isWide(context);
    final results = state.results;
    final category = state.category;
    final page = CustomScrollView(
      // Each category opens at its top.
      key: ValueKey(category),
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      slivers: [
        if (category != null)
          SliverToBoxAdapter(child: _CategoryHeader(category))
        else if (state.query.isEmpty)
          const SliverToBoxAdapter(child: _Collections()),
        SliverPersistentHeader(pinned: true, delegate: _Filters(wide)),
        if (results.isEmpty)
          SliverToBoxAdapter(
            child: EmptyNote(
              icon: 'search',
              title: 'No icons match',
              body: 'Try a shorter word, or look in every category.',
              action: 'Clear filters',
              onAction: () {
                state.query = '';
                state.category = null;
              },
            ),
          )
        else
          Gutter(sliver: IconGrid(icons: results)),
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
    return page;
  }
}

/// Headline, art, and the cards that open a few categories.
class _Collections extends StatelessWidget {
  const _Collections();

  static const _featured = [
    'movie',
    'food',
    'nature',
    'travel',
    'gaming',
    'holidays',
  ];

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final side = Gutter.of(context);
    Widget card(String id, {bool small = false}) => GradientCard(
          label: 'Open ${readable(id)}',
          title: readable(id),
          detail: '${state.countIn(id)} icons',
          icon: categoryIcon(id),
          tint: state.tintOf(id),
          arrow: !small,
          iconSize: small ? 74 : 72,
          iconAlign: small ? const Alignment(1, 0.75) : const Alignment(1, 0.2),
          onTap: () => state.category = id,
        );
    return LayoutBuilder(
      builder: (context, box) {
        final roomy = box.maxWidth >= 640;
        final columns = box.maxWidth >= 780 ? 3 : 2;
        return Column(
          children: [
            _Hero(roomy: roomy),
            if (roomy)
              Padding(
                padding: EdgeInsets.symmetric(horizontal: side),
                child: SizedBox(
                  height: 222,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Expanded(flex: 15, child: _KhmerCard()),
                      for (var c = 0; c < columns; c++) ...[
                        const SizedBox(width: 12),
                        Expanded(
                          flex: 10,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Expanded(child: card(_featured[c])),
                              const SizedBox(height: 12),
                              Expanded(child: card(_featured[c + columns])),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              )
            else ...[
              Padding(
                padding: EdgeInsets.symmetric(horizontal: side),
                child: const SizedBox(height: 184, child: _KhmerCard()),
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 136,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: EdgeInsets.symmetric(horizontal: side),
                  itemCount: _featured.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 12),
                  itemBuilder: (_, i) => SizedBox(
                      width: 148, child: card(_featured[i], small: true)),
                ),
              ),
            ],
            const SizedBox(height: 14),
          ],
        );
      },
    );
  }
}

/// 1000 as 1,000.
String _thousands(int n) =>
    '$n'.replaceAllMapped(RegExp(r'\B(?=(\d{3})+$)'), (_) => ',');

class _Hero extends StatelessWidget {
  const _Hero({required this.roomy});

  final bool roomy;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final size = roomy ? 46.0 : 33.0;
    final heading = type(size,
        weight: 680,
        color: palette.text,
        tracking: -size * 0.035,
        height: 1.08);
    final words = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Row(
            children: [
              Text('${_thousands(catalog.length)} icons. ', style: heading),
              ShaderMask(
                blendMode: BlendMode.srcIn,
                shaderCallback: (r) => LinearGradient(
                  colors: state.dark
                      ? const [
                          Color(0xFF8F9BFF),
                          Color(0xFFC77DFF),
                          Color(0xFFFF7AC6)
                        ]
                      : const [
                          Color(0xFF4A55E8),
                          Color(0xFF8B35D6),
                          Color(0xFFC42B8C)
                        ],
                ).createShader(r),
                child: Text('${iconStyles.length} styles.', style: heading),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Text('Beautiful icons for your next project',
            style: type(roomy ? 17 : 15.5, color: palette.muted)),
        SizedBox(height: roomy ? 20 : 18),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            DownloadAll(icons: catalog, name: 'all'),
            ActionButton(
              label: 'Browse styles',
              icon: SoftIcons.layers,
              primary: false,
              onTap: () => state.tab = 3,
            ),
          ],
        ),
      ],
    );
    final side = Gutter.of(context);
    if (!roomy) {
      return Padding(
        padding: EdgeInsets.fromLTRB(side, 14, side, 22),
        child: Align(alignment: Alignment.centerLeft, child: words),
      );
    }
    return SizedBox(
      height: 208,
      child: Stack(
        children: [
          const Positioned.fill(
            left: 330,
            child: HeroArt(),
          ),
          Positioned(left: side, top: 12, width: 500, child: words),
        ],
      ),
    );
  }
}

/// Angkor Wat in front of a row of temples.
class _KhmerCard extends StatelessWidget {
  const _KhmerCard();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final tint = state.tintOf('khmer_icons');
    final shade = cardShade(tint);
    return LayoutBuilder(
      builder: (context, box) {
        final temple = (box.maxHeight * 0.8).clamp(0.0, box.maxWidth * 0.56);
        Widget far(String icon, double left, double size, int alpha) =>
            Positioned(
              left: box.maxWidth * left,
              bottom: -size * 0.1,
              child: Icon(SoftIconsSolid.byName[icon],
                  size: size, color: shade.withAlpha(alpha)),
            );
        return GradientCard(
          label: 'Open Khmer Icons',
          title: 'Khmer Icons',
          detail: '${state.countIn('khmer_icons')} icons',
          titleSize: 20,
          icon: 'angkor_wat',
          tint: tint,
          arrow: true,
          iconSize: temple,
          iconAlign: const Alignment(1, 1.2),
          onTap: () => state.category = 'khmer_icons',
          backdrop: Stack(
            children: [
              far('stupa', -0.06, temple * 0.6, 46),
              far('angkor_wat', 0.1, temple * 0.74, 66),
              far('prasat', 0.36, temple * 0.62, 46),
            ],
          ),
        );
      },
    );
  }
}

/// Top of an open category.
class _CategoryHeader extends StatelessWidget {
  const _CategoryHeader(this.category);

  final String category;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final side = Gutter.of(context);
    final roomy = MediaQuery.sizeOf(context).width >= 600;
    final icons = [
      for (final e in catalog)
        if (e.category == category) e,
    ];
    return Padding(
      padding: EdgeInsets.fromLTRB(side, 6, side, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Pressable(
                label: 'Back to all icons',
                onTap: () => state.category = null,
                builder: (context, hot) {
                  final color = hot ? palette.text : palette.muted;
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(SoftIcons.arrowLeft, size: 18, color: color),
                        const SizedBox(width: 6),
                        Text('All icons', style: type(14, color: color)),
                      ],
                    ),
                  );
                },
              ),
              const Spacer(),
              if (!roomy) DownloadAll(icons: icons, name: category),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  gradient: cardGradient(state.tintOf(category)),
                  borderRadius: BorderRadius.circular(22),
                ),
                child: Center(
                  child: CardIcon(categoryIcon(category),
                      size: 50, tint: state.tintOf(category)),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(readable(category),
                        style: type(28,
                            weight: 600,
                            color: palette.text,
                            tracking: -0.9,
                            height: 1.15)),
                    Text('${icons.length} icons',
                        style: type(15, color: palette.muted)),
                  ],
                ),
              ),
              if (roomy) DownloadAll(icons: icons, name: category),
            ],
          ),
          const SizedBox(height: 18),
        ],
      ),
    );
  }
}

/// Logo and categories, on wide screens.
class Sidebar extends StatelessWidget {
  const Sidebar({super.key});

  @override
  Widget build(BuildContext context) {
    final palette = Palette.of(context);
    return Container(
      width: 224,
      decoration: BoxDecoration(
        color: palette.surface.withAlpha(120),
        border: Border(right: BorderSide(color: palette.line)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.fromLTRB(22, 20, 12, 14),
            child: Logo(),
          ),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 16),
              itemExtent: 40,
              itemCount: categories.length + 1,
              itemBuilder: (context, i) =>
                  _SidebarItem(i == 0 ? null : categories[i - 1]),
            ),
          ),
        ],
      ),
    );
  }
}

class _SidebarItem extends StatelessWidget {
  const _SidebarItem(this.id);

  /// Null for all icons.
  final String? id;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final id = this.id;
    final selected = state.tab == 0 && state.category == id;
    final label = id == null ? 'All icons' : readable(id);
    final count = id == null ? catalog.length : state.countIn(id);
    return Pressable(
      label: '$label, $count icons',
      selected: selected,
      onTap: () => state.category = id,
      builder: (context, hot) {
        final color = selected ? Colors.white : palette.text;
        return Container(
          margin: const EdgeInsets.symmetric(vertical: 1),
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(
            gradient: selected ? state.gradient : null,
            color: selected ? null : palette.raised.withAlpha(hot ? 255 : 0),
            borderRadius: BorderRadius.circular(13),
          ),
          child: Row(
            children: [
              if (id == null)
                Icon(SoftIconsSolid.grid, size: 22, color: color)
              else if (state.blackIcons)
                Icon(SoftIconsSolid.byName[categoryIcon(id)],
                    size: 23, color: color)
              else
                iconStyles.first.paint(categoryIcon(id),
                    size: 23,
                    tint: selected ? Colors.white : state.tintOf(id),
                    lines: color),
              const SizedBox(width: 11),
              Expanded(
                child: Text(label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style:
                        type(14, weight: selected ? 600 : 480, color: color)),
              ),
              Text('$count',
                  style: type(12.5,
                      weight: 480,
                      color: selected ? Colors.white : palette.muted)),
            ],
          ),
        );
      },
    );
  }
}

/// Styles stay in reach while the grid scrolls. Phones also get search and
/// the categories here, since they have no sidebar.
class _Filters extends SliverPersistentHeaderDelegate {
  const _Filters(this.wide);

  final bool wide;

  @override
  double get minExtent => wide ? 62 : 118;
  @override
  double get maxExtent => minExtent;
  @override
  bool shouldRebuild(_Filters old) => old.wide != wide;

  @override
  Widget build(BuildContext context, double shrink, bool overlaps) =>
      _FilterBar(wide, overlaps);
}

/// A widget of its own, so it follows theme and style changes while pinned.
/// Switches every icon between its own color and plain black.
class _BlackPill extends StatelessWidget {
  const _BlackPill();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return Pill(
      label: 'Black',
      name: 'Black icons',
      icon: SoftIcons.contrast,
      selected: state.blackIcons,
      onTap: () => state.blackIcons = !state.blackIcons,
    );
  }
}

class _FilterBar extends StatelessWidget {
  const _FilterBar(this.wide, this.covering);

  final bool wide;

  /// True while icons scroll under the bar.
  final bool covering;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final side = Gutter.of(context);
    return DecoratedBox(
      // Fades at the lower edge, where icons scroll under it.
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          stops: const [0, 0.8, 1],
          colors: [
            palette.page.withAlpha(covering ? 255 : 0),
            palette.page.withAlpha(covering ? 255 : 0),
            palette.page.withAlpha(0),
          ],
        ),
      ),
      child: Column(
        children: [
          const SizedBox(height: 8),
          if (wide)
            _strip(side, iconStyles.length + 1, (n) {
              if (n == 0) return const _BlackPill();
              final i = n - 1;
              return Pill(
                label: iconStyles[i].label,
                icon: iconStyles[i].isDuotone
                    ? SoftIcons.star
                    : iconStyles[i].icons!['star'],
                selected: state.styleIndex == i,
                onTap: () => state.styleIndex = i,
              );
            })
          else ...[
            Padding(
              padding: EdgeInsets.symmetric(horizontal: side),
              child: SizedBox(
                height: 44,
                child: Row(
                  children: [
                    const Expanded(child: SearchField()),
                    const SizedBox(width: 8),
                    ChoiceMenu(
                      tooltip: 'Icon style',
                      selected: state.styleIndex,
                      onSelected: (i) => state.styleIndex = i,
                      items: [
                        for (final style in iconStyles)
                          (
                            style.label,
                            style.draw('star',
                                size: 22,
                                color: palette.text,
                                accent: palette.muted)
                          ),
                      ],
                      child: Container(
                        height: 44,
                        padding: const EdgeInsets.only(left: 14, right: 10),
                        decoration: BoxDecoration(
                          color: palette.surface,
                          border: Border.all(color: palette.line),
                          borderRadius: BorderRadius.circular(22),
                        ),
                        child: Row(
                          children: [
                            Text(state.style.label,
                                style: type(14.5,
                                    weight: 500, color: palette.text)),
                            const SizedBox(width: 4),
                            Icon(SoftIcons.chevronDown,
                                size: 18, color: palette.muted),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 10),
            _strip(side, categories.length + 2, (n) {
              if (n == 0) return const _BlackPill();
              final i = n - 1;
              final id = i == 0 ? null : categories[i - 1];
              return Pill(
                label: id == null ? 'All' : readable(id),
                selected: state.category == id,
                onTap: () => state.category = id,
              );
            }),
          ],
        ],
      ),
    );
  }

  Widget _strip(double side, int count, Widget Function(int) build) => SizedBox(
        height: 38,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: EdgeInsets.symmetric(horizontal: side),
          itemCount: count,
          separatorBuilder: (_, __) => const SizedBox(width: 8),
          itemBuilder: (_, i) => build(i),
        ),
      );
}

/// Sits in the top bar on wide screens and above the grid on phones.
class SearchField extends StatefulWidget {
  const SearchField({super.key});

  @override
  State<SearchField> createState() => _SearchFieldState();
}

class _SearchFieldState extends State<SearchField> {
  final _text = TextEditingController();

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    // The query can also change from outside this field.
    if (_text.text != state.query) _text.text = state.query;
    OutlineInputBorder border(Color color) => OutlineInputBorder(
        borderRadius: BorderRadius.circular(22),
        borderSide: BorderSide(color: color));
    return TextField(
      controller: _text,
      focusNode: state.searchFocus,
      onChanged: (v) => state.query = v,
      textInputAction: TextInputAction.search,
      cursorColor: palette.text,
      style: type(14.5, color: palette.text),
      decoration: InputDecoration(
        filled: true,
        fillColor: palette.surface,
        hoverColor: palette.surface,
        hintText: 'Search icons',
        hintStyle: type(14.5, color: palette.muted),
        contentPadding: EdgeInsets.zero,
        prefixIcon: Icon(SoftIcons.search, size: 19, color: palette.muted),
        suffixIcon: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (isWide(context) && state.query.isEmpty)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: palette.raised,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                    defaultTargetPlatform == TargetPlatform.macOS
                        ? '⌘ K'
                        : 'Ctrl K',
                    style: type(12, weight: 520, color: palette.muted)),
              )
            else
              Text('${state.results.length}',
                  style: type(12.5, color: palette.muted)),
            if (state.query.isEmpty)
              const SizedBox(width: 18)
            else
              IconButton(
                tooltip: 'Clear search',
                onPressed: () => state.query = '',
                icon: Icon(SoftIcons.close, size: 19, color: palette.text),
              ),
          ],
        ),
        enabledBorder: border(palette.line),
        focusedBorder: border(state.accent),
      ),
    );
  }
}
