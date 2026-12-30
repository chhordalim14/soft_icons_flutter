import 'dart:async';

import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'widgets.dart';

const _names = <SoftSplashAnimation, (String, String)>{
  SoftSplashAnimation.cinema: ('Cinema', 'Countdown, then a curtain'),
  SoftSplashAnimation.angkor: ('Angkor', 'Sunrise over the temple'),
  SoftSplashAnimation.orbit: ('Orbit', 'Icons become your logo'),
  SoftSplashAnimation.lotus: ('Lotus', 'A flower opens'),
  SoftSplashAnimation.launch: ('Launch', 'Takes off into the stars'),
  SoftSplashAnimation.wave: ('Wave', 'Fills up, then drains'),
  SoftSplashAnimation.pop: ('Pop', 'Rings and confetti'),
  SoftSplashAnimation.minimal: ('Minimal', 'One clean ring'),
};

/// Splash screens, playing in small phones.
class SplashPage extends StatelessWidget {
  const SplashPage({super.key});

  @override
  Widget build(BuildContext context) {
    final narrow = MediaQuery.sizeOf(context).width < 600;
    final list = _names.keys.toList();
    return CustomScrollView(
      slivers: [
        Gutter(
          sliver: SliverToBoxAdapter(
            child: PageTitle('Splash screens',
                '${list.length} ways to open your app with your logo.'),
          ),
        ),
        Gutter(
          sliver: SliverGrid.builder(
            gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: narrow ? 230 : 260,
              childAspectRatio: 0.5,
              crossAxisSpacing: narrow ? 12 : 18,
              mainAxisSpacing: 14,
            ),
            itemCount: list.length,
            itemBuilder: (context, i) => _Tile(list[i]),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile(this.splash);

  final SoftSplashAnimation splash;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final (name, note) = _names[splash]!;
    final selected = isWide(context) && state.splash == splash;
    return Pressable(
      label: 'Open $name splash',
      selected: selected,
      onTap: () {
        state.splash = splash;
        if (!isWide(context)) {
          showSheet(context, const SplashInspector(sheet: true));
        }
      },
      builder: (context, hot) => Column(
        children: [
          Expanded(
            child: _Phone(splash,
                edge: selected
                    ? state.accent
                    : hot
                        ? state.accent.withAlpha(150)
                        : palette.line),
          ),
          const SizedBox(height: 10),
          Text(name, style: type(15, weight: 560, color: palette.text)),
          Text(note,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: type(13, color: palette.muted)),
        ],
      ),
    );
  }
}

/// The splash with the logo and color picked in the demo.
SoftSplash _splash(AppState state, SoftSplashAnimation animation,
        {Key? key, required Widget child, VoidCallback? onFinished}) =>
    SoftSplash(
      key: key,
      animation: animation,
      logo: Icon(SoftIconsSolid.byName[state.selected]),
      title: 'My App',
      subtitle: 'Hello there',
      color: state.splashColor,
      titleStyle: const TextStyle(fontFamily: 'Geist'),
      onFinished: onFinished,
      child: child,
    );

/// A small phone that plays a splash again and again.
class _Phone extends StatefulWidget {
  const _Phone(this.splash, {super.key, required this.edge});

  final SoftSplashAnimation splash;
  final Color edge;

  @override
  State<_Phone> createState() => _PhoneState();
}

class _PhoneState extends State<_Phone> {
  int _round = 0;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _again() {
    _timer = Timer(const Duration(milliseconds: 1300), () {
      if (mounted) setState(() => _round++);
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return Center(
      child: AspectRatio(
        aspectRatio: 9 / 18.5,
        child: Container(
          padding: const EdgeInsets.all(5),
          decoration: BoxDecoration(
            color: const Color(0xFF0A0918),
            borderRadius: BorderRadius.circular(28),
            border: Border.all(width: 2, color: widget.edge),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(22),
            child: RepaintBoundary(
              child: _splash(
                state,
                widget.splash,
                key: ValueKey(_round),
                onFinished: _again,
                child: const _SmallApp(),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A made-up app for the splash to open into.
class _SmallApp extends StatelessWidget {
  const _SmallApp();

  @override
  Widget build(BuildContext context) {
    final color = AppScope.of(context).splashColor;
    Widget bar(double width, double height, [int alpha = 60]) => Container(
          width: width,
          height: height,
          decoration: BoxDecoration(
            color: const Color(0xFF2B2559).withAlpha(alpha),
            borderRadius: BorderRadius.circular(height),
          ),
        );
    return ColoredBox(
      color: const Color(0xFFF6F5FD),
      child: FittedBox(
        fit: BoxFit.cover,
        alignment: Alignment.topCenter,
        child: SizedBox(
          width: 180,
          height: 370,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 26, 14, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(children: [
                  bar(64, 10, 200),
                  const Spacer(),
                  Icon(SoftIconsSolid.bell, size: 16, color: color),
                ]),
                const SizedBox(height: 14),
                Container(
                  height: 84,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [
                      Color.lerp(color, Colors.white, 0.25)!,
                      color
                    ]),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  alignment: Alignment.center,
                  child: const Icon(SoftIconsSolid.sparkles,
                      size: 32, color: Colors.white),
                ),
                const SizedBox(height: 14),
                for (final icon in const [
                  SoftIconsSolid.star,
                  SoftIconsSolid.heart,
                  SoftIconsSolid.camera,
                ])
                  Container(
                    height: 48,
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(children: [
                      Icon(icon, size: 20, color: color),
                      const SizedBox(width: 10),
                      Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          bar(72, 6, 150),
                          const SizedBox(height: 6),
                          bar(48, 5),
                        ],
                      ),
                    ]),
                  ),
                const Spacer(),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    for (final (i, icon) in const [
                      SoftIconsSolid.home,
                      SoftIconsSolid.search,
                      SoftIconsSolid.profile,
                    ].indexed)
                      Icon(icon,
                          size: 20,
                          color: i == 0 ? color : const Color(0xFFB9B4E6)),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Everything about the chosen splash screen.
class SplashInspector extends StatelessWidget {
  const SplashInspector({super.key, this.sheet = false});

  final bool sheet;

  static const _colors = <(String, Color)>[
    ('Violet', Color(0xFF6C5CE7)),
    ('Blue', Color(0xFF2F7BFF)),
    ('Green', Color(0xFF14A673)),
    ('Orange', Color(0xFFF07A1C)),
    ('Pink', Color(0xFFE64A8B)),
    ('Black', Color(0xFF26242E)),
  ];

  static String _hex(Color c) =>
      '0x${c.toARGB32().toRadixString(16).toUpperCase()}';

  void _fullScreen(BuildContext context, AppState state) {
    Navigator.of(context, rootNavigator: true).push(PageRouteBuilder<void>(
      // Clear, so the splash opens onto the demo itself.
      opaque: false,
      transitionDuration: Duration.zero,
      reverseTransitionDuration: Duration.zero,
      pageBuilder: (context, _, __) => _splash(
        state,
        state.splash,
        onFinished: () => Navigator.of(context).pop(),
        child: const SizedBox.expand(),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final splash = state.splash;
    final (name, note) = _names[splash]!;
    final icon = readable(state.selected);
    final camel = state.selected
        .replaceAllMapped(RegExp('_+(.)'), (m) => m[1]!.toUpperCase());
    final first = SoftSplash.firstColor(splash, color: state.splashColor);
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(14, sheet ? 0 : 14, 14, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: 340,
            child: _Phone(splash, key: ValueKey(splash), edge: palette.line),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name,
                        style: type(24,
                            weight: 640, color: palette.text, tracking: -0.6)),
                    Text(note, style: type(14, color: palette.muted)),
                  ],
                ),
              ),
              if (sheet)
                IconButton(
                  tooltip: 'Close',
                  onPressed: () => Navigator.pop(context),
                  icon: Icon(SoftIcons.close, size: 23, color: palette.muted),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Align(
            alignment: Alignment.centerLeft,
            child: ActionButton(
              label: 'Play full screen',
              icon: SoftIconsSolid.play,
              height: 40,
              onTap: () => _fullScreen(context, state),
            ),
          ),
          const SizedBox(height: 12),
          CodeBox([
            'SoftSplash(',
            '  animation: SoftSplashAnimation.${splash.name},',
            '  logo: Icon(SoftIconsSolid.$camel),',
            "  title: 'My App',",
            if (state.splashColor != _colors.first.$2)
              '  color: Color(${_hex(state.splashColor)}),',
            '  child: HomePage(),',
            ')',
          ].join('\n')),
          _heading('Color', palette),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              for (final (label, value) in _colors)
                Pressable(
                  label: '$label splash',
                  selected: state.splashColor == value,
                  onTap: () => state.splashColor = value,
                  builder: (context, hot) => Container(
                    width: 36,
                    height: 36,
                    padding: const EdgeInsets.all(3),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                          width: 2,
                          color: state.splashColor == value
                              ? palette.text
                              : hot
                                  ? palette.muted
                                  : palette.line),
                    ),
                    child: DecoratedBox(
                        decoration: BoxDecoration(
                            shape: BoxShape.circle, color: value)),
                  ),
                ),
            ],
          ),
          _heading('Logo', palette),
          Text('$icon. Pick another icon on the Icons page to try it here.',
              style: type(14, color: palette.muted, height: 1.45)),
          _heading('First color', palette),
          Row(
            children: [
              Container(
                width: 26,
                height: 26,
                decoration: BoxDecoration(
                  color: first,
                  shape: BoxShape.circle,
                  border: Border.all(color: palette.muted.withAlpha(120)),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                    '#${_hex(first).substring(4)}, for the launch screen before Flutter starts.',
                    style: type(14, color: palette.muted, height: 1.45)),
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
