part of 'soft_splash.dart';

/// One moment: seconds since the start, and how far the splash has opened.
@immutable
class _Frame {
  const _Frame(this.s, this.out);
  final double s;
  final double out;
}

/// Progress from [a] to [b] seconds.
double _seg(double s, double a, double b,
        [Curve curve = Curves.easeOutCubic]) =>
    curve.transform(((s - a) / (b - a)).clamp(0.0, 1.0));

const _white = Color(0xFFFFFFFF);
const _pop = Cubic(0.3, 1.5, 0.5, 1);

/// Steady "random" numbers from 0 to 1.
double _rand(int n) => (math.sin(n * 12.9898 + 4.1) * 43758.5453).abs() % 1;

/// Colors made from the brand color.
class _Shades {
  _Shades(this.base, this.background);
  final Color base;
  final Color background;

  late final Color light = Color.lerp(base, _white, 0.3)!;
  late final Color pale = Color.lerp(base, _white, 0.88)!;
  late final Color deep = Color.lerp(base, const Color(0xFF120A3C), 0.42)!;
  late final Color night = Color.lerp(base, const Color(0xFF0B0824), 0.78)!;
}

/// Everything a scene needs to draw one frame.
class _Art {
  _Art(this.size, this.center, this.side, this.shades, this.f);
  final Size size;
  final Offset center;

  /// Side of the logo.
  final double side;
  final _Shades shades;
  final _Frame f;

  double get s => f.s;
  double get out => f.out;
  double get w => size.width;
  double get h => size.height;
  Rect get rect => Offset.zero & size;

  /// From the logo to the farthest corner.
  double get reach => Offset(math.max(center.dx, w - center.dx),
          math.max(center.dy, h - center.dy))
      .distance;
}

/// Where the logo is, relative to its place.
class _Pose {
  const _Pose(
      {this.scale = 1, this.move = Offset.zero, this.turn = 0, this.fade = 1});
  final double scale;
  final Offset move;
  final double turn;
  final double fade;

  Widget wrap(double side, Widget child) => Opacity(
        opacity: fade.clamp(0.0, 1.0),
        child: Transform(
          alignment: Alignment.center,
          transform: Matrix4.translationValues(move.dx, move.dy, 0)
            ..rotateZ(turn)
            ..multiply(Matrix4.diagonal3Values(
                math.max(scale, 0.001), math.max(scale, 0.001), 1)),
          child: child,
        ),
      );
}

class _ScenePainter extends CustomPainter {
  _ScenePainter(this.draw, this.art);
  final void Function(Canvas canvas, _Art art) draw;
  final _Art art;

  @override
  void paint(Canvas canvas, Size size) => draw(canvas, art);

  @override
  bool shouldRepaint(_ScenePainter old) => true;
}

class _Shape extends CustomClipper<Path> {
  _Shape(this.path);
  final Path path;

  @override
  Path getClip(Size size) => path;

  @override
  bool shouldReclip(_Shape old) => true;
}

/// Three dots that take turns, while the app is still loading.
class _Dots extends CustomPainter {
  _Dots(this.color, this.side, [this.s = 0]);
  final Color color;
  final double side;
  final double s;

  _Dots at(double s) => _Dots(color, side, s);

  @override
  void paint(Canvas canvas, Size size) {
    for (var n = 0; n < 3; n++) {
      final up = math.max(0, math.sin(s * 5 - n * 0.8)).toDouble();
      canvas.drawCircle(
          size.center(Offset((n - 1) * side * 0.15, -up * side * 0.05)),
          side * 0.034,
          Paint()..color = color.withAlpha(120 + (up * 135).round()));
    }
  }

  @override
  bool shouldRepaint(_Dots old) => old.s != s;
}

_Scene _sceneFor(SoftSplashAnimation animation) => switch (animation) {
      SoftSplashAnimation.pop => const _PopScene(),
      SoftSplashAnimation.wave => const _WaveScene(),
      SoftSplashAnimation.orbit => const _OrbitScene(),
      SoftSplashAnimation.launch => const _LaunchScene(),
      SoftSplashAnimation.cinema => const _CinemaScene(),
      SoftSplashAnimation.angkor => const _AngkorScene(),
      SoftSplashAnimation.lotus => const _LotusScene(),
      SoftSplashAnimation.minimal => const _MinimalScene(),
    };

abstract class _Scene {
  const _Scene();

  /// Seconds until everything is in place, with a short rest to read it.
  double get enter;

  /// Seconds the opening takes.
  double get exit => 0.85;
  bool get boxed => true;

  /// Largest logo, as a part of the height, that leaves room for the text.
  double get tallest => 0.29;
  Color first(_Shades c);
  Color ink(_Shades c) => _white;
  Offset center(Size z) => Offset(z.width / 2, z.height * 0.44);
  double titleTop(Size z, double side) => center(z).dy + side * 0.82;
  void back(Canvas canvas, _Art a);
  void front(Canvas canvas, _Art a) {}
  _Pose logo(_Art a);

  /// How far the title has come in.
  double title(_Art a);
  double titleDrop(_Art a) => 0;
  double fade(_Art a) => 1;
  double zoom(_Art a) => 1;

  /// The part of the splash that is still there while it opens.
  Path? shape(_Art a) => null;
}

/// Fills the screen, starting from one flat color so the launch screen of the
/// phone turns into it without a jump.
void _fill(Canvas canvas, _Art a, Color first, List<Color> colors,
    {List<double>? stops, double seconds = 0.5}) {
  canvas.drawRect(a.rect, Paint()..color = first);
  final on = _seg(a.s, 0, seconds, Curves.easeInOut);
  if (on == 0) return;
  canvas.drawRect(
      a.rect,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          stops: stops,
          colors: [for (final c in colors) c.withAlpha((on * 255).round())],
        ).createShader(a.rect));
}

/// The splash with a round opening that grows from the logo.
Path? _porthole(_Art a) {
  if (a.out == 0) return null;
  final r = a.reach * 1.02 * Curves.easeInOutCubic.transform(a.out);
  return Path()
    ..fillType = PathFillType.evenOdd
    ..addRect(a.rect)
    ..addOval(Rect.fromCircle(center: a.center, radius: r));
}

void _portholeRim(Canvas canvas, _Art a, Color color) {
  if (a.out == 0 || a.out == 1) return;
  final r = a.reach * 1.02 * Curves.easeInOutCubic.transform(a.out);
  canvas.drawCircle(
      a.center,
      r + a.side * 0.16,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = a.side * 0.34
        ..color = color.withAlpha(90));
}

// ------------------------------------------------------------------- pop

class _PopScene extends _Scene {
  const _PopScene();
  static const _party = [
    Color(0xFFFFC94D),
    Color(0xFF3FE0C5),
    Color(0xFFFF8FB8),
    Color(0xFF7CC4FF),
    _white,
  ];

  @override
  double get enter => 2;
  @override
  Color first(_Shades c) => c.base;

  @override
  void back(Canvas canvas, _Art a) {
    _fill(canvas, a, a.shades.base,
        [a.shades.light, a.shades.base, a.shades.deep]);
    // Big soft circles drift behind.
    for (final (n, (x, y, r)) in const [
      (0.08, 0.12, 0.5),
      (0.98, 0.3, 0.36),
      (0.86, 0.94, 0.62),
      (0.04, 0.8, 0.3)
    ].indexed) {
      final grow = _seg(a.s, n * 0.08, 0.9 + n * 0.08);
      canvas.drawCircle(
          Offset(a.w * x + math.sin(a.s * 0.8 + n * 2) * a.side * 0.12,
              a.h * y + math.cos(a.s * 0.7 + n) * a.side * 0.12),
          a.size.shortestSide * r * grow,
          Paint()..color = _white.withAlpha(20));
    }
    // Rings leave the logo, one after another, for as long as it waits.
    for (var n = 0; n < 3; n++) {
      final p = ((a.s - 0.35 - n * 0.55) / 1.65);
      if (p < 0) continue;
      final t = p % 1;
      canvas.drawCircle(
          a.center,
          a.side * (0.55 + 1.35 * Curves.easeOut.transform(t)),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = a.side * 0.03
            ..color = _white.withAlpha(((1 - t) * 110).round()));
    }
    final t = (a.s - 0.42) / 1.1;
    if (t <= 0 || t >= 1) return;
    for (var n = 0; n < 26; n++) {
      final angle = n / 26 * math.pi * 2 + _rand(n);
      final far = a.side *
          (0.9 + 1.2 * _rand(n + 40)) *
          Curves.easeOutQuart.transform(t);
      final at = a.center +
          Offset(math.cos(angle) * far,
              math.sin(angle) * far + t * t * a.side * 0.5);
      final k = a.side * (0.035 + 0.03 * _rand(n + 9)) * (1 - t * t * t);
      final paint = Paint()..color = _party[n % _party.length];
      if (n % 3 == 0) {
        canvas.drawCircle(at, k, paint);
      } else {
        canvas
          ..save()
          ..translate(at.dx, at.dy)
          ..rotate(angle + t * 7)
          ..drawRRect(
              RRect.fromRectAndRadius(
                  Rect.fromCenter(
                      center: Offset.zero, width: k * 1.3, height: k * 2.6),
                  Radius.circular(k * 0.4)),
              paint)
          ..restore();
      }
    }
  }

  @override
  void front(Canvas canvas, _Art a) => _portholeRim(canvas, a, _white);

  @override
  _Pose logo(_Art a) => _Pose(
        scale: _seg(a.s, 0.15, 0.8, _pop) *
            (1 + math.sin(a.s * 2.4) * 0.012) *
            (1 - 0.3 * _seg(a.out, 0, 0.35)),
        turn: (1 - _seg(a.s, 0.15, 0.85)) * -0.5,
        fade: 1 - _seg(a.out, 0.1, 0.4),
      );

  @override
  double title(_Art a) => _seg(a.s, 0.7, 1.2) * (1 - _seg(a.out, 0, 0.3));

  @override
  Path? shape(_Art a) => _porthole(a);
}

// ------------------------------------------------------------------ wave

class _WaveScene extends _Scene {
  const _WaveScene();

  @override
  double get enter => 2.3;
  @override
  double get exit => 1;
  @override
  Color first(_Shades c) => c.pale;

  /// Everything under a rolling line at [y].
  static Path _water(_Art a, double y, double phase, double tall) {
    final path = Path()..moveTo(0, a.h + 2);
    const steps = 40;
    for (var n = 0; n <= steps; n++) {
      final x = n / steps;
      path.lineTo(
          x * a.w,
          y +
              math.sin(x * math.pi * 2 * 1.1 + a.s * 3.2 + phase) * tall +
              math.sin(x * math.pi * 2 * 2.3 - a.s * 2.1 + phase) * tall * 0.4);
    }
    return path
      ..lineTo(a.w, a.h + 2)
      ..close();
  }

  @override
  void back(Canvas canvas, _Art a) {
    canvas.drawRect(a.rect, Paint()..color = a.shades.pale);
    final tall = a.side * 0.2;
    for (final (n, color) in [
      Color.lerp(a.shades.base, _white, 0.62)!,
      Color.lerp(a.shades.base, _white, 0.34)!,
      a.shades.base,
    ].indexed) {
      final up = _seg(a.s, n * 0.16, 1.15 + n * 0.16, Curves.easeInOutCubic);
      final y = a.h + tall * 1.6 - (a.h + tall * 3.4) * up;
      final paint = Paint()..color = color;
      if (n == 2) {
        paint.shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [a.shades.base, a.shades.deep],
        ).createShader(a.rect);
      }
      canvas.drawPath(_water(a, y, n * 1.9, tall), paint);
    }
    // Bubbles rise through the water.
    final on = _seg(a.s, 1, 1.5);
    for (var n = 0; n < 16; n++) {
      final t = (a.s * (0.16 + 0.14 * _rand(n)) + _rand(n + 20)) % 1;
      canvas.drawCircle(
          Offset(a.w * _rand(n + 50) + math.sin(a.s * 2 + n) * a.side * 0.06,
              a.h * (1.05 - 1.1 * t)),
          a.side * (0.025 + 0.06 * _rand(n + 70)),
          Paint()
            ..color =
                _white.withAlpha((on * 44 * math.sin(t * math.pi)).round()));
    }
    // Two soft swells low on the screen.
    for (var n = 0; n < 2; n++) {
      canvas.drawPath(
          _water(a, a.h * (0.79 + n * 0.08), n * 2.4 + 1, tall * 0.6),
          Paint()..color = _white.withAlpha((on * 20).round()));
    }
  }

  @override
  _Pose logo(_Art a) => _Pose(
        scale: _seg(a.s, 0.85, 1.5, _pop),
        move: Offset(
            0,
            (1 - _seg(a.s, 0.85, 1.5)) * a.side * 1.4 +
                math.sin(a.s * 2.6) * a.side * 0.035 +
                _fall(a)),
        turn: math.sin(a.s * 1.9) * 0.035,
        fade: 1 - _seg(a.out, 0.55, 0.8),
      );

  static double _fall(_Art a) =>
      a.h * 0.6 * Curves.easeInCubic.transform(a.out);

  @override
  double title(_Art a) => _seg(a.s, 1.3, 1.8) * (1 - _seg(a.out, 0.35, 0.6));
  @override
  double titleDrop(_Art a) => _fall(a);

  @override
  Path? shape(_Art a) => a.out == 0
      ? null
      : _water(
          a,
          -a.side * 0.4 +
              (a.h + a.side * 0.8) * Curves.easeInOutCubic.transform(a.out),
          0,
          a.side * 0.2);
}

// ----------------------------------------------------------------- orbit

class _OrbitScene extends _Scene {
  const _OrbitScene();
  static const _icons = [
    SoftIconsSolid.heart,
    SoftIconsSolid.camera,
    SoftIconsSolid.bell,
    SoftIconsSolid.star,
    SoftIconsSolid.cart,
    SoftIconsSolid.home,
    SoftIconsSolid.play,
    SoftIconsSolid.gift,
    SoftIconsSolid.settings,
    SoftIconsSolid.trophy,
    SoftIconsSolid.lock,
    SoftIconsSolid.leaf,
    SoftIconsSolid.sun,
    SoftIconsSolid.robot,
  ];
  static const _colors = [
    Color(0xFFFF8FB8),
    Color(0xFF7CC4FF),
    Color(0xFFFFC94D),
    Color(0xFF3FE0C5),
    Color(0xFFFF9D7A),
    Color(0xFFB9AEFF),
  ];
  static final _glyphs = <int, TextPainter>{};

  static TextPainter _glyph(int n) => _glyphs[n] ??= TextPainter(
        textDirection: TextDirection.ltr,
        text: TextSpan(
          text: String.fromCharCode(_icons[n].codePoint),
          style: TextStyle(
            fontSize: 40,
            height: 1,
            fontFamily: _icons[n].fontFamily,
            package: _icons[n].fontPackage,
            color: _colors[n % _colors.length],
          ),
        ),
      )..layout();

  static const _gather = 1.45;

  @override
  double get enter => 3;
  @override
  Color first(_Shades c) => c.night;

  @override
  void back(Canvas canvas, _Art a) {
    _fill(canvas, a, a.shades.night,
        [a.shades.night, Color.lerp(a.shades.night, a.shades.deep, 0.75)!]);
    final light = _seg(a.s, _gather, _gather + 0.8);
    canvas.drawCircle(
        a.center,
        a.side * 2.4,
        Paint()
          ..shader = RadialGradient(colors: [
            a.shades.light.withAlpha((60 + 90 * light).round()),
            a.shades.light.withAlpha(0),
          ]).createShader(
              Rect.fromCircle(center: a.center, radius: a.side * 2.4)));
    final wide = math.min(a.w * 0.43, a.side * 1.75);
    final gone = _seg(a.s, _gather - 0.35, _gather + 0.1, Curves.easeInCubic);
    for (var ring = 0; ring < 2; ring++) {
      final r = wide * (ring == 0 ? 0.58 : 1);
      final on = _seg(a.s, 0.15 + ring * 0.15, 0.8 + ring * 0.15) * (1 - gone);
      if (on == 0) continue;
      canvas.drawCircle(
          a.center,
          r * on,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = a.side * 0.012
            ..color = _white.withAlpha((on * 46).round()));
    }
    if (gone < 1) {
      for (var n = 0; n < _icons.length; n++) {
        final inner = n < 5;
        final count = inner ? 5 : 9, k = inner ? n : n - 5;
        final come = _seg(a.s, 0.03 * n, 0.75 + 0.03 * n);
        final r =
            (inner ? wide * 0.58 : wide) * (1 + (1 - come) * 2.4) * (1 - gone);
        final angle = k / count * math.pi * 2 +
            (inner ? 1 : -1) * (a.s * 1.1 + gone * 2.5) +
            (1 - come) * 1.2;
        final at = a.center + Offset(math.cos(angle) * r, math.sin(angle) * r);
        final size = a.side * (inner ? 0.3 : 0.27) * (1 - gone * 0.7) * come;
        final glyph = _glyph(n);
        canvas
          ..save()
          ..translate(at.dx, at.dy)
          ..scale(size / 40)
          ..drawCircle(Offset.zero, 34,
              Paint()..color = _white.withAlpha((come * 24).round()));
        glyph.paint(canvas, Offset(-glyph.width / 2, -glyph.height / 2));
        canvas.restore();
      }
    }
    // The flash when they meet.
    final flash = (a.s - _gather) / 0.75;
    if (flash > 0 && flash < 1) {
      final t = Curves.easeOutCubic.transform(flash);
      canvas
        ..drawCircle(a.center, a.side * (0.3 + 1.1 * t),
            Paint()..color = _white.withAlpha(((1 - t) * 170).round()))
        ..drawCircle(
            a.center,
            a.side * (0.4 + 2 * t),
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = a.side * 0.1 * (1 - t)
              ..color = _white.withAlpha(((1 - t) * 220).round()));
      for (var n = 0; n < 18; n++) {
        final angle = n / 18 * math.pi * 2;
        canvas.drawCircle(
            a.center +
                Offset(math.cos(angle), math.sin(angle)) *
                    a.side *
                    (0.5 + (0.9 + _rand(n)) * t),
            a.side * 0.035 * (1 - t),
            Paint()..color = _colors[n % _colors.length]);
      }
    }
  }

  @override
  void front(Canvas canvas, _Art a) => _portholeRim(canvas, a, a.shades.light);

  @override
  _Pose logo(_Art a) => _Pose(
        scale: _seg(a.s, _gather, _gather + 0.55, _pop) *
            (1 - 0.3 * _seg(a.out, 0, 0.35)),
        move: Offset(0, math.sin(a.s * 2.2) * a.side * 0.02),
        fade: 1 - _seg(a.out, 0.1, 0.4),
      );

  @override
  double title(_Art a) =>
      _seg(a.s, _gather + 0.35, _gather + 0.85) * (1 - _seg(a.out, 0, 0.3));

  @override
  Path? shape(_Art a) => _porthole(a);
}

// ---------------------------------------------------------------- launch

class _LaunchScene extends _Scene {
  const _LaunchScene();

  @override
  double get tallest => 0.2;

  @override
  double get enter => 2.5;
  @override
  double get exit => 0.95;
  @override
  Color first(_Shades c) => c.night;
  @override
  Offset center(Size z) => Offset(z.width / 2, z.height * 0.38);
  @override
  double titleTop(Size z, double side) => z.height * 0.38 + side * 1.75;

  @override
  void back(Canvas canvas, _Art a) {
    _fill(canvas, a, a.shades.night, [
      a.shades.night,
      Color.lerp(a.shades.night, a.shades.deep, 0.7)!,
      a.shades.base,
    ], stops: const [
      0,
      0.62,
      1
    ]);
    // Stars pass by, faster as the logo climbs.
    final travel =
        a.s * 0.12 + _seg(a.s, 0.3, 2.2) * 0.35 + a.out * a.out * 0.8;
    final streak =
        1 + 5 * (_seg(a.s, 0.3, 0.9) - _seg(a.s, 1.2, 2.1) * 0.85) + 12 * a.out;
    for (var n = 0; n < 46; n++) {
      final near = 0.35 + 0.65 * _rand(n + 5);
      final y = ((_rand(n) + travel * near) % 1) * a.h * 1.1 - a.h * 0.05;
      final r = a.side * 0.014 * (0.6 + near);
      canvas.drawLine(
          Offset(a.w * _rand(n + 90), y),
          Offset(a.w * _rand(n + 90), y - r * streak * 2),
          Paint()
            ..strokeCap = StrokeCap.round
            ..strokeWidth = r * 1.7
            ..color = _white.withAlpha(
                (90 + 130 * near * (0.6 + 0.4 * math.sin(a.s * 4 + n)))
                    .round()));
    }
    final moon = Offset(a.w * 0.82, a.h * (0.13 + travel * 0.05));
    canvas
      ..drawCircle(
          moon, a.side * 0.27, Paint()..color = const Color(0xFFFFE3A0))
      ..drawCircle(moon + Offset(-a.side * 0.09, -a.side * 0.05),
          a.side * 0.055, Paint()..color = const Color(0xFFF6CB72))
      ..drawCircle(moon + Offset(a.side * 0.08, a.side * 0.09), a.side * 0.04,
          Paint()..color = const Color(0xFFF6CB72));
    _smoke(canvas, a);
    _flame(canvas, a);
  }

  static double _y(_Art a) {
    final up = _seg(a.s, 0.25, 1.5, Curves.easeOutCubic);
    return (1 - up) * a.h * 0.78 +
        math.sin(a.s * 2.4) * a.side * 0.04 * up -
        Curves.easeInCubic.transform(a.out) * a.h * 0.7;
  }

  static void _flame(Canvas canvas, _Art a) {
    final top = a.center + Offset(0, a.side * 0.46 + _y(a));
    final push = 1.35 - 0.5 * _seg(a.s, 1, 1.9) + a.out;
    for (final (n, color) in const [
      Color(0xFFFF7A59),
      Color(0xFFFFB938),
      Color(0xFFFFF3CF)
    ].indexed) {
      final k = 1 - n * 0.28;
      final long = a.side *
          0.78 *
          k *
          push *
          (1 + 0.1 * math.sin(a.s * 31 + n) + 0.06 * math.sin(a.s * 47));
      final half = a.side * 0.2 * k;
      canvas.drawPath(
          Path()
            ..moveTo(top.dx - half, top.dy)
            ..cubicTo(
                top.dx - half * 1.25,
                top.dy + long * 0.4,
                top.dx - half * 0.3,
                top.dy + long * 0.75,
                top.dx,
                top.dy + long)
            ..cubicTo(
                top.dx + half * 0.3,
                top.dy + long * 0.75,
                top.dx + half * 1.25,
                top.dy + long * 0.4,
                top.dx + half,
                top.dy)
            ..close(),
          Paint()..color = color);
    }
  }

  static void _smoke(Canvas canvas, _Art a) {
    // A cloud bank at the bottom, pushed apart by the start.
    final blow = _seg(a.s, 0.3, 1.3);
    for (var pass = 0; pass < 2; pass++) {
      for (var n = 0; n < 11; n++) {
        final x = n / 10;
        final r =
            a.side * (0.42 + 0.34 * _rand(n + pass * 30)) * (0.7 + 0.3 * blow);
        canvas.drawCircle(
            Offset(
                a.w * (x + (x - 0.5) * 0.25 * blow) +
                    math.sin(a.s * 1.3 + n * 1.7) * a.side * 0.05,
                a.h +
                    a.side * (pass == 0 ? -0.06 : 0.28) +
                    a.side * 0.9 * (1 - blow) +
                    math.sin(a.s * 1.7 + n) * a.side * 0.03),
            r,
            Paint()
              ..color = pass == 0
                  ? Color.lerp(a.shades.base, _white, 0.6)!
                  : Color.lerp(a.shades.base, _white, 0.88)!);
      }
    }
  }

  @override
  _Pose logo(_Art a) {
    final rough = 1 - _seg(a.s, 0.9, 1.6);
    return _Pose(
      move: Offset(math.sin(a.s * 60) * a.side * 0.012 * rough, _y(a)),
      turn: math.sin(a.s * 1.6) * 0.03,
    );
  }

  @override
  double title(_Art a) => _seg(a.s, 1.35, 1.9) * (1 - _seg(a.out, 0, 0.3));

  @override
  Path? shape(_Art a) {
    if (a.out == 0) return null;
    // The sky rolls up with a round lower edge.
    final t =
        Curves.easeInOutCubic.transform(_seg(a.out, 0.15, 1, Curves.linear));
    final bend = a.side * 1.3 * math.sin(t * math.pi);
    final y = a.h - (a.h + 4) * t;
    return Path()
      ..moveTo(0, -a.h)
      ..lineTo(a.w, -a.h)
      ..lineTo(a.w, y)
      ..quadraticBezierTo(a.w / 2, y - bend, 0, y)
      ..close();
  }
}

// ---------------------------------------------------------------- cinema

class _CinemaScene extends _Scene {
  const _CinemaScene();
  static const _lights = 1.6;
  static const _gold = Color(0xFFFFCB5C);

  @override
  double get enter => 3.5;
  @override
  double get exit => 1.25;
  @override
  Color first(_Shades c) => c.night;

  @override
  void back(Canvas canvas, _Art a) {
    if (a.s < _lights) return _countdown(canvas, a);
    final open =
        Curves.easeInOutCubic.transform(_seg(a.out, 0.1, 1, Curves.linear));
    _curtain(canvas, a, open, true);
    _curtain(canvas, a, open, false);
    _valance(canvas, a, open);
    if (a.out < 0.35) _spots(canvas, a);
    final flash = 1 - _seg(a.s, _lights, _lights + 0.4);
    if (flash > 0) {
      canvas.drawRect(
          a.rect,
          Paint()
            ..color = const Color(0xFFFFF6DF).withAlpha((flash * 255).round()));
    }
  }

  static void _countdown(Canvas canvas, _Art a) {
    canvas.drawRect(a.rect, Paint()..color = a.shades.night);
    final on = _seg(a.s, 0, 0.25);
    final paper = const Color(0xFFFFF3D9).withAlpha((on * 255).round());
    const each = _lights / 3;
    final n = (a.s / each).floor().clamp(0, 2);
    final t = (a.s - n * each) / each;
    final r = math.min(a.w * 0.36, a.side * 1.5);
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = a.side * 0.022
      ..color = paper.withAlpha((on * 120).round());
    // The hand sweeps around the dial once a number.
    canvas.drawArc(
        Rect.fromCircle(center: a.center, radius: r * 1.7),
        -math.pi / 2,
        t * math.pi * 2,
        true,
        Paint()..color = a.shades.base.withAlpha((on * 90).round()));
    canvas
      ..drawLine(Offset(0, a.center.dy), Offset(a.w, a.center.dy), line)
      ..drawLine(Offset(a.center.dx, 0), Offset(a.center.dx, a.h), line)
      ..drawCircle(a.center, r, Paint()..color = a.shades.night)
      ..drawCircle(a.center, r, line..color = paper)
      ..drawCircle(a.center, r * 0.86, line);
    final hand = -math.pi / 2 + t * math.pi * 2;
    canvas.drawLine(
        a.center + Offset(math.cos(hand), math.sin(hand)) * r,
        a.center + Offset(math.cos(hand), math.sin(hand)) * r * 1.7,
        line..strokeWidth = a.side * 0.035);
    _digit(canvas, a.center, r * (0.98 - 0.12 * t), 3 - n, paper);
    // Dust and scratches jump from frame to frame.
    final jump = (a.s * 14).floor();
    for (var k = 0; k < 7; k++) {
      canvas.drawCircle(
          Offset(a.w * _rand(jump * 7 + k), a.h * _rand(jump * 11 + k + 3)),
          a.side * 0.012 * (1 + _rand(k)),
          Paint()..color = paper.withAlpha(110));
    }
    final x = a.w * _rand(jump + 3);
    canvas.drawLine(
        Offset(x, 0),
        Offset(x + 2, a.h),
        Paint()
          ..strokeWidth = 1
          ..color = paper.withAlpha(34));
  }

  /// Drawn as lines, so it does not need a font.
  static void _digit(
      Canvas canvas, Offset at, double tall, int n, Color color) {
    final k = tall / 100;
    final path = Path();
    if (n == 3) {
      path
        ..moveTo(-24, -34)
        ..cubicTo(-16, -50, 24, -50, 24, -24)
        ..cubicTo(24, -6, 8, -2, -4, -2)
        ..cubicTo(10, -2, 28, 4, 28, 23)
        ..cubicTo(28, 50, -20, 50, -27, 30);
    } else if (n == 2) {
      path
        ..moveTo(-25, -26)
        ..cubicTo(-22, -52, 26, -52, 25, -20)
        ..cubicTo(24, 4, -22, 18, -26, 43)
        ..lineTo(28, 43);
    } else {
      path
        ..moveTo(-16, -28)
        ..lineTo(3, -43)
        ..lineTo(3, 43);
    }
    canvas
      ..save()
      ..translate(at.dx, at.dy)
      ..scale(k)
      ..drawPath(
          path,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 14
            ..strokeCap = StrokeCap.round
            ..strokeJoin = StrokeJoin.round
            ..color = color)
      ..restore();
  }

  static void _curtain(Canvas canvas, _Art a, double open, bool left) {
    final width = a.w / 2 * (1 - open * 1.04);
    if (width <= 0) return;
    final folds = (a.w / a.side * 1.3).round().clamp(4, 12);
    final fold = width / folds;
    canvas.save();
    if (!left)
      canvas
        ..translate(a.w, 0)
        ..scale(-1, 1);
    final dark = Color.lerp(a.shades.base, a.shades.night, 0.72)!;
    final mid = Color.lerp(a.shades.base, a.shades.night, 0.3)!;
    final lit = Color.lerp(a.shades.base, _white, 0.1)!;
    for (var n = 0; n < folds; n++) {
      // The cloth sways, more near the opening.
      final sway = math.sin(a.s * 1.8 + n * 0.9) * fold * 0.07 +
          math.sin(open * math.pi) * fold * 0.5 * (n / folds);
      final x = n * fold;
      final rect = Rect.fromLTRB(x - 0.5, 0, x + fold + 0.5, a.h);
      canvas.drawPath(
          Path()
            ..moveTo(rect.left, 0)
            ..lineTo(rect.right, 0)
            ..cubicTo(rect.right, a.h * 0.4, rect.right + sway, a.h * 0.7,
                rect.right + sway, a.h)
            ..lineTo(rect.left + sway, a.h)
            ..cubicTo(
                rect.left + sway, a.h * 0.7, rect.left, a.h * 0.4, rect.left, 0)
            ..close(),
          Paint()
            ..shader = LinearGradient(
              colors: [dark, mid, lit, mid, dark],
              stops: const [0, 0.28, 0.46, 0.68, 1],
            ).createShader(rect));
    }
    // A gold hem, and shade toward the floor.
    canvas
      ..drawRect(
          Rect.fromLTWH(0, 0, width, a.h),
          Paint()
            ..shader = LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                a.shades.night.withAlpha(150),
                a.shades.night.withAlpha(0),
                a.shades.night.withAlpha(170)
              ],
              stops: const [0, 0.34, 1],
            ).createShader(a.rect))
      ..drawRect(Rect.fromLTWH(0, a.h - a.side * 0.2, width, a.side * 0.05),
          Paint()..color = _gold.withAlpha(190))
      ..restore();
  }

  static void _valance(Canvas canvas, _Art a, double open) {
    final up = -a.side * 1.2 * Curves.easeInCubic.transform(open);
    final count = math.max(3, (a.w / (a.side * 0.95)).round());
    final wide = a.w / count, drop = a.side * 0.62;
    canvas.drawRect(Rect.fromLTWH(0, up - a.side, a.w, a.side + drop * 0.4),
        Paint()..color = Color.lerp(a.shades.base, a.shades.night, 0.35)!);
    for (var n = 0; n < count; n++) {
      final x = n * wide;
      final path = Path()
        ..moveTo(x, up)
        ..lineTo(x + wide, up)
        ..lineTo(x + wide, up + drop * 0.4)
        ..quadraticBezierTo(x + wide / 2, up + drop * 1.6, x, up + drop * 0.4)
        ..close();
      final rect = Rect.fromLTWH(x, up, wide, drop);
      canvas
        ..drawPath(
            path,
            Paint()
              ..shader = LinearGradient(colors: [
                Color.lerp(a.shades.base, a.shades.night, 0.55)!,
                Color.lerp(a.shades.base, _white, 0.12)!,
                Color.lerp(a.shades.base, a.shades.night, 0.55)!,
              ]).createShader(rect))
        ..drawPath(
            Path()
              ..moveTo(x + wide, up + drop * 0.4)
              ..quadraticBezierTo(
                  x + wide / 2, up + drop * 1.6, x, up + drop * 0.4),
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = a.side * 0.05
              ..color = _gold);
    }
  }

  static void _spots(Canvas canvas, _Art a) {
    final on =
        _seg(a.s, _lights + 0.1, _lights + 0.5) * (1 - _seg(a.out, 0, 0.35));
    final aim = _seg(a.s, _lights + 0.1, _lights + 1.1, Curves.easeInOutCubic);
    for (final f in const [-1.0, 1.0]) {
      final from = Offset(a.w / 2 + f * a.w * 0.62, a.h * 1.04);
      final swing = (1 - aim) * math.cos(a.s * 4) * a.w * 0.45 +
          math.sin(a.s * 1.3 + f) * a.side * 0.05;
      final to = a.center + Offset(swing * f, (1 - aim) * -a.h * 0.12);
      final dir = to - from;
      final side = Offset(-dir.dy, dir.dx) / dir.distance;
      final r = math.min(a.side * 1.62, a.w * 0.47);
      canvas.drawPath(
          Path()
            ..moveTo(from.dx, from.dy)
            ..lineTo(to.dx + side.dx * r, to.dy + side.dy * r)
            ..lineTo(to.dx - side.dx * r, to.dy - side.dy * r)
            ..close(),
          Paint()
            ..shader = LinearGradient(
              begin: Alignment.bottomCenter,
              end: Alignment.topCenter,
              colors: [
                const Color(0xFFFFF1C9).withAlpha((on * 95).round()),
                const Color(0xFFFFF1C9).withAlpha((on * 26).round())
              ],
            ).createShader(Rect.fromPoints(from, to).inflate(r)));
      canvas.drawCircle(
          to,
          r,
          Paint()
            ..shader = RadialGradient(colors: [
              const Color(0xFFFFF4D6).withAlpha((on * 130).round()),
              const Color(0xFFFFF4D6).withAlpha((on * 46).round()),
            ]).createShader(Rect.fromCircle(center: to, radius: r)));
    }
  }

  @override
  _Pose logo(_Art a) => _Pose(
        scale: _seg(a.s, _lights + 0.65, _lights + 1.2, _pop) *
            (1 + 0.25 * _seg(a.out, 0, 0.35)),
        fade: 1 - _seg(a.out, 0, 0.3),
      );

  @override
  double title(_Art a) =>
      _seg(a.s, _lights + 1, _lights + 1.5) * (1 - _seg(a.out, 0, 0.25));
}

// ---------------------------------------------------------------- angkor

class _AngkorScene extends _Scene {
  const _AngkorScene();

  @override
  double get tallest => 0.22;
  static const _horizon = 0.69;

  @override
  double get enter => 3.1;
  @override
  double get exit => 0.8;
  @override
  Color first(_Shades c) => const Color(0xFF2B1F5E);
  @override
  Offset center(Size z) => Offset(z.width / 2, z.height * 0.34);
  @override
  double titleTop(Size z, double side) => z.height * 0.76;

  static final Path _temple = () {
    final path = Path();
    void tower(double x, double base, double h, double w) {
      double y(double k) => base - h * k;
      path
        ..moveTo(x - w, base)
        ..lineTo(x - w, y(0.3))
        ..lineTo(x - w * 0.86, y(0.3))
        ..cubicTo(
            x - w * 0.98, y(0.36), x - w * 0.9, y(0.44), x - w * 0.74, y(0.48))
        ..cubicTo(
            x - w * 0.8, y(0.55), x - w * 0.7, y(0.62), x - w * 0.52, y(0.67))
        ..cubicTo(
            x - w * 0.54, y(0.74), x - w * 0.42, y(0.8), x - w * 0.28, y(0.84))
        ..cubicTo(x - w * 0.24, y(0.91), x - w * 0.1, y(0.95), x, y(1))
        ..cubicTo(
            x + w * 0.1, y(0.95), x + w * 0.24, y(0.91), x + w * 0.28, y(0.84))
        ..cubicTo(
            x + w * 0.42, y(0.8), x + w * 0.54, y(0.74), x + w * 0.52, y(0.67))
        ..cubicTo(
            x + w * 0.7, y(0.62), x + w * 0.8, y(0.55), x + w * 0.74, y(0.48))
        ..cubicTo(
            x + w * 0.9, y(0.44), x + w * 0.98, y(0.36), x + w * 0.86, y(0.3))
        ..lineTo(x + w, y(0.3))
        ..lineTo(x + w, base)
        ..close();
    }

    tower(0, -30, 92, 19);
    tower(-48, -26, 66, 15);
    tower(48, -26, 66, 15);
    tower(-94, -18, 50, 12);
    tower(94, -18, 50, 12);
    path
      ..addRect(const Rect.fromLTRB(-66, -40, 66, -10))
      ..addRect(const Rect.fromLTRB(-112, -27, 112, 0))
      ..addRect(const Rect.fromLTRB(-130, -14, 130, 0))
      ..addPolygon(
          const [Offset(-20, -38), Offset(0, -56), Offset(20, -38)], true);
    return path;
  }();

  @override
  void back(Canvas canvas, _Art a) {
    final day = _seg(a.s, 0.2, 2.2, Curves.easeInOut);
    final horizon = a.h * _horizon;
    Color sky(int night, int dawn) =>
        Color.lerp(Color(night), Color(dawn), day)!;
    final first = this.first(a.shades);
    _fill(
        canvas,
        a,
        first,
        [
          sky(0xFF1D1650, 0xFF5B50C8),
          sky(0xFF2B1F5E, 0xFFC27BCB),
          sky(0xFF4A2F78, 0xFFFF9C86),
          sky(0xFF6B3F80, 0xFFFFD48E),
        ],
        stops: const [0, 0.3, 0.52, _horizon],
        seconds: 0.35);
    // Stars go out as it gets light.
    for (var n = 0; n < 30 && day < 1; n++) {
      canvas.drawCircle(
          Offset(a.w * _rand(n), a.h * 0.5 * _rand(n + 31)),
          a.side * 0.012 * (0.6 + _rand(n + 7)),
          Paint()
            ..color = _white
                .withAlpha(((1 - day) * 200 * _seg(a.s, 0, 0.4)).round()));
    }
    // The sun comes up behind the logo.
    final rise = _seg(a.s, 0.25, 1.9, Curves.easeOutCubic);
    final sun = Offset(a.center.dx,
        horizon + a.side + (a.center.dy - horizon - a.side) * rise);
    canvas.save();
    canvas.clipRect(Rect.fromLTRB(0, 0, a.w, horizon));
    final glow = a.side * 3.2;
    canvas.drawCircle(
        sun,
        glow,
        Paint()
          ..shader = RadialGradient(colors: [
            const Color(0xFFFFE9B0).withAlpha((day * 200).round()),
            const Color(0xFFFFE9B0).withAlpha(0)
          ]).createShader(Rect.fromCircle(center: sun, radius: glow)));
    final rays = Paint()
      ..color = const Color(0xFFFFF0C4).withAlpha((day * 42).round());
    for (var n = 0; n < 14; n++) {
      final angle = n / 14 * math.pi * 2 + a.s * 0.12;
      canvas.drawPath(
          Path()
            ..moveTo(sun.dx, sun.dy)
            ..lineTo(sun.dx + math.cos(angle - 0.07) * a.h,
                sun.dy + math.sin(angle - 0.07) * a.h)
            ..lineTo(sun.dx + math.cos(angle + 0.07) * a.h,
                sun.dy + math.sin(angle + 0.07) * a.h)
            ..close(),
          rays);
    }
    final disc = Rect.fromCircle(center: sun, radius: a.side * 0.98);
    canvas.drawOval(
        disc,
        Paint()
          ..shader = const LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFFFFF4D0), Color(0xFFFFBE4A)],
          ).createShader(disc));
    canvas.restore();
    _clouds(canvas, a, day);
    _birds(canvas, a, day);
    // The temple, and the same shape upside down in the water.
    // Stays below the logo, on wide screens too.
    final k = math.min(
        a.w * 0.98 / 260, (horizon - a.center.dy - a.side * 0.47) / 122);
    final up = _seg(a.s, 0.1, 1.2);
    final stone = Rect.fromLTRB(-130, -122, 130, 0);
    void temple(double flip, List<Color> colors) {
      canvas
        ..save()
        ..translate(a.w / 2, horizon)
        ..scale(k, k * flip)
        ..drawPath(
            _temple,
            Paint()
              ..shader = LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: colors)
                  .createShader(stone))
        ..restore();
    }

    canvas
      ..save()
      ..clipRect(Rect.fromLTRB(0, 0, a.w, horizon))
      ..translate(0, (1 - up) * a.side * 0.8);
    temple(1, [
      Color.lerp(const Color(0xFF1C1344), const Color(0xFF6B3F80), day)!,
      Color.lerp(const Color(0xFF150E38), const Color(0xFF3E2760), day)!
    ]);
    canvas.restore();
    final water = Rect.fromLTRB(0, horizon, a.w, a.h);
    canvas
      ..drawRect(
          water,
          Paint()
            ..shader = LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                sky(0xFF4A2F78, 0xFFF79A86),
                sky(0xFF2B1F5E, 0xFF7A56B4),
                sky(0xFF1D1650, 0xFF3A2C80)
              ],
              stops: const [0, 0.38, 1],
            ).createShader(water))
      ..save()
      ..clipRect(water);
    temple(-0.5 * up, [
      const Color(0xFF4A2A68).withAlpha(0),
      const Color(0xFF4A2A68).withAlpha(150)
    ]);
    for (var n = 0; n < 5; n++) {
      // Light on the water, down to the title.
      final t = n / 4;
      final wide = a.side *
          (0.95 - 0.55 * t) *
          (0.75 + 0.25 * math.sin(a.s * 2.3 + n * 1.4)) *
          day;
      final y = horizon + a.h * 0.07 * (0.1 + n * 0.18);
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromCenter(
                  center: Offset(
                      a.w / 2 + math.sin(a.s * 1.6 + n) * a.side * 0.05, y),
                  width: wide,
                  height: a.side * 0.035),
              const Radius.circular(9)),
          Paint()
            ..color = const Color(0xFFFFE9B8)
                .withAlpha((day * 190 * (1 - t * 0.75)).round()));
    }
    canvas.restore();
    for (final f in const [-1.0, 1.0]) {
      _palm(canvas, a, f, horizon, _seg(a.s, 0.3, 1.4), day);
    }
  }

  static void _clouds(Canvas canvas, _Art a, double day) {
    for (final (x, y, k, d) in const [
      (0.12, 0.12, 0.8, 1.0),
      (0.84, 0.17, 0.62, -1.0),
      (0.93, 0.5, 0.5, -1.0),
      (0.05, 0.47, 0.55, 1.0)
    ]) {
      final at = Offset(a.w * x + d * a.s * a.side * 0.035, a.h * y),
          r = a.side * 0.2 * k;
      final paint = Paint()
        ..color = const Color(0xFFFFE4DC).withAlpha((day * 130).round());
      canvas.drawPath(
          Path.combine(
              PathOperation.union,
              Path()
                ..addRRect(RRect.fromRectAndRadius(
                    Rect.fromCenter(
                        center: at + Offset(0, r * 0.45),
                        width: r * 4.4,
                        height: r * 1.1),
                    Radius.circular(r))),
              Path.combine(
                  PathOperation.union,
                  Path()
                    ..addOval(Rect.fromCircle(
                        center: at + Offset(-r * 0.4, 0), radius: r)),
                  Path()
                    ..addOval(Rect.fromCircle(
                        center: at + Offset(r * 0.8, r * 0.15),
                        radius: r * 0.75)))),
          paint);
    }
  }

  static void _birds(Canvas canvas, _Art a, double day) {
    for (final (n, (dx, dy, k)) in const [
      (0.0, 0.0, 1.0),
      (-0.34, 0.12, 0.8),
      (-0.24, -0.16, 0.7)
    ].indexed) {
      final at = Offset(a.w * (-0.1 + a.s * 0.2) + dx * a.side,
          a.h * 0.2 - a.s * a.side * 0.07 + dy * a.side);
      final r = a.side * 0.1 * k, flap = math.sin(a.s * 9 + n) * r * 0.7;
      canvas.drawPath(
          Path()
            ..moveTo(at.dx - r, at.dy - flap)
            ..quadraticBezierTo(at.dx - r * 0.4, at.dy - r * 0.45, at.dx, at.dy)
            ..quadraticBezierTo(
                at.dx + r * 0.4, at.dy - r * 0.45, at.dx + r, at.dy - flap),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..strokeWidth = a.side * 0.022
            ..color = const Color(0xFF4A2F78).withAlpha((day * 255).round()));
    }
  }

  static void _palm(
      Canvas canvas, _Art a, double f, double y, double up, double day) {
    final dark =
        Color.lerp(const Color(0xFF120B30), const Color(0xFF33204F), day)!;
    final k = a.side * 0.017;
    canvas
      ..save()
      ..translate(a.w / 2 + f * a.w * 0.47, y + (1 - up) * a.side)
      ..scale(k * f, k)
      ..rotate(math.sin(a.s * 1.4 + f) * 0.02)
      ..drawOval(const Rect.fromLTRB(-46, -7, 46, 12), Paint()..color = dark)
      ..drawPath(
          Path()
            ..moveTo(0, 0)
            ..cubicTo(3, -28, 0, -52, -8, -84),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 5
            ..color = dark);
    canvas.translate(-8, -84);
    for (final (n, angle)
        in const [-2.0, -1.35, -0.75, -0.2, 0.35, 0.95, 1.55, 2.15].indexed) {
      canvas
        ..save()
        ..rotate(angle + math.sin(a.s * 1.9 + n) * 0.04)
        ..drawPath(
            Path()
              ..moveTo(0, 0)
              ..cubicTo(-7, -10, -6, -28, 0, -40)
              ..cubicTo(6, -28, 7, -10, 0, 0),
            Paint()..color = dark)
        ..restore();
    }
    canvas.restore();
  }

  @override
  _Pose logo(_Art a) => _Pose(
        scale: 0.8 * _seg(a.s, 1.3, 1.95, _pop),
        move: Offset(0, math.sin(a.s * 2) * a.side * 0.02),
      );
  @override
  double title(_Art a) => _seg(a.s, 1.7, 2.3);
  @override
  double fade(_Art a) => 1 - Curves.easeInOut.transform(a.out);
  @override
  double zoom(_Art a) => 1 + 0.16 * Curves.easeInCubic.transform(a.out);
}

// ----------------------------------------------------------------- lotus

class _LotusScene extends _Scene {
  const _LotusScene();

  @override
  double get tallest => 0.19;

  @override
  double get enter => 2.7;
  @override
  double get exit => 0.95;
  @override
  Color first(_Shades c) => c.deep;
  @override
  double titleTop(Size z, double side) => center(z).dy + side * 1.72;

  static Path _petal(double long, double wide) => Path()
    ..moveTo(0, 0)
    ..cubicTo(-wide, -long * 0.3, -wide * 1.05, -long * 0.72, 0, -long)
    ..cubicTo(wide * 1.05, -long * 0.72, wide, -long * 0.3, 0, 0)
    ..close();

  @override
  void back(Canvas canvas, _Art a) {
    _fill(canvas, a, a.shades.deep, [
      a.shades.deep,
      Color.lerp(a.shades.deep, a.shades.night, 0.65)!,
    ]);
    final glow = a.side * 2.6;
    canvas.drawCircle(
        a.center,
        glow,
        Paint()
          ..shader = RadialGradient(colors: [
            const Color(0xFFFFD3E4)
                .withAlpha((_seg(a.s, 0.2, 1.4) * 105).round()),
            const Color(0xFFFFD3E4).withAlpha(0)
          ]).createShader(Rect.fromCircle(center: a.center, radius: glow)));
    // Rings on still water.
    for (var n = 0; n < 3; n++) {
      final t = (a.s * 0.3 + n / 3) % 1;
      canvas.drawCircle(
          a.center,
          a.side * (1.2 + 1.9 * t),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = a.side * 0.014
            ..color = _white.withAlpha(
                (math.sin(t * math.pi) * 46 * _seg(a.s, 0.5, 1.2)).round()));
    }
    final grow = 1 + 0.5 * _seg(a.out, 0, 0.6, Curves.easeInCubic);
    final reach = math.min(a.side * 1.42, a.w * 0.44);
    for (final (ring, (count, size, tip, root)) in const [
      (12, 1.0, Color(0xFFE15F9D), Color(0xFFFFC3DA)),
      (12, 0.84, Color(0xFFF584B6), Color(0xFFFFDCE9)),
      (8, 0.68, Color(0xFFFFB3D1), Color(0xFFFFF1F6)),
    ].indexed) {
      final open = _seg(a.s, 0.15 + (2 - ring) * 0.22, 1.15 + (2 - ring) * 0.26,
          const Cubic(0.2, 1.25, 0.4, 1));
      if (open <= 0.01) continue;
      final long = reach * size * open * grow;
      final petal =
          _petal(long, reach * size * 0.27 * (0.45 + 0.55 * open) * grow);
      final shade = Paint()
        ..shader = LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [tip, root])
            .createShader(Rect.fromLTRB(-long / 3, -long, long / 3, 0));
      final edge = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = a.side * 0.012
        ..color = _white.withAlpha(110);
      for (var n = 0; n < count; n++) {
        canvas
          ..save()
          ..translate(a.center.dx, a.center.dy)
          ..rotate((n + (ring.isOdd ? 0.5 : 0)) / count * math.pi * 2 +
              (1 - open) * 0.9 +
              a.s * 0.05 * (ring.isOdd ? -1 : 1))
          ..drawPath(petal, shade)
          ..drawPath(petal, edge)
          ..drawLine(Offset(0, -long * 0.55), Offset(0, -long * 0.86), edge)
          ..restore();
      }
    }
    // Loose petals float down.
    for (var n = 0; n < 12; n++) {
      final t = (a.s * (0.09 + 0.07 * _rand(n)) + _rand(n + 14)) % 1;
      canvas
        ..save()
        ..translate(
            a.w * _rand(n + 60) + math.sin(a.s * 1.2 + n) * a.side * 0.2,
            a.h * (1.1 * t - 0.05))
        ..rotate(a.s * (0.6 + _rand(n)) + n)
        ..drawPath(
            _petal(a.side * 0.15, a.side * 0.05),
            Paint()
              ..color = const Color(0xFFFFC3DA)
                  .withAlpha((_seg(a.s, 0.4, 1.2) * 190).round()))
        ..restore();
    }
  }

  @override
  _Pose logo(_Art a) => _Pose(
        scale:
            0.8 * _seg(a.s, 0.95, 1.55, _pop) * (1 - 0.4 * _seg(a.out, 0, 0.4)),
        fade: 1 - _seg(a.out, 0.1, 0.4),
      );
  @override
  double title(_Art a) => _seg(a.s, 1.4, 1.95) * (1 - _seg(a.out, 0, 0.3));

  @override
  Path? shape(_Art a) {
    if (a.out == 0) return null;
    // The opening is a flower too.
    final t = Curves.easeInOutCubic.transform(a.out);
    final r = a.reach * 1.75 * t;
    final flower = Path();
    for (var n = 0; n < 8; n++) {
      final angle = n / 8 * math.pi * 2 + t * 0.6, next = angle + math.pi / 4;
      Offset at(double q, double k) =>
          a.center + Offset(math.sin(q), -math.cos(q)) * r * k;
      if (n == 0)
        flower.moveTo(
            at(angle - math.pi / 8, 0.62).dx, at(angle - math.pi / 8, 0.62).dy);
      final c1 = at(angle - math.pi / 10, 0.9),
          tip = at(angle, 1),
          c2 = at(angle + math.pi / 10, 0.9),
          end = at(next - math.pi / 8, 0.62);
      flower
        ..quadraticBezierTo(c1.dx, c1.dy, tip.dx, tip.dy)
        ..quadraticBezierTo(c2.dx, c2.dy, end.dx, end.dy);
    }
    return Path()
      ..fillType = PathFillType.evenOdd
      ..addRect(a.rect)
      ..addPath(flower..close(), Offset.zero);
  }
}

// --------------------------------------------------------------- minimal

class _MinimalScene extends _Scene {
  const _MinimalScene();

  @override
  double get enter => 1.9;
  @override
  double get exit => 0.5;
  @override
  bool get boxed => false;
  @override
  Color first(_Shades c) => c.background;
  @override
  Color ink(_Shades c) =>
      c.background.computeLuminance() > 0.45 ? const Color(0xFF1B1830) : _white;
  @override
  double titleTop(Size z, double side) => center(z).dy + side * 0.86;

  @override
  void back(Canvas canvas, _Art a) {
    canvas.drawRect(a.rect, Paint()..color = a.shades.background);
    final draw = _seg(a.s, 0.1, 1.15, Curves.easeInOutCubic);
    final rect = Rect.fromCircle(center: a.center, radius: a.side * 0.62);
    final wide = a.side * 0.045;
    canvas
      ..drawCircle(a.center, a.side * 0.62 * _seg(a.s, 0, 0.6),
          Paint()..color = a.shades.base.withAlpha(20))
      ..drawArc(
          rect,
          -math.pi / 2 + draw * math.pi,
          draw * math.pi * 2 * 0.999,
          false,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..strokeWidth = wide
            ..color = a.shades.base);
    // A dot travels around the ring.
    final dot = a.s * 1.7 - math.pi / 2;
    canvas.drawCircle(
        a.center + Offset(math.cos(dot), math.sin(dot)) * a.side * 0.62,
        wide * 1.7 * _seg(a.s, 1, 1.3, _pop),
        Paint()..color = a.shades.base);
  }

  @override
  _Pose logo(_Art a) => _Pose(
        scale: 0.7 + 0.3 * _seg(a.s, 0.4, 1, _pop),
        fade: _seg(a.s, 0.4, 0.8),
      );
  @override
  double title(_Art a) => _seg(a.s, 0.8, 1.3);
  @override
  double fade(_Art a) => 1 - Curves.easeInOut.transform(a.out);
  @override
  double zoom(_Art a) => 1 + 0.06 * Curves.easeIn.transform(a.out);
}
