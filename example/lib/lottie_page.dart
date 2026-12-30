import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'downloads.dart';
import 'save_file_stub.dart' if (dart.library.js_interop) 'save_file_web.dart';
import 'widgets.dart';

/// Animated pictures: play, color, copy and download them.
class LottiePage extends StatefulWidget {
  const LottiePage({super.key});

  @override
  State<LottiePage> createState() => _LottiePageState();
}

class _LottiePageState extends State<LottiePage> {
  String? _group;

  static final _groups = {for (final p in SoftLotties.all) p.group}.toList()
    ..sort();

  /// The brightest pictures open the page.
  static final _all = () {
    const first = [
      SoftLotties.angkorSunrise,
      SoftLotties.movieNight,
      SoftLotties.sampeah,
      SoftLotties.rocketLaunch,
      SoftLotties.tukTuk,
      SoftLotties.giftOpen,
      SoftLotties.workingLaptop,
      SoftLotties.cardPayment,
      SoftLotties.lotusBloom,
      SoftLotties.chatPhone,
      SoftLotties.deliveryVan,
      SoftLotties.success,
    ];
    return [...first, ...SoftLotties.all.where((p) => !first.contains(p))];
  }();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final narrow = MediaQuery.sizeOf(context).width < 600;
    final pictures =
        _group == null ? _all : _all.where((p) => p.group == _group).toList();
    return CustomScrollView(
      slivers: [
        Gutter(
          sliver: SliverToBoxAdapter(
            child: PageTitle(
              'Moving pictures',
              '${SoftLotties.all.length} Lottie animations for your app and website.',
              action: saveFile == null || narrow
                  ? null
                  : DownloadButton(
                      key: ValueKey('all$_group${state.lottieColor}'),
                      label: 'Download all',
                      semantics: 'Download ${pictures.length} animations',
                      primary: true,
                      height: 46,
                      onTap: () => saveLotties(pictures, state.lottieColor),
                    ),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: EdgeInsets.symmetric(horizontal: Gutter.of(context)),
              itemCount: _groups.length + 1,
              separatorBuilder: (_, __) => const SizedBox(width: 6),
              itemBuilder: (context, i) {
                final group = i == 0 ? null : _groups[i - 1];
                final label = group == null ? 'All' : readable(group);
                return Pill(
                  label: label,
                  name: '$label animations',
                  selected: _group == group,
                  onTap: () => setState(() => _group = group),
                );
              },
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 18)),
        Gutter(
          sliver: SliverGrid.builder(
            gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: narrow ? 230 : 330,
              childAspectRatio: narrow ? 0.98 : 1.1,
              crossAxisSpacing: narrow ? 12 : 18,
              mainAxisSpacing: narrow ? 6 : 12,
            ),
            itemCount: pictures.length,
            itemBuilder: (context, i) =>
                _Card(pictures[i], key: ValueKey(pictures[i].name)),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
  }
}

/// White in both themes: the pictures are drawn for a light page.
const _stage = Color(0xFFFFFFFF);

class _Card extends StatelessWidget {
  const _Card(this.picture, {super.key});

  final SoftLottieInfo picture;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final selected = isWide(context) && state.lottie == picture;
    final name = readable(picture.name);
    return Column(
      children: [
        Expanded(
          child: Pressable(
            label: 'Open $name',
            selected: selected,
            onTap: () {
              state.lottie = picture;
              if (!isWide(context)) {
                showSheet(context, const LottieInspector(sheet: true));
              }
            },
            builder: (context, hot) => Container(
              width: double.infinity,
              decoration: BoxDecoration(
                color: _stage,
                borderRadius: BorderRadius.circular(22),
              ),
              foregroundDecoration: BoxDecoration(
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                    width: selected || hot ? 2.5 : 1,
                    color: selected
                        ? state.accent
                        : hot
                            ? state.accent.withAlpha(140)
                            : palette.line),
              ),
              padding: const EdgeInsets.all(8),
              child: SoftLottie(picture, color: state.lottieColor),
            ),
          ),
        ),
        SizedBox(
          height: 44,
          child: Row(
            children: [
              const SizedBox(width: 6),
              Expanded(
                child: Text(name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: type(14.5, weight: 540, color: palette.text)),
              ),
              IconButton(
                tooltip: '${saveFile == null ? 'Copy' : 'Download'} $name file',
                visualDensity: VisualDensity.compact,
                onPressed: () => saveLotties([picture], state.lottieColor),
                icon: Icon(SoftIcons.download, size: 19, color: palette.muted),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Everything about the chosen picture.
class LottieInspector extends StatefulWidget {
  const LottieInspector({super.key, this.sheet = false});

  final bool sheet;

  @override
  State<LottieInspector> createState() => _LottieInspectorState();
}

class _LottieInspectorState extends State<LottieInspector> {
  bool _playing = true;
  bool _once = false;
  double _speed = 1;

  static const _colors = <(String, Color?)>[
    ('Violet', null),
    ('Blue', Color(0xFF2F7BFF)),
    ('Green', Color(0xFF14A673)),
    ('Orange', Color(0xFFF07A1C)),
    ('Pink', Color(0xFFE64A8B)),
    ('Black', Color(0xFF26242E)),
  ];

  String _code(SoftLottieInfo picture, Color? color) {
    final name = picture.name
        .replaceAllMapped(RegExp('_(.)'), (m) => m[1]!.toUpperCase());
    final hex = color?.toARGB32().toRadixString(16).toUpperCase();
    return [
      'SoftLottie(',
      '  SoftLotties.$name,',
      '  width: 280,',
      if (hex != null) '  color: Color(0x$hex),',
      if (_once) '  repeat: 1,',
      if (_speed != 1) '  speed: ${_speed == 2 ? '2' : '0.5'},',
      ')',
    ].join('\n');
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final palette = Palette.of(context);
    final picture = state.lottie;
    final color = picture.hasColor ? state.lottieColor : null;
    final name = readable(picture.name);
    final seconds = picture.duration.inMilliseconds / 1000;
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(14, widget.sheet ? 0 : 14, 14, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            decoration: BoxDecoration(
              color: _stage,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: palette.line),
            ),
            padding: const EdgeInsets.all(6),
            child: AspectRatio(
              aspectRatio: 4 / 3,
              child: SoftLottie(
                picture,
                // Starts again when it is set to play once.
                key: ValueKey('${picture.name}$_once'),
                color: color,
                playing: _playing,
                repeat: _once ? 1 : null,
                speed: _speed,
                semanticLabel: '$name animation',
              ),
            ),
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
                    Text('${readable(picture.group)}, $seconds seconds',
                        style: type(14, color: palette.muted)),
                  ],
                ),
              ),
              IconButton(
                tooltip: _playing ? 'Pause' : 'Play',
                onPressed: () => setState(() => _playing = !_playing),
                icon: Icon(
                    _playing ? SoftIconsSolid.pause : SoftIconsSolid.play,
                    size: 22,
                    color: palette.text),
              ),
              if (widget.sheet)
                IconButton(
                  tooltip: 'Close',
                  onPressed: () => Navigator.pop(context),
                  icon: Icon(SoftIcons.close, size: 23, color: palette.muted),
                ),
            ],
          ),
          const SizedBox(height: 12),
          CodeBox(_code(picture, color)),
          const SizedBox(height: 10),
          Align(
            alignment: Alignment.centerLeft,
            child: DownloadButton(
              key: ValueKey('${picture.name}$color'),
              label: saveFile == null ? 'Copy file' : 'Lottie file',
              semantics:
                  '${saveFile == null ? 'Copy' : 'Download'} Lottie file',
              primary: true,
              onTap: () => saveLotties([picture], color),
            ),
          ),
          if (picture.hasColor) ...[
            _heading('Color', palette),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                for (final (label, value) in _colors)
                  Pressable(
                    label: '$label picture',
                    selected: color == value,
                    onTap: () => state.lottieColor = value,
                    builder: (context, hot) => Container(
                      width: 36,
                      height: 36,
                      padding: const EdgeInsets.all(3),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                            width: 2,
                            color: color == value
                                ? palette.text
                                : hot
                                    ? palette.muted
                                    : palette.line),
                      ),
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: value ?? const Color(0xFF6C5CE7)),
                      ),
                    ),
                  ),
              ],
            ),
          ],
          _heading('Repeat', palette),
          Wrap(
            spacing: 6,
            children: [
              for (final once in [false, true])
                Pill(
                  label: once ? 'Once' : 'Forever',
                  name: once ? 'Play once' : 'Play forever',
                  height: 34,
                  selected: _once == once,
                  onTap: () => setState(() {
                    _once = once;
                    _playing = true;
                  }),
                ),
            ],
          ),
          _heading('Speed', palette),
          Wrap(
            spacing: 6,
            children: [
              for (final (label, speed) in const [
                ('Slow', 0.5),
                ('Normal', 1.0),
                ('Fast', 2.0)
              ])
                Pill(
                  label: label,
                  name: '$label speed',
                  height: 34,
                  selected: _speed == speed,
                  onTap: () => setState(() => _speed = speed),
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
