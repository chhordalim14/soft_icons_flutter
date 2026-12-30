import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import 'soft_icons_solid_data.dart';

part 'soft_splash_art.dart';

/// How a [SoftSplash] looks and how it opens into the app.
enum SoftSplashAnimation {
  /// The logo pops in with rings and confetti. A circle opens the app.
  pop,

  /// Waves fill the screen, then drain away.
  wave,

  /// Icons circle around and come together as the logo.
  orbit,

  /// The logo takes off into the stars.
  launch,

  /// A film countdown, then spotlights on a curtain that opens.
  cinema,

  /// The sun rises behind Angkor Wat.
  angkor,

  /// A lotus opens around the logo.
  lotus,

  /// A thin ring draws itself around the logo on a plain background.
  minimal,
}

/// An animated splash screen that opens into [child].
///
/// ```dart
/// MaterialApp(
///   home: SoftSplash(
///     animation: SoftSplashAnimation.cinema,
///     logo: Image.asset('assets/logo.png'),
///     title: 'My App',
///     child: HomePage(),
///   ),
/// )
/// ```
///
/// Pass the work your app does at the start as [until]. The splash stays until
/// it is done, and only then builds [child]:
///
/// ```dart
/// final Future<void> _start = loadSettings(); // in a State, not in build
/// SoftSplash(until: _start, ...)
/// ```
///
/// When the system asks for reduced motion ([MediaQueryData.disableAnimations])
/// the splash is a still picture that fades out.
class SoftSplash extends StatefulWidget {
  const SoftSplash({
    super.key,
    required this.logo,
    required this.child,
    this.animation = SoftSplashAnimation.pop,
    this.title,
    this.subtitle,
    this.color = const Color(0xFF6C5CE7),
    this.background = const Color(0xFFFFFFFF),
    this.logoBox = true,
    this.titleStyle,
    this.until,
    this.speed = 1,
    this.onFinished,
  }) : assert(speed > 0);

  /// An [Icon], an [Image] or any other widget. It is scaled to fit.
  final Widget logo;

  /// The app. It is built when the splash starts to open.
  final Widget child;

  final SoftSplashAnimation animation;
  final String? title;
  final String? subtitle;

  /// Your brand color. The other colors are made from it.
  final Color color;

  /// The plain background of [SoftSplashAnimation.minimal].
  final Color background;

  /// Puts the logo on a white rounded square. Turn it off when the logo has
  /// its own shape. [SoftSplashAnimation.minimal] never shows the square.
  final bool logoBox;

  /// Changes the font of the title. Size and color are set by the splash
  /// unless they are given here.
  final TextStyle? titleStyle;

  /// Work to wait for, such as loading settings. Dots show while it runs.
  final Future<void>? until;

  /// 2 is twice as fast, 0.5 is half as fast.
  final double speed;

  /// Called when the app is fully visible.
  final VoidCallback? onFinished;

  /// The color of the very first frame. Use it for the launch screen that
  /// Android and iOS show before Flutter starts, so there is no jump.
  static Color firstColor(SoftSplashAnimation animation,
          {Color color = const Color(0xFF6C5CE7),
          Color background = const Color(0xFFFFFFFF)}) =>
      _sceneFor(animation).first(_Shades(color, background));

  @override
  State<SoftSplash> createState() => _SoftSplashState();
}

class _SoftSplashState extends State<SoftSplash>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  final ValueNotifier<_Frame> _frame = ValueNotifier(const _Frame(0, 0));
  bool _ready = false;
  bool _open = false;
  bool _done = false;
  bool? _still;

  /// When the splash started to open, in seconds.
  double _openedAt = 0;

  _Scene get _scene => _sceneFor(widget.animation);

  @override
  void initState() {
    super.initState();
    _wait();
    _ticker.start();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
  }

  @override
  void didUpdateWidget(SoftSplash old) {
    super.didUpdateWidget(old);
    if (old.until != widget.until && !_open) _wait();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _frame.dispose();
    super.dispose();
  }

  void _wait() {
    final work = widget.until;
    _ready = work == null;
    work?.then((_) {}, onError: (Object error, StackTrace stack) {
      // The app still opens, so it can show what went wrong.
      FlutterError.reportError(FlutterErrorDetails(
          exception: error,
          stack: stack,
          library: 'soft_icons_flutter',
          context: ErrorDescription('while a splash screen waited')));
    }).whenComplete(() {
      if (widget.until == work) _ready = true;
    });
  }

  void _tick(Duration elapsed) {
    final s = elapsed.inMicroseconds / 1e6 * widget.speed;
    final still = _still!;
    final enter = still ? 0.9 : _scene.enter;
    final exit = still ? 0.25 : _scene.exit;
    if (!_open && _ready && s >= enter) {
      _openedAt = s;
      setState(() => _open = true);
    }
    final out = _open ? ((s - _openedAt) / exit).clamp(0.0, 1.0) : 0.0;
    _frame.value = _Frame(s, out);
    if (out < 1) return;
    _ticker.stop();
    setState(() => _done = true);
    widget.onFinished?.call();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      // Works above a MaterialApp too.
      textDirection: Directionality.maybeOf(context) ?? TextDirection.ltr,
      children: [
        // Stays in this place, so the app keeps its state.
        _open ? widget.child : const SizedBox.expand(),
        if (!_done)
          AbsorbPointer(
            child: _SplashView(
                splash: widget, scene: _scene, frame: _frame, still: _still!),
          ),
      ],
    );
  }
}

class _SplashView extends StatelessWidget {
  const _SplashView(
      {required this.splash,
      required this.scene,
      required this.frame,
      required this.still});

  final SoftSplash splash;
  final _Scene scene;
  final ValueListenable<_Frame> frame;
  final bool still;

  @override
  Widget build(BuildContext context) {
    final shades = _Shades(splash.color, splash.background);
    final ink = scene.ink(shades);
    final boxed = splash.logoBox && scene.boxed;
    final lightInk = ink.computeLuminance() > 0.5;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: lightInk ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
      child: Semantics(
        container: true,
        label: splash.title,
        child: ExcludeSemantics(
          child: LayoutBuilder(builder: (context, box) {
            final size = box.biggest;
            // Small enough for the text to fit below on a phone held sideways.
            final side = math
                .min(size.width * 0.31, size.height * scene.tallest)
                .clamp(16.0, 148.0);
            final center = scene.center(size);
            final logo = _logo(side, boxed, shades, ink);
            final words = _words(side, ink);
            final top = scene.titleTop(size, side);
            final dots = _Dots(ink, side);
            return ValueListenableBuilder<_Frame>(
              valueListenable: frame,
              builder: (context, real, _) {
                // A still splash shows the finished picture.
                final f = still ? _Frame(scene.enter, 0) : real;
                final art = _Art(size, center, side, shades, f);
                final pose = scene.logo(art);
                final title = scene.title(art);
                final waiting = real.out > 0
                    ? 0.0
                    : _seg(real.s, scene.enter + 0.3, scene.enter + 0.7);
                Widget view = Stack(
                  fit: StackFit.expand,
                  textDirection: TextDirection.ltr,
                  children: [
                    CustomPaint(painter: _ScenePainter(scene.back, art)),
                    Positioned(
                      left: center.dx - side / 2,
                      top: center.dy - side / 2,
                      width: side,
                      height: side,
                      child: pose.wrap(side, logo),
                    ),
                    Positioned(
                      left: 0,
                      right: 0,
                      top: top,
                      child: Opacity(
                        opacity: title.clamp(0.0, 1.0),
                        child: Transform.translate(
                          offset: Offset(0, (1 - title) * side * 0.22) +
                              Offset(0, scene.titleDrop(art)),
                          child: words,
                        ),
                      ),
                    ),
                    if (waiting > 0)
                      Positioned(
                        left: 0,
                        right: 0,
                        bottom: size.height * 0.07,
                        height: side * 0.14,
                        child: Opacity(
                          opacity: waiting,
                          child:
                              CustomPaint(painter: dots.at(still ? 0 : real.s)),
                        ),
                      ),
                    CustomPaint(painter: _ScenePainter(scene.front, art)),
                  ],
                );
                final fade = still ? 1 - real.out : scene.fade(art);
                if (fade < 1) view = Opacity(opacity: fade, child: view);
                final zoom = scene.zoom(art);
                if (zoom != 1) view = Transform.scale(scale: zoom, child: view);
                final shape = scene.shape(art);
                return ClipPath(
                    clipper: shape == null ? null : _Shape(shape),
                    clipBehavior:
                        shape == null ? Clip.hardEdge : Clip.antiAlias,
                    child: view);
              },
            );
          }),
        ),
      ),
    );
  }

  Widget _logo(double side, bool boxed, _Shades shades, Color ink) {
    final mark = IconTheme(
      data: IconThemeData(
          size: side, color: boxed || !scene.boxed ? shades.base : ink),
      child: FittedBox(child: splash.logo),
    );
    if (!boxed) return scene.boxed ? mark : _padded(side * 0.2, mark);
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFFFFFFFF), Color(0xFFF0EEFF)],
        ),
        borderRadius: BorderRadius.circular(side * 0.27),
        boxShadow: [
          BoxShadow(
            color: shades.night.withAlpha(90),
            blurRadius: side * 0.3,
            offset: Offset(0, side * 0.12),
          ),
        ],
      ),
      child: _padded(side * 0.21, mark),
    );
  }

  static Widget _padded(double by, Widget child) =>
      Padding(padding: EdgeInsets.all(by), child: Center(child: child));

  Widget _words(double side, Color ink) {
    // Whole lines move together. Splitting a word into letters would break
    // scripts that join them, such as Khmer.
    final base = TextStyle(
      color: ink,
      fontSize: side * 0.27,
      fontWeight: FontWeight.w700,
      height: 1.3,
      decoration: TextDecoration.none,
    );
    final style = base.merge(splash.titleStyle);
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: side * 0.2),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (splash.title != null)
            FittedBox(
              fit: BoxFit.scaleDown,
              child: Text(splash.title!,
                  textDirection: TextDirection.ltr,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  textScaler: TextScaler.noScaling,
                  style: style),
            ),
          if (splash.subtitle != null)
            Text(splash.subtitle!,
                textDirection: TextDirection.ltr,
                textAlign: TextAlign.center,
                maxLines: 2,
                textScaler: TextScaler.noScaling,
                style: style.copyWith(
                  fontSize: style.fontSize! * 0.5,
                  fontWeight: FontWeight.w400,
                  color: style.color!.withAlpha(200),
                )),
        ],
      ),
    );
  }
}
