import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';

/// Reads icon outlines from a font, scaled to a 24 by 24 square.
class GlyphFont {
  GlyphFont(this._data) {
    for (var i = 0; i < _data.getUint16(4); i++) {
      final at = 12 + i * 16;
      final tag = String.fromCharCodes(
          [for (var k = 0; k < 4; k++) _data.getUint8(at + k)]);
      _tables[tag] = _data.getUint32(at + 8);
    }
  }

  static final _cache = <String, Future<GlyphFont>>{};

  static Future<GlyphFont> load(String family) => _cache[family] ??= rootBundle
      .load('packages/soft_icons_flutter/fonts/${_file(family)}.ttf')
      .then(GlyphFont.new);

  /// SoftIconsSlabPress is stored as soft_icons_slab_press.
  static String _file(String family) => family.replaceAllMapped(RegExp('[A-Z]'),
      (m) => '${m.start == 0 ? '' : '_'}${m[0]!.toLowerCase()}');

  final ByteData _data;
  final _tables = <String, int>{};

  late final double _scale = 24 / _data.getUint16(_tables['head']! + 18);
  late final int _ascent = _data.getInt16(_tables['hhea']! + 4);

  int _glyphIndex(int code) {
    final cmap = _tables['cmap']!;
    for (var i = 0; i < _data.getUint16(cmap + 2); i++) {
      final at = cmap + _data.getUint32(cmap + 8 + i * 8);
      if (_data.getUint16(at) != 4) continue;
      final size = _data.getUint16(at + 6);
      for (var s = 0; s < size; s += 2) {
        if (code > _data.getUint16(at + 14 + s)) continue;
        final start = _data.getUint16(at + 16 + size + s);
        if (code < start) break;
        final delta = _data.getUint16(at + 16 + size * 2 + s);
        final slot = at + 16 + size * 3 + s;
        final range = _data.getUint16(slot);
        if (range == 0) return (code + delta) & 0xFFFF;
        final glyph = _data.getUint16(slot + range + (code - start) * 2);
        return glyph == 0 ? 0 : (glyph + delta) & 0xFFFF;
      }
    }
    return 0;
  }

  /// Closed shapes of straight lines, which is how these fonts are drawn.
  List<List<Offset>> outline(int code) {
    final glyph = _glyphIndex(code);
    final long = _data.getInt16(_tables['head']! + 50) == 1;
    int offset(int i) => long
        ? _data.getUint32(_tables['loca']! + i * 4)
        : _data.getUint16(_tables['loca']! + i * 2) * 2;
    if (glyph == 0 || offset(glyph) == offset(glyph + 1)) {
      throw StateError('No outline for U+${code.toRadixString(16)}');
    }
    var at = _tables['glyf']! + offset(glyph);
    final count = _data.getInt16(at);
    at += 10;
    final ends = [for (var i = 0; i < count; i++) _data.getUint16(at + i * 2)];
    at += count * 2;
    at += 2 + _data.getUint16(at);

    final total = ends.last + 1;
    final flags = <int>[];
    while (flags.length < total) {
      final flag = _data.getUint8(at++);
      flags.add(flag);
      if (flag & 8 != 0) {
        for (var n = _data.getUint8(at++); n > 0; n--) {
          flags.add(flag);
        }
      }
    }
    List<int> axis(int short, int same) {
      var value = 0;
      return [
        for (final flag in flags)
          value += () {
            if (flag & short != 0) {
              final step = _data.getUint8(at++);
              return flag & same != 0 ? step : -step;
            }
            if (flag & same != 0) return 0;
            at += 2;
            return _data.getInt16(at - 2);
          }(),
      ];
    }

    final xs = axis(2, 16);
    final ys = axis(4, 32);
    var from = 0;
    return [
      for (final end in ends)
        [
          for (; from <= end; from++)
            Offset(xs[from] * _scale, (_ascent - ys[from]) * _scale),
        ],
    ];
  }
}

/// One color of an icon.
typedef IconLayer = ({
  List<List<Offset>> shapes,
  Color? color,
  (Color, Color)? gradient
});

/// The layers of an icon, back to front. Lines have no color of their own.
Future<List<IconLayer>> iconLayers(
    String name, IconStyle style, Color tint) async {
  Future<IconLayer> layer(IconData icon,
          {Color? color, (Color, Color)? gradient}) async =>
      (
        shapes:
            (await GlyphFont.load(icon.fontFamily!)).outline(icon.codePoint),
        color: color,
        gradient: gradient,
      );
  final icon = SoftIconsDuotone.byName[name]!;
  // Black needs no color of its own, so the icon takes on the text color of
  // the page it is pasted into.
  if (tint == black) {
    return [
      if (style.isDuotone) await layer(icon.secondary, color: blackBody),
      await layer(style.isDuotone ? icon.primary : style.icons![name]!),
    ];
  }
  if (!style.isDuotone) {
    return [
      if (style.isSolid)
        await layer(icon.secondary, color: SoftColorIcon.backOf(tint)),
      if (style.isTile)
        (
          shapes: [
            [
              SoftColorIcon.tileBack.topLeft,
              SoftColorIcon.tileBack.topRight,
              SoftColorIcon.tileBack.bottomRight,
              SoftColorIcon.tileBack.bottomLeft,
            ]
          ],
          color: SoftColorIcon.backOf(tint),
          gradient: null,
        ),
      await layer(style.icons![name]!,
          gradient: SoftColorIcon.gradientOf(tint)),
    ];
  }
  return [await layer(icon.secondary, color: tint), await layer(icon.primary)];
}

String _hex(Color color) =>
    '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0')}';

/// Named after its colors, so icons pasted into one page never share the wrong
/// gradient.
String _gradientId(Color top, Color bottom) =>
    'g${_hex(top)}${_hex(bottom)}'.replaceAll('#', '-');

String _number(double value) {
  final text = value.toStringAsFixed(3);
  return text.replaceFirst(RegExp(r'\.?0+$'), '');
}

/// The icon as SVG, moving when [animation] is set.
String iconSvg(List<IconLayer> layers, {SoftIconAnimation? animation}) {
  final paths = [
    for (final layer in layers)
      if (layer.gradient case (final top, final bottom))
        '<defs><linearGradient id="${_gradientId(top, bottom)}" gradientUnits="userSpaceOnUse" '
            'x1="0" y1="0" x2="0" y2="24"><stop stop-color="${_hex(top)}"/>'
            '<stop offset="1" stop-color="${_hex(bottom)}"/>'
            '</linearGradient></defs>',
    for (final layer in layers)
      '<path${switch (layer) {
        (gradient: final gradient?, color: _, shapes: _) =>
          ' fill="url(#${_gradientId(gradient.$1, gradient.$2)})"',
        (gradient: _, color: final color?, shapes: _) =>
          ' fill="${_hex(color)}"',
        _ => '',
      }} d="'
          '${[
        for (final shape in layer.shapes)
          'M${shape.map((p) => '${_number(p.dx)} ${_number(p.dy)}').join('L')}Z',
      ].join()}"/>',
  ].join('\n');
  const open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0';
  if (animation == null) {
    return '$open 24 24" fill="currentColor">\n$paths\n</svg>\n';
  }
  // The larger frame leaves room to move. Swings turn around the top edge.
  final swing = animation == SoftIconAnimation.swing;
  final y = switch (animation) {
    SoftIconAnimation.bounce => 24,
    SoftIconAnimation.swing => 6,
    _ => 18,
  };
  final (frames, timing) = _keyframes[animation]!;
  return '$open 36 36" fill="currentColor">\n'
      '<style>\n'
      '@keyframes move { $frames }\n'
      '.icon { transform-origin: 0 0; animation: move $timing infinite; }\n'
      '@media (prefers-reduced-motion: reduce) { .icon { animation: none; } }\n'
      '</style>\n'
      '<g transform="translate(18 $y)"><g class="icon">'
      '<g transform="translate(-12 ${swing ? 0 : -12})">\n'
      '$paths\n'
      '</g></g></g>\n</svg>\n';
}

/// CSS versions of the package's animations, in icon units.
const _keyframes = <SoftIconAnimation, (String, String)>{
  SoftIconAnimation.beat: (
    '0%, 90%, 100% { transform: scale(1); } 45% { transform: scale(1.25); }',
    '1s ease-in-out'
  ),
  SoftIconAnimation.fade: (
    '0%, 100% { opacity: 1; } 50% { opacity: 0.4; }',
    '1s cubic-bezier(0.4, 0, 0.6, 1)'
  ),
  SoftIconAnimation.beatFade: (
    '0%, 100% { opacity: 0.4; transform: scale(1); } '
        '50% { opacity: 1; transform: scale(1.125); }',
    '1s cubic-bezier(0.4, 0, 0.6, 1)'
  ),
  SoftIconAnimation.bounce: (
    '0% { transform: translateY(0) scale(1, 1); } '
        '10% { transform: translateY(0) scale(1.1, 0.9); } '
        '30% { transform: translateY(-12px) scale(0.9, 1.1); } '
        '50% { transform: translateY(0) scale(1.05, 0.95); } '
        '57% { transform: translateY(-3px) scale(1, 1); } '
        '64%, 100% { transform: translateY(0) scale(1, 1); }',
    '1s cubic-bezier(0.28, 0.84, 0.42, 1)'
  ),
  SoftIconAnimation.flip: (
    '0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(-1); }',
    '1s ease-in-out'
  ),
  SoftIconAnimation.shake: (
    '0% { transform: rotate(-15deg); } 4% { transform: rotate(15deg); } '
        '8%, 24% { transform: rotate(-18deg); } '
        '12%, 28% { transform: rotate(18deg); } '
        '16% { transform: rotate(-22deg); } 20% { transform: rotate(22deg); } '
        '32% { transform: rotate(-12deg); } 36% { transform: rotate(12deg); } '
        '40%, 100% { transform: rotate(0deg); }',
    '1s linear'
  ),
  SoftIconAnimation.spin: (
    'from { transform: rotate(0deg); } to { transform: rotate(360deg); }',
    '2s linear'
  ),
  SoftIconAnimation.spinPulse: (
    'from { transform: rotate(0deg); } to { transform: rotate(360deg); }',
    '1s steps(8)'
  ),
  SoftIconAnimation.swing: (
    '0%, 100% { transform: rotate(0deg); } 20% { transform: rotate(18deg); } '
        '40% { transform: rotate(-14deg); } 60% { transform: rotate(8deg); } '
        '80% { transform: rotate(-5deg); }',
    '1s ease-in-out'
  ),
  SoftIconAnimation.float: (
    '0%, 100% { transform: translateY(0); } '
        '50% { transform: translateY(-3.36px); }',
    '3s ease-in-out'
  ),
  SoftIconAnimation.pop: (
    '0%, 100% { transform: scale(1); } 30% { transform: scale(0.8); } '
        '65% { transform: scale(1.22); }',
    '0.5s ease-in-out'
  ),
  SoftIconAnimation.nudge: (
    '0%, 100% { transform: translateX(0); } '
        '50% { transform: translateX(4.8px); }',
    '1s ease-in-out'
  ),
};

/// The icon as a PNG with a clear background.
Future<Uint8List> iconPng(List<IconLayer> layers, {int size = 1024}) async {
  final recorder = ui.PictureRecorder();
  final canvas = Canvas(recorder)..scale(size / 24);
  for (final layer in layers) {
    final path = Path();
    for (final shape in layer.shapes) {
      path.addPolygon(shape, true);
    }
    final paint = Paint()..color = layer.color ?? black;
    if (layer.gradient case (final top, final bottom)) {
      paint
        ..color = Colors.white
        ..shader =
            ui.Gradient.linear(Offset.zero, const Offset(0, 24), [top, bottom]);
    }
    canvas.drawPath(path, paint);
  }
  final picture = recorder.endRecording();
  final image = await picture.toImage(size, size);
  final data = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  picture.dispose();
  return data!.buffer.asUint8List();
}

/// Packs files into a zip, without compression.
Uint8List zipFiles(Map<String, Uint8List> files) {
  final body = BytesBuilder(copy: false);
  final index = BytesBuilder(copy: false);
  void write(BytesBuilder to, List<(int size, int value)> fields) {
    for (final (size, value) in fields) {
      to.add([for (var i = 0; i < size; i++) (value >> (8 * i)) & 0xFF]);
    }
  }

  files.forEach((name, bytes) {
    final path = utf8.encode(name);
    final offset = body.length;
    // Version, UTF-8 names, stored, 1 January 1980, checksum and sizes.
    final common = [
      (2, 20), (2, 0x800), (2, 0), (2, 0), (2, 0x21), //
      (4, _crc32(bytes)), (4, bytes.length), (4, bytes.length),
      (2, path.length), (2, 0),
    ];
    write(body, [(4, 0x04034B50), ...common]);
    body
      ..add(path)
      ..add(bytes);
    write(index, [
      (4, 0x02014B50), (2, 20), ...common, //
      (2, 0), (2, 0), (2, 0), (4, 0), (4, offset),
    ]);
    index.add(path);
  });
  final start = body.length;
  final size = index.length;
  body.add(index.takeBytes());
  write(body, [
    (4, 0x06054B50), (2, 0), (2, 0), (2, files.length), (2, files.length), //
    (4, size), (4, start), (2, 0),
  ]);
  return body.takeBytes();
}

final _crcTable = Uint32List.fromList([
  for (var n = 0; n < 256; n++)
    () {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = c.isOdd ? 0xEDB88320 ^ (c >> 1) : c >> 1;
      }
      return c;
    }(),
]);

int _crc32(Uint8List bytes) {
  var c = 0xFFFFFFFF;
  for (final b in bytes) {
    c = _crcTable[(c ^ b) & 0xFF] ^ (c >> 8);
  }
  return (c ^ 0xFFFFFFFF) & 0xFFFFFFFF;
}
