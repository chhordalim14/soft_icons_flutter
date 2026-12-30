import 'dart:math' as math;
import 'dart:ui' show ImageFilter, PointerDeviceKind;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'downloads.dart';
import 'explore_page.dart';
import 'hero_art.dart';
import 'inspector.dart';
import 'lottie_page.dart';
import 'motion_page.dart';
import 'movie_page.dart';
import 'splash_page.dart';
import 'styles_page.dart';
import 'widgets.dart';

void main() => runApp(const SoftIconsDemoApp());

class SoftIconsDemoApp extends StatefulWidget {
  const SoftIconsDemoApp({super.key});

  @override
  State<SoftIconsDemoApp> createState() => _SoftIconsDemoAppState();
}

class _SoftIconsDemoAppState extends State<SoftIconsDemoApp> {
  final _state = AppState();

  @override
  void dispose() {
    _state.dispose();
    super.dispose();
  }

  ThemeData _theme(bool dark) {
    final palette = dark ? Palette.dark : Palette.light;
    final brightness = dark ? Brightness.dark : Brightness.light;
    return ThemeData(
      brightness: brightness,
      fontFamily: 'Geist',
      colorScheme:
          ColorScheme.fromSeed(seedColor: _state.accent, brightness: brightness)
              .copyWith(
                  primary: _state.accent,
                  surface: palette.surface,
                  onSurface: palette.text),
      scaffoldBackgroundColor: palette.page,
      splashFactory: NoSplash.splashFactory,
      highlightColor: Colors.transparent,
      hoverColor: Colors.transparent,
    );
  }

  @override
  Widget build(BuildContext context) {
    return AppScope(
      state: _state,
      child: ListenableBuilder(
        listenable: _state,
        builder: (context, _) => MaterialApp(
          debugShowCheckedModeBanner: false,
          title: 'SoftIcons',
          // Lets a mouse drag the horizontal strips on web and desktop.
          scrollBehavior: const MaterialScrollBehavior()
              .copyWith(dragDevices: PointerDeviceKind.values.toSet()),
          theme: _theme(_state.dark),
          home: SoftSplash(
            animation: SoftSplashAnimation.orbit,
            color: accents[1].$2,
            logo: const Icon(SoftIconsSolid.rocket),
            title: 'SoftIcons',
            subtitle: 'Icons that move',
            titleStyle: const TextStyle(fontFamily: 'Geist'),
            child: const DemoHomePage(),
          ),
        ),
      ),
    );
  }
}

const _tabs = <(String, IconData, IconData)>[
  ('Icons', SoftIcons.grid, SoftIconsSolid.grid),
  ('Movie', SoftIcons.clapperboardOpen, SoftIconsSolid.clapperboardOpen),
  ('Motion', SoftIcons.magicWand, SoftIconsSolid.magicWand),
  ('Lottie', SoftIcons.playCircle, SoftIconsSolid.playCircle),
  ('Splash', SoftIcons.sparkles, SoftIconsSolid.sparkles),
  ('Styles', SoftIcons.palette, SoftIconsSolid.palette),
  ('Saved', SoftIcons.heart, SoftIconsSolid.heart),
];

/// The page that shows animated pictures instead of icons.
const lottieTab = 3;

/// The page that shows splash screens.
const splashTab = 4;

class DemoHomePage extends StatelessWidget {
  const DemoHomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final wide = isWide(context);
    final pages = IndexedStack(
      index: state.tab,
      children: [
        for (final (i, page) in const [
          ExplorePage(),
          MoviePage(),
          MotionPage(),
          LottiePage(),
          SplashPage(),
          StylesPage(),
          SavedPage(),
        ].indexed)
          TickerMode(enabled: state.tab == i, child: page),
      ],
    );
    // The pages fade out behind the floating menu.
    final faded = Stack(
      children: [
        Positioned.fill(child: pages),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 120,
          child: IgnorePointer(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [palette.page.withAlpha(0), palette.page],
                ),
              ),
            ),
          ),
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 16 + MediaQuery.paddingOf(context).bottom,
          child: const Center(child: _Dock()),
        ),
      ],
    );
    void search() => state.searchFocus.requestFocus();
    return CallbackShortcuts(
      bindings: {
        const SingleActivator(LogicalKeyboardKey.keyK, meta: true): search,
        const SingleActivator(LogicalKeyboardKey.keyK, control: true): search,
      },
      child: Focus(
        autofocus: true,
        child: Scaffold(
          body: Stack(
            children: [
              const Positioned.fill(child: Backdrop()),
              SafeArea(
                bottom: false,
                child: !wide
                    ? Column(children: [
                        const _TopBar(),
                        Expanded(child: faded),
                      ])
                    : Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Sidebar(),
                          Expanded(
                            child: Column(
                              children: [
                                const _TopBar(),
                                Expanded(
                                  child: Row(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Expanded(child: faded),
                                      Container(
                                        width: 316,
                                        margin: const EdgeInsets.fromLTRB(
                                            0, 4, 16, 16),
                                        clipBehavior: Clip.antiAlias,
                                        decoration: BoxDecoration(
                                          color: palette.surface.withAlpha(215),
                                          border:
                                              Border.all(color: palette.line),
                                          borderRadius:
                                              BorderRadius.circular(26),
                                        ),
                                        child: switch (state.tab) {
                                          lottieTab => const LottieInspector(),
                                          splashTab => const SplashInspector(),
                                          _ => const Inspector(),
                                        },
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final wide = isWide(context);
    final box = BoxDecoration(
      color: palette.surface.withAlpha(190),
      border: Border.all(color: palette.line),
      borderRadius: BorderRadius.circular(20),
    );
    return SizedBox(
      height: wide ? 76 : 62,
      child: Padding(
        padding: EdgeInsets.only(left: wide ? 24 : 16, right: 16),
        child: Row(
          children: [
            if (wide)
              Expanded(
                child: Center(
                  child: ConstrainedBox(
                    constraints:
                        const BoxConstraints(maxWidth: 480, maxHeight: 44),
                    child: const SearchField(),
                  ),
                ),
              )
            else
              const Expanded(
                  child: Align(
                      alignment: Alignment.centerLeft,
                      child: FittedBox(fit: BoxFit.scaleDown, child: Logo()))),
            const SizedBox(width: 10),
            Container(
              height: 40,
              decoration: box,
              child: IconButton(
                tooltip: state.dark ? 'Light mode' : 'Dark mode',
                padding: EdgeInsets.zero,
                onPressed: () => state.dark = !state.dark,
                icon: Icon(state.dark ? SoftIcons.sun : SoftIcons.moon,
                    size: 20, color: palette.text),
              ),
            ),
            const SizedBox(width: 8),
            Container(
              height: 40,
              padding: const EdgeInsets.symmetric(horizontal: 9),
              decoration: box,
              child: Row(
                children: [
                  for (final (i, (name, from, to)) in accents.indexed)
                    Pressable(
                      label: '$name theme',
                      selected: state.accentIndex == i,
                      onTap: () => state.accentIndex = i,
                      builder: (context, hot) {
                        final on = state.accentIndex == i;
                        return SizedBox(
                          width: 24,
                          child: Center(
                            child: AnimatedContainer(
                              duration: motion(context, 160),
                              width: on || hot ? 18 : 14,
                              height: on || hot ? 18 : 14,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                gradient: LinearGradient(colors: [
                                  Color.lerp(from, Colors.white, 0.18)!,
                                  to,
                                ]),
                                border: Border.all(
                                    width: 2,
                                    color: on
                                        ? palette.text
                                        : palette.text.withAlpha(0)),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Floating glass menu.
class _Dock extends StatelessWidget {
  const _Dock();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final width = MediaQuery.sizeOf(context).width;
    final roomy = width >= 800;
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(30),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withAlpha(state.dark ? 120 : 34),
            blurRadius: 30,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(30),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
          child: Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: palette.surface.withAlpha(225),
              border: Border.all(color: palette.line),
              borderRadius: BorderRadius.circular(30),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (final (i, (label, outline, solid)) in _tabs.indexed)
                  Pressable(
                    label: label,
                    selected: state.tab == i,
                    onTap: () => state.tab = i,
                    builder: (context, hot) {
                      final on = state.tab == i;
                      final color = on ? Colors.white : palette.text;
                      final icon = Icon(on ? solid : outline,
                          size: roomy ? 20 : 22, color: color);
                      final text = Text(label,
                          style:
                              type(roomy ? 14 : 11, weight: 540, color: color));
                      return Container(
                        width: roomy
                            ? null
                            : math.min(68, (width - 30) / _tabs.length),
                        height: roomy ? 44 : 50,
                        padding:
                            EdgeInsets.symmetric(horizontal: roomy ? 18 : 0),
                        decoration: BoxDecoration(
                          gradient: on ? state.gradient : null,
                          color:
                              on ? null : palette.text.withAlpha(hot ? 20 : 0),
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: roomy
                            ? Row(children: [
                                icon,
                                const SizedBox(width: 8),
                                text,
                              ])
                            : Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  icon,
                                  const SizedBox(height: 2),
                                  text,
                                ],
                              ),
                      );
                    },
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class SavedPage extends StatelessWidget {
  const SavedPage({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final saved = state.saved;
    return CustomScrollView(
      slivers: [
        Gutter(
          sliver: SliverToBoxAdapter(
            child: PageTitle(
              'Saved',
              '${saved.length} in this session',
              action: saved.isEmpty
                  ? null
                  : DownloadAll(icons: saved, name: 'saved'),
            ),
          ),
        ),
        if (saved.isEmpty)
          SliverFillRemaining(
            hasScrollBody: false,
            child: EmptyNote(
              icon: 'heart',
              title: 'Nothing saved yet',
              body: 'Pick any icon and tap the heart to keep it here.',
              action: 'Browse icons',
              onAction: () => state.tab = 0,
            ),
          )
        else
          Gutter(sliver: IconGrid(icons: saved)),
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
  }
}
