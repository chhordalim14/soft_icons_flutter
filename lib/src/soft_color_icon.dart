import 'package:flutter/widgets.dart';

import 'soft_duotone_icon.dart';
import 'soft_icons_tile_data.dart';

/// Paints an icon with a soft gradient made from one color.
///
/// ```dart
/// SoftColorIcon(
///   SoftIconsSolid.camera,
///   back: SoftIconsDuotone.camera, // fills the cut-out details
///   color: Color(0xFF7D9BFF),
/// )
/// ```
///
/// Works with every single-color style. Leave [back] out for line styles and for
/// `SoftIconsTile`, whose picture is filled with [backColor] by itself.
class SoftColorIcon extends StatelessWidget {
  const SoftColorIcon(
    this.icon, {
    super.key,
    this.back,
    this.size,
    this.color,
    this.backColor,
    this.semanticLabel,
  });

  /// Any icon from `SoftIconsSolid` or a line style.
  final IconData icon;

  /// The same icon from `SoftIconsDuotone`. Its body shows through the holes
  /// of a solid icon.
  final SoftDuotoneIconData? back;

  /// Logical pixel size. Falls back to the ambient [IconTheme].
  final double? size;

  /// The color the gradient is made from. Falls back to the ambient
  /// [IconTheme].
  final Color? color;

  /// Color behind the holes. Defaults to a pale version of [color].
  final Color? backColor;

  /// Optional accessibility label.
  final String? semanticLabel;

  /// The gradient of a color, from top to bottom.
  static (Color, Color) gradientOf(Color color) {
    final hsl = HSLColor.fromColor(color);
    // Blues lean to violet and warm colors to orange, never to gray.
    final shift = hsl.hue > 175 && hsl.hue < 225 ? 16 : -9;
    return (
      Color.lerp(color, const Color(0xFFFFFFFF), 0.3)!,
      hsl
          .withHue((hsl.hue + shift) % 360)
          .withLightness((hsl.lightness * 0.84).clamp(0, 1))
          .toColor(),
    );
  }

  /// The color behind the holes of a solid icon.
  static Color backOf(Color color) =>
      Color.lerp(color, const Color(0xFFFFFFFF), 0.82)!;

  /// The part of a tile that lies behind its picture, for an icon of 24 units.
  static const Rect tileBack = Rect.fromLTRB(4.4, 4.4, 19.6, 19.6);

  @override
  Widget build(BuildContext context) {
    final theme = IconTheme.of(context);
    final side = size ?? theme.size ?? 24;
    final base = color ?? theme.color ?? const Color(0xFF181818);
    return Semantics(
      label: semanticLabel,
      child: CustomPaint(
        size: Size.square(side),
        painter: _ColorIconPainter(
          icon: icon,
          back: back?.secondary,
          color: base,
          backColor: backColor ?? backOf(base),
        ),
      ),
    );
  }
}

class _ColorIconPainter extends CustomPainter {
  const _ColorIconPainter({
    required this.icon,
    required this.back,
    required this.color,
    required this.backColor,
  });

  final IconData icon;
  final IconData? back;
  final Color color;
  final Color backColor;

  @override
  void paint(Canvas canvas, Size size) {
    if (back != null) {
      _glyph(canvas, size, back!, Paint()..color = backColor);
    } else if (icon.fontFamily == SoftIconsTile.fontFamily) {
      final scale = size.width / 24;
      final area = SoftColorIcon.tileBack;
      canvas.drawRect(
        Rect.fromLTRB(area.left * scale, area.top * scale, area.right * scale,
            area.bottom * scale),
        Paint()..color = backColor,
      );
    }
    final (top, bottom) = SoftColorIcon.gradientOf(color);
    _glyph(
      canvas,
      size,
      icon,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [top, bottom],
        ).createShader(Offset.zero & size),
    );
  }

  void _glyph(Canvas canvas, Size size, IconData icon, Paint paint) {
    final text = TextPainter(
      textDirection: TextDirection.ltr,
      text: TextSpan(
        text: String.fromCharCode(icon.codePoint),
        style: TextStyle(
          inherit: false,
          fontSize: size.width,
          height: 1,
          leadingDistribution: TextLeadingDistribution.even,
          fontFamily: icon.fontFamily,
          package: icon.fontPackage,
          foreground: paint,
        ),
      ),
    )..layout();
    text.paint(canvas, Offset.zero);
    text.dispose();
  }

  @override
  bool shouldRepaint(_ColorIconPainter old) =>
      old.icon != icon ||
      old.back != back ||
      old.color != color ||
      old.backColor != backColor;
}
