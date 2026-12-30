import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'icon_files.dart';
import 'save_file_stub.dart' if (dart.library.js_interop) 'save_file_web.dart';
import 'widgets.dart';

/// Buttons that save the selected icon as it looks now.
class IconDownloads extends StatelessWidget {
  const IconDownloads(this.name, {super.key});

  final String name;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final style = state.style;
    final tint = state.colorFor(name);
    final playing = state.motion;
    final file =
        '$name-${_slug(style.label)}${state.blackIcons ? '-black' : ''}';

    Future<void> svg([IconMotion? motion]) async {
      final code = iconSvg(await iconLayers(name, style, tint),
          animation: motion?.animation);
      final save = saveFile;
      if (save == null) {
        await Clipboard.setData(ClipboardData(text: code));
      } else {
        save('$file${motion == null ? '' : '-${_slug(motion.label)}'}.svg',
            utf8.encode(code), 'image/svg+xml');
      }
    }

    Future<void> png() async => saveFile!('$file.png',
        await iconPng(await iconLayers(name, style, tint)), 'image/png');

    final canSave = saveFile != null;
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [
        DownloadButton(
          primary: true,
          key: ValueKey('svg$file'),
          label: 'SVG',
          semantics: canSave ? 'Download SVG' : 'Copy SVG',
          onTap: svg,
        ),
        if (canSave)
          DownloadButton(
            key: ValueKey('png$file'),
            label: 'PNG',
            semantics: 'Download PNG',
            onTap: png,
          ),
        if (playing != null)
          DownloadButton(
            key: ValueKey('moving$file${playing.label}'),
            label: 'Moving SVG',
            semantics: canSave ? 'Download moving SVG' : 'Copy moving SVG',
            onTap: () => svg(playing),
          ),
      ],
    );
  }
}

/// Saves a list of icons in the current style as one zip of SVG files.
class DownloadAll extends StatelessWidget {
  const DownloadAll({
    super.key,
    required this.icons,
    required this.name,
    this.height = 46,
  });

  final double height;

  final List<SoftIconInfo> icons;

  /// Name of the zip.
  final String name;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final style = state.style;
    if (saveFile == null) return const SizedBox.shrink();
    return DownloadButton(
      key: ValueKey('$name${icons.length}${style.label}${state.blackIcons}'),
      label: 'Download all',
      primary: true,
      height: height,
      semantics: 'Download ${icons.length} icons',
      onTap: () async {
        final folder = 'soft-icons-${_slug(name)}-${_slug(style.label)}'
            '${state.blackIcons ? '-black' : ''}';
        final files = <String, Uint8List>{};
        for (final (i, icon) in icons.indexed) {
          // Lets the loader keep turning.
          if (i % 12 == 0) await Future<void>.delayed(Duration.zero);
          files['$folder/${icon.name}.svg'] = utf8.encode(iconSvg(
              await iconLayers(icon.name, style, state.colorFor(icon.name))));
        }
        saveFile!('$folder.zip', zipFiles(files), 'application/zip');
      },
    );
  }
}

String _slug(String text) =>
    text.toLowerCase().replaceAll(RegExp('[^a-z0-9]+'), '-');

/// Loads a Lottie file, with the violet replaced when a color is chosen.
Future<Uint8List> lottieFile(SoftLottieInfo picture, Color? color) async {
  final text = await rootBundle.loadString(picture.key, cache: false);
  if (color == null) return utf8.encode(text);
  final shades = SoftLottie.shades(color);
  void visit(Object? node) {
    if (node is List) node.forEach(visit);
    if (node is! Map) return;
    final colors = shades[node['nm']];
    if (colors != null && node['c'] is Map) {
      node['c']['k'] = [..._rgb(colors.single), 1];
    } else if (colors != null && node['g'] is Map) {
      node['g']['k']['k'] = [
        for (final (i, c) in colors.indexed) ...[i, ..._rgb(c)],
      ];
    }
    node.values.forEach(visit);
  }

  final file = jsonDecode(text);
  visit(file);
  return utf8.encode(jsonEncode(file));
}

List<double> _rgb(Color c) => [
      for (final v in [c.r, c.g, c.b]) (v * 1000).round() / 1000,
    ];

/// Saves animated pictures: one as a Lottie file, more as a zip.
Future<void> saveLotties(List<SoftLottieInfo> pictures, Color? color) async {
  if (pictures.length == 1) {
    final file = await lottieFile(pictures.single, color);
    final save = saveFile;
    if (save == null) {
      await Clipboard.setData(ClipboardData(text: utf8.decode(file)));
    } else {
      save('${pictures.single.name}.json', file, 'application/json');
    }
    return;
  }
  saveFile!(
      'soft-lottie.zip',
      zipFiles({
        for (final p in pictures)
          'soft-lottie/${p.name}.json': await lottieFile(p, color),
      }),
      'application/zip');
}

/// Shows a loader while it works and a check mark when the file is ready.
class DownloadButton extends StatefulWidget {
  const DownloadButton({
    super.key,
    required this.label,
    required this.semantics,
    required this.onTap,
    this.primary = false,
    this.height = 40,
  });

  final String label;
  final String semantics;
  final bool primary;
  final double height;
  final Future<void> Function() onTap;

  @override
  State<DownloadButton> createState() => _DownloadButtonState();
}

enum _Step { ready, working, done, failed }

class _DownloadButtonState extends State<DownloadButton> {
  _Step _step = _Step.ready;

  Future<void> _run() async {
    if (_step == _Step.working) return;
    setState(() => _step = _Step.working);
    var step = _Step.done;
    try {
      await widget.onTap();
    } catch (error, stack) {
      step = _Step.failed;
      FlutterError.reportError(
          FlutterErrorDetails(exception: error, stack: stack));
    }
    if (mounted) setState(() => _step = step);
  }

  @override
  Widget build(BuildContext context) {
    return ActionButton(
      label: _step == _Step.failed ? 'Try again' : widget.label,
      name: widget.semantics,
      primary: widget.primary,
      height: widget.height,
      onTap: _run,
      leading: SoftAnimatedIcon(
        key: ValueKey(_step),
        animation: _step == _Step.working
            ? SoftIconAnimation.spinPulse
            : SoftIconAnimation.pop,
        playing: _step != _Step.ready,
        repeat: _step == _Step.working ? null : 1,
        child: Icon(switch (_step) {
          _Step.ready => SoftIconsBold.download,
          _Step.working => SoftIconsBold.loader,
          _Step.done => SoftIconsBold.check,
          _Step.failed => SoftIconsBold.warning,
        }),
      ),
    );
  }
}
