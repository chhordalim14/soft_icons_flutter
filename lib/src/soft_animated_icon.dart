import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';

/// How a [SoftAnimatedIcon] moves.
///
/// The first eight follow the Font Awesome animations of the same name. The
/// last four are extras.
enum SoftIconAnimation {
  /// Grows and shrinks. Hearts, likes, anything that needs a look.
  beat(Duration(seconds: 1)),

  /// Fades down and back. Quiet "live" or "recording" signs.
  fade(Duration(seconds: 1)),

  /// [beat] and [fade] together.
  beatFade(Duration(seconds: 1)),

  /// Jumps up, lands and settles.
  bounce(Duration(seconds: 1)),

  /// Turns over like a coin.
  flip(Duration(seconds: 1)),

  /// Rattles, then rests. Alarms and warnings.
  shake(Duration(seconds: 1)),

  /// Turns smoothly. Gears and refresh arrows.
  spin(Duration(seconds: 2)),

  /// Turns in eight steps. Loaders.
  spinPulse(Duration(seconds: 1)),

  /// Swings from its top edge. Bells, lamps and signs.
  swing(Duration(seconds: 1)),

  /// Drifts up and down slowly. Clouds, balloons and empty screens.
  float(Duration(seconds: 3)),

  /// Dips, then pops past full size. Made for taps.
  pop(Duration(milliseconds: 500)),

  /// Leans to the right and returns. Arrows and "next" buttons.
  nudge(Duration(seconds: 1));

  const SoftIconAnimation(this.duration);

  /// Length of one round, unless [SoftAnimatedIcon.duration] is set.
  final Duration duration;
}

/// What makes a [SoftAnimatedIcon] move.
enum SoftIconTrigger {
  /// Moves on its own while [SoftAnimatedIcon.playing] is true.
  loop,

  /// Moves while a mouse is over it.
  hover,

  /// Moves when pressed. The press still reaches the child.
  tap,
}

/// Animates any icon, in any style.
///
/// ```dart
/// SoftAnimatedIcon(
///   animation: SoftIconAnimation.beat,
///   child: Icon(SoftIconsSolid.heart),
/// )
/// ```
///
/// To react to a whole button, wrap the button instead of its icon:
///
/// ```dart
/// SoftAnimatedIcon(
///   animation: SoftIconAnimation.pop,
///   trigger: SoftIconTrigger.tap,
///   child: IconButton(onPressed: like, icon: Icon(SoftIcons.heart)),
/// )
/// ```
///
/// The icon stays still when the system asks for reduced motion
/// ([MediaQueryData.disableAnimations]).
class SoftAnimatedIcon extends StatefulWidget {
  const SoftAnimatedIcon({
    super.key,
    required this.animation,
    required this.child,
    this.trigger = SoftIconTrigger.loop,
    this.playing = true,
    this.duration,
    this.delay = Duration.zero,
    this.pause = Duration.zero,
    this.repeat,
    this.reverse = false,
    this.strength = 1,
  })  : assert(repeat == null || repeat > 0),
        assert(strength >= 0);

  final SoftIconAnimation animation;

  /// Usually an [Icon] or a `SoftDuotoneIcon`.
  final Widget child;

  final SoftIconTrigger trigger;

  /// Turns the animation on or off. When it goes off, the round in progress
  /// finishes first, so the icon never jumps.
  final bool playing;

  /// Length of one round. Defaults to [SoftIconAnimation.duration].
  final Duration? duration;

  /// Wait before the first round.
  final Duration delay;

  /// Rest between rounds, such as a bell that rings every few seconds.
  final Duration pause;

  /// Number of rounds. When null, [SoftIconTrigger.tap] plays one round and
  /// the other triggers keep going.
  final int? repeat;

  /// Plays backwards, so spins turn to the left.
  final bool reverse;

  /// Size of the movement: 0.5 is half as much, 2 is twice as much. Spins and
  /// flips always make full turns.
  final double strength;

  @override
  State<SoftAnimatedIcon> createState() => _SoftAnimatedIconState();
}

class _SoftAnimatedIconState extends State<SoftAnimatedIcon>
    with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  final ValueNotifier<_Pose> _pose = ValueNotifier(_Pose.rest);
  bool? _still;
  bool _hovered = false;

  /// False until the delay is over.
  bool _moving = false;

  /// The round to stop after, or null to keep going.
  int? _last;

  int get _cycle => math.max(
      1, (widget.duration ?? widget.animation.duration).inMicroseconds);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final still = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (still == _still) return;
    _still = still;
    _sync();
  }

  @override
  void didUpdateWidget(SoftAnimatedIcon old) {
    super.didUpdateWidget(old);
    final changed = old.animation != widget.animation ||
        old.trigger != widget.trigger ||
        old.duration != widget.duration ||
        old.delay != widget.delay ||
        old.pause != widget.pause ||
        old.repeat != widget.repeat;
    if (changed) _halt();
    if (changed || old.playing != widget.playing) _sync();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _pose.dispose();
    super.dispose();
  }

  /// Starts or winds down to match the widget, the pointer and the system.
  void _sync() {
    if (_still!) return _halt();
    final wanted = widget.playing &&
        switch (widget.trigger) {
          SoftIconTrigger.loop => true,
          SoftIconTrigger.hover => _hovered,
          SoftIconTrigger.tap => false,
        };
    if (wanted) {
      _play(widget.repeat);
    } else if (widget.trigger != SoftIconTrigger.tap || !widget.playing) {
      _finish();
    }
  }

  void _play(int? rounds) {
    _last = rounds == null ? null : rounds - 1;
    if (!_ticker.isActive) _ticker.start();
  }

  void _finish() {
    if (!_moving) return _halt();
    _last = _round;
  }

  void _halt() {
    _ticker.stop();
    _moving = false;
    _round = 0;
    _pose.value = _Pose.rest;
  }

  int _round = 0;

  void _tick(Duration elapsed) {
    final time = elapsed.inMicroseconds - widget.delay.inMicroseconds;
    if (time < 0) return;
    _moving = true;
    final period = _cycle + widget.pause.inMicroseconds;
    _round = time ~/ period;
    final t = (time - _round * period) / _cycle;
    final last = _last;
    if (last != null && (_round > last || (_round == last && t >= 1))) {
      return _halt();
    }
    if (t >= 1) {
      _pose.value = _Pose.rest;
      return;
    }
    final pose = _poseAt(widget.animation, widget.reverse ? 1 - t : t,
        strength: widget.strength);
    // Eases into and out of a dimmed start, so it does not blink.
    var dim = 1.0;
    if (_round == 0) dim = math.min(dim, t / 0.15);
    if (_round == last) dim = math.min(dim, (1 - t) / 0.15);
    _pose.value = pose.dimmed(dim);
  }

  void _onHover(bool hovered) {
    _hovered = hovered;
    _sync();
  }

  void _onPress(PointerDownEvent _) {
    if (_still! || !widget.playing) return;
    _halt();
    _play(widget.repeat ?? 1);
  }

  @override
  Widget build(BuildContext context) {
    final moving = RepaintBoundary(
      child: ValueListenableBuilder<_Pose>(
        valueListenable: _pose,
        child: widget.child,
        builder: (context, pose, child) => FractionalTranslation(
          translation: Offset(pose.dx, pose.dy),
          transformHitTests: false,
          child: Transform(
            alignment: widget.animation == SoftIconAnimation.swing
                ? Alignment.topCenter
                : Alignment.center,
            transformHitTests: false,
            transform: Matrix4.rotationZ(pose.angle * math.pi / 180)
              ..multiply(Matrix4.diagonal3Values(pose.scaleX, pose.scaleY, 1)),
            child: Opacity(opacity: pose.opacity, child: child),
          ),
        ),
      ),
    );
    return switch (widget.trigger) {
      SoftIconTrigger.loop => moving,
      SoftIconTrigger.hover => MouseRegion(
          opaque: false,
          onEnter: (_) => _onHover(true),
          onExit: (_) => _onHover(false),
          child: moving,
        ),
      SoftIconTrigger.tap => Listener(onPointerDown: _onPress, child: moving),
    };
  }
}

/// Where the icon is at one moment. Moves are in icon sizes, angles in degrees.
@immutable
class _Pose {
  const _Pose({
    this.scaleX = 1,
    this.scaleY = 1,
    this.dx = 0,
    this.dy = 0,
    this.angle = 0,
    this.opacity = 1,
  });

  static const rest = _Pose();

  final double scaleX;
  final double scaleY;
  final double dx;
  final double dy;
  final double angle;
  final double opacity;

  _Pose dimmed(double amount) => opacity == 1 || amount >= 1
      ? this
      : _Pose(
          scaleX: scaleX,
          scaleY: scaleY,
          dx: dx,
          dy: dy,
          angle: angle,
          opacity: 1 - (1 - opacity) * amount,
        );
}

/// Points of (time, value), eased between each pair as CSS keyframes are.
typedef _Track = List<(double, double)>;

double _read(_Track track, double t, Curve curve) {
  for (var i = 1; i < track.length; i++) {
    final (end, to) = track[i];
    if (t <= end) {
      final (start, from) = track[i - 1];
      return from + (to - from) * curve.transform((t - start) / (end - start));
    }
  }
  return track.last.$2;
}

const _pulseCurve = Cubic(0.4, 0, 0.6, 1);
const _bounceCurve = Cubic(0.28, 0.84, 0.42, 1);

const _Track _beat = [(0, 0), (0.45, 0.25), (0.9, 0), (1, 0)];
const _Track _half = [(0, 0), (0.5, 1), (1, 0)];
const _Track _bounceX = [
  (0, 0), (0.1, 0.1), (0.3, -0.1), (0.5, 0.05), (0.57, 0), (1, 0), //
];
const _Track _bounceY = [
  (0, 0), (0.1, 0), (0.3, -0.5), (0.5, 0), (0.57, -0.125), (0.64, 0), (1, 0), //
];
const _Track _shake = [
  (0, -15), (0.04, 15), (0.08, -18), (0.12, 18), (0.16, -22), (0.2, 22), //
  (0.24, -18), (0.28, 18), (0.32, -12), (0.36, 12), (0.4, 0), (1, 0), //
];
const _Track _swing = [
  (0, 0), (0.2, 18), (0.4, -14), (0.6, 8), (0.8, -5), (1, 0), //
];
const _Track _pop = [(0, 0), (0.3, -0.2), (0.65, 0.22), (1, 0)];

_Pose _poseAt(SoftIconAnimation animation, double t, {double strength = 1}) {
  _Pose scaled(double by) =>
      _Pose(scaleX: math.max(0, 1 + by), scaleY: math.max(0, 1 + by));
  double dim(double by) => (1 - by * strength).clamp(0.0, 1.0);

  switch (animation) {
    case SoftIconAnimation.beat:
      return scaled(_read(_beat, t, Curves.easeInOut) * strength);
    case SoftIconAnimation.fade:
      return _Pose(opacity: dim(0.6 * _read(_half, t, _pulseCurve)));
    case SoftIconAnimation.beatFade:
      final up = _read(_half, t, _pulseCurve);
      final scale = 1 + 0.125 * up * strength;
      return _Pose(scaleX: scale, scaleY: scale, opacity: dim(0.6 * (1 - up)));
    case SoftIconAnimation.bounce:
      final squash = _read(_bounceX, t, _bounceCurve) * strength;
      return _Pose(
        scaleX: math.max(0, 1 + squash),
        scaleY: math.max(0, 1 - squash),
        dy: _read(_bounceY, t, _bounceCurve) * strength,
      );
    case SoftIconAnimation.flip:
      return _Pose(
          scaleX: math.cos(math.pi * _read(_half, t, Curves.easeInOut)));
    case SoftIconAnimation.shake:
      return _Pose(angle: _read(_shake, t, Curves.linear) * strength);
    case SoftIconAnimation.spin:
      return _Pose(angle: 360 * t);
    case SoftIconAnimation.spinPulse:
      return _Pose(angle: 45.0 * (t * 8).floor());
    case SoftIconAnimation.swing:
      return _Pose(angle: _read(_swing, t, Curves.easeInOut) * strength);
    case SoftIconAnimation.float:
      return _Pose(dy: -0.14 * _read(_half, t, Curves.easeInOut) * strength);
    case SoftIconAnimation.pop:
      return scaled(_read(_pop, t, Curves.easeInOut) * strength);
    case SoftIconAnimation.nudge:
      return _Pose(dx: 0.2 * _read(_half, t, Curves.easeInOut) * strength);
  }
}
