import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'downloads.dart';
import 'widgets.dart';

/// Everything about the selected icon: preview, code, files, style and motion.
class Inspector extends StatefulWidget {
  const Inspector({super.key, this.sheet = false});

  final bool sheet;

  @override
  State<Inspector> createState() => _InspectorState();
}

class _InspectorState extends State<Inspector> {
  double _size = 150;
  String? _copied;

  Future<void> _copy(String code) async {
    await Clipboard.setData(ClipboardData(text: code));
    if (mounted) setState(() => _copied = code);
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final name = state.selected;
    final tint = state.tintFor(name);
    final code = state.snippet(name);
    final playing = state.motion;
    final saved = state.isSaved(name);
    // Leaves room for the jump.
    final size = playing?.animation == SoftIconAnimation.bounce
        ? math.min(_size, 116.0)
        : _size;
    final duotone = iconStyles[1];
    // Dark lines on the bright card, with a white body where a style has one.
    final picture = state.blackIcons
        ? state.style.paint(name, size: size, tint: black, lines: black)
        : (state.style.isSolid ? duotone : state.style)
            .drawOnTint(name, size: size);

    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(14, widget.sheet ? 0 : 14, 14, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            height: 224,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: state.blackIcons
                    ? const [Colors.white, Color(0xFFE4E2F2)]
                    : [
                        Color.lerp(tint, Colors.white, 0.16)!,
                        tint,
                        const Color(0xFFC79BFF),
                      ],
              ),
            ),
            child: Center(
              child: SizedBox.square(
                dimension: size,
                child: CustomPaint(
                  painter: const KeylinePainter(ink),
                  child: AnimatedSwitcher(
                    duration: motion(context, 200),
                    child: KeyedSubtree(
                      key: ValueKey(
                          '$name${state.styleIndex}${state.blackIcons}'),
                      child: playing == null
                          ? picture
                          : SoftAnimatedIcon(
                              animation: playing.animation, child: picture),
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              SizedBox(
                width: 46,
                child: Text('${size.round()}px',
                    style: type(13, color: palette.muted)),
              ),
              Expanded(
                child: SliderTheme(
                  data: SliderThemeData(
                    trackHeight: 4,
                    activeTrackColor: state.accent,
                    inactiveTrackColor: palette.line,
                    thumbColor: state.dark ? Colors.white : state.accent,
                    overlayColor: state.accent.withAlpha(40),
                    thumbShape:
                        const RoundSliderThumbShape(enabledThumbRadius: 7),
                  ),
                  child: Slider(
                    value: size,
                    min: 16,
                    max: 200,
                    semanticFormatterCallback: (v) => '${v.round()} pixels',
                    onChanged: (v) => setState(() => _size = v),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 2),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(readable(name),
                        style: type(24,
                            weight: 640, color: palette.text, tracking: -0.6)),
                    Text(
                        '${readable(categoryOf[name]!)}  '
                        'U+${SoftIcons.byName[name]!.codePoint.toRadixString(16).toUpperCase()}',
                        style: type(14, color: palette.muted)),
                  ],
                ),
              ),
              SoftAnimatedIcon(
                animation: SoftIconAnimation.pop,
                trigger: SoftIconTrigger.tap,
                child: IconButton(
                  tooltip: saved ? 'Remove from saved' : 'Save icon',
                  onPressed: () => state.toggleSaved(name),
                  icon: Icon(saved ? SoftIconsSolid.heart : SoftIcons.heart,
                      size: 23, color: saved ? tint : palette.text),
                ),
              ),
              if (widget.sheet)
                IconButton(
                  tooltip: 'Close',
                  onPressed: () => Navigator.pop(context),
                  icon: Icon(SoftIcons.close, size: 23, color: palette.muted),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Pressable(
            label: 'Copy $code',
            onTap: () => _copy(code),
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
                        code.replaceAllMapped(
                            RegExp(r'[(.]'), (m) => '${m[0]}\u200B'),
                        style: type(12.5,
                            color: palette.text, mono: true, height: 1.5)),
                  ),
                  // The first line is short, which leaves this corner free.
                  Positioned(
                    top: 0,
                    right: 0,
                    child: Row(
                      children: [
                        Icon(
                            _copied == code
                                ? SoftIconsBold.check
                                : SoftIcons.copy,
                            size: 17,
                            color: palette.muted),
                        const SizedBox(width: 5),
                        Text(_copied == code ? 'Copied' : 'Copy',
                            style: type(13, weight: 500, color: palette.muted)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          IconDownloads(name),
          _heading('Color', palette),
          Wrap(
            spacing: 6,
            children: [
              for (final on in [false, true])
                Pill(
                  label: on ? 'Black' : 'Colorful',
                  name: on ? 'Black color' : 'Colorful color',
                  height: 34,
                  selected: state.blackIcons == on,
                  onTap: () => state.blackIcons = on,
                ),
            ],
          ),
          _heading('Motion', palette),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final option in [null, ...iconMotions])
                Pill(
                  label: option?.label ?? 'None',
                  name: '${option?.label ?? 'No'} motion',
                  height: 34,
                  selected: playing == option,
                  onTap: () => state.motion = option,
                ),
            ],
          ),
          _heading('Styles', palette),
          _Columns(
            count: 4,
            height: 70,
            children: [
              for (final (i, style) in iconStyles.indexed)
                _StyleCell(
                  style: style,
                  icon: name,
                  selected: state.styleIndex == i,
                  onTap: () => state.styleIndex = i,
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _heading(String text, Palette palette) => Padding(
        padding: const EdgeInsets.only(top: 22, bottom: 10),
        child: Text(text, style: type(14.5, weight: 580, color: palette.text)),
      );
}

/// Columns that share the width evenly.
class _Columns extends StatelessWidget {
  const _Columns(
      {required this.count, required this.height, required this.children});

  final int count;
  final double height;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return GridView(
      shrinkWrap: true,
      primary: false,
      padding: EdgeInsets.zero,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: count,
        mainAxisExtent: height,
        crossAxisSpacing: 8,
        mainAxisSpacing: 8,
      ),
      children: children,
    );
  }
}

class _StyleCell extends StatelessWidget {
  const _StyleCell({
    required this.style,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final IconStyle style;
  final String icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final color = selected ? Colors.white : palette.text;
    return Pressable(
      label: '${style.label} style',
      selected: selected,
      onTap: onTap,
      builder: (context, hot) => Container(
        decoration: BoxDecoration(
          gradient: selected ? state.gradient : null,
          color: hot ? palette.raised : palette.page,
          border: Border.all(
              color: selected ? Colors.white.withAlpha(40) : palette.line),
          borderRadius: BorderRadius.circular(16),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            style.draw(icon,
                size: 28, color: color, accent: color.withAlpha(90)),
            const SizedBox(height: 4),
            Text(style.label, style: type(11.5, weight: 480, color: color)),
          ],
        ),
      ),
    );
  }
}
