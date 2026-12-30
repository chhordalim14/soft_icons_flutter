import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

/// One of the drawing styles in the package.
class IconStyle {
  const IconStyle(this.label, this.className, this.note, this.icons);

  final String label;
  final String className;
  final String note;

  /// Null for Duotone, which is drawn from two layers.
  final Map<String, IconData>? icons;

  bool get isDuotone => icons == null;

  Widget draw(
    String name, {
    required double size,
    required Color color,
    required Color accent,
  }) {
    if (isDuotone) {
      return SoftDuotoneIcon(
        SoftIconsDuotone.byName[name]!,
        size: size,
        primaryColor: color,
        secondaryColor: accent,
      );
    }
    return Icon(icons![name], size: size, color: color);
  }

  /// The icon on a bright card: dark lines, white body.
  Widget drawOnTint(String name, {required double size}) => isTile
      ? SoftColorIcon(icons![name]!,
          size: size, color: ink, backColor: Colors.white)
      : draw(name, size: size, color: ink, accent: Colors.white);

  /// The icon in a color of its own: a gradient, or two layers for Duotone.
  /// [black] is flat.
  Widget paint(String name,
      {required double size, required Color tint, required Color lines}) {
    if (tint == black) {
      return draw(name, size: size, color: black, accent: blackBody);
    }
    if (isDuotone) return draw(name, size: size, color: lines, accent: tint);
    return SoftColorIcon(
      icons![name]!,
      back: isSolid ? SoftIconsDuotone.byName[name] : null,
      size: size,
      color: tint,
    );
  }

  bool get isSolid => className == 'SoftIconsSolid';
  bool get isTile => className == 'SoftIconsTile';

  String snippet(String name, Color tint) {
    final dartName = name.replaceAllMapped(
        RegExp(r'_+([a-z0-9])'), (m) => m[1]!.toUpperCase());
    String code(Color color) =>
        'Color(0x${color.toARGB32().toRadixString(16).toUpperCase()})';
    if (tint == black) {
      return '${isDuotone ? 'SoftDuotoneIcon' : 'Icon'}(\n'
          '  $className.$dartName,\n'
          '  ${isDuotone ? 'primaryColor' : 'color'}: Colors.black,\n'
          '${isDuotone ? '  secondaryColor: ${code(blackBody)},\n' : ''}'
          ')';
    }
    final color = code(tint);
    if (isDuotone) {
      return 'SoftDuotoneIcon(\n'
          '  $className.$dartName,\n'
          '  secondaryColor: $color,\n'
          ')';
    }
    return 'SoftColorIcon(\n'
        '  $className.$dartName,\n'
        '${isSolid ? '  back: SoftIconsDuotone.$dartName,\n' : ''}'
        '  color: $color,\n'
        ')';
  }
}

const iconStyles = <IconStyle>[
  IconStyle('Solid', 'SoftIconsSolid', 'Filled shapes', SoftIconsSolid.byName),
  IconStyle('Duotone', 'SoftIconsDuotone', 'Two colors', null),
  IconStyle(
      'Clean', 'SoftIconsClean', 'Simple outlines', SoftIconsClean.byName),
  IconStyle('Tile', 'SoftIconsTile', 'App-icon tiles', SoftIconsTile.byName),
  IconStyle('Regular', 'SoftIcons', '1.85px line', SoftIcons.byName),
  IconStyle('Bold', 'SoftIconsBold', '2.40px line', SoftIconsBold.byName),
  IconStyle('Light', 'SoftIconsLight', '1.35px line', SoftIconsLight.byName),
  IconStyle('Thin', 'SoftIconsThin', '0.90px line', SoftIconsThin.byName),
  IconStyle('Sharp', 'SoftIconsSharp', 'Square corners', SoftIconsSharp.byName),
  IconStyle('Slab', 'SoftIconsSlab', 'Tight corners', SoftIconsSlab.byName),
  IconStyle(
      'Press', 'SoftIconsSlabPress', 'Heavy base', SoftIconsSlabPress.byName),
  IconStyle('Pixel', 'SoftIconsPixel', '19×19 grid', SoftIconsPixel.byName),
  IconStyle('Sketch', 'SoftIconsSketch', 'Pencil line', SoftIconsSketch.byName),
];

/// An animation, with an icon that suits it.
class IconMotion {
  const IconMotion(this.label, this.animation, this.icon, this.note);

  final String label;
  final SoftIconAnimation animation;
  final String icon;
  final String note;
}

const iconMotions = <IconMotion>[
  IconMotion('Beat', SoftIconAnimation.beat, 'heart', 'Likes'),
  IconMotion('Bounce', SoftIconAnimation.bounce, 'basketball', 'Fun moments'),
  IconMotion('Spin', SoftIconAnimation.spin, 'settings', 'Working'),
  IconMotion('Shake', SoftIconAnimation.shake, 'alarm', 'Warnings'),
  IconMotion('Swing', SoftIconAnimation.swing, 'temple_bell', 'New alerts'),
  IconMotion('Float', SoftIconAnimation.float, 'cloud', 'Empty screens'),
  IconMotion('Flip', SoftIconAnimation.flip, 'coins', 'Rewards'),
  IconMotion('Pulse', SoftIconAnimation.spinPulse, 'loader', 'Loading'),
  IconMotion('Pop', SoftIconAnimation.pop, 'thumbs_up', 'Taps'),
  IconMotion('Nudge', SoftIconAnimation.nudge, 'truck', 'Go next'),
  IconMotion('Fade', SoftIconAnimation.fade, 'broadcast', 'Live now'),
  IconMotion('Beat fade', SoftIconAnimation.beatFade, 'light_bulb', 'Tips'),
];

/// Lines and text on a colored card, in both themes.
const ink = Color(0xFF17141F);

/// Plain black icons, and the body of a black Duotone icon.
const black = Color(0xFF000000);
const blackBody = Color(0xFFC6C6CE);

const _gold = Color(0xFFFFC53D);
const _violet = Color(0xFFA78BFF);
const _mint = Color(0xFF45DDA4);
const _orange = Color(0xFFFF9A4D);
const _sky = Color(0xFF58C7FF);
const _pink = Color(0xFFFF8FC8);
const _lime = Color(0xFFBFE84F);
const _blue = Color(0xFF7D9BFF);
const tints = [_gold, _violet, _mint, _orange, _sky, _pink, _lime, _blue];

/// Colors for buttons and glows: (name, from, to). White text sits on both.
const accents = <(String, Color, Color)>[
  ('Blue', Color(0xFF3D7BFF), Color(0xFF2F55E8)),
  ('Violet', Color(0xFF8A4DFF), Color(0xFF5B3DF5)),
  ('Pink', Color(0xFFD94BB4), Color(0xFFA13BD6)),
  ('Orange', Color(0xFFD9681E), Color(0xFFC24A2C)),
  ('Green', Color(0xFF0E9A6C), Color(0xFF0B7F86)),
];

/// Card backgrounds, one for each of [tints]. Dark text sits on all of them.
const _cards = [
  (Color(0xFFFFC154), Color(0xFFFF8263)),
  (Color(0xFFB39AFF), Color(0xFF8266FF)),
  (Color(0xFF93E6A9), Color(0xFF3FCB92)),
  (Color(0xFFFFB067), Color(0xFFFF8459)),
  (Color(0xFF78CDFF), Color(0xFF4FA0FF)),
  (Color(0xFFFFA3D6), Color(0xFFD27BFF)),
  (Color(0xFF6BEAD6), Color(0xFF38C5C0)),
  (Color(0xFF9DB4FF), Color(0xFF7387FF)),
];

LinearGradient cardGradient(Color tint) {
  final (from, to) = _cards[tints.indexOf(tint)];
  return LinearGradient(
      begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [from, to]);
}

/// Shade for details on a card.
Color cardShade(Color tint) =>
    Color.lerp(_cards[tints.indexOf(tint)].$2, const Color(0xFF1B0B52), 0.45)!;

/// Categories with a color picked by hand. The rest take turns.
const _categoryTints = {
  'khmer_icons': _gold,
  'movie': _violet,
  'food': _orange,
  'nature': _mint,
  'travel': _sky,
  'gaming': _pink,
  'holidays': _lime,
  'media': _blue,
  'animals': _orange,
  'fruits': _pink,
  'smart_home': _violet,
  'finance': _mint,
  'wellness': _sky,
  'real_estate': _gold,
  'creator': _blue,
};

/// The icon that stands for a category. The rest use their first icon.
const _categoryIcons = {
  'navigation': 'compass',
  'arrows': 'arrow_right',
  'actions': 'bolt',
  'commerce': 'shopping_cart',
  'media': 'camera',
  'system': 'settings',
  'movie': 'popcorn',
  'books': 'book_open',
  'ai': 'robot',
  'developer': 'code_block',
  'devices': 'laptop',
  'health': 'stethoscope',
  'food': 'burger',
  'travel': 'bicycle',
  'nature': 'pine_tree',
  'editing': 'highlighter',
  'hands': 'hand_peace',
  'shapes': 'hexagon_shape',
  'science': 'telescope',
  'transportation': 'helicopter',
  'kitchen': 'blender',
  'holidays': 'santa_hat',
  'player': 'play_pause',
  'animals': 'panda',
  'fruits': 'strawberry',
  'smart_home': 'smart_home',
  'finance': 'money_bag',
  'wellness': 'meditation',
  'real_estate': 'house_key',
  'creator': 'reels',
};

/// Outline icons only: Solid is a style of its own here.
final List<SoftIconInfo> catalog =
    SoftIcons.all.where((e) => !e.isSolid).toList(growable: false);

final List<String> categories = [
  'khmer_icons',
  ...{for (final e in catalog) e.category}..remove('khmer_icons'),
];

/// The full list, opening with a mix of drawings from many categories.
final List<SoftIconInfo> _mixed = () {
  const first = [
    'camera',
    'lotus',
    'panda',
    'butterfly',
    'croissant',
    'elephant',
    'guitar',
    'strawberry',
    'hot_air_balloon',
    'bubble_tea',
    'fox',
    'smart_home',
    'octopus',
    'pizza',
    'truck',
    'castle',
    'robot',
    'tuk_tuk',
    'cactus',
    'helicopter',
    'trophy',
    'coffee',
    'microscope',
    'fish',
    'piggy_bank',
    'sofa',
    'bayon_face',
    'sneaker',
    'cat',
    'burger',
    'telescope',
    'backpack',
    'mango',
    'car',
    'santa_hat',
    'planet',
  ];
  final byName = {for (final e in catalog) e.name: e};
  final front = [
    for (final name in first)
      if (byName[name] != null) byName[name]!,
  ];
  return [...front, ...catalog.where((e) => !front.contains(e))];
}();

final Map<String, String> categoryOf = {
  for (final e in catalog) e.name: e.category,
};

String categoryIcon(String category) {
  final icon = _categoryIcons[category];
  return icon != null && categoryOf.containsKey(icon)
      ? icon
      : catalog.firstWhere((e) => e.category == category).name;
}

String readable(String id) {
  if (id == 'ai') return 'AI';
  if (id == 'khmer_icons') return 'Khmer Icons';
  final text = id.replaceAll('_', ' ');
  return text[0].toUpperCase() + text.substring(1);
}

class AppState extends ChangeNotifier {
  int _tab = 0;
  int _style = 0;
  int _accent = 1;
  IconMotion? _motion;
  bool _dark = true;
  bool _black = false;
  String _selected = 'rocket';
  String _query = '';
  String? _category;
  SoftLottieInfo _lottie = SoftLotties.angkorSunrise;
  Color? _lottieColor;
  SoftSplashAnimation _splash = SoftSplashAnimation.cinema;
  Color _splashColor = const Color(0xFF6C5CE7);
  final Set<String> _saved = {};

  int get tab => _tab;
  set tab(int v) => _set(() => _tab = v);

  int get styleIndex => _style;
  set styleIndex(int v) => _set(() => _style = v);
  IconStyle get style => iconStyles[_style];

  /// Plays in the inspector, and on icons under the mouse.
  IconMotion? get motion => _motion;
  set motion(IconMotion? v) => _set(() => _motion = v);

  /// Lets a keyboard shortcut open the search.
  final searchFocus = FocusNode(debugLabel: 'search');

  @override
  void dispose() {
    searchFocus.dispose();
    super.dispose();
  }

  /// Code for an icon with the chosen style and motion.
  String snippet(String name) {
    final icon = style.snippet(name, colorFor(name));
    final motion = _motion;
    if (motion == null) return icon;
    return 'SoftAnimatedIcon(\n'
        '  animation: SoftIconAnimation.${motion.animation.name},\n'
        '  child: ${icon.replaceAll('\n', '\n  ')},\n'
        ')';
  }

  int get accentIndex => _accent;
  set accentIndex(int v) => _set(() => _accent = v);
  Color get accent => accents[_accent].$2;
  LinearGradient get gradient => LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [accents[_accent].$2, accents[_accent].$3],
      );

  Color tintOf(String category) =>
      _categoryTints[category] ??
      tints[categories.indexOf(category) % tints.length];
  Color tintFor(String icon) => tintOf(categoryOf[icon]!);

  /// Shows and saves every icon in plain black.
  bool get blackIcons => _black;
  set blackIcons(bool v) => _set(() => _black = v);

  /// The color an icon is painted and saved in.
  Color colorFor(String icon) => _black ? black : tintFor(icon);

  /// The icon shown in the inspector.
  String get selected => _selected;
  set selected(String v) => _set(() => _selected = v);

  /// The animated picture shown beside its page.
  SoftLottieInfo get lottie => _lottie;
  set lottie(SoftLottieInfo v) => _set(() => _lottie = v);

  /// Replaces the violet in animated pictures, or null to keep it.
  Color? get lottieColor => _lottieColor;
  set lottieColor(Color? v) => _set(() => _lottieColor = v);

  /// The splash screen shown beside its page.
  SoftSplashAnimation get splash => _splash;
  set splash(SoftSplashAnimation v) => _set(() => _splash = v);

  Color get splashColor => _splashColor;
  set splashColor(Color v) => _set(() => _splashColor = v);

  bool get dark => _dark;
  set dark(bool v) => _set(() => _dark = v);

  String get query => _query;
  set query(String v) => _set(() {
        _query = v;
        if (v.isNotEmpty) _tab = 0;
      });

  String? get category => _category;
  set category(String? v) => _set(() {
        _category = v;
        _tab = 0;
      });

  int countIn(String category) =>
      catalog.where((e) => e.category == category).length;

  bool isSaved(String name) => _saved.contains(name);
  void toggleSaved(String name) =>
      _set(() => _saved.remove(name) || _saved.add(name));

  List<SoftIconInfo> get saved =>
      catalog.where((e) => _saved.contains(e.name)).toList();

  List<SoftIconInfo> get results {
    if (_query.isEmpty && _category == null) return _mixed;
    final words = _query.trim().toLowerCase().split(RegExp(r'[\s_]+'));
    return catalog.where((e) {
      if (_category != null && e.category != _category) return false;
      final text = '${e.name} ${e.category}';
      return words.every(text.contains);
    }).toList();
  }

  void _set(VoidCallback change) {
    change();
    notifyListeners();
  }
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child})
      : super(notifier: state);

  static AppState of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
}

/// Surface and text colors for each theme.
class Palette {
  const Palette._(
      this.page, this.surface, this.raised, this.line, this.text, this.muted);

  final Color page;
  final Color surface;
  final Color raised;
  final Color line;
  final Color text;
  final Color muted;

  static const dark = Palette._(
      Color(0xFF0B0B1F),
      Color(0xFF16162E),
      Color(0xFF22223F),
      Color(0xFF28284A),
      Color(0xFFF7F6FF),
      Color(0xFFA9A8CB));
  static const light = Palette._(
      Color(0xFFF3F2FC),
      Color(0xFFFFFFFF),
      Color(0xFFE9E7F9),
      Color(0xFFDFDCF3),
      Color(0xFF17152E),
      Color(0xFF5F5C80));

  static Palette of(BuildContext context) =>
      AppScope.of(context).dark ? dark : light;

  /// Colors for a tile that holds an icon. Black icons need a light one.
  static Palette tile(BuildContext context) =>
      AppScope.of(context).blackIcons ? light : of(context);
}

/// Geist is a variable font, so weight is set on its axis. That avoids the
/// smeared fake bold browsers draw when a weight is missing.
TextStyle type(double size,
    {double weight = 400,
    Color? color,
    double tracking = 0,
    double? height,
    bool mono = false}) {
  return TextStyle(
    fontFamily: mono ? 'GeistMono' : 'Geist',
    fontSize: size,
    fontVariations: [FontVariation('wght', weight)],
    letterSpacing: tracking,
    height: height,
    color: color,
  );
}
