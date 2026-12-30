import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

class _App extends StatefulWidget {
  const _App();
  static int made = 0;
  @override
  State<_App> createState() => _AppState();
}

class _AppState extends State<_App> {
  @override
  void initState() {
    super.initState();
    _App.made++;
  }

  @override
  Widget build(BuildContext context) => const Text('home');
}

void main() {
  setUp(() => _App.made = 0);

  Widget app(SoftSplashAnimation animation,
          {Future<void>? until, VoidCallback? done, bool still = false}) =>
      MaterialApp(
        builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(disableAnimations: still),
            child: child!),
        home: SoftSplash(
          animation: animation,
          logo: const Icon(SoftIconsSolid.rocket),
          title: 'ភាពយន្តខ្មែរ',
          subtitle: 'My App',
          until: until,
          onFinished: done,
          child: const _App(),
        ),
      );

  Future<void> play(WidgetTester t, double seconds) async {
    for (var i = 0; i < seconds * 20; i++) {
      await t.pump(const Duration(milliseconds: 50));
    }
  }

  for (final animation in SoftSplashAnimation.values) {
    testWidgets('${animation.name} opens the app once, on any screen',
        (t) async {
      addTearDown(t.view.reset);
      t.view.devicePixelRatio = 1;
      for (final size in const [
        Size(390, 844),
        Size(1400, 700),
        Size(844, 390),
        Size(120, 200)
      ]) {
        _App.made = 0;
        var done = 0;
        t.view.physicalSize = size;
        await t.pumpWidget(app(animation, done: () => done++));
        await play(t, 1);
        expect(find.text('home'), findsNothing);
        expect(find.text('ភាពយន្តខ្មែរ'), findsOneWidget);
        expect(t.getBottomLeft(find.text('My App')).dy,
            lessThan(size.height * 0.95));
        await play(t, 5);
        expect(t.takeException(), isNull);
        expect(find.text('home'), findsOneWidget);
        expect(find.text('ភាពយន្តខ្មែរ'), findsNothing);
        expect((_App.made, done), (1, 1));
        expect(t.binding.hasScheduledFrame, isFalse);
        await t.pumpWidget(const SizedBox());
      }
    });
  }

  testWidgets('waits for the work, then opens', (t) async {
    final work = Completer<void>();
    await t.pumpWidget(app(SoftSplashAnimation.pop, until: work.future));
    await play(t, 10);
    expect(_App.made, 0);
    work.complete();
    await play(t, 1.2);
    expect(_App.made, 1);
    expect(find.text('ភាពយន្តខ្មែរ'), findsNothing);
  });

  testWidgets('still opens when the work fails, and reports it', (t) async {
    final work = Completer<void>();
    await t.pumpWidget(app(SoftSplashAnimation.wave, until: work.future));
    await play(t, 0.5);
    work.completeError(StateError('offline'));
    await play(t, 5);
    expect(t.takeException(), isStateError);
    expect(_App.made, 1);
  });

  testWidgets('taps do not reach the app while it opens', (t) async {
    var taps = 0;
    await t.pumpWidget(MaterialApp(
      home: SoftSplash(
        logo: const FlutterLogo(),
        child: GestureDetector(
            behavior: HitTestBehavior.opaque, onTap: () => taps++),
      ),
    ));
    await play(t, 2.4);
    await t.tapAt(const Offset(400, 260));
    expect(taps, 0);
    await play(t, 1);
    await t.tapAt(const Offset(400, 260));
    expect(taps, 1);
  });

  testWidgets('reduced motion shows a short still picture', (t) async {
    await t.pumpWidget(app(SoftSplashAnimation.cinema, still: true));
    await play(t, 0.5);
    expect(find.text('ភាពយន្តខ្មែរ'), findsOneWidget);
    await play(t, 1);
    expect(find.text('ភាពយន្តខ្មែរ'), findsNothing);
    expect(_App.made, 1);
  });

  test('the first color matches the plain background', () {
    expect(
        SoftSplash.firstColor(SoftSplashAnimation.minimal,
            background: const Color(0xFF101010)),
        const Color(0xFF101010));
    expect(
        SoftSplash.firstColor(SoftSplashAnimation.pop,
            color: const Color(0xFF2F7BFF)),
        const Color(0xFF2F7BFF));
  });
}
