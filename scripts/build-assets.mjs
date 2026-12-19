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

function doc({ w, h, title, desc, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>
<defs><style>${BASE_CSS}${CSS.join('\n')}</style>${DEFS.join('')}</defs>
${body}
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

function taskbar(w, y, { task = 'mirimomekiku.exe', tray = 'PHT' } = {}) {
  CSS.push(`.flag{animation:flag 4s steps(1) infinite}@keyframes flag{0%{opacity:1}25%{opacity:.55}50%{opacity:1}}`);
  CSS.push(`.vol{animation:vol 1.4s steps(1) infinite}@keyframes vol{0%{transform:scaleY(1)}33%{transform:scaleY(.6)}66%{transform:scaleY(.85)}}`);
  let out = raised(0, y, w, 40, { b: 1 }) + r(0, y + 1, w, 1, C.white);
  out += raised(6, y + 6, 80, 29) + r(15, y + 12, 7, 7, C.red, 'class="flag"') + r(23, y + 12, 7, 7, C.lime, 'class="flag" style="animation-delay:-1s"') +
    r(15, y + 20, 7, 7, C.blue, 'class="flag" style="animation-delay:-2s"') + r(23, y + 20, 7, 7, C.yellow, 'class="flag" style="animation-delay:-3s"') +
    fixed(38, y + 26, 15, 8, C.black, 'Start') + fixed(38.6, y + 26, 15, 8, C.black, 'Start');
  out += r(94, y + 6, 2, 29, C.gray) + r(96, y + 6, 1, 29, C.white);
  out += sunken(102, y + 6, 176, 29, { fill: C.light }) + r(110, y + 14, 12, 12, C.navy) + r(112, y + 18, 8, 6, C.white) + fixed(128, y + 25, 13, 7.4, C.black, task);
  const tw = 120, tx = w - tw - 6;
  out += sunken(tx, y + 6, tw, 29);
  for (let i = 0; i < 4; i++) out += `<g style="transform-origin:0 ${y + 27}px" class="vol"><rect x="${tx + 10 + i * 5}" y="${y + 27 - 4 - i * 3}" width="3" height="${4 + i * 3}" fill="${C.navy}" style="animation-delay:-${i * 0.35}s"/></g>`;
  out += fixed(tx + 40, y + 25, 14, 8, C.black, tray);
  return out;
}

// =====================================================================================
// hero.svg
// =====================================================================================
function hero() {
  begin();
  const W = 880, H = 420, T = 17, WALL = 380;
  CSS.push(DESK_CSS, BLINK_CSS, lineFadeCss(T));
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
  const tx = wx + 18, bg = C.midnight;
  DEFS.push(`<clipPath id="term"><rect x="${wx + 4}" y="${wy + 4}" width="${ww - 8}" height="${wh - 8}"/></clipPath>`);
  const st = (name, tag, col) => [
    { t: '> ', c: C.cyan }, { t: name, c: C.white },
    { t: ' ' + '.'.repeat(30 - name.length - 1) + ' ', c: C.gray }, { t: tag, c: col },
  ];
  body += typed({ x: tx, y: wy + 30, size: 16, adv: 9, T, bg, clip: 'term', t0: 0.5, t1: 1.6, segs: [{ t: 'C:\\> ', c: C.cyan }, { t: 'whoami', c: C.white }] });
  body += typed({ x: tx, y: wy + 82, size: 46, adv: 25, T, bg, clip: 'term', t0: 1.9, t1: 3.6, cursor: C.yellow, segs: [{ t: 'mirimomekiku', c: C.yellow }] });
  body += typed({ x: tx, y: wy + 110, size: 16, adv: 9, T, bg, clip: 'term', t0: 3.9, t1: 5.5, segs: [{ t: 'Software Developer · Philippines', c: C.mutedD }] });
  body += typed({ x: tx, y: wy + 148, size: 16, adv: 9, T, bg, clip: 'term', t0: 6.0, t1: 7.1, segs: [{ t: 'C:\\> ', c: C.cyan }, { t: 'type now.txt', c: C.white }] });
  body += typed({ x: tx, y: wy + 174, size: 16, adv: 9, T, bg, clip: 'term', t0: 7.4, t1: 8.4, segs: st('AdaptiveHub + Whipo', '[ SHIPPING ]', C.lime) });
  body += typed({ x: tx, y: wy + 198, size: 16, adv: 9, T, bg, clip: 'term', t0: 8.5, t1: 9.5, segs: st('Kotlin + Jetpack Compose', '[ LEARNING ]', C.cyan) });
  body += typed({ x: tx, y: wy + 222, size: 16, adv: 9, T, bg, clip: 'term', t0: 9.6, t1: 10.6, segs: st('Retro 95 Launcher', '[ BUILDING ]', C.yellow) });
  body += typed({ x: tx, y: wy + 250, size: 16, adv: 9, T, bg, clip: 'term', t0: 11.2, t1: 11.9, last: true, segs: [{ t: 'C:\\> ', c: C.cyan }] });
  body += taskbar(W, WALL);
  return doc({
    w: W, h: H, body,
    title: 'mirimomekiku — Software Developer',
    desc: 'An animated Windows 95 desktop in the Neo-95 style. A terminal window types out: whoami, mirimomekiku, Software Developer in the Philippines, and what is in progress: AdaptiveHub and Whipo shipping, Kotlin and Jetpack Compose learning, Retro 95 Launcher building.',
  });
}

// =====================================================================================
// stats.svg  (numbers and heatmap come from the portfolio's own activity data)
// =====================================================================================
const DAILY = {"2026-05-04":2,"2026-05-05":1,"2026-05-06":13,"2026-05-07":9,"2026-05-08":4,"2026-05-11":2,"2026-05-12":5,"2026-05-13":3,"2026-05-14":7,"2026-05-15":7,"2026-05-18":2,"2026-05-25":1,"2026-05-26":4,"2026-05-29":3,"2026-05-30":3,"2026-06-01":4,"2026-06-04":4,"2026-06-05":3,"2026-06-06":3,"2026-06-08":1,"2026-06-15":2,"2026-06-16":3,"2026-06-17":5,"2026-06-18":10,"2026-06-22":8,"2026-06-24":7,"2026-06-26":2,"2026-06-29":5,"2026-06-30":5,"2026-07-01":5,"2026-07-02":5,"2026-07-03":1,"2026-07-06":4,"2026-07-07":3,"2026-07-08":1,"2026-07-09":1,"2026-07-11":18,"2026-07-13":9,"2026-07-14":10,"2026-07-15":14,"2026-07-16":21,"2026-07-17":31,"2026-07-20":5,"2026-07-21":6,"2026-07-22":8,"2026-07-23":34,"2026-07-24":15,"2026-07-25":18,"2026-07-27":21,"2026-07-28":27,"2026-07-30":27,"2026-07-31":22,"2026-08-01":42,"2026-08-03":26,"2026-08-04":11,"2026-08-05":11,"2026-08-06":11,"2026-08-07":17,"2026-08-10":12,"2026-08-11":20,"2026-08-12":50,"2026-08-13":19,"2026-08-14":7,"2026-08-17":21,"2026-08-19":26,"2026-08-20":14,"2026-08-22":2,"2026-08-24":26,"2026-08-25":36,"2026-08-26":18,"2026-08-27":33,"2026-08-28":31,"2026-08-29":25,"2026-09-01":30,"2026-09-02":22,"2026-09-03":1,"2026-09-04":7,"2026-09-05":23,"2026-09-07":2,"2026-09-08":11,"2026-09-09":5,"2026-09-10":22,"2026-09-11":12,"2026-09-12":16,"2026-09-14":6,"2026-09-15":6,"2026-09-16":5,"2026-09-17":21,"2026-09-18":33,"2026-09-21":10,"2026-09-22":34,"2026-09-23":36,"2026-09-24":20,"2026-09-25":7,"2026-09-28":14,"2026-09-29":12,"2026-09-30":33,"2026-10-01":58,"2026-10-02":13,"2026-10-05":26,"2026-10-06":4,"2026-10-08":10,"2026-10-09":1,"2026-10-10":4,"2026-10-12":3,"2026-10-13":7,"2026-10-15":20,"2026-10-16":6,"2026-10-19":1,"2026-10-20":19,"2026-10-21":13,"2026-10-22":39,"2026-10-23":54,"2026-10-24":2,"2026-10-26":24,"2026-10-27":2,"2026-10-29":29,"2026-10-30":51,"2026-10-31":63,"2026-11-03":49,"2026-11-04":31,"2026-11-05":110,"2026-11-06":18,"2026-11-07":37,"2026-11-09":92,"2026-11-10":311,"2026-11-11":137,"2026-11-12":45,"2026-11-13":63,"2026-11-14":129,"2026-11-16":7,"2026-11-17":68,"2026-11-18":12,"2026-11-19":24,"2026-11-20":27,"2026-11-23":11,"2026-11-24":33,"2026-11-25":70,"2026-11-26":3,"2026-11-27":84,"2026-11-28":43,"2026-12-01":32,"2026-12-02":67,"2026-12-03":58,"2026-12-04":4,"2026-12-05":54,"2026-12-07":86,"2026-12-09":41,"2026-12-10":28,"2026-12-11":11};

function stats() {
  begin();
  const W = 880, H = 436, T = 10;
  let body = windowFrame(0, 0, W, H, 'System Properties - git_history.sys');
  body += r(4, 34, W - 8, H - 38, C.silver);
  // tiles
  body += groupbox(14, 42, W - 28, 130, 'Totals');
  const tiles = [
    { v: 3514, label: 'commits', col: C.teal },
    { v: 150, label: 'active days', col: C.navy },
    { v: 12, label: 'projects', col: C.purple },
    { v: 78, label: 'perf commits', col: C.maroon },
  ];
  const tw = 196, gap = 12, tx0 = 14 + (W - 28 - (tw * 4 + gap * 3)) / 2;
  tiles.forEach((t, i) => {
    const x = tx0 + i * (tw + gap), y = 66;
    body += sunken(x, y, tw, 90, { fill: t.col, b: 2 });
    body += counter({ x: x + 16, y: y + 54, size: 44, fill: C.yellow, target: t.v, T, start: 0.3 + i * 0.25 });
    body += fixed(x + 16, y + 78, 15, 8, C.white, t.label);
    body += r(x + tw - 22, y + 12, 6, 6, C.white, `class="tw" style="animation-delay:-${i * 0.7}s"`);
  });
  CSS.push(`.tw{animation:tw 2.4s steps(1) infinite}@keyframes tw{0%{opacity:1}50%{opacity:.15}}`);

  // heatmap
  const gy = 184, gh = H - gy - 12;
  body += groupbox(14, gy, W - 28, gh, 'Commits per day · May 4 - Dec 11, 2026');
  const cell = 21, pitch = 24, gx = 66, top = gy + 50;
  const start = Date.UTC(2026, 4, 4), DAY = 86400000;
  const lvl = (n) => (n >= 100 ? 5 : n >= 41 ? 4 : n >= 16 ? 3 : n >= 6 ? 2 : n >= 1 ? 1 : 0);
  const RAMP = ['#0d0d4d', '#005f66', '#008080', '#00c0c0', '#00ffff', C.yellow];
  const cols = 32;
  const months = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let hm = '';
  months.forEach((m, i) => {
    const d = Math.max(0, Math.floor((Date.UTC(2026, 4 + i, 1) - start) / DAY));
    hm += fixed(gx + Math.floor(d / 7) * pitch, top - 8, 13, 7, C.black, m);
  });
  ['Mon', 'Wed', 'Fri'].forEach((d, i) => { hm += fixed(24, top + i * 2 * pitch + 15, 13, 7, C.black, d); });
  CSS.push(`.cw{animation:cw .5s steps(2) both}@keyframes cw{from{opacity:0}to{opacity:1}}`);
  CSS.push(`.pk{animation:pk 1.2s steps(1) infinite}@keyframes pk{0%{fill:${C.yellow}}50%{fill:${C.white}}}`);
  let peak = null;
  for (let c = 0; c < cols; c++) {
    let col = '';
    for (let d = 0; d < 7; d++) {
      const date = new Date(start + (c * 7 + d) * DAY), key = date.toISOString().slice(0, 10);
      if (c * 7 + d > 221) continue;
      const n = DAILY[key] || 0;
      col += `<rect x="${gx + c * pitch}" y="${top + d * pitch}" width="${cell}" height="${cell}" fill="${RAMP[lvl(n)]}"${n === 311 ? ' class="pk"' : ''}/>`;
      if (n === 311) peak = { x: gx + c * pitch, y: top + d * pitch };
    }
    hm += `<g class="cw" style="animation-delay:${f(c * 0.045)}s">${col}</g>`;
  }
  body += hm;
  // scan bar sweeping across the grid
  CSS.push(`.sw{animation:sw 5.5s linear infinite}@keyframes sw{0%{transform:translateX(0);opacity:0}6%{opacity:1}94%{opacity:1}100%{transform:translateX(${cols * pitch}px);opacity:0}}`);
  body += `<rect class="sw" x="${gx - 4}" y="${top - 3}" width="6" height="${7 * pitch + 3}" fill="#fff" opacity=".0" style="opacity:0"/>`;
  body += `<rect class="sw" x="${gx - 4}" y="${top - 3}" width="3" height="${7 * pitch + 3}" fill="${C.cyan}" style="opacity:0;mix-blend-mode:screen"/>`;
  // legend + peak note
  const ly = top + 7 * pitch + 14;
  body += r(gx, ly - 11, 12, 12, C.yellow, 'class="pk"') + fixed(gx + 20, ly, 13, 7, C.black, 'peak day: Nov 10, 311 commits');
  body += fixed(W - 14 - 6 * 7 - 5 * 18 - 40 - 40, ly, 13, 7, C.black, 'Less');
  RAMP.forEach((c, i) => { body += r(W - 14 - 40 - 6 * 18 + i * 18 + 6, ly - 11, 14, 14, c); });
  body += fixed(W - 14 - 34, ly, 13, 7, C.black, 'More');
  return doc({
    w: W, h: H, body,
    title: 'Git history: 3,514 commits in 150 active days',
    desc: 'Animated stat tiles counting up to 3,514 commits, 150 active days, 12 projects and 78 performance commits, above a pixel heatmap of commits per day from May 4 to December 11, 2026. The busiest day was November 10 with 311 commits.',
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
    { name: 'Yurlungr', d: ['Coding agents in your', 'pocket, on Android.'], s: 'Kotlin · Compose · ACP', col: C.maroon, g: 'prompt' },
    { name: 'AniESP32', d: ['Pocket ninja-pet for the', 'ESP32 touchscreen.'], s: 'PlatformIO · Arduino', col: C.silver, g: 'ninja', ink: C.black },
  ];
  const cw = 286, ch = 124, gx0 = 10, gy0 = 66, rows = 2;
  const H = gy0 + rows * ch + 40;
  let body = windowFrame(0, 0, W, H, 'Projects - C:\\mirimomekiku\\work');
  body += r(4, 34, W - 8, H - 38, C.silver) + menuBar(12, 34, ['File', 'Edit', 'View', 'Go', 'Help']);
  body += sunken(8, 58, W - 16, rows * ch + 12, { fill: C.midnight, b: 2 });
  // selection highlight steps through the six items
  const pos = items.map((_, i) => ({ x: gx0 + 6 + (i % 3) * cw, y: gy0 - 2 + Math.floor(i / 3) * ch }));
  let kf = '';
  pos.forEach((p, i) => { kf += `${f((i / items.length) * 100)}%{transform:translate(${p.x}px,${p.y}px);animation-timing-function:step-end}`; });
  kf += `100%{transform:translate(${pos[0].x}px,${pos[0].y}px)}`;
  CSS.push(`@keyframes sel{${kf}}.sel{animation:sel ${T}s infinite}`);
  CSS.push(`.gl{animation:gl 5s linear infinite}@keyframes gl{0%,60%{transform:translateX(-30px)}100%{transform:translateX(90px)}}`);
  CSS.push(`.pop{animation:pop .6s steps(3) both}@keyframes pop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`);
  CSS.push(BLINK_CSS);
  body += `<g class="sel" style="transform:translate(${pos[0].x}px,${pos[0].y}px)">${r(0, 0, cw - 12, ch - 6, C.navy, 'opacity=".55"')}${r(0, 0, cw - 12, ch - 6, 'none', `stroke="${C.yellow}" stroke-dasharray="2 2"`)}</g>`;
  items.forEach((it, i) => {
    const cx = gx0 + 6 + (i % 3) * cw, cy = gy0 - 2 + Math.floor(i / 3) * ch;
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
  body += sunken(8, sy, 300, 22) + fixed(16, sy + 16, 13, 7, C.black, '6 object(s)');
  body += sunken(312, sy, W - 320, 22) + fixed(320, sy + 16, 13, 7, C.black, 'more at mirimomekiku.space') + r(320 + 26 * 7 + 4, sy + 6, 7, 11, C.black, 'class="blink"');
  return doc({
    w: W, h: H, body,
    title: 'Projects',
    desc: 'An animated file-explorer window listing six projects: AdaptiveHub LMS, Whipo, Retro 95 Launcher, Checkpoint, Yurlungr and AniESP32, each with a pixel icon, a one-line description and its stack.',
  });
}

// =====================================================================================
// stack.svg  (two marquees running in opposite directions)
// =====================================================================================
function stack() {
  begin();
  const W = 880, H = 190;
  const row1 = [['Kotlin', '#7F52FF'], ['Jetpack Compose', '#4285F4'], ['Flutter', '#02569B'], ['Dart', '#0175C2'], ['React Native', '#61DAFB'], ['Expo', '#e8e8f4'], ['React', '#61DAFB'], ['Next.js', '#ffffff'], ['Vite', '#646CFF'], ['TypeScript', '#3178C6'], ['Tailwind', '#38B2AC']];
  const row2 = [['Laravel', '#FF2D20'], ['Node.js', '#6DA55F'], ['Fastify', '#e8e8f4'], ['PostgreSQL', '#4A7FB5'], ['MySQL', '#4479A1'], ['Prisma', '#3982CE'], ['Supabase', '#3ECF8E'], ['Figma', '#F24E1E'], ['Aseprite', '#7D929E'], ['Photoshop', '#31A8FF'], ['Godot', '#478CBF']];
  const adv = 8, padX = 46;
  const build = (list, y) => {
    let x = 0, out = '';
    for (const [name, col] of list) {
      const w = name.length * adv + padX;
      out += raised(x, y, w, 34) + r(x + 8, y + 8, 18, 18, col) + r(x + 8, y + 8, 18, 18, 'none', `stroke="${C.black}" stroke-opacity=".5"`);
      out += fixed(x + 33, y + 22, 14, adv, C.black, name);
      x += w + 10;
    }
    return { svg: out, width: x };
  };
  const a = build(row1, 0), b = build(row2, 0);
  const dur = (wd) => f(wd / 38);
  CSS.push(`@keyframes ml{from{transform:translateX(0)}to{transform:translateX(-${a.width}px)}}@keyframes mr{from{transform:translateX(-${b.width}px)}to{transform:translateX(0)}}`);
  let body = windowFrame(0, 0, W, H, 'Programs - C:\\mirimomekiku\\stack');
  body += r(4, 34, W - 8, H - 38, C.silver);
  body += sunken(8, 40, W - 16, 106, { fill: C.midnight, b: 2 });
  DEFS.push(`<clipPath id="well"><rect x="12" y="44" width="${W - 24}" height="98"/></clipPath>`);
  DEFS.push(`<linearGradient id="fl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.midnight}"/><stop offset="1" stop-color="${C.midnight}" stop-opacity="0"/></linearGradient>`);
  DEFS.push(`<linearGradient id="fr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.midnight}" stop-opacity="0"/><stop offset="1" stop-color="${C.midnight}"/></linearGradient>`);
  body += `<g clip-path="url(#well)">`;
  body += `<g transform="translate(0,52)"><g style="animation:ml ${dur(a.width)}s linear infinite">${a.svg}<g transform="translate(${a.width},0)">${a.svg}</g></g></g>`;
  body += `<g transform="translate(0,98)"><g style="animation:mr ${dur(b.width)}s linear infinite">${b.svg}<g transform="translate(${b.width},0)">${b.svg}</g></g></g>`;
  body += r(12, 44, 60, 98, 'url(#fl)') + r(W - 72, 44, 60, 98, 'url(#fr)') + `</g>`;
  const sy = H - 36;
  CSS.push(BLINK_CSS);
  body += sunken(8, sy, W - 16, 24) + fixed(16, sy + 17, 13, 7, C.black, 'Loading stack') + fixed(16 + 13 * 7, sy + 17, 13, 7, C.black, '...', 'class="blink"');
  return doc({
    w: W, h: H, body,
    title: 'Tech stack',
    desc: 'Two scrolling rows of program buttons: Kotlin, Jetpack Compose, Flutter, Dart, React Native, Expo, React, Next.js, Vite, TypeScript, Tailwind, Laravel, Node.js, Fastify, PostgreSQL, MySQL, Prisma, Supabase, Figma, Aseprite, Photoshop and Godot.',
  });
}

// =====================================================================================
// footer.svg
// =====================================================================================
function footer() {
  begin();
  const W = 880, H = 232, WALL = 192, T = 6;
  CSS.push(BLINK_CSS);
  let body = wallpaper(W, WALL, 1995, { stars: 40, clouds: 2 });
  const w = 520, h = 138, x = (W - w) / 2, y = 24;
  body += windowFrame(x, y, w, h, 'mirimomekiku.space');
  body += r(x + 4, y + 34, w - 8, h - 38, C.silver);
  body += glyph('heart', x + 24, y + 48, 5, C.red);
  body += fixed(x + 80, y + 64, 17, 9.4, C.black, 'Thanks for stopping by!');
  body += fixed(x + 80, y + 86, 14, 7.6, C.dark, 'It is now safe to keep scrolling.');
  // segmented progress bar
  const px = x + 24, py = y + 100, pw = w - 48 - 130, segs = 20;
  body += sunken(px, py, pw, 22);
  const sw = (pw - 8) / segs;
  CSS.push(`@keyframes pg{0%{transform:translateX(0);animation-timing-function:steps(${segs},end)}80%,100%{transform:translateX(${pw}px)}}`);
  let blocks = '';
  for (let i = 0; i < segs; i++) blocks += r(px + 4 + i * sw + 1, py + 4, sw - 2, 14, C.navy);
  DEFS.push(`<clipPath id="pbar"><rect x="${px + 3}" y="${py + 3}" width="${pw - 6}" height="16"/></clipPath>`);
  body += blocks + `<g clip-path="url(#pbar)">${r(px + 3, py + 3, pw - 6, 16, C.white, `style="animation:pg ${T}s infinite;transform:translateX(${pw}px)"`)}</g>`;
  body += raised(x + w - 24 - 108, py - 2, 108, 26) + fixed(x + w - 24 - 108 + 24, py + 16, 14, 8, C.black, 'Visit') + r(x + w - 24 - 108 + 12, py + 6, 6, 12, C.black, 'class="blink"');
  body += taskbar(W, WALL, { task: 'mirimomekiku.space', tray: 'PHT' });
  return doc({
    w: W, h: H, body,
    title: 'Thanks for stopping by',
    desc: 'A Windows 95 dialog with a heart that says thanks for stopping by, an animated loading bar and a Visit button, above a taskbar.',
  });
}

// =====================================================================================
// section headers + link buttons
// =====================================================================================
function header(file, text) {
  begin();
  const W = 880, H = 34;
  CSS.push(BLINK_CSS);
  let body = raised(0, 0, W, H, { b: 2 }) + titleBar(4, 4, W - 8, text, { h: 26 });
  const x = 4 + 28 + text.length * 8 + 4;
  body += r(x, 11, 8, 14, C.yellow, 'class="blink"');
  save(file, doc({ w: W, h: H, body, title: text, desc: `Section header: ${text}` }));
}
function button(file, label, color, gname, ink = C.white) {
  begin();
  const W = 200, H = 46;
  CSS.push(`.ar{animation:ar 1s steps(1) infinite}@keyframes ar{0%{transform:translateX(0)}50%{transform:translateX(3px)}}`);
  CSS.push(`.fc{animation:fc 2.4s steps(1) infinite}@keyframes fc{0%{opacity:1}50%{opacity:0}}`);
  let body = raised(2, 2, W - 4, H - 4, { b: 2 });
  body += raised(12, 9, 28, 28, { fill: color, b: 1 }) + glyph(gname, 17, 14, 2.25, ink);
  body += fixed(50, 29, 16, 9, C.black, label) + fixed(50.6, 29, 16, 9, C.black, label);
  body += `<g class="ar">${r(W - 28, 17, 3, 12, C.black)}${r(W - 25, 20, 3, 6, C.black)}${r(W - 22, 22, 2, 2, C.black)}</g>`;
  body += r(8, 7, W - 16, H - 14, 'none', `stroke="${C.black}" stroke-dasharray="1 1" class="fc"`);
  save(file, doc({ w: W, h: H, body, title: label, desc: `${label} button` }));
}

save('hero.svg', hero());
save('stats.svg', stats());
save('projects.svg', projects());
save('stack.svg', stack());
save('footer.svg', footer());
header('h-about.svg', 'About_Me.txt - Notepad');
button('btn-portfolio.svg', 'Portfolio', C.green, 'globe');
button('btn-cv.svg', 'CV.pdf', C.maroon, 'doc');
button('btn-linkedin.svg', 'LinkedIn', C.navy, 'star');
