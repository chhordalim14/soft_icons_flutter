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

// Regular (1.85px outline) and Solid (filled) — a natural pair for inactive / active states
Icon(SoftIcons.home, size: 24)
Icon(SoftIconsSolid.home, size: 24)

// Other weights
Icon(SoftIconsLight.home, size: 24) // 1.35px
Icon(SoftIconsThin.home, size: 24)  // 0.90px
Icon(SoftIconsBold.home, size: 24)  // 2.40px

// Specialty styles
Icon(SoftIconsSharp.home, size: 24)     // square corners, flat ends (1.85px)
Icon(SoftIconsSlab.home, size: 24)      // airy, tight corners (1.40px)
Icon(SoftIconsSlabPress.home, size: 24) // letterpress: fine sides, heavy base
Icon(SoftIconsPixel.home, size: 24)     // pixel art on a 19x19 grid
Icon(SoftIconsSketch.home, size: 24)    // hand-drawn pencil
Icon(SoftIconsClean.home, size: 24)     // modern minimal outline (1.40px)
Icon(SoftIconsTile.home, size: 48)      // app-icon tile; the picture is see-through

// Duotone: two layers, two colors
SoftDuotoneIcon(
  SoftIconsDuotone.home,
  size: 24,
  primaryColor: Color(0xFF183153),
  secondaryColor: Color(0xFF3B82F6), // defaults to primaryColor
  secondaryOpacity: 0.35,
)
```

## Animations

`SoftAnimatedIcon` moves any icon in any style. The first eight animations follow Font Awesome's timing.

```dart
// Moves on its own
SoftAnimatedIcon(
  animation: SoftIconAnimation.beat,
  child: Icon(SoftIconsSolid.heart),
)

// Rings, rests 3 seconds, rings again
SoftAnimatedIcon(
  animation: SoftIconAnimation.swing,
  pause: Duration(seconds: 3),
  child: Icon(SoftIcons.bell),
)

// Plays once per tap. Wrap the whole button so every tap counts.
SoftAnimatedIcon(
  animation: SoftIconAnimation.pop,
  trigger: SoftIconTrigger.tap,
  child: IconButton(onPressed: like, icon: Icon(SoftIcons.heart)),
)
```

| Animation | Font Awesome | Good for |
| --- | --- | --- |
| `beat` | `fa-beat` | Likes |
| `fade` | `fa-fade` | Live, recording |
| `beatFade` | `fa-beat-fade` | Tips, soft alerts |
| `bounce` | `fa-bounce` | Fun moments, "look here" |
| `flip` | `fa-flip` | Coins, rewards |
| `shake` | `fa-shake` | Alarms, warnings |
| `spin` | `fa-spin` | Gears, refresh (`reverse: true` for `fa-spin-reverse`) |
| `spinPulse` | `fa-spin-pulse` | Loaders |
| `swing` | extra | Bells, lamps, lanterns |
| `float` | extra | Clouds, empty screens |
| `pop` | extra | Taps |
| `nudge` | extra | Arrows, "next" buttons |

| Option | Default | What it does |
| --- | --- | --- |
| `trigger` | `loop` | `loop`, `hover` (mouse) or `tap` |
| `playing` | `true` | `false` finishes the round, then stops |
| `duration` | 0.5 to 3s | Length of one round |
| `delay` | none | Wait before the first round |
| `pause` | none | Rest between rounds |
| `repeat` | endless, or 1 for `tap` | Number of rounds |
| `reverse` | `false` | Plays backwards |
| `strength` | `1` | Size of the movement; spins and flips always turn fully |

Icons stay still when `MediaQuery.disableAnimations` is on (the reduced motion setting on phones).

## Lottie Pictures

`SoftLottie` plays 25 colorful animated pictures. They are standard Lottie files in `assets/lottie/`, so they also work on websites, in native apps and in design tools that open Lottie.

```dart
// Plays forever
SoftLottie(SoftLotties.rocketLaunch, width: 280)

// Plays once, stays on the finished picture, then calls back
SoftLottie(SoftLotties.success, width: 240, repeat: 1, onFinished: goHome)

// Your brand color instead of violet
SoftLottie(SoftLotties.giftOpen, width: 280, color: Color(0xFF2F7BFF))
```

| Group | Pictures |
| --- | --- |
| Account | `helloWave`, `secureLock` |
| Empty | `offline`, `searching` |
| Khmer | `angkorSunrise`, `lotusBloom`, `sampeah`, `tukTuk` |
| Message | `chatPhone`, `notification` |
| Money | `cardPayment`, `cashBack` |
| Movie | `movieNight` |
| Result | `rating`, `robotError`, `success` |
| Shopping | `giftOpen`, `shoppingCart` |
| Startup | `rocketLaunch` |
| Travel | `deliveryVan`, `mapRoute` |
| Work | `analytics`, `checklist`, `cloudUpload`, `workingLaptop` |

| Option | Default | What it does |
| --- | --- | --- |
| `width`, `height` | the space it gets | Size; pictures are 4 wide by 3 high |
| `color` | violet | Replaces the violet parts. Pictures where `hasColor` is false have none |
| `playing` | `true` | `false` pauses |
| `repeat` | endless | Number of rounds |
| `speed` | `1` | `2` is twice as fast |
| `onFinished` | none | Called after the last round |
| `semanticLabel` | none | Text for screen readers |

With reduced motion on, the finished picture is shown without moving. The files add about 1 MB to an app before compression. They are drawn for light backgrounds, so put them on a light card in dark mode.

To change or add one, edit the scenes in `tool/lottie/` and run `node tool/build_lottie.mjs`.

## Splash Screens

`SoftSplash` shows your logo and app name with an animation, then opens into your app. Use it as `home`:

```dart
MaterialApp(
  home: SoftSplash(
    animation: SoftSplashAnimation.cinema,
    logo: Image.asset('assets/logo.png'), // or Icon(SoftIconsSolid.rocket)
    title: 'My App',
    color: Color(0xFF6C5CE7),
    child: HomePage(),
  ),
)
```

| Animation | What happens | Seconds |
| --- | --- | --- |
| `pop` | Rings and confetti; a circle opens the app | 2.9 |
| `wave` | Waves fill the screen, then drain | 3.3 |
| `orbit` | Icons circle around and become your logo | 3.9 |
| `launch` | The logo takes off into the stars | 3.5 |
| `cinema` | Film countdown, spotlights, then the curtain opens | 4.8 |
| `angkor` | The sun rises behind Angkor Wat | 3.9 |
| `lotus` | A lotus opens around the logo | 3.7 |
| `minimal` | One thin ring on a plain background | 2.4 |

| Option | Default | What it does |
| --- | --- | --- |
| `title`, `subtitle` | none | Text under the logo, in any language |
| `titleStyle` | your app's look | Font of the text |
| `color` | violet | Brand color; the other colors are made from it. `angkor` keeps its sunrise |
| `background` | white | Background of `minimal` |
| `logoBox` | `true` | White rounded square behind the logo. Turn it off if the logo has its own shape |
| `until` | none | A `Future` to wait for, such as loading settings. `child` is built after it |
| `speed` | `1` | `1.5` is one and a half times as fast |
| `onFinished` | none | Called when the app is fully visible |

Create the `until` future once, in `main` or `initState`, not in `build`. With reduced motion on, the splash is a short still picture.

**The launch screen before Flutter starts.** Android and iOS show their own plain screen for a moment first. Give it the color from `SoftSplash.firstColor(animation, color: ...)`, for example with the `flutter_native_splash` package, so there is no white flash. The Splash page of the example app shows this color.

## Available Styles

All styles share the same codepoints, so `home` is the same character in every font.

| Class | Font | Look | Icons |
| --- | --- | --- | --- |
| `SoftIcons` | `soft_icons.ttf` | Regular outline, 1.85px | 1164 (1000 outline + 164 `*Solid`) |
| `SoftIconsSolid` | `soft_icons_solid.ttf` | Filled silhouettes with knocked-out details | 1000 |
| `SoftIconsLight` | `soft_icons_light.ttf` | Outline, 1.35px | 1000 |
| `SoftIconsThin` | `soft_icons_thin.ttf` | Outline, 0.90px | 1000 |
| `SoftIconsBold` | `soft_icons_bold.ttf` | Outline, 2.40px | 1000 |
| `SoftIconsSharp` | `soft_icons_sharp.ttf` | Square corners and flat ends, 1.85px | 1000 |
| `SoftIconsSlab` | `soft_icons_slab.ttf` | Tight corners, 1.40px | 1000 |
| `SoftIconsSlabPress` | `soft_icons_slab_press.ttf` | Fine sides over a heavy pressed base | 1000 |
| `SoftIconsPixel` | `soft_icons_pixel.ttf` | One-pixel lines on a 19x19 grid | 1000 |
| `SoftIconsSketch` | `soft_icons_sketch.ttf` | Pencil line with a loose second stroke | 1000 |
| `SoftIconsClean` | `soft_icons_clean.ttf` | Modern minimal outline, 1.40px, without small inner details | 1000 |
| `SoftIconsTile` | `soft_icons_tile.ttf` | App-icon tile: the icon cut out of a rounded square | 1000 |
| `SoftIconsDuotone` | `soft_icons_duotone.ttf` + `soft_icons_duotone_primary.ttf` | Line layer over a translucent body, drawn with `SoftDuotoneIcon` | 1000 |

Release builds keep only the glyphs you use from each style. A style you never use is still bundled whole (0.2–1.1 MB each), so delete its `family` entry from this package's `pubspec.yaml` if app size matters.

## Included Icons (1164 across 51 categories)

Plus **17 new Pro+-inspired categories**: `accessibility`, `hands`, `shapes`, `tools`, `science`, `clothing`, `transportation`, `sports`, `charts`, `files`, `kitchen`, `holidays`, `communication`, `energy`, `time`, `arrows_pro`, and `player`, along with 54 bonus solid variants (164 total solid icons).

- **Navigation & Core** (13): `home`, `cart`, `orders`, `profile`, `grid`, `dashboard`, `menu`, `menu_short`, `more_horiz`, `more_vert`, `compass`, `layers`, `list`
- **Arrows & Chevrons** (16): `arrow_left`, `arrow_right`, `arrow_up`, `arrow_down`, `chevron_left`, `chevron_right`, `chevron_up`, `chevron_down`, `arrow_swap`, `refresh`, `undo`, `redo`, `download`, `upload`, `share`, `external_link`
- **Actions** (56): `search`, `plus`, `minus`, `close`, `check`, `plus_circle`, `minus_circle`, `check_circle`, `close_circle`, `info_circle`, `question_circle`, `warning`, `edit`, `trash`, `copy`, `filter`, `sliders`, `eye`, `eye_off`, `sort`, `bolt`, `sparkles`, `save`, `archive`, `history`, `timer`, `hourglass`, `calendar_plus`, `calendar_check`, `calendar_x`, `file_plus`, `file_check`, `file_x`, `file_code`, `file_image`, `folder_plus`, `folder_check`, `folder_open`, `clipboard`, `clipboard_check`, `link_off`, `ban`, `loader`, `toggle_on`, `toggle_off`, `repeat`, `shuffle`, `arrow_up_right`, `arrow_down_left`, `arrow_right_circle`, `arrow_up_circle`, `chevrons_left`, `chevrons_right`, `chevrons_up_down`, `cursor`, `tap`
- **Commerce & Finance** (24): `bag_plus`, `shopping_cart`, `tag`, `ticket`, `gift`, `wallet`, `credit_card`, `coins`, `dollar`, `percent`, `truck`, `box`, `store`, `bank`, `qr_code`, `basket`, `barcode`, `discount`, `hanger`, `tshirt`, `sneaker`, `diamond`, `cash`, `cart_check`
- **Social** (42): `heart`, `star`, `bookmark`, `bell`, `bell_off`, `chat`, `chat_dots`, `mail`, `send`, `phone`, `thumbs_up`, `users`, `user_plus`, `user_check`, `globe`, `link`, `smile`, `laugh`, `sad`, `neutral`, `wink`, `love_eyes`, `thumbs_down`, `heart_broken`, `chat_heart`, `chat_plus`, `chats`, `at_sign`, `bell_ring`, `bell_badge`, `chat_badge`, `inbox`, `mail_open`, `reply`, `forward`, `megaphone`, `poll`, `party`, `user_minus`, `user_x`, `user_circle`, `baby`
- **Media** (26): `camera`, `image`, `video`, `mic`, `mic_off`, `music`, `volume`, `volume_off`, `play`, `pause`, `stop`, `headphones`, `images`, `camera_off`, `video_off`, `camera_flip`, `aperture`, `vinyl`, `equalizer`, `picture_in_picture`, `live`, `volume_low`, `play_circle`, `pause_circle`, `guitar`, `piano`
- **Location** (12): `location`, `map`, `navigation_arrow`, `calendar`, `clock`, `alarm`, `flag`, `sun`, `moon`, `cloud`, `car`, `plane`
- **System** (18): `settings`, `lock`, `unlock`, `shield`, `shield_check`, `key`, `file`, `file_text`, `folder`, `paperclip`, `wifi`, `battery`, `power`, `logout`, `login`, `code`, `pin`, `headphones_support`
- **Movie & Cinema** (52): `film`, `clapperboard`, `popcorn`, `tv`, `projector`, `ticket_movie`, `subtitles`, `skip_back`, `skip_forward`, `fullscreen`, `cinema_seat`, `trophy`, `cinema`, `cinema_screen`, `clapperboard_open`, `trailer`, `watchlist`, `watched`, `coming_soon`, `showtime`, `film_heart`, `film_star`, `film_download`, `film_search`, `film_roll`, `remote_control`, `tickets`, `seat_select`, `seat_map`, `marquee`, `theater_curtain`, `spotlight`, `movie_projector`, `director_chair`, `glasses_3d`, `soda_cup`, `award_statue`, `age_13`, `age_18`, `theater_masks`, `comedy`, `drama`, `action`, `horror`, `sci_fi`, `romance`, `crime`, `mystery`, `fantasy`, `western`, `kids`, `documentary`
- **Khmer Icons** (114): `angkor_wat`, `prasat`, `bayon_face`, `stupa`, `pagoda`, `khmer_house`, `naga`, `apsara`, `apsara_crown`, `buddha`, `monk`, `sampeah`, `incense`, `kbach`, `star_lantern`, `lotus`, `romduol`, `sugar_palm`, `rice_stalk`, `elephant`, `roneat`, `khmer_drum`, `chapei`, `gong_circle`, `racing_boat`, `tuk_tuk`, `ox_cart`, `krama`, `amok`, `coconut`, `riel`, `khmer_letter`, `cambodia_flag`, `banteay_srei`, `ta_prohm`, `angkor_gate`, `royal_palace`, `independence_monument`, `central_market`, `wat_phnom`, `spirit_house`, `floating_house`, `stone_lion`, `hanuman`, `yeak`, `garuda`, `devata`, `sbek_thom`, `royal_umbrella`, `palm_leaf_book`, `apsara_hand`, `buddha_head`, `alms_bowl`, `temple_bell`, `baisey`, `jasmine_garland`, `water_lantern`, `kouprey`, `water_buffalo`, `giant_ibis`, `irrawaddy_dolphin`, `giant_catfish`, `crocodile`, `gecko`, `village_rooster`, `frangipani`, `lotus_bud`, `lotus_pod`, `bamboo_stalk`, `banana_leaf`, `rice_field`, `mango`, `durian`, `mangosteen`, `rambutan`, `dragon_fruit`, `banana_bunch`, `jackfruit`, `palm_fruit`, `kampot_pepper`, `num_ansom`, `num_banh_chok`, `grilled_fish`, `bamboo_rice`, `iced_coffee_bag`, `sugarcane`, `tro`, `sralai`, `khloy`, `takhe`, `chhing`, `skor_thom`, `khmer_gong`, `khmer_harp`, `khmer_kite`, `kun_khmer`, `shuttlecock`, `silver_bowl`, `remork`, `cyclo`, `fishing_boat`, `fish_trap`, `bamboo_basket`, `stone_mortar`, `clay_stove`, `clay_pot`, `water_jar`, `silk_loom`, `sampot`, `palm_hat`, `hammock`, `oil_lamp`, `ox_plow`, `cambodia_map`
- **Books & Reading** (12): `book`, `book_open`, `library`, `bookshelf`, `notebook`, `quote`, `glasses`, `highlighter`, `bookmark_plus`, `book_heart`, `audiobook`, `book_audio`
- **Podcast & Audio** (10): `podcast`, `radio`, `waveform`, `mic_stand`, `broadcast`, `cassette`, `playlist`, `rewind`, `fast_forward`, `rss_feed`
- **Solid Active Variants** (110): `film_solid`, `book_solid`, `podcast_solid`, `home_solid`, `cart_solid`, `orders_solid`, `profile_solid`, `heart_solid`, `star_solid`, `bookmark_solid`, `bell_solid`, `chat_solid`, `location_solid`, `shield_solid`, `grid_solid`, `dashboard_solid`, `compass_solid`, `layers_solid`, `map_solid`, `check_circle_solid`, `close_circle_solid`, `plus_circle_solid`, `minus_circle_solid`, `info_circle_solid`, `question_circle_solid`, `warning_solid`, `edit_solid`, `trash_solid`, `eye_solid`, `bolt_solid`, `sparkles_solid`, `sparkle_solid`, `bag_plus_solid`, `shopping_cart_solid`, `tag_solid`, `ticket_solid`, `gift_solid`, `wallet_solid`, `credit_card_solid`, `truck_solid`, `box_solid`, `store_solid`, `chat_dots_solid`, `mail_solid`, `send_solid`, `phone_solid`, `thumbs_up_solid`, `thumbs_down_solid`, `users_solid`, `user_circle_solid`, `camera_solid`, `image_solid`, `video_solid`, `mic_solid`, `music_solid`, `volume_solid`, `headphones_solid`, `play_solid`, `pause_solid`, `stop_solid`, `skip_back_solid`, `skip_forward_solid`, `play_circle_solid`, `pause_circle_solid`, `calendar_solid`, `clock_solid`, `flag_solid`, `sun_solid`, `moon_solid`, `cloud_solid`, `plane_solid`, `navigation_arrow_solid`, `settings_solid`, `lock_solid`, `unlock_solid`, `shield_check_solid`, `file_text_solid`, `folder_solid`, `pin_solid`, `trophy_solid`, `clapperboard_solid`, `ticket_movie_solid`, `rocket_solid`, `robot_solid`, `light_bulb_solid`, `coffee_solid`, `briefcase_solid`, `chart_bar_solid`, `chart_pie_solid`, `crown_solid`, `diamond_solid`, `graduation_cap_solid`, `smile_solid`, `laugh_solid`, `sad_solid`, `fire_solid`, `leaf_solid`, `droplet_solid`, `paw_solid`, `gamepad_solid`, `ghost_solid`, `dice_solid`, `megaphone_solid`, `inbox_solid`, `save_solid`, `archive_solid`, `building_solid`, `bed_solid`, `bus_solid`, `cursor_solid`
- **AI & Smart** (12): `sparkle`, `magic_wand`, `robot`, `brain`, `chip`, `chat_sparkle`, `search_sparkle`, `image_sparkle`, `atom`, `infinity`, `light_bulb`, `rocket`
- **Developer** (17): `terminal`, `code_block`, `braces`, `bug`, `git_branch`, `git_merge`, `git_commit`, `git_pull_request`, `database`, `server`, `cloud_upload`, `cloud_download`, `cloud_check`, `cloud_off`, `puzzle`, `webhook`, `hashtag`
- **Devices** (21): `smartphone`, `tablet`, `laptop`, `monitor`, `keyboard`, `mouse`, `printer`, `smartwatch`, `speaker`, `webcam`, `router`, `usb`, `bluetooth`, `cast`, `sim_card`, `battery_full`, `battery_low`, `battery_charging`, `wifi_off`, `signal`, `plug`
- **Health & Fitness** (14): `pulse`, `heart_pulse`, `medical_cross`, `first_aid`, `pill`, `syringe`, `stethoscope`, `thermometer`, `bandage`, `dna`, `tooth`, `dumbbell`, `mask`, `body_scale`
- **Food & Drink** (18): `coffee`, `takeaway_cup`, `utensils`, `burger`, `pizza`, `cake`, `ice_cream`, `donut`, `cookie`, `apple`, `cherry`, `egg_fried`, `noodle_bowl`, `wine`, `beer`, `cocktail`, `water_bottle`, `chef_hat`
- **Travel & Places** (21): `bus`, `train`, `bicycle`, `scooter`, `ship`, `anchor`, `fuel`, `parking`, `traffic_light`, `luggage`, `passport`, `tent`, `mountain`, `beach`, `steering_wheel`, `route`, `signpost`, `hotel`, `building`, `hospital`, `castle`
- **Weather** (14): `cloud_sun`, `cloud_rain`, `cloud_snow`, `cloud_lightning`, `fog`, `wind`, `snowflake`, `droplet`, `umbrella`, `rainbow`, `sunrise`, `sunset`, `moon_stars`, `tornado`
- **Nature & Animals** (14): `leaf`, `sprout`, `tree`, `pine_tree`, `flower`, `cactus`, `mushroom`, `fire`, `paw`, `cat`, `dog`, `fish`, `butterfly`, `recycle`
- **Home & Living** (12): `sofa`, `bed`, `lamp`, `bathtub`, `door`, `window`, `fan`, `air_conditioner`, `fridge`, `washing_machine`, `potted_plant`, `broom`
- **Business & Data** (21): `briefcase`, `chart_bar`, `chart_line`, `chart_pie`, `chart_donut`, `trending_up`, `trending_down`, `presentation`, `calculator`, `invoice`, `piggy_bank`, `safe`, `target`, `balance_scale`, `gavel`, `crown`, `medal`, `award`, `id_card`, `handshake`, `signature`
- **Education** (8): `graduation_cap`, `backpack`, `ruler`, `flask`, `test_tube`, `microscope`, `translate`, `school`
- **Editing & Layout** (27): `text`, `bold`, `italic`, `underline`, `strikethrough`, `align_left`, `align_center`, `align_right`, `list_numbered`, `checklist`, `palette`, `brush`, `paint_roller`, `crop`, `eraser`, `scissors`, `pen_tool`, `eyedropper`, `sidebar`, `columns`, `table`, `kanban`, `zoom_in`, `zoom_out`, `move`, `grip`, `exit_fullscreen`
- **Security** (9): `fingerprint`, `face_id`, `scan`, `password`, `shield_alert`, `shield_off`, `shield_user`, `incognito`, `cctv`
- **Gaming & Sport** (10): `gamepad`, `joystick`, `dice`, `ghost`, `sword`, `football`, `basketball`, `tennis_ball`, `spade`, `podium`

New in 0.11.0 (149 icons):

- **Animals** (27): `rabbit`, `panda`, `bear`, `fox`, `lion`, `tiger`, `koala`, `pig`, `cow`, `frog`, `owl`, `penguin`, `duck`, `chick`, `parrot`, `turtle`, `whale`, `shark`, `octopus`, `crab`, `jellyfish`, `snail`, `bee`, `ladybug`, `horse`, `sheep`, `deer`
- **Fruits & Vegetables** (17): `watermelon`, `strawberry`, `grapes`, `lemon`, `orange`, `pineapple`, `avocado`, `pear`, `peach`, `kiwi`, `carrot`, `corn`, `broccoli`, `tomato`, `chili_pepper`, `eggplant`, `onion`
- **More Food** (19): `sushi`, `sushi_roll`, `taco`, `croissant`, `bubble_tea`, `hot_dog`, `fries`, `sandwich`, `bread`, `cheese`, `salad_bowl`, `popsicle`, `lollipop`, `milk_carton`, `honey_jar`, `dumpling`, `cupcake`, `waffle`, `chocolate_bar`
- **Smart Home** (12): `smart_home`, `smart_lock`, `smart_bulb`, `thermostat`, `robot_vacuum`, `video_doorbell`, `smart_plug`, `smart_speaker`, `curtains`, `garage`, `ceiling_lamp`, `humidifier`
- **More Devices** (10): `vr_headset`, `drone`, `earbuds`, `power_bank`, `action_camera`, `e_reader`, `handheld_console`, `smart_ring`, `ring_light`, `tripod`
- **Finance** (16): `bitcoin`, `receipt`, `atm`, `candlestick_chart`, `money_bag`, `contactless_pay`, `refund`, `currency_exchange`, `money_transfer`, `gold_bars`, `savings_jar`, `hand_coin`, `tax`, `investment`, `donation`, `coin_stack`
- **Wellness** (12): `meditation`, `sleep`, `blood_drop`, `lungs`, `virus`, `hospital_bed`, `spa_stones`, `vitamins`, `kettlebell`, `water_glass`, `essential_oil`, `fitness_band`
- **More Places** (11): `hot_air_balloon`, `plane_takeoff`, `plane_landing`, `boarding_pass`, `island`, `cable_car`, `lighthouse`, `ferris_wheel`, `windmill`, `fountain`, `campfire`
- **Real Estate** (9): `apartment`, `house_key`, `house_heart`, `house_sale`, `floor_plan`, `swimming_pool`, `stairs`, `elevator`, `mailbox`
- **Creator Tools** (16): `reels`, `story`, `verified`, `gift_card`, `flash_sale`, `coupon`, `package_open`, `package_check`, `video_call`, `screen_record`, `ai_voice`, `ai_write`, `color_wheel`, `sticker`, `gif`, `livestream`

Open `preview.html` in any browser to search, filter by category, resize, and click-to-copy Dart usage.

## Color Icons

`SoftColorIcon` paints an icon with a soft gradient made from one color. With a solid icon, add the Duotone icon as `back` to fill the cut-out details with a pale tint.

```dart
SoftColorIcon(
  SoftIconsSolid.camera,
  back: SoftIconsDuotone.camera,
  size: 48,
  color: Color(0xFF7D9BFF),
)

SoftColorIcon(SoftIconsLight.camera, color: Color(0xFF7D9BFF)) // line styles
SoftColorIcon(SoftIconsTile.camera, size: 56, color: Color(0xFF7D9BFF)) // app-icon tile with a pale picture
```

## Downloading Icons

Both `preview.html` and the example app (in a browser) save icons as files:

- **SVG**: exact outlines on a 24x24 canvas. `preview.html` saves plain icons that use `currentColor`; the example app saves them with the gradient you see, or in plain black when **Black** is on. Duotone bodies use the category color.
- **PNG**: 1024x1024 with a clear background.
- **Moving SVG**: shown when a motion is picked. It animates in web pages; in Flutter, use `SoftAnimatedIcon`.
- **Lottie file**: a `.json` file from the example app's Lottie page, in the color you picked.
- **Download all**: one zip of SVGs in the current style, for all icons, one category, a search (`preview.html`) or your saved icons (example app).

## Adding Your Own Icons

1. Drop a new `24x24` SVG file into `assets/svg/` (stroke or fill).
   - Stroke SVGs with `stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"` match the built-in style.
   - To cut a gap or knock-out, use a standard `<mask>` with black shapes on a `<g mask="url(#id)">`; the builder turns it into real holes.
   - For finer inner lines, set `stroke-width` together with `data-scale` (for example `stroke-width="0.96" data-scale="0.52"`); they stay finer in every weight. The detailed icons are drawn this way with `tool/detail_pen.mjs`.
   - Add the name to the **end** of `order` in `assets/categories.json`. Order defines codepoints, so appending keeps existing icons stable.
   - The built-in artwork lives in `tool/generate_pack.mjs`, `tool/icons_extended.mjs`, `tool/icons_pro_plus.mjs`, `tool/icons_movie.mjs` and `tool/icons_khmer.mjs`, with detailed redrawings of real objects in `tool/icons_real.mjs`; running `node tool/generate_pack.mjs` rewrites `assets/svg/` and `categories.json` from them.
2. Run the zero-dependency Node builder:
   ```bash
   node tool/build_icons.mjs
   ```
   Pass style names to build only those, e.g. `node tool/build_icons.mjs regular solid`.
   This automatically expands strokes into TrueType outlines and regenerates:
   - `fonts/*.ttf` (one per style, two for Duotone)
   - `lib/src/*_data.dart`
   - `assets/svg_outlined/*.svg` (filled single-color SVGs ready for IcoMoon / FlutterIcon / Fontello)
   - `preview.html` (open in any browser to preview every glyph)
3. Run `flutter test` to verify the package.
