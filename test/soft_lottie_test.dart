import 'dart:io';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lottie/lottie.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

void main() {
  double progress(WidgetTester t) =>
      t.widget<Lottie>(find.byType(Lottie)).controller!.value;

  Future<void> show(WidgetTester t, Widget child, {bool still = false}) async {
    await t.runAsync(() async {
      await t.pumpWidget(MediaQuery(
        data: MediaQueryData(disableAnimations: still),
        child: Directionality(
            textDirection: TextDirection.ltr, child: Center(child: child)),
      ));
      // Reading the file takes real time.
      for (var i = 0; i < 50 && find.byType(Lottie).evaluate().isEmpty; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 10));
        await t.pump();
      }
      await Future<void>.delayed(const Duration(milliseconds: 30));
    });
    await t.pump();
    await t.pump();
  }

  test('every picture has a file that loads without warnings', () async {
    expect(SoftLotties.all, hasLength(25));
    expect(SoftLotties.all.map((p) => p.name).toSet(), hasLength(25));
    final files = Directory('assets/lottie').listSync().length;
    expect(files, 25);
    for (final p in SoftLotties.all) {
      final c =
          await LottieComposition.fromBytes(File(p.asset).readAsBytesSync());
      expect(c.warnings, isEmpty, reason: p.name);
      expect(c.duration.inMilliseconds, closeTo(p.duration.inMilliseconds, 20),
          reason: p.name);
      expect(c.bounds.width / c.bounds.height, closeTo(4 / 3, 0.001));
      expect(p.rest, inInclusiveRange(0.1, 0.95));
    }
  });

  testWidgets('loops, pauses and goes on', (t) async {
    await show(t, const SoftLottie(SoftLotties.rocketLaunch, width: 200));
    expect(t.getSize(find.byType(SoftLottie)), const Size(200, 150));
    await t.pump(const Duration(milliseconds: 750));
    final a = progress(t);
    expect(a, closeTo(0.25, 0.05));
    await t.pump(const Duration(seconds: 3));
    expect(progress(t), closeTo(a, 0.02));
    await show(t,
        const SoftLottie(SoftLotties.rocketLaunch, width: 200, playing: false));
    final b = progress(t);
    await t.pump(const Duration(seconds: 1));
    expect(progress(t), b);
  });

  testWidgets('plays a number of rounds and rests on the finished picture',
      (t) async {
    var done = 0;
    await show(t,
        SoftLottie(SoftLotties.success, repeat: 2, onFinished: () => done++));
    await t.pump(const Duration(milliseconds: 3190));
    expect(done, 0);
    await t.pump(const Duration(milliseconds: 60));
    await t.pump(const Duration(milliseconds: 500));
    expect(progress(t), lessThan(0.4));
    await t.pump(const Duration(seconds: 3));
    await t.pump();
    expect(progress(t), SoftLotties.success.rest);
    expect(done, 1);
    await t.pump(const Duration(seconds: 5));
    expect(done, 1);
    expect(t.binding.hasScheduledFrame, isFalse);
  });

  testWidgets('reduced motion shows the finished picture', (t) async {
    var done = 0;
    await show(
        t, SoftLottie(SoftLotties.success, repeat: 1, onFinished: () => done++),
        still: true);
    await t.pump();
    expect(progress(t), SoftLotties.success.rest);
    expect(done, 1);
    expect(t.binding.hasScheduledFrame, isFalse);
  });

  testWidgets('a color replaces the violet', (t) async {
    await show(
        t,
        const SoftLottie(SoftLotties.secureLock,
            color: Color(0xFF2F7BFF), semanticLabel: 'Locked'));
    final values =
        t.widget<Lottie>(find.byType(Lottie)).delegates!.values!.length;
    expect(values, 8);
    expect(find.bySemanticsLabel('Locked'), findsOneWidget);
    expect(t.takeException(), isNull);
  });
}
