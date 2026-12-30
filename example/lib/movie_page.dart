import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'widgets.dart';

/// A sample movie page: which icon goes where. Tap any icon for its code.
class MoviePage extends StatelessWidget {
  const MoviePage({super.key});

  static const _actions = [
    ('trailer', 'Trailer'),
    ('watchlist', 'Watchlist'),
    ('watched', 'Watched'),
    ('film_heart', 'Favorite'),
    ('film_download', 'Download'),
    ('share', 'Share'),
  ];
  static const _booking = [
    ('showtime', 'Showtimes'),
    ('seat_map', 'Seat map'),
    ('seat_select', 'Pick a seat'),
    ('tickets', 'My tickets'),
    ('coming_soon', 'Coming soon'),
    ('marquee', 'Now showing'),
    ('popcorn', 'Snacks'),
    ('soda_cup', 'Drinks'),
    ('glasses_3d', '3D'),
    ('theater_curtain', 'Cinemas'),
  ];
  static final _genres = [
    ('action', 'Action', tints[3]),
    ('comedy', 'Comedy', tints[0]),
    ('horror', 'Horror', tints[6]),
    ('sci_fi', 'Sci-fi', tints[4]),
    ('romance', 'Romance', tints[5]),
    ('fantasy', 'Fantasy', tints[1]),
    ('western', 'Western', tints[3]),
    ('crime', 'Crime', tints[7]),
    ('kids', 'Kids', tints[2]),
    ('drama', 'Drama', tints[5]),
    ('mystery', 'Mystery', tints[0]),
    ('documentary', 'Documentary', tints[4]),
  ];
  static const _details = [
    ('director_chair', 'Director'),
    ('users', 'Cast'),
    ('award_statue', 'Awards'),
    ('film_star', 'Reviews'),
    ('subtitles', 'Subtitles'),
    ('film_search', 'More like this'),
    ('clapperboard_open', 'Behind the scenes'),
    ('movie_projector', 'Formats'),
  ];

  @override
  Widget build(BuildContext context) {
    return CustomScrollView(
      slivers: [
        const SliverToBoxAdapter(child: _Feature()),
        const SectionTitle('Genres'),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 192,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: EdgeInsets.symmetric(horizontal: Gutter.of(context)),
              itemCount: _genres.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (context, i) {
                final (icon, title, tint) = _genres[i];
                return SizedBox(
                  width: 148,
                  child: GradientCard(
                    label: title,
                    title: title,
                    icon: icon,
                    tint: tint,
                    iconSize: 88,
                    iconAlign: Alignment.center,
                    onTap: () => openIcon(context, icon),
                  ),
                );
              },
            ),
          ),
        ),
        for (final (title, items) in const [
          ('Movie actions', _actions),
          ('Cinema and booking', _booking),
          ('Details', _details),
        ]) ...[
          SectionTitle(title),
          Gutter(sliver: IconGrid.labeled(items)),
        ],
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
  }
}

class _Feature extends StatelessWidget {
  const _Feature();

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final roomy = MediaQuery.sizeOf(context).width >= 720;
    final narrow = MediaQuery.sizeOf(context).width < 360;
    final side = Gutter.of(context);
    return Container(
      height: roomy ? 344 : 400,
      margin: EdgeInsets.fromLTRB(side, 10, side, 0),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(24)),
      child: CustomPaint(
        painter: _DuskPainter(roomy),
        child: Stack(
          children: [
            Align(
              alignment: roomy
                  ? const Alignment(0.62, -0.62)
                  : const Alignment(0.5, -0.88),
              child: Pressable(
                label: 'Sci-fi icon',
                onTap: () => openIcon(context, 'sci_fi'),
                builder: (context, hot) => AnimatedSlide(
                  offset: Offset(0, hot ? -0.06 : 0),
                  duration: motion(context, 300),
                  curve: Curves.easeOutBack,
                  child: state.style.draw('sci_fi',
                      size: roomy ? 168 : 132,
                      color: Colors.white,
                      accent: const Color(0xFF6B3FA8)),
                ),
              ),
            ),
            Positioned(
              left: roomy ? 28 : 20,
              right: 20,
              bottom: 24,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('The Last Saucer',
                      style: type(roomy ? 44 : (narrow ? 28 : 34),
                          weight: 660,
                          color: Colors.white,
                          tracking: roomy ? -1.8 : -1.2,
                          height: 1)),
                  const SizedBox(height: 12),
                  const Wrap(
                    spacing: 16,
                    children: [
                      _Fact('star', '8.4'),
                      _Fact('clock', '2h 08m'),
                      _Fact('age_13', 'Teens'),
                      _Fact('four_k_badge', 'Ultra HD'),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _Button('play', 'Watch now', filled: true),
                      _Button('trailer', 'Trailer'),
                    ],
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

class _Button extends StatelessWidget {
  const _Button(this.icon, this.label, {this.filled = false});

  final String icon;
  final String label;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      label: label,
      onTap: () => openIcon(context, icon),
      builder: (context, hot) {
        final color = filled ? Palette.light.text : Colors.white;
        return AnimatedContainer(
          duration: motion(context, 140),
          height: 44,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: Colors.white
                .withAlpha(filled ? (hot ? 225 : 255) : (hot ? 58 : 34)),
            borderRadius: BorderRadius.circular(22),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(SoftIconsSolid.byName[icon], size: 20, color: color),
              const SizedBox(width: 8),
              Text(label, style: type(15, weight: 580, color: color)),
            ],
          ),
        );
      },
    );
  }
}

class _Fact extends StatelessWidget {
  const _Fact(this.icon, this.label);

  final String icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      label: '$label, ${readable(icon)} icon',
      onTap: () => openIcon(context, icon),
      builder: (context, hot) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(SoftIconsSolid.byName[icon], size: 19, color: Colors.white),
            const SizedBox(width: 6),
            Text(label,
                style:
                    type(14.5, color: Colors.white.withAlpha(hot ? 255 : 215))),
          ],
        ),
      ),
    );
  }
}

/// Dusk behind dark hills, lit by the saucer. The same in both themes.
class _DuskPainter extends CustomPainter {
  const _DuskPainter(this.roomy);

  final bool roomy;

  @override
  void paint(Canvas canvas, Size size) {
    final all = Offset.zero & size;
    canvas.drawRect(
      all,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          stops: [0, 0.34, 0.62, 0.86],
          colors: [
            Color(0xFF1C1546),
            Color(0xFF5B369A),
            Color(0xFFE0679F),
            Color(0xFFFFB45E),
          ],
        ).createShader(all),
    );
    final random = math.Random(7);
    final star = Paint();
    for (var i = 0; i < 80; i++) {
      final y = random.nextDouble() * 0.45;
      star.color = Colors.white
          .withAlpha(((0.45 - y) / 0.45 * (70 + random.nextInt(160))).round());
      canvas.drawCircle(
          Offset(random.nextDouble() * size.width, y * size.height),
          0.6 + random.nextDouble(),
          star);
    }
    final x = size.width * (roomy ? 0.76 : 0.66);
    final top = roomy ? 158.0 : 112.0;
    final far = _ridge(size, 0.34, 0.24, 90, 9);
    canvas.drawPath(far, Paint()..color = const Color(0xFF7A3B8F));
    final beam = Path()
      ..moveTo(x - 30, top)
      ..lineTo(x + 30, top)
      ..lineTo(x + 150, size.height)
      ..lineTo(x - 150, size.height)
      ..close();
    canvas.drawPath(
      beam,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xD9FFF3C4), Color(0x33FFE08A)],
        ).createShader(beam.getBounds()),
    );
    canvas.drawPath(
        _ridge(size, roomy ? 0.68 : 0.64, roomy ? 0.12 : 0.6, 60, 6),
        Paint()..color = const Color(0xFF1B1333));
  }

  /// A hillside from one height to another, as shares of the full height.
  Path _ridge(Size size, double left, double right, double wave, double lift) {
    final path = Path()..moveTo(0, size.height);
    for (var px = 0.0; px <= size.width + 6; px += 6) {
      final t = Curves.easeInOut.transform((px / size.width).clamp(0, 1));
      final height = (left + (right - left) * t) * size.height;
      path.lineTo(
          px,
          size.height -
              height -
              lift * math.sin(px / wave) -
              lift * 0.5 * math.sin(px / wave * 2.7 + 1));
    }
    return path
      ..lineTo(size.width, size.height)
      ..close();
  }

  @override
  bool shouldRepaint(_DuskPainter old) => old.roomy != roomy;
}
