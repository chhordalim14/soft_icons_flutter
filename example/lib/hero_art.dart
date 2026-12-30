import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'widgets.dart';

/// Page color with a glow in the top corner.
class Backdrop extends StatelessWidget {
  const Backdrop({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: palette.page,
        gradient: RadialGradient(
          center: const Alignment(0.62, -1.05),
          radius: 1.05,
          colors: [
            Color.lerp(palette.page, state.accent, state.dark ? 0.36 : 0.2)!,
            palette.page,
          ],
        ),
      ),
    );
  }
}

/// The app mark: a rocket on a tile.
class Logo extends StatelessWidget {
  const Logo({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(11),
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Color.lerp(state.accent, const Color(0xFF45B8FF), 0.7)!,
                state.accent,
              ],
            ),
          ),
          child:
              const Icon(SoftIconsSolid.rocket, size: 23, color: Colors.white),
        ),
        const SizedBox(width: 11),
        Text('SoftIcons',
            style: type(18,
                weight: 640, color: Palette.of(context).text, tracking: -0.4)),
      ],
    );
  }
}

/// The selected icon on a floating glass tile, above glowing waves.
class HeroArt extends StatelessWidget {
  const HeroArt({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return ExcludeSemantics(
      child: CustomPaint(
        painter: _WavePainter(accents[state.accentIndex], state.dark),
        child: LayoutBuilder(
          builder: (context, box) {
            final side = math.min(box.maxHeight * 0.76, box.maxWidth * 0.5);
            return Stack(
              children: [
                _Glass(
                    align: const Alignment(-0.7, -0.4),
                    side: side * 0.34,
                    turn: 0.02),
                _Glass(
                    align: const Alignment(0.94, -0.78),
                    side: side * 0.28,
                    turn: -0.03),
                Align(
                  alignment: const Alignment(0.42, 0),
                  child: SoftAnimatedIcon(
                    animation: SoftIconAnimation.float,
                    duration: const Duration(seconds: 6),
                    strength: 0.4,
                    child: _Tile(side: side),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile({required this.side});

  final double side;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final (_, from, to) = accents[state.accentIndex];
    final radius = BorderRadius.circular(side * 0.25);
    return Transform.rotate(
      angle: -0.14,
      child: Container(
        width: side,
        height: side,
        decoration: BoxDecoration(
          borderRadius: radius,
          gradient: LinearGradient(
            begin: const Alignment(-0.7, -1),
            end: const Alignment(0.8, 1),
            colors: [
              Color.lerp(from, const Color(0xFF8FD0FF), 0.62)!,
              from,
              to,
            ],
          ),
          boxShadow: [
            BoxShadow(
                color: from.withAlpha(150),
                blurRadius: side * 0.34,
                offset: Offset(0, side * 0.08)),
          ],
        ),
        foregroundDecoration: BoxDecoration(
          borderRadius: radius,
          border: Border.all(width: 1.6, color: Colors.white.withAlpha(95)),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            stops: const [0, 0.45, 1],
            colors: [
              Colors.white.withAlpha(56),
              Colors.white.withAlpha(0),
              Colors.white.withAlpha(16),
            ],
          ),
        ),
        child: Center(
          child: CardIcon(state.selected, size: side * 0.62, tint: tints[7]),
        ),
      ),
    );
  }
}

class _Glass extends StatelessWidget {
  const _Glass({required this.align, required this.side, required this.turn});

  final Alignment align;
  final double side;
  final double turn;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return Align(
      alignment: align,
      child: Transform.rotate(
        angle: turn * 2 * math.pi,
        child: Container(
          width: side,
          height: side,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(side * 0.26),
            border: Border.all(color: state.accent.withAlpha(110)),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                state.accent.withAlpha(95),
                state.accent.withAlpha(26),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _WavePainter extends CustomPainter {
  const _WavePainter(this.accent, this.dark);

  final (String, Color, Color) accent;
  final bool dark;

  @override
  void paint(Canvas canvas, Size size) {
    final (_, from, to) = accent;
    const sky = Color(0xFF45B8FF);
    final w = size.width, h = size.height;
    final all = Offset.zero & size;
    void wave(Path top, List<Color> colors, double strength) {
      final body = Path.from(top)
        ..lineTo(w, h)
        ..lineTo(0, h)
        ..close();
      int alpha(double a) => (a * strength * (dark ? 1 : 0.7)).round();
      // The fill fades out downwards, so the page below stays calm.
      canvas.drawPath(
        body,
        Paint()
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              colors.last.withAlpha(alpha(80)),
              colors.last.withAlpha(0)
            ],
          ).createShader(all),
      );
      final line = LinearGradient(colors: [
        colors.first.withAlpha(0),
        colors.first.withAlpha(alpha(210)),
        colors.last.withAlpha(alpha(240)),
        colors.last.withAlpha(0),
      ]).createShader(all);
      canvas.drawPath(
        top,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 9
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 9)
          ..shader = line,
      );
      canvas.drawPath(
        top,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.6
          ..shader = line,
      );
    }

    wave(
        Path()
          ..moveTo(0, h * 0.94)
          ..cubicTo(w * 0.24, h * 0.42, w * 0.4, h * 0.98, w * 0.62, h * 0.72)
          ..cubicTo(w * 0.78, h * 0.5, w * 0.88, h * 0.3, w, h * 0.52),
        [from, sky],
        0.75);
    wave(
        Path()
          ..moveTo(0, h)
          ..cubicTo(w * 0.3, h * 0.74, w * 0.46, h * 1.06, w * 0.7, h * 0.86)
          ..cubicTo(w * 0.84, h * 0.74, w * 0.92, h * 0.76, w, h * 0.84),
        [to, from],
        1);

    final star = Paint()..color = (dark ? Colors.white : from).withAlpha(170);
    for (final (x, y, r) in const [
      (0.3, 0.42, 6.0),
      (0.06, 0.56, 3.5),
      (0.9, 0.36, 3.5),
      (0.44, 0.12, 3.0),
    ]) {
      final c = Offset(w * x, h * y);
      canvas.drawPath(
          Path()
            ..moveTo(c.dx, c.dy - r)
            ..quadraticBezierTo(c.dx, c.dy, c.dx + r, c.dy)
            ..quadraticBezierTo(c.dx, c.dy, c.dx, c.dy + r)
            ..quadraticBezierTo(c.dx, c.dy, c.dx - r, c.dy)
            ..quadraticBezierTo(c.dx, c.dy, c.dx, c.dy - r),
          star);
    }
  }

  @override
  bool shouldRepaint(_WavePainter old) =>
      old.accent != accent || old.dark != dark;
}
