import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

Future<void> _loadFontFile(String family, String path) async {
  final file = File(path);
  if (!file.existsSync()) return;
  final bytes = await file.readAsBytes();
  final loader = FontLoader(family);
  loader.addFont(Future.value(ByteData.sublistView(bytes)));
  await loader.load();
}

void main() {
  testWidgets('Render Movie, Books, and Podcast icons via Flutter engine', (tester) async {
    TestWidgetsFlutterBinding.ensureInitialized();
    await tester.runAsync(() async {
      await _loadFontFile('packages/soft_icons_flutter/SoftIcons', 'fonts/soft_icons.ttf');
      await _loadFontFile('packages/soft_icons_flutter/SoftIconsLight', 'fonts/soft_icons_light.ttf');
      await _loadFontFile('packages/soft_icons_flutter/SoftIconsThin', 'fonts/soft_icons_thin.ttf');
      await _loadFontFile('SegoeUI', r'C:\Windows\Fonts\segoeui.ttf');
    });

    final key = GlobalKey();
    final sections = <(String, List<SoftIconInfo>)>[
      (
        'Redesigned for Instant Recognition (Regular / Light / Thin)',
        [
          'cinema', 'cinema_screen', 'film', 'popcorn', 'subtitles',
          'audiobook', 'book_audio', 'bookshelf', 'glasses', 'book_solid',
          'radio', 'broadcast', 'cassette', 'coins',
        ].map((n) => SoftIcons.all.firstWhere((e) => e.name == n)).toList(),
      ),
    ];

    tester.view.physicalSize = const Size(1180, 1180);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: ThemeData(fontFamily: 'SegoeUI'),
        home: Scaffold(
          backgroundColor: const Color(0xFFE7E7E9),
          body: SingleChildScrollView(
            child: RepaintBoundary(
              key: key,
              child: Container(
                width: 1180,
                padding: const EdgeInsets.all(28),
                color: const Color(0xFFE7E7E9),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'New SoftIcons — Movie, Books & Podcast (${SoftIcons.all.length} total icons)',
                      style: const TextStyle(
                        fontFamily: 'SegoeUI',
                        fontSize: 22,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF1A1A1A),
                      ),
                    ),
                    const SizedBox(height: 18),
                    for (final sec in sections) ...[
                      Text(
                        sec.$1,
                        style: const TextStyle(
                          fontFamily: 'SegoeUI',
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF48484A),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        children: sec.$2.map((info) {
                          final light = SoftIconsLight.byName[info.name];
                          final thin = SoftIconsThin.byName[info.name];
                          return Container(
                            width: 176,
                            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 10),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(18),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(info.icon, size: 30, color: const Color(0xFF1A1A1A)),
                                    if (light != null) ...[
                                      const SizedBox(width: 16),
                                      Icon(light, size: 30, color: const Color(0xFF1A1A1A)),
                                    ],
                                    if (thin != null) ...[
                                      const SizedBox(width: 16),
                                      Icon(thin, size: 30, color: const Color(0xFF1A1A1A)),
                                    ],
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  info.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontFamily: 'SegoeUI',
                                    fontSize: 11.5,
                                    color: Color(0xFF6C6C70),
                                  ),
                                ),
                              ],
                            ),
                          );
                        }).toList(),
                      ),
                      const SizedBox(height: 20),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.pumpAndSettle();

    await tester.runAsync(() async {
      final boundary = key.currentContext!.findRenderObject() as RenderRepaintBoundary;
      final img = await boundary.toImage(pixelRatio: 1.5);
      final byteData = await img.toByteData(format: ui.ImageByteFormat.png);
      final outPath = Platform.environment['PREVIEW_OUT'] ?? 'preview_new.png';
      await File(outPath).writeAsBytes(byteData!.buffer.asUint8List());
    });
  });
}
