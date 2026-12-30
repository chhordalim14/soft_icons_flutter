import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

void main() {
  test('SoftIcons Regular, Light, and Thin expose expected metadata', () {
    expect(SoftIcons.all.length, greaterThanOrEqualTo(160));
    expect(SoftIconsLight.all.length, SoftIconsThin.all.length);
    expect(SoftIconsLight.all.length, SoftIcons.all.where((e) => !e.isSolid).length);
    expect(SoftIcons.categories, containsAll(['movie', 'books', 'podcast']));

    expect(SoftIcons.home.fontFamily, 'SoftIcons');
    expect(SoftIconsLight.home.fontFamily, 'SoftIconsLight');
    expect(SoftIconsThin.home.fontFamily, 'SoftIconsThin');

    expect(SoftIconsLight.home.fontPackage, 'soft_icons_flutter');
    expect(SoftIconsThin.home.fontPackage, 'soft_icons_flutter');

    // Aligned codepoints across styles
    expect(SoftIconsLight.home.codePoint, SoftIcons.home.codePoint);
    expect(SoftIconsThin.home.codePoint, SoftIcons.home.codePoint);
    expect(SoftIconsLight.cart.codePoint, SoftIcons.cart.codePoint);
    expect(SoftIconsThin.orders.codePoint, SoftIcons.orders.codePoint);
    expect(SoftIconsThin.profile.codePoint, SoftIcons.profile.codePoint);
  });

  test('All icon codepoints are unique and in PUA range', () {
    for (final list in [SoftIcons.all, SoftIconsLight.all, SoftIconsThin.all]) {
      final codes = list.map((e) => e.icon.codePoint).toSet();
      expect(codes.length, list.length);
      for (final code in codes) {
        expect(code, greaterThanOrEqualTo(0xE000));
        expect(code, lessThanOrEqualTo(0xF8FF));
      }
    }
  });

  testWidgets('All weights render inside Icon widget', (tester) async {
    await tester.pumpWidget(
      const Directionality(
        textDirection: TextDirection.ltr,
        child: Row(
          children: [
            Icon(SoftIcons.home),
            Icon(SoftIconsLight.home),
            Icon(SoftIconsThin.home),
            Icon(SoftIcons.homeSolid),
          ],
        ),
      ),
    );
    expect(find.byType(Icon), findsNWidgets(4));
  });
}
