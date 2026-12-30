# SoftIcons Flutter

A Font Awesome-style Flutter icon package with soft, rounded monoline icons built from editable SVGs into a real TrueType icon font (`fonts/soft_icons.ttf`).

## Usage

Add this package to your Flutter app's `pubspec.yaml`:

```yaml
dependencies:
  soft_icons_flutter:
    path: ../soft_icons_flutter
```

Then import and use it just like `Icons` or `FontAwesomeIcons`:

```dart
import 'package:flutter/material.dart';
import 'package:soft_icons_flutter/soft_icons_flutter.dart';

// Regular (1.85px — exact screenshot style)
Icon(SoftIcons.home, size: 24, color: Color(0xFF181818))

// Light (1.35px)
Icon(SoftIconsLight.home, size: 24, color: Color(0xFF181818))

// Thin (0.90px hairline)
Icon(SoftIconsThin.home, size: 24, color: Color(0xFF181818))

// Solid variants for active states:
Icon(SoftIcons.homeSolid, size: 24, color: Color(0xFF181818))
```

## Available Weights
- **`SoftIcons`** (`fonts/soft_icons.ttf`) — Regular (`1.85px`), 175 icons (160 outline + 15 solid)
- **`SoftIconsLight`** (`fonts/soft_icons_light.ttf`) — Light (`1.35px`), 160 outline icons
- **`SoftIconsThin`** (`fonts/soft_icons_thin.ttf`) — Thin (`0.90px`), 160 outline icons

## Included Icons (175 across 12 categories)

- **Navigation & Core:** `home`, `cart`, `orders`, `profile`, `grid`, `dashboard`, `menu`, `menu_short`, `more_horiz`, `more_vert`, `compass`, `layers`, `list`
- **Arrows & Chevrons:** `arrow_left/right/up/down`, `chevron_left/right/up/down`, `arrow_swap`, `refresh`, `undo`, `redo`, `download`, `upload`, `share`, `external_link`
- **Actions & Feedback:** `search`, `plus`, `minus`, `close`, `check`, `plus_circle`, `minus_circle`, `check_circle`, `close_circle`, `info_circle`, `question_circle`, `warning`, `edit`, `trash`, `copy`, `filter`, `sliders`, `eye`, `eye_off`, `sort`, `bolt`, `sparkles`
- **E-Commerce & Finance:** `bag_plus`, `shopping_cart`, `tag`, `ticket`, `gift`, `wallet`, `credit_card`, `coins`, `dollar`, `percent`, `truck`, `box`, `store`, `bank`, `qr_code`
- **Social & Communication:** `heart`, `star`, `bookmark`, `bell`, `bell_off`, `chat`, `chat_dots`, `mail`, `send`, `phone`, `thumbs_up`, `users`, `user_plus`, `user_check`, `globe`, `link`
- **Media & Camera:** `camera`, `image`, `video`, `mic`, `mic_off`, `music`, `volume`, `volume_off`, `play`, `pause`, `stop`, `headphones`
- **Location, Time & Weather:** `location`, `map`, `navigation_arrow`, `calendar`, `clock`, `alarm`, `flag`, `sun`, `moon`, `cloud`, `car`, `plane`
- **System, Security & Files:** `settings`, `lock`, `unlock`, `shield`, `shield_check`, `key`, `file`, `file_text`, `folder`, `paperclip`, `wifi`, `battery`, `power`, `logout`, `login`, `code`, `pin`, `headphones_support`
- **Movie & Cinema:** `film`, `clapperboard`, `popcorn`, `tv`, `projector`, `ticket_movie`, `subtitles`, `skip_back`, `skip_forward`, `fullscreen`, `cinema_seat`, `trophy`, `cinema`, `cinema_screen`
- **Books & Reading:** `book`, `book_open`, `library`, `bookshelf`, `notebook`, `quote`, `glasses`, `highlighter`, `bookmark_plus`, `book_heart`, `audiobook`, `book_audio`
- **Podcast & Audio:** `podcast`, `radio`, `waveform`, `mic_stand`, `broadcast`, `cassette`, `playlist`, `rewind`, `fast_forward`, `rss_feed`
- **Solid Active Variants:** `home_solid`, `cart_solid`, `orders_solid`, `profile_solid`, `heart_solid`, `star_solid`, `bookmark_solid`, `bell_solid`, `chat_solid`, `location_solid`, `shield_solid`, `grid_solid`, `film_solid`, `book_solid`, `podcast_solid`

Open `preview.html` in any browser to search, filter by category, resize, and click-to-copy Dart usage.

## Adding Your Own Icons

1. Drop a new `24x24` SVG file into `assets/svg/` (stroke or fill).
   - Stroke SVGs with `stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"` match the built-in style.
2. Run the zero-dependency Node builder:
   ```bash
   node tool/build_icons.mjs
   ```
   This automatically expands strokes into TrueType outlines and regenerates:
   - `fonts/soft_icons.ttf`
   - `lib/src/soft_icons_data.dart`
   - `assets/svg_outlined/*.svg` (filled single-color SVGs ready for IcoMoon / FlutterIcon / Fontello)
   - `preview.html` (open in any browser to preview every glyph)
3. Run `flutter test` to verify the package.
