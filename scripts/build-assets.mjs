// Generates the animated Neo-95 SVGs used by README.md.
//   node scripts/build-assets.mjs
// Output goes to ../assets. No dependencies. The pixel font is the DotGothic16
// subset next to this file (SIL OFL 1.1), embedded in every SVG as base64.
//
// Rules that keep the SVGs safe on GitHub (they load through <img>):
//  - no scripts, no external resources, only CSS/SMIL-free keyframes
//  - the un-animated state is the finished state, so `prefers-reduced-motion`
//    (which switches animation off) still shows a complete picture
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'assets');
fs.mkdirSync(OUT, { recursive: true });
const ICONS = JSON.parse(fs.readFileSync(path.join(HERE, 'icons.json'), 'utf8')); // simple-icons paths (CC0)
const FONT = fs.readFileSync(path.join(HERE, 'DotGothic16-subset.woff2')).toString('base64');

// ---- palette: 16 VGA colours + the Neo-95 support tones from core-ui/Tokens.kt
const C = {
  black: '#000000', white: '#ffffff', silver: '#c0c0c0', gray: '#808080',
  red: '#ff0000', maroon: '#800000', yellow: '#ffff00', olive: '#808000',
  lime: '#00ff00', green: '#008000', cyan: '#00ffff', teal: '#008080',
  blue: '#0000ff', navy: '#000080', magenta: '#ff00ff', purple: '#800080',
  light: '#dfdfdf', dark: '#404040', deepNavy: '#00005c', midnight: '#07072b',
  ink: '#101020', mutedD: '#b8c0e0', tblue: '#1084d0',
};

// ---- per-document state
let CSS = [], DEFS = [], UID = 0;
const begin = () => { CSS = []; DEFS = []; UID = 0; };
const uid = () => ++UID;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f = (n) => +n.toFixed(3);
function rng(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

const BASE_CSS = `
@font-face{font-family:'DG';src:url(data:font/woff2;base64,${FONT}) format('woff2')}
text{font-family:'DG','DotGothic16','MS Gothic',ui-monospace,monospace;white-space:pre}
rect,path,polygon{shape-rendering:crispEdges}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

function grain(w, h) {
  return `<filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="95" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0.7 0.7 0.7 0 -0.55  0.7 0.7 0.7 0 -0.55  0.7 0.7 0.7 0 -0.55  0 0 0 0 1"/></filter><rect width="${w}" height="${h}" filter="url(#grain)" opacity=".34" style="mix-blend-mode:overlay;pointer-events:none"/>`;
}
function doc({ w, h, title, desc, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>
<defs><style>${BASE_CSS}${CSS.join('\n')}</style>${DEFS.join('')}</defs>
${body}
${grain(w, h)}
</svg>
`;
}
function save(name, svg) {
  fs.writeFileSync(path.join(OUT, name), svg);
  console.log(name.padEnd(22), (svg.length / 1024).toFixed(1) + ' KB');
}

// ---- primitives
const r = (x, y, w, h, fill, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const txt = (x, y, size, fill, s, extra = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}"${extra ? ' ' + extra : ''}>${esc(s)}</text>`;
// text with a fixed advance so layout never depends on the font's own metrics
const fixed = (x, y, size, adv, fill, s, extra = '') =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}" textLength="${f(s.length * adv)}" lengthAdjust="spacing"${extra ? ' ' + extra : ''}>${esc(s)}</text>`;

function raised(x, y, w, h, { fill = C.silver, b = 1 } = {}) {
  return r(x, y, w, h, fill) +
    r(x, y, w - b, b, C.white) + r(x, y, b, h - b, C.white) +
    r(x + w - b, y, b, h, C.black) + r(x, y + h - b, w, b, C.black) +
    r(x + b, y + b, w - 3 * b, b, C.light) + r(x + b, y + b, b, h - 3 * b, C.light) +
    r(x + w - 2 * b, y + b, b, h - 2 * b, C.gray) + r(x + b, y + h - 2 * b, w - 2 * b, b, C.gray);
}
function sunken(x, y, w, h, { fill = C.white, b = 1 } = {}) {
  return r(x, y, w, h, fill) +
    r(x, y, w - b, b, C.gray) + r(x, y, b, h - b, C.gray) +
    r(x + w - b, y, b, h, C.white) + r(x, y + h - b, w, b, C.white) +
    r(x + b, y + b, w - 3 * b, b, C.black) + r(x + b, y + b, b, h - 3 * b, C.black) +
    r(x + w - 2 * b, y + b, b, h - 2 * b, C.light) + r(x + b, y + h - 2 * b, w - 2 * b, b, C.light);
}
function groupbox(x, y, w, h, label) {
  const lw = label.length * 8 + 12;
  return r(x, y + 7, w, h - 7, 'none', `stroke="${C.gray}" stroke-width="1"`) +
    r(x + 1, y + 8, w, h - 7, 'none', `stroke="${C.white}" stroke-width="1"`) +
    r(x + 10, y, lw, 16, C.silver) + fixed(x + 16, y + 13, 14, 8, C.black, label);
}

// tiny 8x8 pixel glyphs, drawn as rects
const GLYPH = {
  book: ['.######.', '##....##', '#.####.#', '#......#', '#.####.#', '#......#', '#.####.#', '########'],
  house: ['...##...', '..####..', '.######.', '########', '########', '###..###', '###..###', '###..###'],
  grid: ['##.##.##', '##.##.##', '........', '##.##.##', '##.##.##', '........', '##.##.##', '##.##.##'],
  flag: ['#####...', '######..', '#######.', '######..', '#.......', '#.......', '#.......', '#.......'],
  prompt: ['........', '##......', '.##.....', '..##....', '.##.....', '##..####', '........', '........'],
  ninja: ['.######.', '########', '########', '#......#', '#.#..#.#', '########', '.######.', '........'],
  folder: ['.####...', '########', '#......#', '#......#', '#......#', '#......#', '#......#', '########'],
  globe: ['..####..', '.#.##.#.', '#..##..#', '########', '#..##..#', '#..##..#', '.#.##.#.', '..####..'],
  pin: ['..####..', '.######.', '.##..##.', '.##..##.', '.######.', '..####..', '...##...', '....#...'],
  doc: ['######..', '#....##.', '#....###', '#.....#.', '#.###.#.', '#.....#.', '#.###.#.', '#######.'],
  heart: ['........', '.##..##.', '########', '########', '########', '.######.', '..####..', '...##...'],
  star: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##', '#......#'],
};
function glyph(name, x, y, s, fill) {
  let out = '';
  GLYPH[name].forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      if (row[i] === '#') { let k = i; while (k < row.length && row[k] === '#') k++; out += r(x + i * s, y + j * s, (k - i) * s, s, fill); i = k; } else i++;
    }
  });
  return out;
}

// ---- shared animation bits
// Twinkling stars + drifting pixel clouds + CRT scanlines + rolling band.
function wallpaper(w, h, seed, { stars = 46, clouds = 3 } = {}) {
  const R = rng(seed);
  const wid = uid();
  DEFS.push(`<linearGradient id="wall${wid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.deepNavy}"/><stop offset="1" stop-color="#004c56"/></linearGradient>`);
  DEFS.push(`<pattern id="scan${wid}" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".2"/></pattern>`);
  DEFS.push(`<linearGradient id="roll${wid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#9fffff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
  CSS.push(`.tw{animation:tw 3s steps(1) infinite}@keyframes tw{0%{opacity:1}50%{opacity:.12}}`);
  CSS.push(`.roll{animation:roll 7s linear infinite}@keyframes roll{from{transform:translateY(-80px)}to{transform:translateY(${h}px)}}`);
  let out = r(0, 0, w, h, `url(#wall${wid})`);
  const starCols = [C.white, C.cyan, C.yellow, C.mutedD];
  for (let i = 0; i < stars; i++) {
    const x = Math.floor(R() * (w / 4)) * 4, y = Math.floor(R() * (h / 4)) * 4;
    out += r(x, y, i % 5 === 0 ? 4 : 2, i % 5 === 0 ? 4 : 2, starCols[i % 4],
      `class="tw" style="animation-duration:${f(1.6 + R() * 3)}s;animation-delay:-${f(R() * 4)}s"`);
  }
  const SHAPES = [
    ['..XXXX....', '.XXXXXXX..', 'XXXXXXXXXX', 'XXXXXXXXXX', '.XXXXXXXX.'],
    ['...XXX......', '.XXXXXXXX...', 'XXXXXXXXXXXX', 'XXXXXXXXXXXX', '..XXXXXXXX..'],
  ];
  for (let i = 0; i < clouds; i++) {
    const sh = SHAPES[i % 2], cell = 8 + (i % 2) * 4, cw = sh[0].length * cell;
    const y0 = 20 + Math.floor(R() * (h * 0.5 / 4)) * 4, x0 = Math.floor(R() * (w - cw));
    let cells = '';
    sh.forEach((row, j) => { for (let k = 0; k < row.length; k++) if (row[k] === 'X') cells += r(k * cell, j * cell, cell, cell, '#fff'); });
    const dur = 75 + i * 22;
    CSS.push(`@keyframes cl${wid}_${i}{from{transform:translateX(${-(x0 + cw)}px)}to{transform:translateX(${w - x0}px)}}`);
    out += `<g transform="translate(${x0},${y0})" opacity="${0.07 + (i % 2) * 0.04}"><g style="animation:cl${wid}_${i} ${dur}s linear infinite;animation-delay:-${f(R() * dur * 0.7)}s">${cells}</g></g>`;
  }
  out += r(0, 0, w, h, `url(#scan${wid})`);
  out += `<g clip-path="url(#wc${wid})"><rect class="roll" x="0" y="0" width="${w}" height="80" fill="url(#roll${wid})"/></g>`;
  DEFS.push(`<clipPath id="wc${wid}"><rect width="${w}" height="${h}"/></clipPath>`);
  return out;
}

// Win95 title bar (navy -> blue) with a sweeping shine and the three caption buttons.
function titleBar(x, y, w, text, { h = 26, kind = 'win' } = {}) {
  const id = uid();
  DEFS.push(`<linearGradient id="tb${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.navy}"/><stop offset="1" stop-color="${C.tblue}"/></linearGradient>`);
  DEFS.push(`<clipPath id="tc${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`);
  CSS.push(`@keyframes sh${id}{0%,55%{transform:translateX(-140px)}100%{transform:translateX(${w + 140}px)}}`);
  let out = r(x, y, w, h, `url(#tb${id})`);
  out += `<g clip-path="url(#tc${id})"><g style="animation:sh${id} 6s linear infinite"><polygon points="${x},${y + h} ${x + 26},${y} ${x + 56},${y} ${x + 30},${y + h}" fill="#fff" opacity=".16"/></g></g>`;
  // small app icon
  out += r(x + 6, y + 6, 14, 14, C.silver) + r(x + 6, y + 6, 14, 4, C.navy) + r(x + 8, y + 12, 10, 6, C.white);
  out += fixed(x + 28, y + h - 8, 15, 8, C.white, text) + fixed(x + 28.6, y + h - 8, 15, 8, C.white, text);
  const by = y + 4, bh = h - 8, bw = 22;
  let bx = x + w - 4 - bw;
  out += raised(bx, by, bw, bh) + r(bx + 5, by + bh - 7, 9, 2, C.black); // minimise
  bx -= bw + 2;
  out += raised(bx, by, bw, bh) + r(bx + 5, by + 3, 11, 9, 'none', `stroke="${C.black}" stroke-width="1"`) + r(bx + 5, by + 3, 11, 2, C.black); // maximise
  bx -= bw + 2;
  out += raised(bx, by, bw, bh); // close: pixel X
  for (let i = 0; i < 6; i++) out += r(bx + 6 + i * 2, by + 3 + i * 2, 2, 2, C.black) + r(bx + 16 - i * 2, by + 3 + i * 2, 2, 2, C.black);
  return out;
}
function windowFrame(x, y, w, h, title) {
  return raised(x, y, w, h, { b: 2 }) + titleBar(x + 4, y + 4, w - 8, title);
}
function menuBar(x, y, items) {
  let out = '', cx = x;
  for (const it of items) { out += fixed(cx, y + 13, 13, 7, C.black, it); out += r(cx, y + 15, 7, 1, C.black); cx += it.length * 7 + 18; }
  return out;
}

// Typewriter line: text sits under a well-coloured cover that slides away in `steps(n)`.
// `T` is the loop length in seconds; every timestamp is in seconds.
function typed({ x, y, size, adv, segs, t0, t1, T, bg, clip, cursor = C.yellow, last = false }) {
  const id = uid(), n = segs.reduce((a, s) => a + s.t.length, 0), W = n * adv, p = (t) => f((t / T) * 100);
  let out = `<g class="lg"${clip ? ` clip-path="url(#${clip})"` : ''}>`, cx = x;
  for (const s of segs) { out += fixed(cx, y, size, adv, s.c, s.t); cx += s.t.length * adv; }
  out += r(x - 1, y - size, W + 4, size * 1.4, bg, `style="transform:translateX(${W + 4}px);animation:cv${id} ${T}s infinite"`);
  out += '</g>';
  CSS.push(`@keyframes cv${id}{0%,${p(t0)}%{transform:translateX(0);animation-timing-function:steps(${n},end)}${p(t1)}%,100%{transform:translateX(${W + 4}px)}}`);
  let cu = `0%,${p(t0) - 0.01}%{opacity:0;transform:translateX(0)}${p(t0)}%{opacity:1;transform:translateX(0);animation-timing-function:steps(${n},end)}${p(t1)}%{opacity:1;transform:translateX(${W}px)}`;
  if (last) {
    for (let t = t1 + 0.5, on = false; t < T - 1.3; t += 0.5, on = !on) cu += `${p(t)}%{opacity:${on ? 1 : 0};transform:translateX(${W}px)}`;
    cu += `${p(T - 1.2)}%,100%{opacity:0;transform:translateX(${W}px)}`;
  } else cu += `${p(t1) + 0.01}%,100%{opacity:0;transform:translateX(${W}px)}`;
  CSS.push(`@keyframes cu${id}{${cu}}`);
  out += r(x, y - size + 2, Math.max(adv - 1, 6), size, cursor, `style="opacity:0;animation:cu${id} ${T}s infinite"`);
  return out;
}
const lineFadeCss = (T) => `.lg{animation:lf ${T}s infinite}@keyframes lf{0%,${f(((T - 1.2) / T) * 100)}%{opacity:1}${f(((T - 0.5) / T) * 100)}%,99.9%{opacity:0}100%{opacity:1}}`;

// Counter: `frames` stacked <text>s, each visible for one slot, last one holds.
function counter({ x, y, size, fill, target, T = 10, start = 0.4, dur = 2.2, frames = 30, fmt = (v) => v.toLocaleString('en-US') }) {
  const id = uid(), slot = dur / frames;
  CSS.push(`.cf${id}{opacity:0;animation:cs${id} ${T}s infinite}`);
  CSS.push(`@keyframes cs${id}{0%{opacity:1}${f((slot / T) * 100)}%,100%{opacity:0}}`);
  CSS.push(`.cl${id}{animation:cz${id} ${T}s infinite}@keyframes cz${id}{0%,${f((start / T) * 100)}%{opacity:0}${f(((start + 0.001) / T) * 100)}%,${f(((T - 0.6) / T) * 100)}%{opacity:1}${f(((T - 0.55) / T) * 100)}%,100%{opacity:0}}`);
  let out = '';
  for (let k = 0; k < frames - 1; k++) {
    const e = 1 - Math.pow(1 - (k + 1) / frames, 3);
    out += txt(x, y, size, fill, fmt(Math.round(target * e)), `class="cf${id}" style="animation-delay:${f(start + k * slot)}s"`);
  }
  out += txt(x, y, size, fill, fmt(target), `class="cl${id}" style="opacity:1"`);
  return out;
}

const DESK_CSS = `.bob{animation:bob 1.6s steps(1) infinite}@keyframes bob{0%{transform:translateY(0)}50%{transform:translateY(-3px)}}`;
function deskIcon({ x, y, label, color, g, delay = 0, sel = false, ink = C.white }) {
  let out = `<g class="bob" style="animation-delay:-${delay}s">${raised(x, y, 48, 48, { fill: color, b: 2 })}${glyph(g, x + 8, y + 8, 4, ink)}</g>`;
  const lw = label.length * 7 + 8;
  if (sel) out += r(x + 24 - lw / 2, y + 54, lw, 17, C.navy, 'class="blink"');
  out += fixed(x + 24 - (label.length * 7) / 2, y + 67, 13, 7, C.white, label);
  return out;
}
const BLINK_CSS = `.blink{animation:blink 1.2s steps(1) infinite}@keyframes blink{0%{opacity:1}50%{opacity:0}}`;

function taskbar(w, y, { task = 'mirimomekiku.exe', place = 'Cagayan de Oro, Philippines', tray = 'UTC+8 · PHT' } = {}) {
  CSS.push('.vol{animation:vol 1.4s steps(1) infinite}@keyframes vol{0%{transform:scaleY(1)}33%{transform:scaleY(.6)}66%{transform:scaleY(.85)}}');
  let out = raised(0, y, w, 40, { b: 1 }) + r(0, y + 1, w, 1, C.white);
  // location panel (replaces the Start button)
  out += sunken(6, y + 6, 238, 29) + glyph('pin', 13, y + 11, 2, C.maroon) + fixed(36, y + 25, 13, 7.4, C.black, place);
  const tw = 150, tx = w - tw - 6;
  out += sunken(tx, y + 6, tw, 29);
  for (let i = 0; i < 4; i++) out += '<g style="transform-origin:0 ' + (y + 27) + 'px" class="vol"><rect x="' + (tx + 10 + i * 5) + '" y="' + (y + 27 - 4 - i * 3) + '" width="3" height="' + (4 + i * 3) + '" fill="' + C.navy + '" style="animation-delay:-' + (i * 0.35) + 's"/></g>';
  out += fixed(tx + 40, y + 25, 14, 8, C.black, tray);
  return out;
}

// =====================================================================================
// hero.svg
// =====================================================================================
function hero() {
  begin();
  const W = 880, H = 420, WALL = 380;
  CSS.push(DESK_CSS, BLINK_CSS);
  let body = wallpaper(W, WALL, 95);
  // desktop icons
  body += deskIcon({ x: 36, y: 30, label: 'Projects', color: C.teal, g: 'folder', delay: 0, sel: true });
  body += deskIcon({ x: 36, y: 126, label: 'Retro95', color: C.navy, g: 'grid', delay: 0.4 });
  body += deskIcon({ x: 36, y: 222, label: 'Pixels', color: C.purple, g: 'heart', delay: 0.8 });
  body += deskIcon({ x: W - 84, y: 30, label: 'Portfolio', color: C.green, g: 'globe', delay: 0.6 });
  body += deskIcon({ x: W - 84, y: 126, label: 'CV.pdf', color: C.maroon, g: 'doc', delay: 1.0 });
  body += deskIcon({ x: W - 84, y: 222, label: 'Games', color: C.silver, g: 'star', delay: 0.2, ink: C.black });
  // main window
  const x = 190, y = 26, w = 500, h = 330;
  body += windowFrame(x, y, w, h, 'mirimomekiku.exe');
  body += menuBar(x + 12, y + 34, ['File', 'Edit', 'View', 'Help']);
  const wx = x + 10, wy = y + 58, ww = w - 20, wh = h - 68;
  body += sunken(wx, wy, ww, wh, { fill: C.midnight, b: 2 });
  const tx = wx + 18;
    const st = (name, tag, col) => [
    { t: '> ', c: C.cyan }, { t: name, c: C.white },
    { t: ' ' + '.'.repeat(30 - name.length - 1 - (tag.length - 12)) + ' ', c: C.gray }, { t: tag, c: col },
  ];
  const line = (yy, size, adv, segs) => { let cx = tx; let o = ''; for (const sg of segs) { o += fixed(cx, yy, size, adv, sg.c, sg.t); cx += sg.t.length * adv; } return o; };
  body += line(wy + 30, 16, 9, [{ t: 'C:\\> ', c: C.cyan }, { t: 'whoami', c: C.white }]);
  body += line(wy + 82, 46, 25, [{ t: 'mirimomekiku', c: C.yellow }]);
  body += line(wy + 110, 16, 9, [{ t: 'Software Developer · Philippines', c: C.mutedD }]);
  body += line(wy + 148, 16, 9, [{ t: 'C:\\> ', c: C.cyan }, { t: 'type now.txt', c: C.white }]);
  body += line(wy + 174, 16, 9, st('AdaptiveHub + Whipo', '[ SHIPPING ]', C.lime));
  body += line(wy + 198, 16, 9, st('AI agents + harnesses', '[ EXPLORING ]', C.cyan));
  body += line(wy + 222, 16, 9, st('Retro 95 Launcher', '[ BUILDING ]', C.yellow));
  body += line(wy + 250, 16, 9, [{ t: 'C:\\> ', c: C.cyan }]) + r(tx + 5 * 9, wy + 250 - 14, 8, 16, C.yellow);
  body += taskbar(W, WALL);
  return doc({
    w: W, h: H, body,
    title: 'mirimomekiku — Software Developer',
    desc: 'An animated Windows 95 desktop in the Neo-95 style. A terminal window types out: whoami, mirimomekiku, Software Developer in the Philippines, and what is in progress: AdaptiveHub and Whipo shipping, Kotlin and Jetpack Compose learning, Retro 95 Launcher building.',
  });
}

// =====================================================================================
// projects.svg
// =====================================================================================
function projects() {
  begin();
  const W = 880, T = 14;
  const items = [
    { name: 'AdaptiveHub LMS', d: ['Learning that adapts to', 'every student.'], s: 'Laravel · Flutter · MySQL', col: C.teal, g: 'book' },
    { name: 'Whipo', d: ['Marketplace for trusted', 'local service providers.'], s: 'Flutter · GetX', col: C.green, g: 'house' },
    { name: 'Retro 95 Launcher', d: ['Android home launcher', 'with a Neo-95 look.'], s: 'Kotlin · Jetpack Compose', col: C.navy, g: 'grid' },
    { name: 'Checkpoint', d: ['Local-first game library', '& backlog tracker.'], s: 'Expo · React Native', col: C.purple, g: 'flag' },
  ];
  const cols = 2, cw = 428, ch = 124, gx0 = 10, gy0 = 66, rows = 2;
  const H = gy0 + rows * ch + 40;
  let body = windowFrame(0, 0, W, H, 'Projects - C:\\mirimomekiku\\work');
  body += r(4, 34, W - 8, H - 38, C.silver) + menuBar(12, 34, ['File', 'Edit', 'View', 'Go', 'Help']);
  body += sunken(8, 58, W - 16, rows * ch + 12, { fill: C.midnight, b: 2 });
  // selection highlight steps through the items
  const pos = items.map((_, i) => ({ x: gx0 + 6 + (i % cols) * cw, y: gy0 - 2 + Math.floor(i / cols) * ch }));
  let kf = '';
  pos.forEach((p, i) => { kf += `${f((i / items.length) * 100)}%{transform:translate(${p.x}px,${p.y}px);animation-timing-function:step-end}`; });
  kf += `100%{transform:translate(${pos[0].x}px,${pos[0].y}px)}`;
  CSS.push(`@keyframes sel{${kf}}.sel{animation:sel ${T}s infinite}`);
  CSS.push(`.gl{animation:gl 5s linear infinite}@keyframes gl{0%,60%{transform:translateX(-30px)}100%{transform:translateX(90px)}}`);
  CSS.push(`.pop{animation:pop .6s steps(3) both}@keyframes pop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`);
  CSS.push(BLINK_CSS);
  body += `<g class="sel" style="transform:translate(${pos[0].x}px,${pos[0].y}px)">${r(0, 0, cw - 12, ch - 6, C.navy, 'opacity=".55"')}${r(0, 0, cw - 12, ch - 6, 'none', `stroke="${C.yellow}" stroke-dasharray="2 2"`)}</g>`;
  items.forEach((it, i) => {
    const cx = gx0 + 6 + (i % cols) * cw, cy = gy0 - 2 + Math.floor(i / cols) * ch;
    const id = uid();
    DEFS.push(`<clipPath id="g${id}"><rect x="${cx + 12}" y="${cy + 14}" width="64" height="64"/></clipPath>`);
    let cellSvg = raised(cx + 12, cy + 14, 64, 64, { fill: it.col, b: 2 }) + glyph(it.g, cx + 20, cy + 22, 6, it.ink || C.white);
    cellSvg += `<g clip-path="url(#g${id})"><g class="gl" style="animation-delay:-${i * 0.8}s"><polygon points="${cx + 12},${cy + 78} ${cx + 30},${cy + 14} ${cx + 38},${cy + 14} ${cx + 20},${cy + 78}" fill="#fff" opacity=".3"/></g></g>`;
    cellSvg += fixed(cx + 88, cy + 28, 17, 9, C.white, it.name);
    cellSvg += fixed(cx + 88, cy + 50, 13, 7, C.mutedD, it.d[0]) + fixed(cx + 88, cy + 66, 13, 7, C.mutedD, it.d[1]);
    cellSvg += fixed(cx + 88, cy + 90, 13, 7, C.cyan, it.s);
    body += `<g class="pop" style="animation-delay:${f(i * 0.18)}s">${cellSvg}</g>`;
  });
  const sy = H - 30;
  body += sunken(8, sy, 140, 22) + fixed(16, sy + 16, 13, 7, C.black, items.length + ' object(s)');
  body += sunken(152, sy, W - 160, 22) + fixed(160, sy + 16, 13, 7, C.black, 'more at mirimomekiku.space') + r(160 + 26 * 7 + 4, sy + 6, 7, 11, C.black, 'class="blink"');
  return doc({
    w: W, h: H, body,
    title: 'Projects',
    desc: 'An animated file-explorer window listing four projects: AdaptiveHub LMS, Whipo, Retro 95 Launcher and Checkpoint, each with a pixel icon, a one-line description and its stack.',
  });
}

// =====================================================================================
// about.svg  (bio + tech stack in one window)
// =====================================================================================
function about() {
  begin();
  const W = 880, T0 = 0.16;
  CSS.push(BLINK_CSS);
  const cats = [
    ['Mobile', [['Kotlin', '#7F52FF'], ['Jetpack Compose', '#4285F4'], ['Flutter', '#02569B'], ['Dart', '#0175C2'], ['React Native', '#61DAFB'], ['Expo', '#e8e8f4']]],
    ['Frontend & Web', [['React', '#61DAFB'], ['Next.js', '#ffffff'], ['Vite', '#646CFF'], ['React Router', '#CA4245'], ['TypeScript', '#3178C6'], ['Tailwind', '#38B2AC']]],
    ['Backend & Databases', [['Laravel', '#FF2D20'], ['Node.js', '#6DA55F'], ['Fastify', '#e8e8f4'], ['PostgreSQL', '#4A7FB5'], ['MySQL', '#4479A1'], ['Prisma', '#3982CE'], ['Supabase', '#3ECF8E']]],
    ['Agents & AI-assisted dev', [['Claude', '#D97757'], ['Codex', '#e8e8f4'], ['Gemini', '#8E75B2'], ['Antigravity', '#4285F4'], ['Qwen', '#6950EF'], ['Herdr', '#e8e8f4'], ['Orca', '#00c0c0'], ['DeepSeek', '#5786FE'], ['OpenCode', '#e8e8f4'], ['Cline', '#e8e8f4'], ['OpenClaw', '#FF4D4D'], ['Hermes', '#0091CD'], ['LangGraph', '#7FC8FF']]],
    ['Creative & UI/UX', [['Figma', '#F24E1E'], ['Aseprite', '#7D929E'], ['Photoshop', '#31A8FF'], ['Godot', '#478CBF']]],
  ];
  const INITIALS = { Photoshop: 'Ps', Codex: 'Cx', Antigravity: 'Ag', Herdr: 'Hd', Orca: 'Or', OpenClaw: 'Oc', Hermes: 'He' };
  const brandIcon = (name, fallback, x, y) => {
    let out = r(x, y, 22, 22, C.midnight) + r(x, y, 22, 22, 'none', 'stroke="' + C.gray + '"');
    const ic = ICONS[name];
    if (!ic) return out + fixed(x + 3, y + 17, 15, 8, fallback, INITIALS[name] || name.slice(0, 2));
    let hex = '#' + ic.hex;
    const n = parseInt(ic.hex, 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    if (lum < 0.3) hex = '#ffffff';
    return out + '<path transform="translate(' + (x + 3) + ',' + (y + 3) + ') scale(0.67)" fill="' + hex + '" d="' + ic.path + '" style="shape-rendering:geometricPrecision"/>';
  };
  const gbY = 42, wellTop = gbY + 24;
  const rx = 430, rw = 428, rInner = rx + 14, rMax = rx + rw - 12;
  // lay out the tags first: it decides the window height
  let y = wellTop + 14, tags = [], labels = [];
  for (const [label, list] of cats) {
    labels.push({ label, y: y + 12 }); y += 22;
    let x = rInner;
    for (const [name, col] of list) {
      const w = Math.round(name.length * 7.6) + 46;
      if (x + w > rMax) { x = rInner; y += 34; }
      tags.push({ name, col, x, y, w }); x += w + 6;
    }
    y += 44;
  }
  const Wt = C.white, Yl = C.yellow;
  const paras = [
    [[['I am a passionate developer from the', Wt]], [['Philippines', Yl], [' building high-performance web', Wt]], [['and mobile experiences.', Wt]]],
    [[['I build ', Wt], ['mobile apps', Yl], [', web platforms and the', Wt]], [['APIs behind them with ', Wt], ['Flutter', Yl], [', ', Wt], ['React', Yl], [',', Wt]], [['TypeScript', Yl], [' and ', Wt], ['Laravel', Yl], [', from ', Wt], ['Cagayan de Oro', Yl], ['.', Wt]]],
    [[['Professionally since ', Wt], ['2023', Yl], [': freelance first,', Wt]], [['then ', Wt], ['Antimony Technologies', Yl], [' (Whipo) and', Wt]], [['Oronikola', Yl], [' (AdaptiveHub).', Wt]]],
    [[['I work with ', Wt], ['AI coding agents', Yl], [' (', Wt], ['Claude', Yl], [', ', Wt], ['Codex', Yl], [',', Wt]], [['Gemini', Yl], [' and more) to draft, review and', Wt]], [['scaffold tests. I decide what gets built,', Wt]], [['check the output myself, and merge it.', Wt]]],
    [[['I care about ', Wt], ['performance', Yl], [', ', Wt], ['accessibility', Yl], [' and', Wt]], [['apps that still work ', Wt], ['offline', Yl], ['.', Wt]]],
  ];
  const bullets = [
    ['folder', C.cyan, [['Working on ', Wt], ['AdaptiveHub / Whipo', Yl]], null],
    ['grid', C.lime, [['Building ', Wt], ['Retro 95 Launcher', Yl]], 'Android home launcher, Neo-95 look'],
    ['prompt', C.magenta, [['Building with ', Wt], ['AI coding agents', Yl]], 'Claude, Codex, Gemini, Qwen, DeepSeek'],
    ['star', C.cyan, [['Trying out ', Wt], ['agent harnesses', Yl]], 'OpenCode, Cline, Hermes, LangGraph'],
  ];
  const leftNeed = 30 + paras.reduce((a, p) => a + p.length * 20 + 12, 0) + 8 + bullets.length * 28 + bullets.filter((x) => x[3]).length * 18 + 40;
  const wellH = Math.max(y - wellTop - 4, leftNeed), gbH = wellH + 32, H = gbY + gbH + 52;
  let body = windowFrame(0, 0, W, H, 'About_Me.txt - Notepad');
  body += r(4, 34, W - 8, H - 38, C.silver);

  // left: bio
  const lx = 14, lw = 404;
  body += groupbox(lx, gbY, lw, gbH, 'Hello, world');
  body += sunken(lx + 8, wellTop, lw - 16, wellH, { fill: C.midnight, b: 2 });
  const tx = lx + 24, adv = 7.6;
  const seg = (x, yy, parts, size = 14) => { let cx = x, o = ''; for (const [t, c] of parts) { o += fixed(cx, yy, size, adv, c, t); cx += t.length * adv; } return o; };
  let ly = wellTop + 30;
  paras.forEach((p) => { p.forEach((ln) => { body += seg(tx, ly, ln); ly += 20; }); ly += 12; });
  ly += 6;
  CSS.push('.bl{animation:bl 2.4s steps(1) infinite}@keyframes bl{0%{opacity:1}50%{opacity:.25}}');
  let by = ly + 8;
  bullets.forEach(([g, col, parts, sub], i) => {
    body += '<g class="bl" style="animation-delay:-' + f(i * 0.6) + 's">' + glyph(g, tx, by - 12, 2, col) + '</g>';
    body += seg(tx + 26, by, parts);
    if (sub) { body += seg(tx + 26, by + 18, [[sub, C.mutedD]], 13); by += 18; }
    by += 28;
  });
  body += seg(tx, wellTop + wellH - 14, [['C:\\> ', C.cyan]]) + r(tx + 5 * adv + 2, wellTop + wellH - 26, 8, 14, C.yellow, 'class="blink"');

  // right: stack
  body += groupbox(rx - 8, gbY, rw + 16 - 0, gbH, 'Tech stack');
  body += sunken(rx, wellTop, rw, wellH, { fill: C.midnight, b: 2 });
  labels.forEach((l) => { body += fixed(rInner, l.y, 14, 8, C.cyan, l.label); });
  const slot = T0, T = tags.length * slot + 2.4;
  CSS.push('.hl{opacity:0;animation:hl ' + f(T) + 's infinite}@keyframes hl{0%{opacity:1}' + f(((slot * 2) / T) * 100) + '%,100%{opacity:0}}');
  tags.forEach((t, i) => {
    body += raised(t.x, t.y, t.w, 28) + brandIcon(t.name, t.col, t.x + 4, t.y + 3);
    body += fixed(t.x + 33, t.y + 19, 14, 7.6, C.black, t.name);
    body += r(t.x - 1, t.y - 1, t.w + 2, 30, 'none', 'stroke="' + C.yellow + '" stroke-width="2" class="hl" style="animation-delay:' + f(i * slot) + 's"');
  });

  const sy = H - 30;
  body += sunken(8, sy, 300, 22) + fixed(16, sy + 16, 13, 7, C.black, 'Software Developer · Philippines');
  body += sunken(312, sy, W - 320, 22) + fixed(320, sy + 16, 13, 7, C.black, 'mirimomekiku.space') + r(320 + 18 * 7 + 4, sy + 6, 7, 11, C.black, 'class="blink"');
  return doc({
    w: W, h: H, body,
    title: 'About me and tech stack',
    desc: 'A notepad-style window. Left: I am a passionate developer from the Philippines building high-performance web and mobile experiences; working on AdaptiveHub and Whipo, building Retro 95 Launcher, mastering Kotlin and Jetpack Compose, and loving pixel art and game design. Right: tech stack. Mobile: Kotlin, Jetpack Compose, Flutter, Dart, React Native, Expo. Frontend and web: React, Next.js, Vite, React Router, TypeScript, Tailwind. Backend and databases: Laravel, Node.js, Fastify, PostgreSQL, MySQL, Prisma, Supabase. Agents and AI-assisted development: Claude, Codex, Gemini, Antigravity, Qwen, Herdr, Orca, DeepSeek, OpenCode, Cline, OpenClaw, Hermes, LangGraph. Creative and UI/UX: Figma, Aseprite, Photoshop, Godot.',
  });
}

// =====================================================================================
// link buttons
// =====================================================================================
function button(file, label, color, gname, ink = C.white) {
  begin();
  const W = 200, H = 60;
  CSS.push('.ar{animation:ar 1s steps(1) infinite}@keyframes ar{0%{transform:translateX(0)}50%{transform:translateX(3px)}}');
  CSS.push('.fc{animation:fc 2.4s steps(1) infinite}@keyframes fc{0%{opacity:1}50%{opacity:0}}');
  let body = raised(2, 2, W - 4, H - 4, { b: 2 });
  body += raised(14, 12, 36, 36, { fill: color, b: 2 }) + glyph(gname, 20, 18, 3, ink);
  body += fixed(62, 37, 18, 10, C.black, label) + fixed(62.7, 37, 18, 10, C.black, label);
  body += '<g class="ar">' + r(W - 30, 24, 3, 12, C.black) + r(W - 27, 27, 3, 6, C.black) + r(W - 24, 29, 2, 2, C.black) + '</g>';
  body += r(8, 8, W - 16, H - 16, 'none', 'stroke="' + C.black + '" stroke-dasharray="1 1" class="fc"');
  save(file, doc({ w: W, h: H, body, title: label, desc: label + ' button' }));
}

save('hero.svg', hero());
save('projects.svg', projects());
save('about.svg', about());
button('btn-portfolio.svg', 'Portfolio', C.green, 'globe');
button('btn-cv.svg', 'CV.pdf', C.maroon, 'doc');
button('btn-linkedin.svg', 'LinkedIn', C.navy, 'star');
