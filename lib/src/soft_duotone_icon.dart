import 'package:flutter/widgets.dart';

/// The two layers of a duotone icon.
///
/// Both layers are constant [IconData]s, so Flutter can still tree-shake the
/// icon fonts in release builds.
@immutable
class SoftDuotoneIconData {
  const SoftDuotoneIconData({required this.primary, required this.secondary});

  /// Crisp line layer, painted on top.
  final IconData primary;

  /// Body layer, painted underneath and translucent by default.
  final IconData secondary;

  /// Codepoint shared by both layers and by every other SoftIcons style.
  int get codePoint => secondary.codePoint;

  @override
  bool operator ==(Object other) =>
      other is SoftDuotoneIconData &&
      other.primary == primary &&
      other.secondary == secondary;

  @override
  int get hashCode => Object.hash(primary, secondary);
}

/// Metadata entry for a duotone icon.
class SoftDuotoneIconInfo {
  const SoftDuotoneIconInfo({
    required this.name,
    required this.category,
    required this.icon,
  });

  final String name;
  final String category;
  final SoftDuotoneIconData icon;
}

/// Paints a two-tone icon from `SoftIconsDuotone`.
///
/// ```dart
/// SoftDuotoneIcon(
///   SoftIconsDuotone.home,
///   size: 28,
///   primaryColor: Color(0xFF183153),
///   secondaryColor: Color(0xFF74C0FC), // optional second colour
/// )
/// ```
class SoftDuotoneIcon extends StatelessWidget {
  const SoftDuotoneIcon(
    this.icon, {
    super.key,
    this.size,
    this.primaryColor,
    this.secondaryColor,
    this.secondaryOpacity = 0.35,
    this.semanticLabel,
  });

  /// Any icon from `SoftIconsDuotone`.
  final SoftDuotoneIconData icon;

  /// Logical pixel size. Falls back to the ambient [IconTheme].
  final double? size;

  /// Colour of the line layer. Falls back to the ambient [IconTheme].
  final Color? primaryColor;

  /// Colour of the body layer. When null, [primaryColor] is used with
  /// [secondaryOpacity] applied.
  final Color? secondaryColor;

  /// Opacity of the body layer when [secondaryColor] is null.
  final double secondaryOpacity;

  /// Optional accessibility label, announced once for the whole icon.
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final primary =
        primaryColor ?? IconTheme.of(context).color ?? const Color(0xFF181818);
    return Stack(
      alignment: Alignment.center,
      children: [
        Icon(
          icon.secondary,
          size: size,
          color: secondaryColor ??
              Color.lerp(primary.withAlpha(0), primary, secondaryOpacity),
        ),
        Icon(
          icon.primary,
          size: size,
          color: primary,
          semanticLabel: semanticLabel,
        ),
      ],
    );
  }
}
