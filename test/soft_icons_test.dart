import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

void main() {
  test('All SoftIcons styles expose expected metadata and aligned codepoints',
      () {
    expect(SoftIcons.all.length, greaterThanOrEqualTo(1164));
    final outlineCount = SoftIcons.all.where((e) => !e.isSolid).length;

    final styleLists = [
      SoftIconsSolid.all,
      SoftIconsLight.all,
      SoftIconsThin.all,
      SoftIconsBold.all,
      SoftIconsSharp.all,
      SoftIconsSlab.all,
      SoftIconsSlabPress.all,
      SoftIconsPixel.all,
      SoftIconsSketch.all,
      SoftIconsClean.all,
      SoftIconsTile.all,
    ];
    for (final list in styleLists) {
      expect(list.length, outlineCount);
    }
    expect(SoftIconsDuotone.all.length, outlineCount);

    expect(
      SoftIcons.categories,
      containsAll([
        'movie',
        'khmer_icons',
        'books',
        'podcast',
        'ai',
        'travel',
        'solid',
        'accessibility',
        'hands',
        'shapes',
        'tools',
        'science',
        'clothing',
        'transportation',
        'sports',
        'charts',
        'files',
        'kitchen',
        'holidays',
        'communication',
        'energy',
        'time',
        'arrows_pro',
        'player',
        'animals',
        'fruits',
        'smart_home',
        'finance',
        'wellness',
        'real_estate',
        'creator',
      ]),
    );

    expect(SoftIcons.home.fontFamily, 'SoftIcons');
    expect(SoftIconsSolid.home.fontFamily, 'SoftIconsSolid');
    expect(SoftIconsLight.home.fontFamily, 'SoftIconsLight');
    expect(SoftIconsThin.home.fontFamily, 'SoftIconsThin');
    expect(SoftIconsBold.home.fontFamily, 'SoftIconsBold');
    expect(SoftIconsSharp.home.fontFamily, 'SoftIconsSharp');
    expect(SoftIconsSlab.home.fontFamily, 'SoftIconsSlab');
    expect(SoftIconsSlabPress.home.fontFamily, 'SoftIconsSlabPress');
    expect(SoftIconsPixel.home.fontFamily, 'SoftIconsPixel');
    expect(SoftIconsSketch.home.fontFamily, 'SoftIconsSketch');
    expect(SoftIconsClean.home.fontFamily, 'SoftIconsClean');
    expect(SoftIconsTile.home.fontFamily, 'SoftIconsTile');
    expect(SoftIconsDuotone.home.primary.fontFamily, 'SoftIconsDuotonePrimary');
    expect(SoftIconsDuotone.home.secondary.fontFamily, 'SoftIconsDuotone');

    for (final icon in [
      SoftIconsSolid.home,
      SoftIconsLight.home,
      SoftIconsThin.home,
      SoftIconsBold.home,
      SoftIconsSharp.home,
      SoftIconsSlab.home,
      SoftIconsSlabPress.home,
      SoftIconsPixel.home,
      SoftIconsSketch.home,
      SoftIconsClean.home,
      SoftIconsTile.home,
      SoftIconsDuotone.home.primary,
      SoftIconsDuotone.home.secondary,
    ]) {
      expect(icon.fontPackage, 'soft_icons_flutter');
      expect(icon.codePoint, SoftIcons.home.codePoint);
    }
  });

  test('All icon codepoints are unique and in PUA range', () {
    for (final list in [
      for (final style in [
        SoftIcons.all,
        SoftIconsSolid.all,
        SoftIconsLight.all,
        SoftIconsThin.all,
        SoftIconsBold.all,
        SoftIconsSharp.all,
        SoftIconsSlab.all,
        SoftIconsSlabPress.all,
        SoftIconsPixel.all,
        SoftIconsSketch.all,
        SoftIconsClean.all,
        SoftIconsTile.all,
      ])
        style.map((e) => e.icon.codePoint).toList(),
      SoftIconsDuotone.all.map((e) => e.icon.codePoint).toList(),
    ]) {
      final codes = list.toSet();
      expect(codes.length, list.length);
      for (final code in codes) {
        expect(code, greaterThanOrEqualTo(0xE000));
        expect(code, lessThanOrEqualTo(0xF8FF));
      }
    }
  });

  test('Every style draws the same icon at the same codepoint', () {
    for (final entry in SoftIcons.all.where((e) => !e.isSolid)) {
      final code = entry.icon.codePoint;
      expect(SoftIconsSolid.byName[entry.name]?.codePoint, code);
      expect(SoftIconsPixel.byName[entry.name]?.codePoint, code);
      expect(SoftIconsDuotone.byName[entry.name]?.codePoint, code);
    }
  });

  test('Existing codepoints stay put when icons are added', () {
    // Icons are append-only: these values shipped in 0.2.0.
    expect(SoftIcons.home.codePoint, 0xE900);
    expect(SoftIcons.rssFeed.codePoint, 0xE99F);
    expect(SoftIcons.gridSolid.codePoint, 0xE9AE);
    expect(SoftIcons.fourKBadgeSolid.codePoint, 0xE900 + 862);
    expect(SoftIcons.clapperboardOpen.codePoint, 0xE900 + 863);
    expect(SoftIcons.angkorWat.codePoint, 0xE900 + 901);
    expect(SoftIcons.banteaySrei.codePoint, 0xE900 + 934);
    expect(SoftIcons.cambodiaMap.codePoint, 0xE900 + 1014);
    expect(SoftIcons.rabbit.codePoint, 0xE900 + 1015);
  });

  test('Every solid icon has an outline counterpart to toggle with', () {
    for (final solid in SoftIcons.all.where((e) => e.isSolid)) {
      final outline = solid.name.replaceFirst('_solid', '');
      expect(SoftIcons.byName, contains(outline));
      expect(SoftIconsSolid.byName, contains(outline));
      expect(SoftIconsLight.byName, contains(outline));
      expect(SoftIconsDuotone.byName, contains(outline));
    }
  });

  testWidgets('All weights, styles, and SoftDuotoneIcon render inside widgets',
      (tester) async {
    await tester.pumpWidget(
      const Directionality(
        textDirection: TextDirection.ltr,
        child: Row(
          children: [
            Icon(SoftIcons.home),
            Icon(SoftIconsSolid.home),
            Icon(SoftIconsLight.home),
            Icon(SoftIconsThin.home),
            Icon(SoftIconsBold.home),
            Icon(SoftIconsSharp.home),
            Icon(SoftIconsSlab.home),
            Icon(SoftIconsSlabPress.home),
            Icon(SoftIconsPixel.home),
            Icon(SoftIconsSketch.home),
            Icon(SoftIconsClean.home),
            Icon(SoftIconsTile.home),
            Icon(SoftIcons.homeSolid),
            SoftDuotoneIcon(SoftIconsDuotone.home),
          ],
        ),
      ),
    );
    expect(find.byType(SoftDuotoneIcon), findsOneWidget);
    expect(find.byType(Icon), findsNWidgets(15));
  });

  testWidgets('SoftColorIcon paints every style at the given size',
      (tester) async {
    await tester.pumpWidget(
      const Directionality(
        textDirection: TextDirection.ltr,
        child: Row(
          children: [
            SoftColorIcon(SoftIconsSolid.camera,
                back: SoftIconsDuotone.camera,
                size: 48,
                color: Color(0xFF7D9BFF),
                semanticLabel: 'Camera'),
            SoftColorIcon(SoftIconsTile.camera),
            SoftColorIcon(SoftIconsThin.camera),
          ],
        ),
      ),
    );
    expect(tester.getSize(find.byType(SoftColorIcon).first),
        const Size.square(48));
    expect(
        tester.getSize(find.byType(SoftColorIcon).last), const Size.square(24));
    expect(find.bySemanticsLabel('Camera'), findsOneWidget);
    final (top, bottom) = SoftColorIcon.gradientOf(const Color(0xFF7D9BFF));
    expect(top.computeLuminance(), greaterThan(bottom.computeLuminance()));
  });
}
