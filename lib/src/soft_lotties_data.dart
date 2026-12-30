// GENERATED CODE - DO NOT MODIFY BY HAND
// Run `node tool/build_lottie.mjs` to regenerate.

/// One animated picture, saved as a Lottie file.
class SoftLottieInfo {
  const SoftLottieInfo(
      this.name, this.group, this.duration, this.rest, this.hasColor);

  /// The name of the file, such as `rocket_launch`.
  final String name;

  /// What it is about, such as `khmer` or `shopping`.
  final String group;

  /// How long one round takes.
  final Duration duration;

  /// The moment, from 0 to 1, when everything is in place. A still picture
  /// shows it, and a limited number of rounds ends on it.
  final double rest;

  /// Whether `SoftLottie.color` changes it. Some pictures have no violet.
  final bool hasColor;

  /// Path of the Lottie file in this package.
  String get asset => 'assets/lottie/$name.json';

  /// Path to load the file with from an app, such as with `rootBundle`.
  String get key => 'packages/soft_icons_flutter/$asset';
}

/// Every animated picture in this package. Play one with `SoftLottie`.
abstract final class SoftLotties {
  static const analytics = SoftLottieInfo(
      'analytics', 'work', Duration(milliseconds: 4400), 0.8, true);
  static const angkorSunrise = SoftLottieInfo(
      'angkor_sunrise', 'khmer', Duration(milliseconds: 6000), 0.5, false);
  static const cardPayment = SoftLottieInfo(
      'card_payment', 'money', Duration(milliseconds: 4400), 0.8, true);
  static const cashBack = SoftLottieInfo(
      'cash_back', 'money', Duration(milliseconds: 3200), 0.5, true);
  static const chatPhone = SoftLottieInfo(
      'chat_phone', 'message', Duration(milliseconds: 5000), 0.84, true);
  static const checklist = SoftLottieInfo(
      'checklist', 'work', Duration(milliseconds: 5000), 0.82, true);
  static const cloudUpload = SoftLottieInfo(
      'cloud_upload', 'work', Duration(milliseconds: 3600), 0.42, true);
  static const deliveryVan = SoftLottieInfo(
      'delivery_van', 'travel', Duration(milliseconds: 2400), 0.5, true);
  static const giftOpen = SoftLottieInfo(
      'gift_open', 'shopping', Duration(milliseconds: 4000), 0.74, true);
  static const helloWave = SoftLottieInfo(
      'hello_wave', 'account', Duration(milliseconds: 3600), 0.6, true);
  static const lotusBloom = SoftLottieInfo(
      'lotus_bloom', 'khmer', Duration(milliseconds: 4800), 0.5, false);
  static const mapRoute = SoftLottieInfo(
      'map_route', 'travel', Duration(milliseconds: 4000), 0.8, true);
  static const movieNight = SoftLottieInfo(
      'movie_night', 'movie', Duration(milliseconds: 3600), 0.22, false);
  static const notification = SoftLottieInfo(
      'notification', 'message', Duration(milliseconds: 3000), 0.8, false);
  static const offline = SoftLottieInfo(
      'offline', 'empty', Duration(milliseconds: 4000), 0.5, true);
  static const rating = SoftLottieInfo(
      'rating', 'result', Duration(milliseconds: 4400), 0.86, true);
  static const robotError = SoftLottieInfo(
      'robot_error', 'result', Duration(milliseconds: 4000), 0.5, false);
  static const rocketLaunch = SoftLottieInfo(
      'rocket_launch', 'startup', Duration(milliseconds: 3000), 0.5, true);
  static const sampeah = SoftLottieInfo(
      'sampeah', 'khmer', Duration(milliseconds: 4400), 0.42, false);
  static const searching = SoftLottieInfo(
      'searching', 'empty', Duration(milliseconds: 4800), 0.5, false);
  static const secureLock = SoftLottieInfo(
      'secure_lock', 'account', Duration(milliseconds: 4400), 0.78, true);
  static const shoppingCart = SoftLottieInfo(
      'shopping_cart', 'shopping', Duration(milliseconds: 4000), 0.66, true);
  static const success = SoftLottieInfo(
      'success', 'result', Duration(milliseconds: 3200), 0.74, true);
  static const tukTuk = SoftLottieInfo(
      'tuk_tuk', 'khmer', Duration(milliseconds: 2400), 0.5, false);
  static const workingLaptop = SoftLottieInfo(
      'working_laptop', 'work', Duration(milliseconds: 4800), 0.8, true);

  static const List<SoftLottieInfo> all = [
    analytics,
    angkorSunrise,
    cardPayment,
    cashBack,
    chatPhone,
    checklist,
    cloudUpload,
    deliveryVan,
    giftOpen,
    helloWave,
    lotusBloom,
    mapRoute,
    movieNight,
    notification,
    offline,
    rating,
    robotError,
    rocketLaunch,
    sampeah,
    searching,
    secureLock,
    shoppingCart,
    success,
    tukTuk,
    workingLaptop,
  ];
}
