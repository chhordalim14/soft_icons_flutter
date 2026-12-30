import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

const _icon = Icon(SoftIconsSolid.heart, size: 40);

Widget _host(Widget child, {bool still = false}) => MediaQuery(
      data: MediaQueryData(disableAnimations: still),
      child: Directionality(
        textDirection: TextDirection.ltr,
        child: Center(child: child),
      ),
    );

Matrix4 _matrix(WidgetTester tester) => tester
    .widget<Transform>(find.descendant(
        of: find.byType(SoftAnimatedIcon), matching: find.byType(Transform)))
    .transform;

double _scale(WidgetTester tester) => _matrix(tester).entry(0, 0);

double _rise(WidgetTester tester) => tester
    .widget<FractionalTranslation>(find.descendant(
        of: find.byType(SoftAnimatedIcon),
        matching: find.byType(FractionalTranslation)))
    .translation
    .dy;

double _opacity(WidgetTester tester) => tester
    .widget<Opacity>(find.descendant(
        of: find.byType(SoftAnimatedIcon), matching: find.byType(Opacity)))
    .opacity;

void main() {
  testWidgets('beat peaks at 1.25 and rests, like Font Awesome',
      (tester) async {
    await tester.pumpWidget(_host(const SoftAnimatedIcon(
        animation: SoftIconAnimation.beat, child: _icon)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 450));
    expect(_scale(tester), closeTo(1.25, 0.001));
    await tester.pump(const Duration(milliseconds: 500));
    expect(_scale(tester), closeTo(1, 0.001));
    await tester.pump(const Duration(milliseconds: 500));
    expect(_scale(tester), closeTo(1.25, 0.001));
  });

  testWidgets('bounce, fade, spin and reverse hit their key moments',
      (tester) async {
    Future<void> show(SoftIconAnimation animation, int ms,
        {bool reverse = false}) async {
      await tester.pumpWidget(_host(SoftAnimatedIcon(
          animation: animation, reverse: reverse, child: _icon)));
      await tester.pump();
      await tester.pump(Duration(milliseconds: ms));
    }

    await show(SoftIconAnimation.bounce, 300);
    expect(_rise(tester), closeTo(-0.5, 0.001));
    await show(SoftIconAnimation.fade, 500);
    expect(_opacity(tester), closeTo(0.4, 0.001));
    await show(SoftIconAnimation.spin, 500);
    expect(_matrix(tester).entry(1, 0), closeTo(1, 0.001));
    await tester.pumpWidget(const SizedBox());
    await show(SoftIconAnimation.spin, 500, reverse: true);
    expect(_matrix(tester).entry(1, 0), closeTo(-1, 0.001));
  });

  testWidgets('every animation runs a full round without errors',
      (tester) async {
    for (final animation in SoftIconAnimation.values) {
      await tester.pumpWidget(_host(SoftAnimatedIcon(
        key: ValueKey(animation),
        animation: animation,
        repeat: 1,
        strength: 3,
        child: const SoftDuotoneIcon(SoftIconsDuotone.heart),
      )));
      final frames =
          await tester.pumpAndSettle(const Duration(milliseconds: 20));
      expect(frames, greaterThan(10));
      expect(_matrix(tester), Matrix4.identity());
      expect(_opacity(tester), 1);
    }
  });

  testWidgets('delay, pause and repeat are respected', (tester) async {
    await tester.pumpWidget(_host(const SoftAnimatedIcon(
      animation: SoftIconAnimation.beat,
      delay: Duration(seconds: 1),
      pause: Duration(seconds: 2),
      repeat: 2,
      child: _icon,
    )));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 900));
    expect(_scale(tester), 1);
    await tester.pump(const Duration(milliseconds: 550)); // 1.45s
    expect(_scale(tester), closeTo(1.25, 0.001));
    await tester.pump(const Duration(milliseconds: 1500)); // 2.95s
    expect(_scale(tester), 1);
    await tester.pump(const Duration(milliseconds: 1500)); // 4.45s
    expect(_scale(tester), closeTo(1.25, 0.001));
    await tester.pumpAndSettle();
    expect(_scale(tester), 1);
  });

  testWidgets('playing: false finishes the round, then stops', (tester) async {
    Widget build(bool playing) => _host(SoftAnimatedIcon(
        animation: SoftIconAnimation.beat, playing: playing, child: _icon));
    await tester.pumpWidget(build(true));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    await tester.pumpWidget(build(false));
    await tester.pump(const Duration(milliseconds: 150));
    expect(_scale(tester), closeTo(1.25, 0.001));
    await tester.pumpAndSettle();
    expect(_scale(tester), 1);
    await tester.pumpWidget(build(true));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 450));
    expect(_scale(tester), closeTo(1.25, 0.001));
  });

  testWidgets('tap plays once and still reaches the button', (tester) async {
    var taps = 0;
    await tester.pumpWidget(_host(SoftAnimatedIcon(
      animation: SoftIconAnimation.beat,
      trigger: SoftIconTrigger.tap,
      child: GestureDetector(onTap: () => taps++, child: _icon),
    )));
    await tester.pump(const Duration(seconds: 1));
    expect(_scale(tester), 1);
    await tester.tap(find.byType(GestureDetector));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 450));
    expect(_scale(tester), closeTo(1.25, 0.001));
    expect(taps, 1);
    await tester.pumpAndSettle();
    expect(_scale(tester), 1);
  });

  testWidgets('hover plays while the mouse is over it', (tester) async {
    await tester.pumpWidget(_host(const SoftAnimatedIcon(
        animation: SoftIconAnimation.beat,
        trigger: SoftIconTrigger.hover,
        child: _icon)));
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    addTearDown(mouse.removePointer);
    await tester.pump(const Duration(milliseconds: 450));
    expect(_scale(tester), 1);
    await mouse.moveTo(tester.getCenter(find.byType(Icon)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1450));
    expect(_scale(tester), closeTo(1.25, 0.001));
    await mouse.moveTo(Offset.zero);
    await tester.pumpAndSettle();
    expect(_scale(tester), 1);
  });

  testWidgets('reduced motion keeps the icon still', (tester) async {
    const child =
        SoftAnimatedIcon(animation: SoftIconAnimation.beatFade, child: _icon);
    await tester.pumpWidget(_host(child));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(_scale(tester), closeTo(1.125, 0.001));
    await tester.pumpWidget(_host(child, still: true));
    await tester.pumpAndSettle();
    expect(_scale(tester), 1);
    expect(_opacity(tester), 1);
  });
}
