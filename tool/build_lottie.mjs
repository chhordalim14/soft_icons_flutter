// Writes assets/lottie/*.json and lib/src/soft_lotties_data.dart.
//
//   node tool/build_lottie.mjs
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { Scene } from './lottie/kit.mjs';
import * as places from './lottie/scenes_places.mjs';
import * as screens from './lottie/scenes_screens.mjs';
import * as people from './lottie/scenes_people.mjs';

// Where each round looks finished: the frame shown at rest.
const REST = {
  success: 0.74, gift_open: 0.74, checklist: 0.82, map_route: 0.8, card_payment: 0.8, rating: 0.86, secure_lock: 0.78, analytics: 0.8,
  chat_phone: 0.84, notification: 0.8, shopping_cart: 0.66, hello_wave: 0.6, sampeah: 0.42, working_laptop: 0.8, movie_night: 0.22, cloud_upload: 0.42,
};

const root = new URL('..', import.meta.url);
const out = new URL('assets/lottie/', root);
mkdirSync(out, { recursive: true });
const scenes = Object.entries({ ...places, ...screens, ...people }).map(([name, make]) => {
  const [group, seconds, draw] = make();
  const scene = new Scene(seconds);
  draw(scene);
  const json = JSON.stringify(scene.toJson(name));
  return { name, group, seconds, json };
}).sort((a, b) => (a.name < b.name ? -1 : 1));

for (const f of readdirSync(out)) if (f.endsWith('.json') && !scenes.some((s) => `${s.name}.json` === f)) rmSync(new URL(f, out));
for (const s of scenes) writeFileSync(new URL(`${s.name}.json`, out), s.json);

const camel = (n) => n.replace(/_(\w)/g, (_, c) => c.toUpperCase());
writeFileSync(new URL('lib/src/soft_lotties_data.dart', root), `// GENERATED CODE - DO NOT MODIFY BY HAND
// Run \`node tool/build_lottie.mjs\` to regenerate.

/// One animated picture, saved as a Lottie file.
class SoftLottieInfo {
  const SoftLottieInfo(this.name, this.group, this.duration, this.rest, this.hasColor);

  /// The name of the file, such as \`rocket_launch\`.
  final String name;

  /// What it is about, such as \`khmer\` or \`shopping\`.
  final String group;

  /// How long one round takes.
  final Duration duration;

  /// The moment, from 0 to 1, when everything is in place. A still picture
  /// shows it, and a limited number of rounds ends on it.
  final double rest;

  /// Whether \`SoftLottie.color\` changes it. Some pictures have no violet.
  final bool hasColor;

  /// Path of the Lottie file in this package.
  String get asset => 'assets/lottie/$name.json';

  /// Path to load the file with from an app, such as with \`rootBundle\`.
  String get key => 'packages/soft_icons_flutter/$asset';
}

/// Every animated picture in this package. Play one with \`SoftLottie\`.
abstract final class SoftLotties {
${scenes.map((s) => `  static const ${camel(s.name)} =
      SoftLottieInfo('${s.name}', '${s.group}', Duration(milliseconds: ${Math.round(s.seconds * 1000)}), ${REST[s.name] ?? 0.5}, ${s.json.includes('"nm":"accent')});`).join('\n')}

  static const List<SoftLottieInfo> all = [
${scenes.map((s) => `    ${camel(s.name)},`).join('\n')}
  ];
}
`);
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(scenes.map((s) => `${s.name} ${kb(s.json.length)}`).join(', '));
console.log(`${scenes.length} animations, ${kb(scenes.reduce((n, s) => n + s.json.length, 0))}`);
