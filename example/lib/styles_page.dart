import 'package:flutter/material.dart';

import 'app_state.dart';
import 'widgets.dart';

/// The selected icon in every style, side by side.
class StylesPage extends StatelessWidget {
  const StylesPage({super.key});

  static const _samples = [
    'rocket',
    'home',
    'camera',
    'bell',
    'heart',
    'cart',
    'settings',
    'robot',
    'truck',
    'leaf',
    'trophy',
    'popcorn',
    'theater_masks',
  ];

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final tile = Palette.tile(context);
    final name = state.selected;
    return CustomScrollView(
      slivers: [
        Gutter(
          sliver: SliverToBoxAdapter(
            child: PageTitle('${readable(name)}, ${iconStyles.length} ways',
                'Pick a style to use it everywhere.'),
          ),
        ),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 60,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: EdgeInsets.symmetric(horizontal: Gutter.of(context)),
              itemCount: _samples.length,
              separatorBuilder: (_, __) => const SizedBox(width: 4),
              itemBuilder: (context, i) {
                final selected = _samples[i] == name;
                return Pressable(
                  label: 'Show ${readable(_samples[i])}',
                  selected: selected,
                  onTap: () => state.selected = _samples[i],
                  builder: (context, hot) => AnimatedContainer(
                    duration: motion(context, 140),
                    width: 60,
                    decoration: BoxDecoration(
                      color: selected
                          ? tile.raised
                          : hot || state.blackIcons
                              ? tile.surface
                              : tile.surface.withAlpha(0),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Center(
                      child: state.style.paint(_samples[i],
                          size: 34,
                          tint: state.colorFor(_samples[i]),
                          lines: palette.text),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 18)),
        Gutter(
          sliver: SliverGrid.builder(
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 280,
              mainAxisExtent: 204,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
            ),
            itemCount: iconStyles.length,
            itemBuilder: (context, i) => _StyleTile(i, name),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
  }
}

class _StyleTile extends StatelessWidget {
  const _StyleTile(this.index, this.name);

  final int index;
  final String name;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.tile(context);
    final style = iconStyles[index];
    final selected = state.styleIndex == index;
    return Pressable(
      label: '${style.label}, ${style.note}',
      selected: selected,
      onTap: () => state.styleIndex = index,
      builder: (context, hot) => AnimatedContainer(
        duration: motion(context, 160),
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        decoration: BoxDecoration(
          color: hot ? palette.raised : palette.surface,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
              width: 2, color: selected ? state.accent : palette.line),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Center(
                child: style.paint(name,
                    size: 96, tint: state.colorFor(name), lines: palette.text),
              ),
            ),
            Text(style.label,
                style: type(15, weight: 560, color: palette.text)),
            Text(style.note,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: type(13, color: palette.muted)),
          ],
        ),
      ),
    );
  }
}
