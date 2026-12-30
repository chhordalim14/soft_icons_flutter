import 'dart:async';

import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

import 'app_state.dart';
import 'widgets.dart';

/// Every animation, playing.
class MotionPage extends StatelessWidget {
  const MotionPage({super.key});

  @override
  Widget build(BuildContext context) {
    return CustomScrollView(
      slivers: [
        Gutter(
          sliver: SliverToBoxAdapter(
            child: PageTitle('Icons that move',
                '${iconMotions.length} animations for every icon. Pick one to get its code.'),
          ),
        ),
        Gutter(
          sliver: SliverGrid.builder(
            gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent:
                  MediaQuery.sizeOf(context).width < 600 ? 200 : 280,
              mainAxisExtent: 204,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
            ),
            itemCount: iconMotions.length,
            itemBuilder: (context, i) => _MotionTile(i),
          ),
        ),
        const SectionTitle('In buttons'),
        Gutter(
          sliver: SliverGrid(
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 280,
              mainAxisExtent: 132,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
            ),
            delegate: SliverChildListDelegate.fixed(const [
              _LikeButton(),
              _BellButton(),
              _SaveButton(),
              _NextButton(),
            ]),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: 120)),
      ],
    );
  }
}

class _MotionTile extends StatelessWidget {
  const _MotionTile(this.index);

  final int index;

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final item = iconMotions[index];
    return GradientCard(
      label: '${item.label}, ${item.note}',
      title: item.label,
      detail: item.note,
      icon: item.icon,
      tint: tints[index % tints.length],
      iconSize: 88,
      iconAlign: Alignment.center,
      animation: item.animation,
      selected: state.motion == item,
      onTap: () {
        state.motion = item;
        openIcon(context, item.icon);
      },
    );
  }
}

/// A working button above a line that says what it does.
class _Example extends StatelessWidget {
  const _Example({
    required this.note,
    required this.label,
    required this.tint,
    required this.onTap,
    required this.icon,
  });

  final String note;
  final String label;
  final Color tint;
  final VoidCallback onTap;
  final Widget Function(bool hot) icon;

  @override
  Widget build(BuildContext context) {
    final palette = Palette.of(context);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: palette.surface,
        border: Border.all(color: palette.line),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        children: [
          Expanded(
            child: Center(
              child: Pressable(
                label: label,
                onTap: onTap,
                builder: (context, hot) => AnimatedContainer(
                  duration: motion(context, 160),
                  height: 44,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(
                    gradient: cardGradient(tint),
                    border: Border.all(
                        width: 1.2,
                        color: Colors.white.withAlpha(hot ? 170 : 70)),
                    borderRadius: BorderRadius.circular(22),
                  ),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconTheme.merge(
                          data: const IconThemeData(color: ink, size: 22),
                          child: icon(hot),
                        ),
                        const SizedBox(width: 9),
                        Text(label, style: type(15, weight: 600, color: ink)),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          Text(note,
              textAlign: TextAlign.center,
              style: type(13, color: palette.muted)),
        ],
      ),
    );
  }
}

class _LikeButton extends StatefulWidget {
  const _LikeButton();

  @override
  State<_LikeButton> createState() => _LikeButtonState();
}

class _LikeButtonState extends State<_LikeButton> {
  bool _liked = false;

  @override
  Widget build(BuildContext context) {
    return _Example(
      note: 'Beats while you like it',
      label: _liked ? 'Liked' : 'Like',
      tint: tints[5],
      onTap: () => setState(() => _liked = !_liked),
      icon: (_) => SoftAnimatedIcon(
        animation: SoftIconAnimation.beat,
        playing: _liked,
        child: Icon(_liked ? SoftIconsSolid.heart : SoftIcons.heart),
      ),
    );
  }
}

class _BellButton extends StatefulWidget {
  const _BellButton();

  @override
  State<_BellButton> createState() => _BellButtonState();
}

class _BellButtonState extends State<_BellButton> {
  bool _unread = true;

  @override
  Widget build(BuildContext context) {
    return _Example(
      note: 'Rings every 2 seconds',
      label: _unread ? '3 new' : 'All read',
      tint: tints[0],
      onTap: () => setState(() => _unread = !_unread),
      icon: (_) => SoftAnimatedIcon(
        animation: SoftIconAnimation.swing,
        pause: const Duration(seconds: 1),
        playing: _unread,
        child: Icon(_unread ? SoftIconsSolid.bell : SoftIcons.bell),
      ),
    );
  }
}

class _SaveButton extends StatefulWidget {
  const _SaveButton();

  @override
  State<_SaveButton> createState() => _SaveButtonState();
}

class _SaveButtonState extends State<_SaveButton> {
  Timer? _timer;
  int _step = 0;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _tap() {
    if (_step == 1) return;
    setState(() => _step = _step == 2 ? 0 : 1);
    if (_step == 1) {
      _timer =
          Timer(const Duration(seconds: 2), () => setState(() => _step = 2));
    }
  }

  @override
  Widget build(BuildContext context) {
    return _Example(
      note: 'Loads, then pops when done',
      label: const ['Save', 'Saving', 'Saved'][_step],
      tint: tints[2],
      onTap: _tap,
      icon: (_) => SoftAnimatedIcon(
        key: ValueKey(_step),
        animation:
            _step == 1 ? SoftIconAnimation.spinPulse : SoftIconAnimation.pop,
        playing: _step > 0,
        repeat: _step == 2 ? 1 : null,
        child: Icon(const [
          SoftIcons.download,
          SoftIconsBold.loader,
          SoftIconsBold.check,
        ][_step]),
      ),
    );
  }
}

class _NextButton extends StatelessWidget {
  const _NextButton();

  @override
  Widget build(BuildContext context) {
    return _Example(
      note: 'Moves when you point at it',
      label: 'Continue',
      tint: tints[4],
      onTap: () {},
      icon: (hot) => SoftAnimatedIcon(
        animation: SoftIconAnimation.nudge,
        playing: hot,
        child: const Icon(SoftIconsBold.arrowRight),
      ),
    );
  }
}
