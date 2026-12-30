// Interactive catalog page for SoftIcons Flutter.
// Every category has a color of its own, the same ones the example app uses.

const TINTS = ['#ffc53d', '#a78bff', '#45dda4', '#ff9a4d', '#58c7ff', '#ff8fc8', '#bfe84f', '#7d9bff'];
const CATEGORY_TINTS = {
  khmer_icons: 0, movie: 1, food: 3, nature: 2, travel: 4, gaming: 5, holidays: 6, media: 7,
  animals: 3, fruits: 5, smart_home: 1, finance: 2, wellness: 4, real_estate: 0, creator: 7,
};

// The same animations as SoftAnimatedIcon in lib/src/soft_animated_icon.dart.
const MOTIONS = [
  ['beat', 'Beat', '1s ease-in-out'],
  ['bounce', 'Bounce', '1s cubic-bezier(0.28, 0.84, 0.42, 1)'],
  ['spin', 'Spin', '2s linear'],
  ['shake', 'Shake', '1s linear'],
  ['swing', 'Swing', '1s ease-in-out'],
  ['float', 'Float', '3s ease-in-out'],
  ['flip', 'Flip', '1s ease-in-out'],
  ['spinPulse', 'Pulse', '1s steps(8)'],
  ['pop', 'Pop', '0.5s ease-in-out'],
  ['nudge', 'Nudge', '1s ease-in-out'],
  ['fade', 'Fade', '1s cubic-bezier(0.4, 0, 0.6, 1)'],
  ['beatFade', 'Beat fade', '1s cubic-bezier(0.4, 0, 0.6, 1)'],
];
const MOTION_CSS = `
    @keyframes si-beat { 0%, 90%, 100% { transform: scale(1); } 45% { transform: scale(1.25); } }
    @keyframes si-bounce {
      0% { transform: none; }
      10% { transform: translateY(0) scale(1.1, 0.9); }
      30% { transform: translateY(-50%) scale(0.9, 1.1); }
      50% { transform: translateY(0) scale(1.05, 0.95); }
      57% { transform: translateY(-12.5%) scale(1); }
      64%, 100% { transform: translateY(0) scale(1); }
    }
    @keyframes si-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
    @keyframes si-spinPulse { from { transform: rotate(0); } to { transform: rotate(360deg); } }
    @keyframes si-shake {
      0% { transform: rotate(-15deg); } 4% { transform: rotate(15deg); }
      8%, 24% { transform: rotate(-18deg); } 12%, 28% { transform: rotate(18deg); }
      16% { transform: rotate(-22deg); } 20% { transform: rotate(22deg); }
      32% { transform: rotate(-12deg); } 36% { transform: rotate(12deg); }
      40%, 100% { transform: rotate(0); }
    }
    @keyframes si-swing {
      0%, 100% { transform: rotate(0); } 20% { transform: rotate(18deg); } 40% { transform: rotate(-14deg); }
      60% { transform: rotate(8deg); } 80% { transform: rotate(-5deg); }
    }
    @keyframes si-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-14%); } }
    @keyframes si-flip { 0%, 100% { transform: rotateY(0); } 50% { transform: rotateY(-180deg); } }
    @keyframes si-pop { 0%, 100% { transform: scale(1); } 30% { transform: scale(0.8); } 65% { transform: scale(1.22); } }
    @keyframes si-nudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(20%); } }
    @keyframes si-fade { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
    @keyframes si-beatFade { 0%, 100% { opacity: 0.4; transform: scale(1); } 50% { opacity: 1; transform: scale(1.125); } }
    #mStage .glyph-stack, .card:hover .glyph-stack {
      animation: var(--motion, none); transform-origin: var(--motion-origin, center);
    }
    .motion-pills { display: flex; flex-wrap: wrap; margin-top: 14px; }
    #mCodeOut { white-space: pre-wrap; }
    .modal-style-pills:empty { display: none; }
    .save-row { display: flex; flex-wrap: wrap; gap: 6px; }
    .save-btn {
      display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px 0 13px;
      border: 0; font: inherit; font-size: 13.5px; cursor: pointer;
    }
    .save-btn .sf-ui { font-size: 17px; }
    .save-btn:focus-visible { outline: 3px solid var(--text); outline-offset: 2px; }
    .save-btn:disabled { opacity: 0.6; cursor: progress; }
    .save-btn[hidden] { display: none; }
`;

/** Keyframes of one animation for a downloaded SVG: 24 units wide, no 3D. */
function motionFrames(key) {
  const start = MOTION_CSS.indexOf('{', MOTION_CSS.indexOf(`@keyframes si-${key} {`)) + 1;
  let depth = 1, end = start;
  while (depth) { const c = MOTION_CSS[end++]; depth += c === '{' ? 1 : c === '}' ? -1 : 0; }
  return MOTION_CSS.slice(start, end - 1)
    .replace(/\s+/g, ' ')
    .replace(/(translate[XY]\()(-?[\d.]+)%/g, (_, f, n) => `${f}${+(n * 0.24).toFixed(2)}px`)
    .replace('rotateY(-180deg)', 'scaleX(-1)').replace('rotateY(0)', 'scaleX(1)');
}

export function generatePreviewHtml(stylesData, layers = []) {
  const regular = stylesData[0];
  const duotone = stylesData.find((s) => s.key === 'duotone');
  const icons = regular.icons;
  const solidSet = new Set(icons.filter((x) => x.isSolid).map((x) => x.name.replace(/_solid$/, '')));
  const byName = new Map(icons.map((x) => [x.name, x]));
  const duoNames = new Set((duotone?.icons ?? []).map((x) => x.name));

  const catCounts = new Map();
  catCounts.set('all', icons.length);
  for (const ic of icons) {
    catCounts.set(ic.category, (catCounts.get(ic.category) ?? 0) + 1);
  }
  const cats = [...catCounts.keys()];
  const turns = ['khmer_icons', ...new Set(icons.filter((x) => !x.isSolid && x.category !== 'khmer_icons').map((x) => x.category))];
  const tintOf = (c) => (c === 'all' ? '#f7f6ff' : TINTS[CATEGORY_TINTS[c] ?? Math.max(0, turns.indexOf(c)) % TINTS.length]);
  const formatCat = (c) => c.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());

  const glyphOf = (name, fallback = '') => {
    const ic = byName.get(name);
    return ic ? String.fromCodePoint(ic.codepoint) : fallback;
  };

  // Sample icon next to each category in the Font Awesome-style sidebar
  const catIconMap = {
    all: 'grid',
    navigation: 'compass',
    arrows: 'arrow_right',
    actions: 'bolt',
    commerce: 'shopping_cart',
    social: 'heart',
    media: 'play_circle',
    location: 'location',
    system: 'settings',
    movie: 'film',
    khmer_icons: 'angkor_wat',
    books: 'book_open',
    podcast: 'podcast',
    solid: 'star_solid',
    ai: 'sparkles',
    developer: 'code',
    devices: 'laptop',
    health: 'heart_pulse',
    food: 'coffee',
    travel: 'plane',
    weather: 'cloud_sun',
    nature: 'leaf',
    living: 'sofa',
    business: 'briefcase',
    education: 'graduation_cap',
    editing: 'pen_tool',
    security: 'shield_check',
    gaming: 'gamepad',
    accessibility: 'universal_access',
    hands: 'hand_open',
    shapes: 'hexagon_shape',
    tools: 'wrench',
    science: 'flask',
    clothing: 'tshirt',
    transportation: 'car',
    sports: 'basketball',
    charts: 'chart_bar',
    files: 'folder',
    kitchen: 'utensils',
    holidays: 'gift',
    communication: 'chat_dots',
    energy: 'bolt_circle',
    time: 'clock',
    arrows_pro: 'arrow_swap',
    player: 'play_circle',
    animals: 'panda',
    fruits: 'strawberry',
    smart_home: 'smart_home',
    finance: 'money_bag',
    wellness: 'meditation',
    real_estate: 'house_key',
    creator: 'reels',
  };

  const fontFaces = [...stylesData, ...layers]
    .map(
      (st) => `@font-face {
      font-family: '${st.fontFamily}';
      src: url('data:font/ttf;base64,${st.ttfBase64}') format('truetype');
      font-weight: normal;
      font-style: normal;
    }`
    )
    .join('\n    ');

  // Font Awesome separation:
  //   Top horizontal tabs = FAMILIES (Classic, Duotone, Clean, Tile, Sharp, Slab, Pixel, Sketch)
  //   Left sidebar        = WEIGHTS/STYLES (Solid, Regular, Light, Thin, Bold)
  const FAMILIES = [
    { key: 'classic', label: 'Classic', defaultStyle: 'regular', fontFamily: 'SoftIcons', isDuo: false },
    { key: 'duotone', label: 'Duotone', defaultStyle: 'duotone', fontFamily: 'SoftIconsDuotonePrimary', isDuo: true },
    { key: 'clean', label: 'Clean', defaultStyle: 'clean', fontFamily: 'SoftIconsClean', isDuo: false },
    { key: 'tile', label: 'Tile', defaultStyle: 'tile', fontFamily: 'SoftIconsTile', isDuo: false },
    { key: 'sharp', label: 'Sharp', defaultStyle: 'sharp', fontFamily: 'SoftIconsSharp', isDuo: false },
    { key: 'slab', label: 'Slab', defaultStyle: 'slab', fontFamily: 'SoftIconsSlab', isDuo: false },
    { key: 'pixel', label: 'Pixel', defaultStyle: 'pixel', fontFamily: 'SoftIconsPixel', isDuo: false },
    { key: 'sketch', label: 'Sketch', defaultStyle: 'sketch', fontFamily: 'SoftIconsSketch', isDuo: false },
  ];

  const homeCh = glyphOf('home');
  const familyTabsHtml = FAMILIES
    .map((fam, i) => {
      const icoHtml = fam.isDuo
        ? `<span class="tab-glyph-stack"><span style="font-family:'SoftIconsDuotone';opacity:0.35;position:absolute;inset:0;">${homeCh}</span><span style="font-family:'SoftIconsDuotonePrimary';">${homeCh}</span></span>`
        : `<span style="font-family:'${fam.fontFamily}';">${homeCh}</span>`;
      return `<button class="fam-tab${i === 0 ? ' active' : ''}" data-family-key="${fam.key}" data-default-style="${fam.defaultStyle}" role="tab">
        <span class="fam-tab-ico">${icoHtml}</span>
        <span class="fam-tab-label">${fam.label}</span>
      </button>`;
    })
    .join('\n        ');

  const styleMeta = [
    { key: 'regular', label: 'Regular', family: 'classic', sub: '1.85px' },
    { key: 'solid', label: 'Solid', family: 'classic', sub: 'Fill' },
    { key: 'light', label: 'Light', family: 'classic', sub: '1.35px' },
    { key: 'thin', label: 'Thin', family: 'classic', sub: '0.90px' },
    { key: 'bold', label: 'Bold', family: 'classic', sub: '2.40px' },
    { key: 'duotone', label: 'Duotone', family: 'duotone', sub: '2-tone' },
    { key: 'clean', label: 'Clean', family: 'clean', sub: '1.40px' },
    { key: 'tile', label: 'Tile', family: 'tile', sub: 'App icon' },
    { key: 'sharp', label: 'Sharp', family: 'sharp', sub: '1.85px' },
    { key: 'slab', label: 'Slab', family: 'slab', sub: '1.40px' },
    { key: 'slab_press', label: 'Slab Press', family: 'slab', sub: 'Press' },
    { key: 'pixel', label: 'Pixel', family: 'pixel', sub: '19×19' },
    { key: 'sketch', label: 'Sketch', family: 'sketch', sub: 'Drawn' },
  ];
  const styleMetaByKey = new Map(styleMeta.map((m) => [m.key, m]));

  const sidebarCatsHtml = cats
    .map((c, i) => {
      const ico = glyphOf(catIconMap[c] ?? 'grid', glyphOf('grid'));
      return `<button class="cat-item${i === 0 ? ' active' : ''}" data-cat="${c}" style="--c:${tintOf(c)}">
        <span class="cat-left"><span class="sf-ui cat-ico">${ico}</span><span class="cat-label">${formatCat(c)}</span></span>
        <span class="cat-count" data-cat-count="${c}">${catCounts.get(c)}</span>
      </button>`;
    })
    .join('\n          ');

  // "Featured" opens with a mix of drawings from many categories.
  const first = ['camera', 'lotus', 'panda', 'butterfly', 'croissant', 'elephant', 'strawberry', 'hot_air_balloon',
    'bubble_tea', 'fox', 'smart_home', 'octopus', 'pizza', 'truck', 'guitar', 'castle', 'robot', 'tuk_tuk',
    'cactus', 'helicopter', 'trophy', 'coffee', 'microscope', 'fish', 'piggy_bank', 'sofa', 'bayon_face', 'sneaker',
    'cat', 'burger', 'telescope', 'backpack', 'mango', 'car', 'santa_hat', 'planet', 'popcorn', 'angkor_wat', 'rocket', 'bicycle']
    .map((n) => byName.get(n)).filter(Boolean);
  const gridHtml = [...first, ...icons.filter((ic) => !first.includes(ic))]
    .map((ic, idx) => {
      const hex = ic.codepoint.toString(16).toUpperCase().padStart(4, '0');
      const ch = String.fromCodePoint(ic.codepoint);
      const hasDuo = duoNames.has(ic.name) ? '1' : '0';
      const hasSolid = !ic.isSolid && solidSet.has(ic.name) ? '1' : '0';
      const badge = ic.isSolid ? '<span class="card-badge solid">SOLID</span>' : '';
      return `<button class="card" style="--c:${tintOf(ic.category)}" data-tint="${tintOf(ic.category)}" data-idx="${idx}" data-name="${ic.name}" data-dart="${ic.dartName}" data-cat="${ic.category}" data-hex="${hex}" data-solid="${ic.isSolid ? '1' : '0'}" data-has-solid="${hasSolid}" data-duo="${hasDuo}" title="${ic.name} — Click for details, Shift+Click to copy">
        ${badge}
        <span class="glyph-stack"><span class="sf duo-bg">${ch}</span><span class="sf fg">${ch}</span></span>
        <span class="card-name">${ic.name}</span>
        <span class="card-sub">${ic.isSolid ? 'solid' : 'U+' + hex}</span>
      </button>`;
    })
    .join('\n          ');

  const stylesJson = JSON.stringify(
    stylesData.map((st) => ({
      key: st.key,
      label: st.label,
      sub: styleMetaByKey.get(st.key)?.sub ?? '',
      fontFamily: st.fontFamily,
      className: st.key === 'duotone' ? 'SoftIconsDuotone' : st.className,
    }))
  );

  const navDockItems = ['home', 'cart', 'orders', 'profile']
    .map((n, i) => {
      const ic = byName.get(n);
      if (!ic) return '';
      const ch = String.fromCodePoint(ic.codepoint);
      const label = n[0].toUpperCase() + n.slice(1);
      return `<button class="dock-item${i === 0 ? ' active' : ''}" data-dock="${n}">
        <span class="glyph-stack"><span class="sf duo-bg">${ch}</span><span class="sf fg">${ch}</span></span>
        <span>${label}</span>
      </button>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SoftIcons — Search ${icons.length} Icons</title>
  <style>
    ${fontFaces}
    :root {
      --bg: #f0f1f3;
      --surface: #ffffff;
      --surface-soft: #f7f8fa;
      --border: #c3c6d1;
      --border-light: #e2e5ec;
      --navy: #17141f;
      --blue: #146ebe;
      --blue-soft: #eaf3fc;
      --amber: #ffc53d;
      --amber-dark: #fab005;
      --text: #17141f;
      --text-muted: #5f6d84;
      --text-subtle: #8996ad;
      --code-bg: #17141f;
      --code-fg: #f8fafc;
      --code-accent: #ffc53d;
      --scrim: rgba(24, 49, 83, 0.56);
      --active-font: 'SoftIcons';
      --icon-size: 42px;
      --icon-color: #17141f;
      --duo-bg-opacity: 1;
      --shadow-card: 0 1px 0 rgba(24, 49, 83, 0.05);
      --shadow-modal: 0 24px 64px rgba(24, 49, 83, 0.28);
    }
    html[data-theme="dark"] {
      --bg: #0f1724;
      --surface: #182334;
      --surface-soft: #131d2c;
      --border: #2c3e58;
      --border-light: #223249;
      --navy: #f7f6ff;
      --blue: #58a6ff;
      --blue-soft: rgba(88, 166, 255, 0.14);
      --amber: #ffc53d;
      --amber-dark: #f0be1c;
      --text: #f7f6ff;
      --text-muted: #9eb0c9;
      --text-subtle: #6e829e;
      --code-bg: #0b111b;
      --code-fg: #f7f6ff;
      --scrim: rgba(5, 10, 18, 0.72);
      --icon-color: #f7f6ff;
      --shadow-card: 0 1px 0 rgba(0, 0, 0, 0.25);
      --shadow-modal: 0 28px 70px rgba(0, 0, 0, 0.65);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    button, input, select { font-family: inherit; }
    button { outline: none; }
    button:focus-visible { box-shadow: 0 0 0 3px var(--blue-soft); border-radius: 8px; }
    .sf { font-family: var(--active-font); font-weight: normal; font-style: normal; line-height: 1; display: inline-block; -webkit-font-smoothing: antialiased; }
    .sf-ui { font-family: 'SoftIcons'; font-weight: normal; font-style: normal; line-height: 1; display: inline-block; }
    .glyph-stack { position: relative; display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
    .glyph-stack .duo-bg { display: none; position: absolute; inset: 0; font-family: 'SoftIconsDuotone'; opacity: var(--duo-bg-opacity); pointer-events: none; }
    body.is-duotone .glyph-stack .duo-bg { display: inline-block; }
    .tab-glyph-stack { position: relative; display: inline-flex; align-items: center; justify-content: center; line-height: 1; }

    /* Top Font Awesome-style Navbar */
    .topbar {
      background: var(--surface);
      border-bottom: 1px solid var(--border-light);
      position: sticky; top: 0; z-index: 40;
    }
    .topbar-inner {
      max-width: 1360px; margin: 0 auto;
      height: 62px; padding: 0 20px;
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
    }
    .brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: var(--text); flex-shrink: 0; }
    .brand-flag {
      width: 34px; height: 34px; border-radius: 9px;
      background: #146ebe; color: #fff;
      display: grid; place-items: center; font-size: 18px;
      box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.18);
    }
    .brand-word { font-size: 17px; font-weight: 800; letter-spacing: -0.025em; }
    .brand-ver {
      font-size: 11px; font-weight: 700; color: #17141f;
      background: var(--amber); padding: 2px 7px; border-radius: 6px;
    }
    .nav-links { display: flex; align-items: center; gap: 6px; }
    .nav-pill {
      border: none; background: transparent; color: var(--text-muted);
      padding: 8px 12px; border-radius: 8px; font-size: 14px; font-weight: 600;
      cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
      transition: background 0.12s ease, color 0.12s ease;
    }
    .nav-pill:hover { background: var(--surface-soft); color: var(--text); }
    .nav-pill.active { color: var(--blue); background: var(--blue-soft); }
    .top-right { display: flex; align-items: center; gap: 8px; }
    .top-btn {
      height: 36px; min-width: 36px; padding: 0 11px;
      border-radius: 8px; border: 1px solid var(--border);
      background: var(--surface); color: var(--text);
      font-size: 13px; font-weight: 600; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      box-shadow: 0 2px 0 var(--border-light);
    }
    .top-btn:hover { background: var(--surface-soft); border-color: var(--blue); color: var(--blue); }
    .top-btn.active { background: var(--amber); color: #17141f; border-color: #17141f; box-shadow: 0 2px 0 #17141f; }
    .mobile-filter-btn { display: none; }

    /* Hero Search Strip */
    .search-hero {
      background: var(--surface);
      padding: 26px 20px 0;
      border-bottom: 1px solid var(--border-light);
    }
    .search-hero-inner { max-width: 1360px; margin: 0 auto; }
    .search-wrap {
      position: relative;
      max-width: 720px;
      margin: 0 auto 24px;
    }
    .search-wrap .search-ico {
      position: absolute; left: 20px; top: 50%; transform: translateY(-50%);
      font-size: 19px; color: var(--text-subtle); pointer-events: none;
    }
    .search-wrap input {
      width: 100%; height: 54px;
      padding: 0 74px 0 54px;
      border-radius: 999px;
      border: 2px solid var(--text);
      background: var(--surface);
      color: var(--text);
      font-size: 16px; font-weight: 500;
      outline: none;
      box-shadow: 0 4px 0 var(--border-light);
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .search-wrap input:focus {
      border-color: var(--blue);
      box-shadow: 0 0 0 4px var(--blue-soft), 0 4px 0 rgba(20, 110, 190, 0.14);
    }
    .search-wrap input::placeholder { color: var(--text-subtle); font-weight: 400; }
    .search-kbd {
      position: absolute; right: 18px; top: 50%; transform: translateY(-50%);
      font-size: 12px; font-weight: 700; color: var(--text-muted);
      background: var(--surface-soft); border: 1px solid var(--border);
      padding: 3px 8px; border-radius: 7px; pointer-events: none;
    }
    .search-clear {
      display: none; position: absolute; right: 14px; top: 50%; transform: translateY(-50%);
      width: 30px; height: 30px; border-radius: 999px; border: none;
      background: var(--surface-soft); color: var(--text-muted); cursor: pointer; font-size: 15px;
    }
    .search-wrap.has-value .search-kbd { display: none; }
    .search-wrap.has-value .search-clear { display: grid; place-items: center; }

    /* Signature FA horizontal icon-above-label family tabs */
    .fam-tabs-row {
      display: flex; align-items: flex-end; justify-content: space-between; gap: 16px;
      flex-wrap: wrap;
    }
    .fam-tabs {
      display: flex; align-items: stretch; gap: 4px;
      overflow-x: auto; scrollbar-width: none;
      padding-bottom: 0;
    }
    .fam-tabs::-webkit-scrollbar { display: none; }
    .fam-tab {
      position: relative;
      border: none; background: transparent; color: var(--text-muted);
      padding: 10px 18px 14px;
      min-width: 78px;
      display: flex; flex-direction: column; align-items: center; gap: 7px;
      cursor: pointer; white-space: nowrap;
      border-bottom: 3px solid transparent;
      transition: color 0.14s ease, background 0.14s ease, border-color 0.14s ease;
    }
    .fam-tab:hover { color: var(--blue); }
    .fam-tab.active {
      color: var(--blue);
      border-bottom-color: var(--blue);
    }
    .fam-tab-ico { font-size: 24px; line-height: 1; display: grid; place-items: center; }
    .fam-tab-label { font-size: 12.5px; font-weight: 700; letter-spacing: 0.01em; }
    .fam-controls {
      display: flex; align-items: center; gap: 8px; padding-bottom: 12px;
    }
    .select-box {
      height: 36px; padding: 0 10px; border-radius: 8px;
      border: 1px solid var(--border); background: var(--surface); color: var(--text);
      font-size: 13px; font-weight: 600; cursor: pointer; outline: none;
    }
    .view-toggle {
      display: inline-flex; border: 1px solid var(--border); border-radius: 8px; overflow: hidden;
      background: var(--surface);
    }
    .view-btn {
      width: 34px; height: 34px; border: none; background: transparent; color: var(--text-muted);
      display: grid; place-items: center; cursor: pointer; font-size: 15px;
    }
    .view-btn.active { background: var(--blue-soft); color: var(--blue); }

    /* Main Workspace */
    .workspace {
      max-width: 1360px; margin: 0 auto;
      padding: 22px 20px 80px;
      display: grid;
      grid-template-columns: 236px minmax(0, 1fr);
      gap: 24px;
      align-items: start;
    }

    /* Left Sidebar (FA style) */
    .sidebar {
      position: sticky; top: 80px;
      max-height: calc(100vh - 96px);
      overflow-y: auto;
      padding-right: 4px;
      scrollbar-width: thin;
    }
    .side-group { margin-bottom: 22px; }
    .side-heading {
      font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.09em;
      color: var(--text-subtle); margin: 0 0 10px 8px;
    }
    .weight-list { display: flex; flex-direction: column; gap: 3px; }
    .weight-btn {
      width: 100%; border: 1px solid transparent; background: transparent; color: var(--text-muted);
      padding: 7px 10px; border-radius: 9px; font-size: 13.5px; font-weight: 600;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      cursor: pointer; text-align: left;
      transition: background 0.1s ease, color 0.1s ease, border-color 0.1s ease;
    }
    .weight-btn:hover { background: var(--surface); color: var(--blue); }
    .weight-btn.active { background: var(--surface); color: var(--blue); border-color: var(--blue); box-shadow: 0 1px 0 var(--border-light); }
    .weight-left { display: flex; align-items: center; gap: 9px; }
    .weight-ico { font-size: 16px; width: 18px; text-align: center; }
    .weight-sub { font-size: 11px; color: var(--text-subtle); font-weight: 600; }
    .weight-btn.active .weight-sub { color: var(--blue); }
    .weight-note {
      font-size: 12px; color: var(--text-muted); background: var(--surface);
      border: 1px solid var(--border-light); border-radius: 9px; padding: 9px 11px; line-height: 1.4;
    }
    .type-pills { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 0 2px; }
    .type-btn {
      border: 1px solid var(--border-light); background: var(--surface); color: var(--text-muted);
      border-radius: 8px; padding: 7px 6px; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .type-btn:hover { border-color: var(--blue); color: var(--blue); }
    .type-btn.active { background: var(--blue); border-color: var(--blue); color: #fff; }
    .ctrl-box {
      background: var(--surface); border: 1px solid var(--border-light);
      border-radius: 12px; padding: 12px;
      display: flex; flex-direction: column; gap: 11px;
    }
    .slider-row { display: flex; flex-direction: column; gap: 5px; }
    .slider-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: var(--text-muted); }
    .slider-head strong { color: var(--text); font-variant-numeric: tabular-nums; }
    input[type="range"] { width: 100%; accent-color: var(--blue); cursor: pointer; }
    #duoOpacityRow { display: none; }
    body.is-duotone #duoOpacityRow { display: flex; }
    .swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .swatch {
      width: 22px; height: 22px; border-radius: 999px; border: 2px solid transparent;
      cursor: pointer; padding: 0; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.2);
    }
    .swatch.active { border-color: var(--text); transform: scale(1.1); }
    #colorPicker { width: 22px; height: 22px; border: 1px solid var(--border); border-radius: 999px; padding: 0; background: transparent; cursor: pointer; }

    .cat-list { display: flex; flex-direction: column; gap: 2px; }
    .cat-item {
      width: 100%; border: none; background: transparent; color: var(--text-muted);
      padding: 7px 10px; border-radius: 9px; font-size: 13.5px; font-weight: 600;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      cursor: pointer; text-align: left; outline: none;
      transition: background 0.1s ease, color 0.1s ease;
    }
    .cat-item:hover { background: var(--surface); color: var(--blue); }
    .cat-item.active { background: var(--surface); color: var(--blue); box-shadow: inset 3px 0 0 var(--blue), 0 1px 0 var(--border-light); }
    .cat-left { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .cat-ico { font-size: 15px; width: 18px; text-align: center; opacity: 0.85; }
    .cat-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cat-count { font-size: 12px; color: var(--text-subtle); font-weight: 600; font-variant-numeric: tabular-nums; }
    .cat-item.active .cat-count { color: var(--blue); }

    /* Results header */
    .substyle-strip {
      display: none; align-items: center; flex-wrap: wrap; gap: 6px;
      margin-bottom: 14px; font-size: 13.5px; color: var(--text-muted);
    }
    .substyle-strip.show { display: flex; }
    .substyle-brand {
      font-weight: 900; letter-spacing: 0.12em; font-size: 12px;
      color: var(--text); text-transform: uppercase; margin-right: 6px;
    }
    .substyle-link {
      border: none; background: transparent; color: var(--blue);
      font-size: 13.5px; font-weight: 600; cursor: pointer; padding: 2px 4px; border-radius: 5px;
    }
    .substyle-link:hover { background: var(--blue-soft); }
    .substyle-link.active { color: var(--text); font-weight: 800; }
    .substyle-dot { color: var(--text-subtle); }
    .results-bar {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
      margin-bottom: 14px;
    }
    .results-title { font-size: 17px; font-weight: 800; margin: 0; display: flex; align-items: center; gap: 10px; }
    .results-count {
      font-size: 12.5px; font-weight: 700; color: var(--text-muted);
      background: var(--surface); border: 1px solid var(--border-light);
      padding: 3px 10px; border-radius: 999px;
    }

    /* Optional Mobile Nav Dock Preview */
    .dock-wrap {
      display: none; margin-bottom: 16px; padding: 20px;
      border-radius: 14px; border: 1px solid var(--border-light); background: var(--surface);
      justify-content: center;
    }
    body.show-dock .dock-wrap { display: flex; }
    .dock {
      display: flex; justify-content: space-around; gap: 8px;
      width: 100%; max-width: 440px; padding: 10px 14px;
      border-radius: 26px; background: var(--surface-soft);
      border: 1px solid var(--border-light);
    }
    .dock-item {
      flex: 1; border: none; background: transparent; color: var(--text-subtle);
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      padding: 8px 6px; border-radius: 16px; font-size: 11px; font-weight: 700; cursor: pointer;
    }
    .dock-item .sf { font-size: 22px; }
    .dock-item.active { color: var(--icon-color); background: var(--surface); box-shadow: 0 2px 6px rgba(24,49,83,0.08); }

    /* Signature Font Awesome Icon Cards (clean airy grid) */
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
      gap: 1px;
      background: var(--border-light);
      border: 1px solid var(--border-light);
      border-radius: 14px;
      overflow: hidden;
    }
    body.view-compact .grid {
      grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
      gap: 1px;
    }
    body.view-list .grid {
      grid-template-columns: 1fr;
      gap: 1px;
    }
    .card {
      position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 13px;
      padding: 26px 10px 18px;
      min-height: 120px;
      border-radius: 0;
      border: none;
      background: var(--surface);
      color: var(--icon-color);
      cursor: pointer;
      transition: background 0.12s ease, color 0.12s ease;
    }
    .card:hover {
      background: var(--amber);
      color: #17141f;
      z-index: 2;
    }
    .card:hover .card-name,
    .card:hover .card-sub { color: #17141f; opacity: 0.9; }
    .card.hidden { display: none; }
    .card .glyph-stack .sf { font-size: var(--icon-size); }
    .card-name {
      font-size: 12px; font-weight: 600; color: var(--text-muted);
      max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .card-sub { display: none; font-size: 11px; color: var(--text-subtle); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .card-badge {
      position: absolute; top: 8px; right: 8px;
      font-size: 9px; font-weight: 800; letter-spacing: 0.04em;
      padding: 2px 5px; border-radius: 5px;
      background: var(--blue-soft); color: var(--blue);
    }
    .card:hover .card-badge { background: #17141f; color: var(--amber); }

    body.view-compact .card { min-height: 76px; padding: 12px 6px; gap: 6px; }
    body.view-compact .card-name { font-size: 10.5px; }
    body.view-compact .card-badge { display: none; }

    body.view-list .card {
      flex-direction: row; justify-content: flex-start; gap: 16px;
      min-height: 52px; padding: 10px 18px;
    }
    body.view-list .card .glyph-stack .sf { font-size: 22px; }
    body.view-list .card-name { font-size: 13.5px; color: var(--text); flex: 1; text-align: left; }
    body.view-list .card-sub { display: inline; }
    body.view-list .card-badge { position: static; }

    .empty {
      display: none; text-align: center; padding: 80px 20px;
      background: var(--surface); border-radius: 16px; color: var(--text-muted);
    }
    .empty.show { display: block; }
    .empty .sf-ui { font-size: 42px; color: var(--text-subtle); margin-bottom: 12px; }

    /* Centered Font Awesome-style Detail Modal */
    .scrim {
      position: fixed; inset: 0; z-index: 60;
      background: var(--scrim);
      backdrop-filter: blur(3px);
      display: grid; place-items: center; padding: 20px;
      opacity: 0; pointer-events: none; transition: opacity 0.18s ease;
    }
    .scrim.open { opacity: 1; pointer-events: auto; }
    .modal {
      width: min(820px, 100%);
      max-height: calc(100vh - 40px);
      background: var(--surface);
      border-radius: 18px;
      border: 1px solid var(--border-light);
      box-shadow: var(--shadow-modal);
      overflow: hidden;
      display: flex; flex-direction: column;
      transform: translateY(14px) scale(0.98);
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .scrim.open .modal { transform: translateY(0) scale(1); }
    .modal-head {
      padding: 18px 24px;
      border-bottom: 1px solid var(--border-light);
      display: flex; align-items: center; justify-content: space-between; gap: 14px;
    }
    .modal-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .modal-title { font-size: 20px; font-weight: 800; margin: 0; color: var(--text); }
    .modal-chip {
      font-size: 11.5px; font-weight: 700; padding: 3px 9px; border-radius: 999px;
      background: var(--surface-soft); color: var(--text-muted); border: 1px solid var(--border-light);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .modal-close {
      width: 36px; height: 36px; border-radius: 9px; border: 1px solid var(--border-light);
      background: var(--surface); color: var(--text-muted); cursor: pointer; font-size: 16px;
      display: grid; place-items: center;
    }
    .modal-close:hover { background: var(--surface-soft); color: var(--text); }
    .modal-body {
      padding: 22px 24px 24px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      gap: 24px;
    }
    .stage {
      position: relative;
      height: 248px; border-radius: 14px;
      border: 1px solid var(--border-light);
      background: var(--surface-soft);
      display: grid; place-items: center;
      color: var(--icon-color);
    }
    .stage.bg-navy { background: #17141f; color: #ffffff; border-color: #17141f; }
    .stage.bg-amber { background: #ffc53d; color: #17141f; border-color: #17141f; }
    .stage.bg-white { background: #ffffff; color: #17141f; border-color: #c3c6d1; }
    .stage .glyph-stack .sf { font-size: 98px; }
    .stage-tools { position: absolute; bottom: 10px; left: 10px; right: 10px; display: flex; justify-content: center; gap: 6px; }
    .stage-dot {
      width: 24px; height: 24px; border-radius: 999px; border: 2px solid rgba(255,255,255,0.8);
      cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.18);
    }
    .modal-right { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
    .modal-style-pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .m-pill {
      border: 1px solid var(--border-light); background: var(--surface-soft); color: var(--text-muted);
      padding: 6px 11px; border-radius: 8px; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .m-pill:hover { border-color: var(--blue); color: var(--blue); }
    .m-pill.active { background: var(--blue); border-color: var(--blue); color: #fff; }
    .code-panel {
      background: var(--code-bg); color: var(--code-fg);
      border-radius: 14px; overflow: hidden;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .code-tabs {
      display: flex; align-items: center; gap: 2px;
      padding: 8px 10px 0; border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .code-tab {
      border: none; background: transparent; color: rgba(255,255,255,0.65);
      padding: 7px 12px; font-size: 12px; font-weight: 700; cursor: pointer;
      border-bottom: 2px solid transparent;
    }
    .code-tab.active { color: var(--code-accent); border-bottom-color: var(--code-accent); }
    .code-body {
      padding: 16px 14px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .code-body code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px; line-height: 1.5; word-break: break-all; color: #f8fafc;
    }
    .copy-btn {
      flex-shrink: 0; border: none; border-radius: 8px;
      background: var(--amber); color: #17141f;
      padding: 8px 14px; font-size: 12.5px; font-weight: 800; cursor: pointer;
      box-shadow: 0 2px 0 #b88c00;
    }
    .copy-btn:hover { background: #ffe066; }
    .matrix-label { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-subtle); margin: 0 0 8px; }
    .style-matrix { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 7px; }
    .mat-tile {
      border: 1px solid var(--border-light); background: var(--surface-soft); color: var(--icon-color);
      border-radius: 10px; padding: 10px 4px 7px;
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      cursor: pointer; transition: background 0.12s ease, border-color 0.12s ease;
    }
    .mat-tile:hover { background: var(--amber); color: #17141f; border-color: #17141f; }
    .mat-tile.active { border-color: var(--blue); background: var(--blue-soft); color: var(--blue); }
    .mat-label { font-size: 10.5px; font-weight: 700; color: inherit; opacity: 0.85; }
    .duo-bg-tile { display: none; position: absolute; inset: 0; font-family: 'SoftIconsDuotone'; opacity: var(--duo-bg-opacity); }
    .mat-tile.is-duo .duo-bg-tile { display: inline-block; }

    /* Toast */
    #toast {
      position: fixed; bottom: 24px; left: 50%; z-index: 90;
      transform: translateX(-50%) translateY(90px);
      background: #17141f; color: #fff;
      padding: 11px 18px; border-radius: 999px;
      font-size: 13px; font-weight: 700;
      border: 2px solid var(--amber);
      box-shadow: 0 12px 32px rgba(24, 49, 83, 0.3);
      display: inline-flex; align-items: center; gap: 8px;
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: none;
    }
    #toast.show { transform: translateX(-50%) translateY(0); }

    @media (max-width: 900px) {
      .workspace { grid-template-columns: 1fr; }
      .nav-links { display: none; }
      .mobile-filter-btn { display: inline-flex; }
      .sidebar {
        position: fixed; left: 0; top: 62px; bottom: 0; z-index: 55;
        width: 268px; max-height: none; background: var(--bg);
        padding: 18px 14px 40px; border-right: 1px solid var(--border);
        transform: translateX(-100%); transition: transform 0.2s ease;
        box-shadow: var(--shadow-modal);
      }
      .sidebar.open { transform: translateX(0); }
      .modal-body { grid-template-columns: 1fr; }
      .stage { height: 190px; }
    }

    /* Clean theme, shared with the example app: quiet surfaces, colored icons */
    :root {
      --bg: #ffffff; --surface: #f6f6f8; --surface-soft: #ececf0;
      --border: #e6e6eb; --border-light: #e6e6eb;
      --navy: #17171b; --blue: #17171b; --blue-soft: #ececf0;
      --text: #17171b; --text-muted: #666672; --text-subtle: #666672;
      --code-bg: #f6f6f8; --code-fg: #17171b; --scrim: rgba(23, 23, 27, 0.4);
      --wash: 20%;
      --shadow-card: none; --shadow-modal: 0 24px 64px rgba(23, 23, 27, 0.2);
    }
    html[data-theme="dark"] {
      --bg: #101013; --surface: #18181c; --surface-soft: #232328;
      --border: #29292f; --border-light: #29292f;
      --navy: #f7f6ff; --blue: #f7f6ff; --blue-soft: #232328;
      --text: #f7f6ff; --text-muted: #9c9ca8; --text-subtle: #9c9ca8;
      --code-bg: #18181c; --code-fg: #f7f6ff; --scrim: rgba(6, 6, 8, 0.72);
      --wash: 13%;
      --shadow-card: none; --shadow-modal: 0 28px 70px rgba(0, 0, 0, 0.6);
    }
    html { color-scheme: light; }
    html[data-theme="dark"] { color-scheme: dark; }
    .topbar { background: var(--bg); border-bottom: 1px solid var(--border); box-shadow: none; }
    .search-hero { background: var(--bg); border-color: transparent; padding-top: 18px; }
    .brand-flag { background: none; color: var(--text); box-shadow: none; width: auto; font-size: 24px; }
    .brand-ver { background: none; color: var(--text-muted); padding: 0; font-weight: 500; }
    .nav-pill, .top-btn, .fam-tab, .select-box, .view-toggle, .cat-item, .weight-btn { border-radius: 10px; }
    .nav-pill { padding: 8px 12px; font-weight: 500; }
    .nav-pill.active { background: var(--surface-soft); color: var(--text); }
    .top-btn { background: none; box-shadow: none; border-color: transparent; font-size: 18px; color: var(--text-muted); }
    .top-btn:hover { background: var(--surface); border-color: transparent; color: var(--text); }
    .search-wrap input { background: var(--surface); border: 1px solid transparent; border-radius: 12px; box-shadow: none; }
    .search-wrap input:focus { border-color: var(--text); box-shadow: none; }
    .search-kbd { background: none; border-color: transparent; }
    .fam-tabs { gap: 2px; padding-bottom: 4px; }
    .fam-tab { flex-direction: row; min-width: 0; gap: 8px; padding: 9px 12px; border: 0; background: none; }
    .fam-tab:hover { background: var(--surface); }
    .fam-tab.active { background: var(--surface-soft); color: var(--text); }
    .fam-tab-ico { font-size: 18px; }
    .fam-tab-label { font-size: 14px; font-weight: 500; letter-spacing: 0; }
    .fam-controls { padding-bottom: 4px; }
    .select-box, .view-toggle { background: var(--surface); border-color: transparent; }
    .select-box { padding: 0 12px; font-weight: 500; }
    .side-heading, .matrix-label { font-size: 13px; font-weight: 600; text-transform: none; letter-spacing: 0; color: var(--text); }
    .substyle-brand { display: none; }
    .weight-btn { font-weight: 500; }
    .weight-btn.active { background: var(--surface-soft); color: var(--text); border-color: transparent; box-shadow: none; }
    .ctrl-box, .weight-note { background: none; border: 0; border-radius: 0; padding: 0 10px; }
    .cat-item { color: var(--text-muted); padding: 9px 10px; font-weight: 450; }
    .cat-item:hover { background: none; color: var(--text); }
    .cat-item.active { background: var(--surface-soft); color: var(--text); box-shadow: none; font-weight: 550; }
    .cat-item.active .cat-count { color: var(--text-muted); }
    .cat-count { font-weight: 450; }
    .cat-ico, .cat-item.active .cat-ico { font-size: 19px; width: 21px; opacity: 1; color: inherit; }
    .results-title { font-size: 28px; font-weight: 650; letter-spacing: -0.03em; }
    .results-count { background: none; border: 0; padding: 0; font-size: 15px; font-weight: 400; letter-spacing: 0; }
    .grid {
      gap: 4px; background: transparent; border: 0; border-radius: 0; overflow: visible;
      grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
    }
    .card { background: none; border-radius: 16px; min-height: 122px; }
    .card-name, .card:hover .card-name { font-weight: 450; }
    .card:hover .card-name { color: var(--text); }
    .card .duo-bg, .stage .duo-bg, .dock-item .duo-bg { color: var(--c, #ffc53d); }
    /* Lines stay on top of the color layer. */
    .glyph-stack .fg, .mat-tile .glyph-stack > :last-child, .tab-glyph-stack > :last-child { position: relative; }
    .card .glyph-stack { transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1); }
    .card:hover { background: var(--surface); color: var(--icon-color); }
    .card:hover .glyph-stack { transform: scale(1.1); }
    .card-badge, .card:hover .card-badge { background: none; color: var(--text-muted); }
    .card:focus-visible, .cat-item:focus-visible, .fam-tab:focus-visible, .nav-pill:focus-visible, .top-btn:focus-visible {
      box-shadow: 0 0 0 2px var(--text);
    }
    .modal { background: var(--bg); border: 1px solid var(--border); border-radius: 20px; }
    .modal-head { border: 0; padding-bottom: 4px; }
    .modal-title { font-size: 24px; font-weight: 650; letter-spacing: -0.03em; }
    .modal-chip { background: none; border: 0; padding: 0; font: inherit; font-size: 14px; color: var(--text-muted); }
    .modal-close { background: none; border-color: transparent; }
    .m-pill, .mat-tile { background: none; border-color: transparent; border-radius: 10px; font-weight: 500; }
    .m-pill:hover, .mat-tile:hover { background: var(--surface); border-color: transparent; color: var(--text); }
    .m-pill.active, .mat-tile.active, .motion-pills .m-pill.active { background: var(--surface-soft); border-color: transparent; color: var(--text); }
    .motion-pills { gap: 2px; }
    .stage { background: color-mix(in srgb, var(--c) var(--wash), var(--surface)); color: var(--text); border: 0; border-radius: 16px; }
    .stage.bg-amber .duo-bg { color: #fff; }
    .stage-dot { width: 18px; height: 18px; border: 1px solid var(--border); box-shadow: none; }
    .code-panel { border: 0; border-radius: 14px; }
    .code-tabs { border-color: var(--border); }
    .code-tab { color: var(--text-muted); font-weight: 500; }
    .code-tab.active { color: var(--text); border-bottom-color: var(--text); }
    .code-body code { color: var(--text); }
    .copy-btn, .save-btn {
      background: var(--surface-soft); color: var(--text); border-radius: 12px; box-shadow: none; font-weight: 550;
    }
    .copy-btn:hover, .save-btn:hover { background: var(--border); }
    #saveSvg { background: var(--text); color: var(--bg); }
    #saveSvg:hover { opacity: 0.85; }
    .mat-label { font-weight: 450; }
    .duo-bg-tile { color: var(--c); }
    /* Navy and violet, as in the example app */
    :root {
      --bg: #f3f2fc; --surface: #ffffff; --surface-soft: #e9e7f9; --border: #dfdcf3; --border-light: #dfdcf3;
      --text: #17152e; --text-muted: #5f5c80; --text-subtle: #5f5c80; --navy: #17152e;
      --code-bg: #ffffff; --code-fg: #17152e; --glow: rgba(138, 77, 255, 0.2);
      --accent: linear-gradient(135deg, #8a4dff, #5b3df5);
    }
    html[data-theme="dark"] {
      --bg: #0b0b1f; --surface: #16162e; --surface-soft: #22223f; --border: #28284a; --border-light: #28284a;
      --text: #f7f6ff; --text-muted: #a9a8cb; --text-subtle: #a9a8cb; --navy: #f7f6ff;
      --code-bg: #16162e; --code-fg: #f7f6ff; --glow: rgba(138, 77, 255, 0.34);
    }
    body { background: radial-gradient(900px 560px at 78% -60px, var(--glow), transparent) no-repeat, var(--bg); }
    .topbar, .search-hero { background: none; border-color: transparent; position: relative; backdrop-filter: none; }
    .sidebar { top: 16px; }
    .brand-flag {
      width: 36px; height: 36px; border-radius: 11px; font-size: 22px; color: #fff;
      background: linear-gradient(#5b9bff, #8a4dff);
    }
    .search-wrap input { border: 1px solid var(--border); border-radius: 999px; }
    .search-wrap input:focus { border-color: #8a4dff; }
    .search-kbd { background: var(--surface-soft); border-radius: 8px; }
    .nav-pill, .fam-tab, .top-btn, .select-box, .view-toggle, .m-pill, .copy-btn, .save-btn { border-radius: 999px; }
    .fam-tabs { gap: 8px; }
    .fam-tab, .m-pill, .mat-tile { background: var(--surface); border: 1px solid var(--border); color: var(--text); }
    .select-box, .view-toggle, .top-btn { background: var(--surface); border: 1px solid var(--border); color: var(--text); }
    .motion-pills { gap: 6px; }
    .nav-pill.active, .fam-tab.active, .cat-item.active, .weight-btn.active, .m-pill.active, .mat-tile.active,
    .motion-pills .m-pill.active, #saveSvg, #saveAll {
      background: var(--accent); color: #fff; border-color: rgba(255, 255, 255, 0.16);
    }
    .cat-item, .cat-item:hover { color: var(--text); }
    .cat-item .cat-ico { color: var(--c); }
    html[data-theme="light"] .cat-item:not(.active) .cat-ico { color: var(--text); }
    .cat-item.active .cat-ico, .cat-item.active .cat-count, .weight-btn.active .weight-sub { color: #fff; }
    .results-title { font-size: 34px; font-weight: 700; }
    .grid { gap: 10px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; }
    .card-name { color: var(--text); }
    .card:hover { background: var(--surface-soft); border-color: var(--c); }
    .modal { background: var(--surface); border-radius: 26px; }
    .stage { background: linear-gradient(135deg, color-mix(in srgb, var(--c) 84%, #fff), var(--c) 55%, #c79bff); color: #17141f; border-radius: 20px; }
    .stage .duo-bg { color: #fff; }
    .stage.bg-navy .duo-bg, .stage.bg-white .duo-bg { color: var(--c); }
    .code-panel { background: var(--bg); border: 1px solid var(--border); border-radius: 16px; }
    .copy-btn, .save-btn { background: var(--surface-soft); border: 1px solid var(--border); }
    .mat-tile { border-radius: 16px; }
    .mat-tile.active .duo-bg-tile { color: rgba(255, 255, 255, 0.45); }
    #saveSvg:hover, #saveAll:hover { opacity: 1; filter: brightness(1.12); }
    #toast { background: var(--text); color: var(--bg); border: 0; }
    @media (max-width: 900px) {
      .sidebar:not(.open) { box-shadow: none; }
    }
${MOTION_CSS}
    @media (prefers-reduced-motion: reduce) {
      * { transition: none !important; animation: none !important; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div style="display:flex;align-items:center;gap:10px;">
        <button class="top-btn mobile-filter-btn" id="mobileFilterBtn" title="Filters"><span class="sf-ui">${glyphOf('menu')}</span></button>
        <a class="brand" href="#">
          <span class="brand-flag"><span class="sf-ui">${glyphOf('sparkles')}</span></span>
          <span class="brand-word">SoftIcons</span>
          <span class="brand-ver">v0.11</span>
        </a>
      </div>
      <nav class="nav-links" aria-label="Catalog views">
        <button class="nav-pill active" id="navAll">Icons</button>
        <button class="nav-pill" id="navSolid">Solids</button>
        <button class="nav-pill" id="navDuo">Duotone</button>
        <button class="nav-pill" id="navDock">App Bar Preview</button>
      </nav>
      <div class="top-right">
        <button class="top-btn" id="themeToggle" title="Toggle Dark / Light mode">
          <span class="sf-ui" id="themeIcon">${glyphOf('sun')}</span>
        </button>
      </div>
    </div>
  </header>

  <section class="search-hero">
    <div class="search-hero-inner">
      <div class="search-wrap" id="searchWrap">
        <span class="sf-ui search-ico">${glyphOf('search')}</span>
        <input id="search" type="search" placeholder="Search ${icons.length} icons…" autocomplete="off" />
        <span class="search-kbd">⌘K</span>
        <button class="search-clear" id="searchClear" title="Clear search"><span class="sf-ui">${glyphOf('close')}</span></button>
      </div>
      <div class="fam-tabs-row">
        <div class="fam-tabs" role="tablist" aria-label="Icon styles">
          ${familyTabsHtml}
        </div>
        <div class="fam-controls">
          <select class="select-box" id="sortSelect" aria-label="Sort icons">
            <option value="featured">Featured</option>
            <option value="az">Alphabetical</option>
            <option value="code">Codepoint</option>
          </select>
          <div class="view-toggle" role="group" aria-label="View density">
            <button class="view-btn active" data-view="roomy" title="Roomy grid"><span class="sf-ui">${glyphOf('grid')}</span></button>
            <button class="view-btn" data-view="compact" title="Compact grid"><span class="sf-ui">${glyphOf('dashboard', glyphOf('grid'))}</span></button>
            <button class="view-btn" data-view="list" title="List view"><span class="sf-ui">${glyphOf('list')}</span></button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <div class="workspace">
    <aside class="sidebar" id="sidebar">
      <div class="side-group">
        <h3 class="side-heading">Style / Weight</h3>
        <div class="weight-list" id="weightList">
          <button class="weight-btn active" data-style="regular" data-type="all">
            <span class="weight-left"><span class="weight-ico" style="font-family:'SoftIcons'">${glyphOf('star')}</span><span>Regular</span></span>
            <span class="weight-sub">1.85px</span>
          </button>
          <button class="weight-btn" data-style="solid" data-type="outline">
            <span class="weight-left"><span class="weight-ico" style="font-family:'SoftIconsSolid'">${glyphOf('star')}</span><span>Solid</span></span>
            <span class="weight-sub">Fill</span>
          </button>
          <button class="weight-btn" data-style="light" data-type="outline">
            <span class="weight-left"><span class="weight-ico" style="font-family:'SoftIconsLight'">${glyphOf('star')}</span><span>Light</span></span>
            <span class="weight-sub">1.35px</span>
          </button>
          <button class="weight-btn" data-style="thin" data-type="outline">
            <span class="weight-left"><span class="weight-ico" style="font-family:'SoftIconsThin'">${glyphOf('star')}</span><span>Thin</span></span>
            <span class="weight-sub">0.90px</span>
          </button>
          <button class="weight-btn" data-style="bold" data-type="outline">
            <span class="weight-left"><span class="weight-ico" style="font-family:'SoftIconsBold'">${glyphOf('star')}</span><span>Bold</span></span>
            <span class="weight-sub">2.40px</span>
          </button>
        </div>
        <div class="weight-note" id="familyNote" style="display:none"></div>
      </div>
      <div class="side-group">
        <h3 class="side-heading">Preview</h3>
        <div class="ctrl-box">
          <div class="slider-row">
            <div class="slider-head"><span>Size</span><strong id="sizeVal">42px</strong></div>
            <input id="size" type="range" min="18" max="56" value="42" />
          </div>
          <div class="slider-row" id="duoOpacityRow">
            <div class="slider-head"><span>Secondary Layer</span><strong id="duoOpVal">100%</strong></div>
            <input id="duoOp" type="range" min="12" max="100" value="100" />
          </div>
          <div class="slider-row">
            <div class="slider-head"><span>Color</span><strong id="colorVal">Default</strong></div>
            <div class="swatches">
              <button class="swatch active" data-color="default" title="Default" style="background:linear-gradient(135deg,#17141f 50%,#f7f6ff 50%)"></button>
              <button class="swatch" data-color="#146ebe" title="Ocean Blue" style="background:#146ebe"></button>
              <button class="swatch" data-color="#7c3aed" title="Violet" style="background:#7c3aed"></button>
              <button class="swatch" data-color="#059669" title="Emerald" style="background:#059669"></button>
              <button class="swatch" data-color="#e11d48" title="Rose" style="background:#e11d48"></button>
              <button class="swatch" data-color="#ea580c" title="Orange" style="background:#ea580c"></button>
              <input id="colorPicker" type="color" value="#146ebe" title="Custom color" />
            </div>
          </div>
        </div>
      </div>
      <div class="side-group">
        <h3 class="side-heading">Categories (${cats.length - 1})</h3>
        <div class="cat-list">
          ${sidebarCatsHtml}
        </div>
      </div>
    </aside>

    <main>
      <div class="substyle-strip" id="substyleStrip"></div>
      <div class="results-bar">
        <h1 class="results-title"><span id="catTitle">All Icons</span> <span class="results-count" id="count">${icons.length} icons</span></h1>
        <button class="save-btn" id="saveAll" title="Save the icons below as SVG files in one zip"><span class="sf-ui">${glyphOf('download')}</span><span id="saveAllText">Download all</span></button>
      </div>

      <div class="dock-wrap">
        <div class="dock">${navDockItems}</div>
      </div>

      <div class="grid" id="grid">
          ${gridHtml}
      </div>

      <div class="empty" id="empty">
        <div class="sf-ui">${glyphOf('search')}</div>
        <div>No icons found for "<strong id="emptyQuery"></strong>"</div>
      </div>
    </main>
  </div>

  <div class="scrim" id="scrim">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle">
      <div class="modal-head">
        <div class="modal-title-row">
          <h2 class="modal-title" id="mTitle">home</h2>
          <span class="modal-chip" id="mCat">navigation</span>
          <span class="modal-chip" id="mCode">U+E900</span>
        </div>
        <button class="modal-close" id="modalClose" title="Close (Esc)"><span class="sf-ui">${glyphOf('close')}</span></button>
      </div>
      <div class="modal-body">
        <div>
          <div class="stage" id="mStage">
            <span class="glyph-stack"><span class="sf duo-bg" id="mBg"></span><span class="sf fg" id="mFg"></span></span>
            <div class="stage-tools">
              <button class="stage-dot" data-stage="default" title="Surface" style="background:var(--surface-soft)"></button>
              <button class="stage-dot" data-stage="white" title="Light" style="background:#ffffff"></button>
              <button class="stage-dot" data-stage="navy" title="Navy" style="background:#17141f"></button>
              <button class="stage-dot" data-stage="amber" title="Amber" style="background:#ffc53d"></button>
            </div>
          </div>
          <div class="motion-pills" id="motionPills" role="group" aria-label="Motion">
            <button class="m-pill active" data-motion="">No motion</button>
            ${MOTIONS.map(([key, label, timing]) => `<button class="m-pill" data-motion="${key}" data-timing="${timing}">${label}</button>`).join('\n            ')}
          </div>
        </div>
        <div class="modal-right">
          <div class="modal-style-pills" id="mStylePills"></div>
          <div class="code-panel">
            <div class="code-tabs" id="codeTabs">
              <button class="code-tab active" data-tab="widget">Widget</button>
              <button class="code-tab" data-tab="dart">Dart</button>
              <button class="code-tab" data-tab="code">Codepoint</button>
              <button class="code-tab" data-tab="name">Name</button>
            </div>
            <div class="code-body">
              <code id="mCodeOut"></code>
              <button class="copy-btn" id="mCopyBtn">Copy</button>
            </div>
          </div>
          <div class="save-row">
            <button class="save-btn" id="saveSvg"><span class="sf-ui">${glyphOf('download')}</span>Download SVG</button>
            <button class="save-btn" id="savePng"><span class="sf-ui">${glyphOf('download')}</span>Download PNG</button>
            <button class="save-btn" id="saveMoving" hidden><span class="sf-ui">${glyphOf('download')}</span>Download moving SVG</button>
          </div>
          <div>
            <div class="matrix-label">Compare all ${stylesData.length} styles</div>
            <div class="style-matrix" id="mMatrix"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div id="toast"><span class="sf-ui" style="color:var(--amber)">${glyphOf('check_circle', glyphOf('check'))}</span><span id="toastText">Copied</span></div>

  <script>
    const STYLES = ${stylesJson};
    const SUN_GLYPH = ${JSON.stringify(glyphOf('sun'))};
    const MOON_GLYPH = ${JSON.stringify(glyphOf('moon'))};
    const grid = document.getElementById('grid');
    const search = document.getElementById('search');
    const searchWrap = document.getElementById('searchWrap');
    const searchClear = document.getElementById('searchClear');
    const size = document.getElementById('size');
    const sizeVal = document.getElementById('sizeVal');
    const duoOp = document.getElementById('duoOp');
    const duoOpVal = document.getElementById('duoOpVal');
    const countEl = document.getElementById('count');
    const catTitle = document.getElementById('catTitle');
    const sortSelect = document.getElementById('sortSelect');
    const cards = [...document.querySelectorAll('.card')];
    const cardByName = new Map(cards.map((c) => [c.dataset.name, c]));
    const famTabs = [...document.querySelectorAll('.fam-tab')];
    const catItems = [...document.querySelectorAll('.cat-item')];
    const weightBtns = [...document.querySelectorAll('.weight-btn')];
    const weightList = document.getElementById('weightList');
    const familyNote = document.getElementById('familyNote');
    const viewBtns = [...document.querySelectorAll('.view-btn')];
    const swatches = [...document.querySelectorAll('.swatch')];
    const colorPicker = document.getElementById('colorPicker');
    const colorVal = document.getElementById('colorVal');
    const scrim = document.getElementById('scrim');
    const sidebar = document.getElementById('sidebar');
    const empty = document.getElementById('empty');
    const emptyQuery = document.getElementById('emptyQuery');
    const toast = document.getElementById('toast');
    const toastText = document.getElementById('toastText');

    let activeDuoLayer = false;
    let activeCat = 'all';
    let activeKey = 'regular';
    let activeClass = 'SoftIcons';
    let activeType = 'all';
    let activeCodeTab = 'widget';
    let customColor = null;
    let activeMotion = '';
    let selectedCard = null;
    let toastTimer;

    function formatCat(c) { return c.replace(/_/g, ' ').replace(/\\b\\w/g, (m) => m.toUpperCase()); }
    function showToast(msg) {
      toastText.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1600);
    }
    function copyText(text) {
      navigator.clipboard?.writeText(text);
      showToast('Copied ' + text.split('\\n')[0]);
    }
    function applyTheme(t) {
      document.documentElement.setAttribute('data-theme', t);
      document.getElementById('themeIcon').textContent = t === 'dark' ? SUN_GLYPH : MOON_GLYPH;
      if (!customColor) {
        document.documentElement.style.setProperty('--icon-color', t === 'dark' ? '#f7f6ff' : '#17141f');
      }
      try { localStorage.setItem('softicons-fa-theme', t); } catch {}
    }

    function dartSnippet(card, tab = activeCodeTab, key = activeKey) {
      const st = STYLES.find((s) => s.key === key) || STYLES[0];
      const cls = key === 'duotone' ? 'SoftIconsDuotone' : st.className;
      const ref = cls + '.' + card.dataset.dart;
      if (tab === 'dart') return ref;
      if (tab === 'code') return '0x' + card.dataset.hex;
      if (tab === 'name') return card.dataset.name;
      const hex = (customColor || (document.documentElement.getAttribute('data-theme') === 'dark' ? '#F7F6FF' : '#17141f')).replace('#', '').toUpperCase();
      const icon = key === 'duotone'
        ? 'SoftDuotoneIcon(' + ref + ', size: 24, primaryColor: Color(0xFF' + hex + '), secondaryColor: Color(0xFF' + card.dataset.tint.slice(1).toUpperCase() + '))'
        : 'Icon(' + ref + ', size: 24, color: Color(0xFF' + hex + '))';
      return activeMotion
        ? 'SoftAnimatedIcon(\\n  animation: SoftIconAnimation.' + activeMotion + ',\\n  child: ' + icon + ',\\n)'
        : icon;
    }

    function applySort() {
      const mode = sortSelect.value;
      const sorted = cards.slice().sort((a, b) => {
        if (mode === 'az') return a.dataset.name.localeCompare(b.dataset.name);
        if (mode === 'code') return parseInt(a.dataset.hex, 16) - parseInt(b.dataset.hex, 16);
        return Number(a.dataset.idx) - Number(b.dataset.idx);
      });
      const frag = document.createDocumentFragment();
      for (const c of sorted) frag.appendChild(c);
      grid.appendChild(frag);
    }

    function filter() {
      const q = search.value.trim().toLowerCase();
      searchWrap.classList.toggle('has-value', q.length > 0);
      let shown = 0;
      const liveCounts = new Map();
      for (const c of cards) {
        const isSolid = c.dataset.solid === '1';
        const hideForStyle = activeKey !== 'regular' && isSolid;
        const matchType = activeType === 'all' || (activeType === 'solid' ? isSolid : !isSolid);
        const matchQ = !q || c.dataset.name.includes(q) || c.dataset.cat.includes(q);
        if (!hideForStyle && matchType && matchQ) {
          liveCounts.set('all', (liveCounts.get('all') ?? 0) + 1);
          liveCounts.set(c.dataset.cat, (liveCounts.get(c.dataset.cat) ?? 0) + 1);
        }
        const matchCat = activeCat === 'all' || c.dataset.cat === activeCat;
        const show = !hideForStyle && matchType && matchCat && matchQ;
        c.classList.toggle('hidden', !show);
        if (show) shown++;
      }
      for (const el of document.querySelectorAll('[data-cat-count]')) {
        el.textContent = liveCounts.get(el.dataset.catCount) ?? 0;
      }
      countEl.textContent = shown + (shown === 1 ? ' icon' : ' icons');
      document.getElementById('saveAllText').textContent = shown === 1 ? 'Download 1 SVG' : 'Download ' + shown + ' SVGs';
      document.getElementById('saveAll').hidden = shown === 0;
      catTitle.textContent = activeCat === 'all' ? 'All Icons' : formatCat(activeCat);
      empty.classList.toggle('show', shown === 0);
      emptyQuery.textContent = q;
    }

    const FAMILY_NOTES = {
      duotone: 'Two-tone icons: a crisp line layer over a translucent body.',
      clean: 'Modern minimal outlines (1.40px) without the small inner details.',
      tile: 'App-icon tiles: the icon cut out of a filled rounded square.',
      sharp: 'True square corners with flat line ends (1.85px).',
      slab: 'Airy Slab icons with tight corners (1.40px), plus letterpress Slab Press with a heavy base, and Duo variants.',
      pixel: 'Retro pixel art: one-pixel lines on a 19×19 grid.',
      sketch: 'Hand-drawn pencil lines with a loose second stroke.',
    };

    const SUBSTYLE_BAR = {
      slab: [
        { label: 'Slab', key: 'slab', duo: false },
        { label: 'Slab Duo', key: 'slab', duo: true },
        { label: 'Slab Press', key: 'slab_press', duo: false },
        { label: 'Slab Press Duo', key: 'slab_press', duo: true },
      ],
    };

    function familyOf(styleKey) {
      if (['regular', 'solid', 'light', 'thin', 'bold'].includes(styleKey)) return 'classic';
      if (styleKey === 'slab_press') return 'slab';
      return styleKey;
    }

    function setStyle(key, nextType = null, duoLayer = null) {
      const st = STYLES.find((s) => s.key === key) || STYLES[0];
      activeKey = st.key;
      activeClass = st.className;
      if (nextType !== null) activeType = nextType;
      activeDuoLayer = duoLayer !== null ? duoLayer : activeKey === 'duotone';
      const fam = familyOf(activeKey);
      famTabs.forEach((t) => t.classList.toggle('active', t.dataset.familyKey === fam));

      // Show Classic weight controls only for Classic family (Font Awesome pattern)
      const isClassic = fam === 'classic';
      weightList.style.display = isClassic ? 'flex' : 'none';
      familyNote.style.display = isClassic ? 'none' : 'block';
      if (!isClassic) familyNote.textContent = FAMILY_NOTES[fam] || '';

      // Show inline substyle link strip (e.g. Slab · Slab Duo · Slab Press · Slab Press Duo)
      const strip = document.getElementById('substyleStrip');
      const subs = SUBSTYLE_BAR[fam];
      if (subs) {
        strip.classList.add('show');
        strip.innerHTML = '';
        const brand = document.createElement('span');
        brand.className = 'substyle-brand';
        brand.textContent = fam;
        strip.appendChild(brand);
        subs.forEach((item, idx) => {
          if (idx > 0) {
            const dot = document.createElement('span');
            dot.className = 'substyle-dot';
            dot.textContent = '·';
            strip.appendChild(dot);
          }
          const btn = document.createElement('button');
          const isAct = activeKey === item.key && activeDuoLayer === item.duo;
          btn.className = 'substyle-link' + (isAct ? ' active' : '');
          btn.textContent = item.label;
          btn.addEventListener('click', () => setStyle(item.key, 'all', item.duo));
          strip.appendChild(btn);
        });
      } else {
        strip.classList.remove('show');
        strip.innerHTML = '';
      }

      weightBtns.forEach((b) => {
        const match = b.dataset.style === activeKey &&
          ((b.dataset.type === 'solid' && activeType === 'solid') ||
           (b.dataset.type !== 'solid' && activeType !== 'solid'));
        b.classList.toggle('active', match);
      });

      document.body.classList.toggle('is-duotone', activeDuoLayer);
      document.documentElement.style.setProperty('--active-font', activeKey === 'duotone' ? "'SoftIconsDuotonePrimary'" : "'" + st.fontFamily + "'");
      if (!isClassic && activeType === 'solid') activeType = 'all';
      document.getElementById('navDuo').classList.toggle('active', activeDuoLayer);
      document.getElementById('navSolid').classList.toggle('active', activeKey === 'solid');
      document.getElementById('navAll').classList.toggle('active', !activeDuoLayer && activeKey !== 'solid');
      filter();
      if (selectedCard && scrim.classList.contains('open')) renderModal(selectedCard);
    }

    function renderModal(card) {
      selectedCard = card;
      scrim.style.setProperty('--c', card.dataset.tint);
      const isSolid = card.dataset.solid === '1';
      const ch = String.fromCodePoint(parseInt(card.dataset.hex, 16));
      document.getElementById('mTitle').textContent = card.dataset.name;
      document.getElementById('mCat').textContent = card.dataset.cat;
      document.getElementById('mCode').textContent = 'U+' + card.dataset.hex;
      document.getElementById('mBg').textContent = ch;
      document.getElementById('mFg').textContent = ch;

      const pills = document.getElementById('mStylePills');
      pills.innerHTML = '';
      const altName = isSolid ? card.dataset.name.replace(/_solid$/, '') : card.dataset.name + '_solid';
      const altCard = cardByName.get(altName);
      if (altCard) {
        const b = document.createElement('button');
        b.className = 'm-pill';
        b.textContent = isSolid ? 'Switch to Outline' : 'Switch to Solid';
        b.addEventListener('click', () => {
          if (activeKey !== 'regular' && !isSolid) setStyle('regular');
          renderModal(altCard);
        });
        pills.appendChild(b);
      }

      document.getElementById('mCodeOut').textContent = dartSnippet(card);
      document.getElementById('mCopyBtn').onclick = () => copyText(dartSnippet(card));

      const matrix = document.getElementById('mMatrix');
      matrix.innerHTML = '';
      for (const st of STYLES) {
        if (isSolid && st.key !== 'regular') continue;
        const tile = document.createElement('button');
        tile.className = 'mat-tile' + (st.key === activeKey ? ' active' : '') + (st.key === 'duotone' ? ' is-duo' : '');
        const stack = document.createElement('span');
        stack.className = 'glyph-stack';
        const bg = document.createElement('span');
        bg.className = 'duo-bg-tile';
        bg.textContent = ch;
        const fg = document.createElement('span');
        fg.style.fontFamily = st.key === 'duotone' ? 'SoftIconsDuotonePrimary' : st.fontFamily;
        fg.style.fontSize = '22px';
        fg.style.lineHeight = '1';
        fg.textContent = ch;
        stack.append(bg, fg);
        const lbl = document.createElement('span');
        lbl.className = 'mat-label';
        lbl.textContent = st.label;
        tile.append(stack, lbl);
        tile.addEventListener('click', () => setStyle(st.key));
        matrix.appendChild(tile);
      }
    }

    // Downloads: outlines are read from the fonts inside this page.
    const fonts = new Map();
    function fontOf(family) {
      if (fonts.has(family)) return fonts.get(family);
      const css = document.querySelector('style').textContent;
      const from = css.indexOf('base64,', css.indexOf("font-family: '" + family + "'")) + 7;
      const text = atob(css.slice(from, css.indexOf("'", from)));
      const bytes = Uint8Array.from(text, (ch) => ch.charCodeAt(0));
      const data = new DataView(bytes.buffer);
      const tables = {};
      for (let i = 0; i < data.getUint16(4); i++) {
        tables[text.substr(12 + i * 16, 4)] = data.getUint32(20 + i * 16);
      }
      const font = { data, tables, scale: 24 / data.getUint16(tables.head + 18), ascent: data.getInt16(tables.hhea + 4) };
      fonts.set(family, font);
      return font;
    }
    function glyphIndex({ data, tables }, code) {
      const at = tables.cmap + data.getUint32(tables.cmap + 8);
      const size = data.getUint16(at + 6);
      for (let s = 0; s < size; s += 2) {
        if (code > data.getUint16(at + 14 + s)) continue;
        if (code < data.getUint16(at + 16 + size + s)) return 0;
        return (code + data.getUint16(at + 16 + size * 2 + s)) & 0xffff;
      }
      return 0;
    }
    function glyphPath(family, code) {
      const font = fontOf(family);
      const { data, tables, scale, ascent } = font;
      const glyph = glyphIndex(font, code);
      if (!glyph) throw new Error('No outline for ' + code.toString(16));
      let at = tables.glyf + data.getUint32(tables.loca + glyph * 4);
      const count = data.getInt16(at);
      at += 10;
      const ends = [];
      for (let i = 0; i < count; i++, at += 2) ends.push(data.getUint16(at));
      at += 2 + data.getUint16(at);
      const flags = [];
      while (flags.length <= ends[count - 1]) flags.push(data.getUint8(at++));
      const axis = (short, same) => {
        let value = 0;
        return flags.map((flag) => {
          if (flag & short) value += (flag & same ? 1 : -1) * data.getUint8(at++);
          else if (!(flag & same)) { value += data.getInt16(at); at += 2; }
          return value;
        });
      };
      const xs = axis(2, 16), ys = axis(4, 32);
      const num = (v) => String(+(v * scale).toFixed(3));
      let from = 0;
      return ends.map((end) => {
        const pts = [];
        for (; from <= end; from++) pts.push(num(xs[from]) + ' ' + num(ascent - ys[from]));
        return 'M' + pts.join('L') + 'Z';
      }).join('');
    }
    /** Back to front. Lines have no color unless one was picked. */
    function layersOf(card) {
      const code = parseInt(card.dataset.hex, 16);
      const lines = { d: glyphPath(activeKey === 'duotone' ? 'SoftIconsDuotonePrimary' : activeClass, code), color: customColor };
      return activeDuoLayer ? [{ d: glyphPath('SoftIconsDuotone', code), color: card.dataset.tint }, lines] : [lines];
    }
    const MOTION_FRAMES = ${JSON.stringify(Object.fromEntries(MOTIONS.map(([key]) => [key, motionFrames(key)])))};
    function svgOf(card, motion = '') {
      const paths = layersOf(card).map((l) => '<path' + (l.color ? ' fill="' + l.color + '"' : '') + ' d="' + l.d + '"/>').join('\\n');
      const open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ';
      if (!motion) return open + '24 24" fill="currentColor">\\n' + paths + '\\n</svg>\\n';
      // The larger frame leaves room to move. Swings turn around the top edge.
      const y = motion === 'bounce' ? 24 : motion === 'swing' ? 6 : 18;
      const timing = document.querySelector('[data-motion="' + motion + '"]').dataset.timing;
      return open + '36 36" fill="currentColor">\\n<style>\\n@keyframes move {' + MOTION_FRAMES[motion] + '}\\n' +
        '.icon { transform-origin: 0 0; animation: move ' + timing + ' infinite; }\\n' +
        '@media (prefers-reduced-motion: reduce) { .icon { animation: none; } }\\n<' + '/style>\\n' +
        '<g transform="translate(18 ' + y + ')"><g class="icon"><g transform="translate(-12 ' + (motion === 'swing' ? 0 : -12) + ')">\\n' +
        paths + '\\n</g></g></g>\\n</svg>\\n';
    }
    function pngOf(card, side = 1024) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext('2d');
      ctx.scale(side / 24, side / 24);
      for (const l of layersOf(card)) { ctx.fillStyle = l.color || '#17141f'; ctx.fill(new Path2D(l.d)); }
      return new Promise((done) => canvas.toBlob(done, 'image/png'));
    }
    const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
      for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
      return n;
    });
    /** Packs text files into a zip, without compression. */
    function zipOf(files) {
      const enc = new TextEncoder();
      const body = [], index = [];
      let offset = 0, indexSize = 0;
      const fields = (list) => {
        const view = new DataView(new ArrayBuffer(list.reduce((n, [size]) => n + size, 0)));
        let at = 0;
        for (const [size, value] of list) { size === 2 ? view.setUint16(at, value, true) : view.setUint32(at, value, true); at += size; }
        return new Uint8Array(view.buffer);
      };
      for (const [name, text] of files) {
        const path = enc.encode(name), bytes = enc.encode(text);
        let crc = 0xffffffff;
        for (const b of bytes) crc = CRC[(crc ^ b) & 0xff] ^ (crc >>> 8);
        const common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, (crc ^ 0xffffffff) >>> 0], [4, bytes.length], [4, bytes.length], [2, path.length], [2, 0]];
        const head = fields([[4, 0x04034b50], ...common]);
        const entry = fields([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]);
        body.push(head, path, bytes);
        index.push(entry, path);
        offset += head.length + path.length + bytes.length;
        indexSize += entry.length + path.length;
      }
      const end = fields([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, indexSize], [4, offset], [2, 0]]);
      return new Blob([...body, ...index, end], { type: 'application/zip' });
    }
    function saveFile(name, content, type) {
      const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      showToast('Downloaded ' + name);
    }
    const slug = (s) => s.replace(/([A-Z])/g, '-$1').replace(/_/g, '-').toLowerCase();
    const styleSlug = () => slug(activeKey) + (activeDuoLayer && activeKey !== 'duotone' ? '-duo' : '');
    const fileName = (card) => card.dataset.name + '-' + styleSlug();
    document.getElementById('saveSvg').addEventListener('click', () =>
      saveFile(fileName(selectedCard) + '.svg', svgOf(selectedCard), 'image/svg+xml'));
    document.getElementById('saveMoving').addEventListener('click', () =>
      saveFile(fileName(selectedCard) + '-' + slug(activeMotion) + '.svg', svgOf(selectedCard, activeMotion), 'image/svg+xml'));
    document.getElementById('savePng').addEventListener('click', async () => {
      const name = fileName(selectedCard) + '.png';
      saveFile(name, await pngOf(selectedCard));
    });
    document.getElementById('saveAll').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const label = document.getElementById('saveAllText');
      const text = label.textContent;
      const folder = 'soft-icons-' + slug(activeCat) + '-' + styleSlug();
      btn.disabled = true;
      label.textContent = 'Preparing…';
      await new Promise((done) => setTimeout(done, 30));
      try {
        const shown = cards.filter((c) => !c.classList.contains('hidden'));
        saveFile(folder + '.zip', zipOf(shown.map((c) => [folder + '/' + c.dataset.name + '.svg', svgOf(c)])));
      } finally {
        btn.disabled = false;
        label.textContent = text;
      }
    });

    function openModal(card) {
      renderModal(card);
      scrim.classList.add('open');
    }
    function closeModal() {
      scrim.classList.remove('open');
      sidebar.classList.remove('open');
    }

    // Init theme
    try {
      const saved = localStorage.getItem('softicons-fa-theme');
      if (saved === 'dark' || saved === 'light') applyTheme(saved);
    } catch {}

    setStyle('duotone', 'all');

    // Events
    document.getElementById('themeToggle').addEventListener('click', () => {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    document.getElementById('navAll').addEventListener('click', () => setStyle('regular', 'all'));
    document.getElementById('navSolid').addEventListener('click', () => setStyle('solid', 'outline'));
    document.getElementById('navDuo').addEventListener('click', () => setStyle('duotone', 'all'));
    document.getElementById('navDock').addEventListener('click', (e) => {
      const on = document.body.classList.toggle('show-dock');
      e.currentTarget.classList.toggle('active', on);
    });
    document.getElementById('mobileFilterBtn').addEventListener('click', () => sidebar.classList.toggle('open'));
    document.getElementById('modalClose').addEventListener('click', closeModal);
    scrim.addEventListener('click', (e) => { if (e.target === scrim) closeModal(); });

    for (const d of document.querySelectorAll('.stage-dot')) {
      d.addEventListener('click', () => {
        const st = document.getElementById('mStage');
        st.classList.remove('bg-white', 'bg-navy', 'bg-amber');
        if (d.dataset.stage !== 'default') st.classList.add('bg-' + d.dataset.stage);
      });
    }
    for (const m of document.querySelectorAll('#motionPills .m-pill')) {
      m.addEventListener('click', () => {
        document.querySelectorAll('#motionPills .m-pill').forEach((x) => x.classList.toggle('active', x === m));
        activeMotion = m.dataset.motion;
        const root = document.documentElement.style;
        root.setProperty('--motion', activeMotion ? 'si-' + activeMotion + ' ' + m.dataset.timing + ' infinite' : 'none');
        root.setProperty('--motion-origin', activeMotion === 'swing' ? 'top center' : 'center');
        document.getElementById('saveMoving').hidden = !activeMotion;
        if (selectedCard) renderModal(selectedCard);
      });
    }
    for (const t of document.querySelectorAll('.code-tab')) {
      t.addEventListener('click', () => {
        document.querySelectorAll('.code-tab').forEach((x) => x.classList.remove('active'));
        t.classList.add('active');
        activeCodeTab = t.dataset.tab;
        if (selectedCard) {
          document.getElementById('mCodeOut').textContent = dartSnippet(selectedCard);
          document.getElementById('mCopyBtn').onclick = () => copyText(dartSnippet(selectedCard));
        }
      });
    }
    for (const t of famTabs) t.addEventListener('click', () => setStyle(t.dataset.defaultStyle, 'all'));
    for (const b of weightBtns) {
      b.addEventListener('click', () => setStyle(b.dataset.style, b.dataset.type));
    }
    for (const v of viewBtns) {
      v.addEventListener('click', () => {
        viewBtns.forEach((x) => x.classList.remove('active'));
        v.classList.add('active');
        document.body.classList.remove('view-compact', 'view-list');
        if (v.dataset.view !== 'roomy') document.body.classList.add('view-' + v.dataset.view);
      });
    }
    for (const ci of catItems) {
      ci.addEventListener('click', () => {
        catItems.forEach((x) => x.classList.remove('active'));
        ci.classList.add('active');
        activeCat = ci.dataset.cat;
        filter();
        if (window.innerWidth <= 900) sidebar.classList.remove('open');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    sortSelect.addEventListener('change', applySort);
    search.addEventListener('input', filter);
    searchClear.addEventListener('click', () => { search.value = ''; filter(); search.focus(); });
    size.addEventListener('input', () => {
      document.documentElement.style.setProperty('--icon-size', size.value + 'px');
      sizeVal.textContent = size.value + 'px';
    });
    duoOp.addEventListener('input', () => {
      document.documentElement.style.setProperty('--duo-bg-opacity', (duoOp.value / 100).toFixed(2));
      duoOpVal.textContent = duoOp.value + '%';
    });
    for (const sw of swatches) {
      sw.addEventListener('click', () => {
        swatches.forEach((x) => x.classList.remove('active'));
        sw.classList.add('active');
        if (sw.dataset.color === 'default') {
          customColor = null;
          colorVal.textContent = 'Default';
          applyTheme(document.documentElement.getAttribute('data-theme'));
        } else {
          customColor = sw.dataset.color;
          colorVal.textContent = customColor.toUpperCase();
          document.documentElement.style.setProperty('--icon-color', customColor);
          colorPicker.value = customColor;
        }
      });
    }
    colorPicker.addEventListener('input', () => {
      swatches.forEach((x) => x.classList.remove('active'));
      customColor = colorPicker.value;
      colorVal.textContent = customColor.toUpperCase();
      document.documentElement.style.setProperty('--icon-color', customColor);
    });
    for (const d of document.querySelectorAll('.dock-item')) {
      d.addEventListener('click', () => {
        document.querySelectorAll('.dock-item').forEach((x) => x.classList.remove('active'));
        d.classList.add('active');
      });
    }
    for (const c of cards) {
      c.addEventListener('click', (e) => {
        if (e.shiftKey) copyText(dartSnippet(c, 'dart'));
        else openModal(c);
      });
    }
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); search.focus(); search.select();
      } else if (e.key === '/' && document.activeElement !== search) {
        e.preventDefault(); search.focus();
      } else if (e.key === 'Escape') {
        closeModal();
      }
    });
  </script>
</body>
</html>
`;
}
