import 'package:flutter/widgets.dart';
import 'package:lottie/lottie.dart';

import 'soft_lotties_data.dart';

/// Plays one of the animated pictures in [SoftLotties].
///
/// ```dart
/// SoftLottie(SoftLotties.rocketLaunch, width: 280)
/// ```
///
/// Play it once and keep the finished picture, such as after a payment:
///
/// ```dart
/// SoftLottie(SoftLotties.success, repeat: 1, onFinished: goHome)
/// ```
///
/// Pictures are 4 wide by 3 high. When the system asks for reduced motion
/// ([MediaQueryData.disableAnimations]) the finished picture is shown and
/// [onFinished] is still called.
class SoftLottie extends StatefulWidget {
  const SoftLottie(
    this.picture, {
    super.key,
    this.width,
    this.height,
    this.fit = BoxFit.contain,
    this.color,
    this.playing = true,
    this.repeat,
    this.speed = 1,
    this.onFinished,
    this.semanticLabel,
  })  : assert(repeat == null || repeat > 0),
        assert(speed > 0);

  final SoftLottieInfo picture;
  final double? width;
  final double? height;
  final BoxFit fit;

  /// Replaces the violet in the picture, such as with your brand color.
  final Color? color;

  /// Pauses on the current frame when false.
  final bool playing;

  /// Number of rounds. The last one stops on the finished picture. When null,
  /// it plays forever.
  final int? repeat;

  /// 2 is twice as fast, 0.5 is half as fast.
  final double speed;

  /// Called after the last round, when [repeat] is set.
  final VoidCallback? onFinished;

  /// Read by screen readers. Without it they skip the picture.
  final String? semanticLabel;

  /// The colors that replace the violet ones, by their name in the files.
  static Map<String, List<Color>> shades(Color color) {
    const white = Color(0xFFFFFFFF);
    const black = Color(0xFF000000);
    final dark = Color.lerp(color, black, 0.26)!;
    return {
      'accent': [color],
      'accentDark': [dark],
      'accentSoft': [Color.lerp(color, white, 0.4)!],
      'accentShade': [Color.lerp(color, white, 0.22)!, color],
      'accentDeep': [Color.lerp(color, white, 0.12)!, dark],
    };
  }

  @override
  State<SoftLottie> createState() => _SoftLottieState();
}

class _SoftLottieState extends State<SoftLottie>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller =
      AnimationController(vsync: this, value: 0);
  bool? _still;
  bool _loaded = false;
  bool _finished = false;
  int _round = 0;
  LottieDelegates? _delegates;

  @override
  void initState() {
    super.initState();
    _controller.addStatusListener(_onStatus);
    _tint();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final still = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (still == _still) return;
    _still = still;
    _sync();
  }

  @override
  void didUpdateWidget(SoftLottie old) {
    super.didUpdateWidget(old);
    if (old.color != widget.color) _tint();
    final another = old.picture.name != widget.picture.name;
    if (another || old.repeat != widget.repeat) {
      if (another) _loaded = false;
      _finished = false;
      _round = 0;
      _controller.value = 0;
    }
    if (another ||
        old.repeat != widget.repeat ||
        old.playing != widget.playing ||
        old.speed != widget.speed) {
      _sync();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _tint() {
    final color = widget.color;
    _delegates = color == null
        ? null
        : LottieDelegates(values: [
            for (final MapEntry(key: name, value: colors)
                in SoftLottie.shades(color).entries)
              if (colors.length > 1)
                ValueDelegate.gradientColor(['**', name], value: colors)
              else ...[
                ValueDelegate.color(['**', name], value: colors.single),
                ValueDelegate.strokeColor(['**', name], value: colors.single),
              ],
          ]);
  }

  /// Waits for the file, so the first frames are never missed.
  void _onLoaded(LottieComposition _) {
    _loaded = true;
    _sync();
  }

  void _sync() {
    _controller.duration = widget.picture.duration * (1 / widget.speed);
    if (_still!) {
      _controller.value = widget.picture.rest;
      if (_loaded && widget.repeat != null) _finish();
    } else if (!widget.playing || !_loaded || _finished) {
      _controller.stop();
    } else if (widget.repeat == null) {
      _controller.repeat();
    } else {
      _nextRound();
    }
  }

  /// Plays on from the current frame: to the end, or in the last round only
  /// until everything is in place.
  void _nextRound() {
    final rest = widget.picture.rest;
    if (_round < widget.repeat! - 1) {
      _controller.forward();
    } else {
      _controller.animateTo(rest,
          duration: _controller.duration! * (rest - _controller.value).abs());
    }
  }

  void _onStatus(AnimationStatus status) {
    if (status != AnimationStatus.completed || widget.repeat == null) return;
    if (_still! || !_loaded || _finished) return;
    if (_round < widget.repeat! - 1) {
      _round++;
      _controller.value = 0;
      _nextRound();
    } else {
      _finish();
    }
  }

  void _finish() {
    if (_finished) return;
    _finished = true;
    // The state may change while the tree is being built.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) widget.onFinished?.call();
    });
  }

  @override
  Widget build(BuildContext context) {
    final picture = widget.picture;
    final label = widget.semanticLabel;
    return Semantics(
      image: label != null,
      label: label,
      child: ExcludeSemantics(
        child: RepaintBoundary(
          child: Lottie.asset(
            picture.asset,
            // A new picture starts clean instead of showing the last one.
            key: ValueKey(picture.name),
            package: 'soft_icons_flutter',
            controller: _controller,
            onLoaded: _onLoaded,
            delegates: _delegates,
            width: widget.width,
            height: widget.height,
            fit: widget.fit,
            // Holds the space while the file loads.
            frameBuilder: (context, child, composition) => composition != null
                ? child
                : SizedBox(
                    width: widget.width ??
                        (widget.height == null ? null : widget.height! * 4 / 3),
                    height: widget.height,
                    child: widget.height == null
                        ? const AspectRatio(aspectRatio: 4 / 3)
                        : null,
                  ),
          ),
        ),
      ),
    );
  }
}
