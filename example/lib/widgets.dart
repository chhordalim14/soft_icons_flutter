import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'inspector.dart';

/// Wide layouts keep the inspector open beside the page.
bool isWide(BuildContext context) => MediaQuery.sizeOf(context).width >= 1100;

/// Animation length, or none when the system asks for reduced motion.
Duration motion(BuildContext context, int ms) =>
    MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : Duration(milliseconds: ms);

/// Shows an icon in the inspector: beside the page, or as a sheet on phones.
void openIcon(BuildContext context, String name) {
  AppScope.of(context).selected = name;
  if (!isWide(context)) showSheet(context, const Inspector(sheet: true));
}

/// Details that slide up from the bottom on phones.
void showSheet(BuildContext context, Widget child) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    backgroundColor: Palette.of(context).surface,
    constraints: const BoxConstraints(maxWidth: 560),
    shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    builder: (_) => child,
  );
}

/// Tappable area that tells its child when it is hovered or focused.
class Pressable extends StatefulWidget {
  const Pressable({
    super.key,
    required this.label,
    required this.onTap,
    required this.builder,
    this.selected = false,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final Widget Function(BuildContext context, bool hot) builder;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _hover = false;
  bool _focus = false;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      button: true,
      selected: widget.selected,
      label: widget.label,
      excludeSemantics: true,
      onTap: widget.onTap,
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: widget.onTap,
          onHover: (v) => setState(() => _hover = v),
          onFocusChange: (v) => setState(() => _focus = v),
          focusColor: Colors.transparent,
          child: widget.builder(context, _hover || _focus),
        ),
      ),
    );
  }
}

/// A rounded chip that fills with the app color while it is selected.
class Pill extends StatelessWidget {
  const Pill({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
    this.name,
    this.icon,
    this.height = 38,
  });

  final String label;

  /// Read by screen readers instead of [label].
  final String? name;
  final IconData? icon;
  final bool selected;
  final double height;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    return Pressable(
      label: name ?? label,
      selected: selected,
      onTap: onTap,
      builder: (context, hot) {
        final color = selected ? Colors.white : palette.text;
        return Container(
          height: height,
          padding: EdgeInsets.symmetric(horizontal: height * 0.37),
          decoration: BoxDecoration(
            gradient: selected ? state.gradient : null,
            color: hot ? palette.raised : palette.surface,
            border: Border.all(
                color: selected ? Colors.white.withAlpha(40) : palette.line),
            borderRadius: BorderRadius.circular(height / 2),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[
                Icon(icon, size: 17, color: color),
                const SizedBox(width: 7),
              ],
              Text(label, style: type(13.5, weight: 520, color: color)),
            ],
          ),
        );
      },
    );
  }
}

/// A large button: filled with the app color, or quiet.
class ActionButton extends StatelessWidget {
  const ActionButton({
    super.key,
    required this.label,
    required this.onTap,
    this.name,
    this.icon,
    this.leading,
    this.primary = true,
    this.height = 46,
  });

  final String label;
  final String? name;
  final IconData? icon;

  /// Replaces [icon], such as a loader. Drawn in the ambient icon color.
  final Widget? leading;
  final bool primary;
  final double height;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final color = primary ? Colors.white : palette.text;
    final mark = leading ?? (icon == null ? null : Icon(icon));
    return Pressable(
      label: name ?? label,
      onTap: onTap,
      builder: (context, hot) => Container(
        height: height,
        padding: EdgeInsets.symmetric(horizontal: height * 0.44),
        decoration: BoxDecoration(
          gradient: primary ? state.gradient : null,
          color: hot ? palette.raised : palette.surface,
          border: Border.all(
              color: primary
                  ? Colors.white.withAlpha(hot ? 120 : 40)
                  : palette.line),
          borderRadius: BorderRadius.circular(height / 2),
          boxShadow: primary
              ? [
                  BoxShadow(
                    color: state.accent.withAlpha(hot ? 130 : 80),
                    blurRadius: 22,
                    offset: const Offset(0, 6),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (mark != null) ...[
              IconTheme.merge(
                  data: IconThemeData(size: height * 0.42, color: color),
                  child: mark),
              const SizedBox(width: 9),
            ],
            Text(label, style: type(14.5, weight: 560, color: color)),
          ],
        ),
      ),
    );
  }
}

/// Code that is copied when it is pressed.
class CodeBox extends StatefulWidget {
  const CodeBox(this.code, {super.key});

  final String code;

  @override
  State<CodeBox> createState() => _CodeBoxState();
}

class _CodeBoxState extends State<CodeBox> {
  String? _copied;

  Future<void> _copy() async {
    final code = widget.code;
    await Clipboard.setData(ClipboardData(text: code));
    if (mounted) setState(() => _copied = code);
  }

  @override
  Widget build(BuildContext context) {
    final palette = Palette.of(context);
    final copied = _copied == widget.code;
    return Pressable(
      label: 'Copy ${widget.code}',
      onTap: _copy,
      builder: (context, hot) => AnimatedContainer(
        duration: motion(context, 140),
        padding: const EdgeInsets.fromLTRB(14, 12, 12, 12),
        decoration: BoxDecoration(
          color: hot ? palette.raised : palette.page,
          border: Border.all(color: palette.line),
          borderRadius: BorderRadius.circular(16),
        ),
        child: Stack(
          children: [
            // Lets long names wrap after a bracket or dot, not mid-word.
            SizedBox(
              width: double.infinity,
              child: Text(
                  widget.code.replaceAllMapped(
                      RegExp(r'[(.]'), (m) => '${m[0]}\u200B'),
                  style:
                      type(12.5, color: palette.text, mono: true, height: 1.5)),
            ),
            // The first line is short, which leaves this corner free.
            Positioned(
              top: 0,
              right: 0,
              child: Row(
                children: [
                  Icon(copied ? SoftIconsBold.check : SoftIcons.copy,
                      size: 17, color: palette.muted),
                  const SizedBox(width: 5),
                  Text(copied ? 'Copied' : 'Copy',
                      style: type(13, weight: 500, color: palette.muted)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A small menu with a check mark beside the current choice.
class ChoiceMenu extends StatelessWidget {
  const ChoiceMenu({
    super.key,
    required this.tooltip,
    required this.items,
    required this.selected,
    required this.onSelected,
    required this.child,
  });

  final String tooltip;
  final List<(String, Widget)> items;
  final int selected;
  final ValueChanged<int> onSelected;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = Palette.of(context);
    return PopupMenuButton<int>(
      tooltip: tooltip,
      position: PopupMenuPosition.under,
      color: palette.surface,
      surfaceTintColor: Colors.transparent,
      constraints: const BoxConstraints(minWidth: 184),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: palette.line),
      ),
      onSelected: onSelected,
      itemBuilder: (_) => [
        for (final (i, (label, leading)) in items.indexed)
          PopupMenuItem(
            value: i,
            height: 42,
            child: Row(
              children: [
                leading,
                const SizedBox(width: 12),
                Expanded(
                  child: Text(label, style: type(14.5, color: palette.text)),
                ),
                if (i == selected)
                  Icon(SoftIconsBold.check, size: 17, color: palette.text),
              ],
            ),
          ),
      ],
      child: child,
    );
  }
}

/// Side margins for a sliver.
class Gutter extends StatelessWidget {
  const Gutter({super.key, required this.sliver});

  final Widget sliver;

  static double of(BuildContext context) =>
      MediaQuery.sizeOf(context).width < 600 ? 16 : 24;

  @override
  Widget build(BuildContext context) => SliverPadding(
        padding: EdgeInsets.symmetric(horizontal: of(context)),
        sliver: sliver,
      );
}

class PageTitle extends StatelessWidget {
  const PageTitle(this.title, this.detail, {super.key, this.action});

  final String title;
  final String detail;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final palette = Palette.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: 28, bottom: 24),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title,
                    style: type(32,
                        weight: 660,
                        color: palette.text,
                        tracking: -0.9,
                        height: 1.15)),
                const SizedBox(height: 4),
                Text(detail, style: type(15, color: palette.muted)),
              ],
            ),
          ),
          if (action != null) ...[const SizedBox(width: 16), action!],
        ],
      ),
    );
  }
}

/// Title of a part of a page.
class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) => Gutter(
        sliver: SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.only(top: 40, bottom: 14),
            child: Text(text,
                style: type(18,
                    weight: 600,
                    color: Palette.of(context).text,
                    tracking: -0.4)),
          ),
        ),
      );
}

class EmptyNote extends StatelessWidget {
  const EmptyNote({
    super.key,
    required this.icon,
    required this.title,
    required this.body,
    required this.action,
    required this.onAction,
  });

  final String icon;
  final String title;
  final String body;
  final String action;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 40, 24, 110),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          iconStyles.first.paint(icon,
              size: 84, tint: state.tintFor(icon), lines: palette.text),
          const SizedBox(height: 16),
          Text(title,
              textAlign: TextAlign.center,
              style:
                  type(20, weight: 600, color: palette.text, tracking: -0.5)),
          const SizedBox(height: 6),
          Text(body,
              textAlign: TextAlign.center,
              style: type(15, color: palette.muted)),
          const SizedBox(height: 18),
          ActionButton(label: action, onTap: onAction),
        ],
      ),
    );
  }
}

class IconGrid extends StatelessWidget {
  IconGrid({super.key, required List<SoftIconInfo> icons})
      : items = [for (final e in icons) (e.name, readable(e.name))];

  /// Icons under names of your own: (icon, label).
  const IconGrid.labeled(this.items, {super.key});

  final List<(String, String)> items;

  @override
  Widget build(BuildContext context) {
    return SliverGrid.builder(
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 124,
        mainAxisExtent: 112,
        crossAxisSpacing: 10,
        mainAxisSpacing: 10,
      ),
      itemCount: items.length,
      itemBuilder: (context, i) {
        final (name, label) = items[i];
        return _IconCell(name, label, key: ValueKey(name));
      },
    );
  }
}

class _IconCell extends StatelessWidget {
  const _IconCell(this.name, this.label, {super.key});

  final String name;
  final String label;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.tile(context);
    final selected = isWide(context) && state.selected == name;
    return Pressable(
      label: label,
      selected: selected,
      onTap: () => openIcon(context, name),
      builder: (context, hot) {
        final tint = state.tintFor(name);
        return AnimatedContainer(
          duration: motion(context, 140),
          decoration: BoxDecoration(
            color: hot || selected ? palette.raised : palette.surface,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
                color: selected
                    ? state.accent
                    : hot
                        ? tint.withAlpha(120)
                        : palette.line),
          ),
          padding: const EdgeInsets.fromLTRB(8, 10, 8, 11),
          child: Stack(
            children: [
              Column(
                children: [
                  Expanded(
                    child: Center(
                      child: AnimatedScale(
                        scale: hot && state.motion == null ? 1.1 : 1,
                        duration: motion(context, 220),
                        curve: Curves.easeOutBack,
                        child: SoftAnimatedIcon(
                          animation:
                              state.motion?.animation ?? SoftIconAnimation.beat,
                          playing: hot && state.motion != null,
                          child: state.style.paint(name,
                              size: 46,
                              tint: state.colorFor(name),
                              lines: palette.text),
                        ),
                      ),
                    ),
                  ),
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: type(12.5, weight: 480, color: palette.text),
                  ),
                ],
              ),
              if (state.isSaved(name))
                Positioned(
                  top: 0,
                  right: 2,
                  child: Icon(SoftIconsSolid.heart, size: 13, color: tint),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// A white, softly shaded icon with a shadow, for colored cards.
class CardIcon extends StatelessWidget {
  const CardIcon(this.name,
      {super.key, required this.size, required this.tint});

  final String name;
  final double size;
  final Color tint;

  @override
  Widget build(BuildContext context) {
    final shade = cardShade(tint);
    return Stack(
      children: [
        Icon(
          SoftIconsSolid.byName[name],
          size: size,
          color: shade.withAlpha(0),
          shadows: [
            Shadow(
              color: shade.withAlpha(130),
              blurRadius: size * 0.16,
              offset: Offset(0, size * 0.08),
            ),
          ],
        ),
        SoftColorIcon(
          SoftIconsSolid.byName[name]!,
          back: SoftIconsDuotone.byName[name],
          size: size,
          color: Color.lerp(cardGradient(tint).colors.last, Colors.white, 0.88),
          backColor: shade,
        ),
      ],
    );
  }
}

/// A bright card with a white icon that opens something.
class GradientCard extends StatelessWidget {
  const GradientCard({
    super.key,
    required this.label,
    required this.title,
    required this.icon,
    required this.tint,
    required this.onTap,
    this.detail,
    this.iconSize = 72,
    this.titleSize = 16,
    this.iconAlign = Alignment.centerRight,
    this.arrow = false,
    this.animation,
    this.selected = false,
    this.backdrop,
  });

  final String label;
  final String title;
  final String? detail;
  final String icon;
  final Color tint;
  final VoidCallback onTap;
  final double iconSize;
  final double titleSize;

  /// Centered icons sit above the title, others beside it.
  final Alignment iconAlign;
  final bool arrow;
  final SoftIconAnimation? animation;
  final bool selected;

  /// Drawn behind the icon.
  final Widget? backdrop;

  @override
  Widget build(BuildContext context) {
    final palette = Palette.of(context);
    final centered = iconAlign.x == 0;
    return Pressable(
      label: label,
      selected: selected,
      onTap: onTap,
      builder: (context, hot) {
        final picture = CardIcon(icon, size: iconSize, tint: tint);
        return Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            gradient: cardGradient(tint),
            borderRadius: BorderRadius.circular(20),
          ),
          foregroundDecoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
                width: selected ? 3 : 1.2,
                color: selected
                    ? palette.text
                    : Colors.white.withAlpha(hot ? 170 : 70)),
          ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (backdrop != null) backdrop!,
              Padding(
                padding: centered
                    ? const EdgeInsets.only(bottom: 42)
                    : EdgeInsets.only(right: arrow ? 26 : 14, left: 14),
                child: Align(
                  alignment: iconAlign,
                  child: animation != null
                      ? SoftAnimatedIcon(animation: animation!, child: picture)
                      : AnimatedScale(
                          scale: hot ? 1.08 : 1,
                          duration: motion(context, 240),
                          curve: Curves.easeOutCubic,
                          child: picture,
                        ),
                ),
              ),
              Align(
                alignment: centered ? Alignment.bottomLeft : Alignment.topLeft,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(17, 14, 12, 14),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: type(titleSize,
                              weight: 660, color: ink, tracking: -0.3)),
                      if (detail != null)
                        Text(detail!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: type(13,
                                weight: 480, color: ink.withAlpha(205))),
                    ],
                  ),
                ),
              ),
              if (arrow)
                Positioned(
                  right: 11,
                  bottom: 11,
                  child: Container(
                    width: 24,
                    height: 24,
                    decoration: const BoxDecoration(
                        color: Colors.white, shape: BoxShape.circle),
                    child: const Icon(SoftIconsBold.chevronRight,
                        size: 15, color: ink),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// Icon construction grid: 24 units, live area, and keyline circle.
class KeylinePainter extends CustomPainter {
  const KeylinePainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final unit = size.width / 24;
    final hair = Paint()
      ..color = color.withAlpha(20)
      ..strokeWidth = 1;
    final guide = Paint()
      ..color = color.withAlpha(48)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    for (var i = 0; i <= 24; i += 2) {
      final at = i * unit;
      canvas.drawLine(Offset(at, 0), Offset(at, size.height), hair);
      canvas.drawLine(Offset(0, at), Offset(size.width, at), hair);
    }
    canvas.drawRRect(
      RRect.fromRectAndRadius(
          Rect.fromLTWH(unit * 3, unit * 3, unit * 18, unit * 18),
          Radius.circular(unit * 3)),
      guide,
    );
    canvas.drawCircle(size.center(Offset.zero), unit * 10, guide);
  }

  @override
  bool shouldRepaint(KeylinePainter old) => old.color != color;
}
