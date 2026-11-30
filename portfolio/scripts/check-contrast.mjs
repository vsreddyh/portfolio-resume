// Contrast gate: asserts the small-text tokens stay ≥ 4.5:1 on their paper.
// Run: node scripts/check-contrast.mjs (no build, no browser).
// Covers the "terracotta on light paper" trap plus the hero-veil math:
// bare light photo is ~3.0:1 rust / ~2.8:1 muted (fail), the 72% paper veil
// lifts them to ~4.9 / ~4.5 (pass). If a token drifts, this fails in CI
// before a Lighthouse screenshot does.
import { readFile } from 'node:fs/promises';

const cssUrl = new URL('../src/styles/global.css', import.meta.url);
const css = await readFile(cssUrl, 'utf8');

// Pull --color-* tokens out of :root (@theme) and [data-theme="dark"].
const block = (re) => {
  const m = css.match(re);
  return m ? m[1] : '';
};
const parseVars = (src) => {
  const out = {};
  for (const [, k, v] of src.matchAll(/--color-([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)) out[k] = v;
  return out;
};
const light = parseVars(block(/@theme\s*{([\s\S]*?)}/));
const dark = parseVars(block(/\[data-theme="dark"\]\s*{([\s\S]*?)}/));

const lum = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
  const f = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [r, g, b].map(f);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
};
const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const mix = (fg, bg, t) => {
  const ch = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i + 1, i + 3), 16));
  const [F, B] = [ch(fg), ch(bg)];
  return '#' + F.map((f, i) => Math.round(f * t + B[i] * (1 - t)).toString(16).padStart(2, '0')).join('');
};

const checks = [
  // [label, fg token, bg token, theme, min]
  ['light rust on paper (kicker/links)', light.rust, light.paper, 'light', 4.5],
  ['light rust on paper-raised', light.rust, light['paper-raised'], 'light', 4.5],
  ['light muted on paper (12px labels)', light.muted, light.paper, 'light', 4.5],
  ['light muted on paper-sunk (skills band)', light.muted, light['paper-sunk'], 'light', 4.5],
  ['light ink-soft on paper (lede/chips)', light['ink-soft'], light.paper, 'light', 4.5],
  ['light ink on paper (body)', light.ink, light.paper, 'light', 7],
  ['dark rust on paper', dark.rust, dark.paper, 'dark', 4.5],
  ['dark muted on paper', dark.muted, dark.paper, 'dark', 4.5],
  ['dark ink-soft on paper', dark['ink-soft'], dark.paper, 'dark', 4.5],
];

let fail = 0;
for (const [label, fg, bg, , min] of checks) {
  if (!fg || !bg) { console.error(`missing token for: ${label}`); fail++; continue; }
  const r = ratio(fg, bg);
  const ok = r >= min;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2)}:1 ${label} (${fg} on ${bg}, min ${min})`);
  if (!ok) fail++;
}

// Hero veil math: light photo avg ~#B2AAA1; veil mixes 72% paper over it.
const photo = '#B2AAA1';
const veil = mix(light.paper ?? '#f1ece3', photo, 0.72);
for (const [tok, min] of [['rust', 4.5], ['muted', 4.5], ['ink-soft', 4.5]]) {
  const fg = light[tok];
  if (!fg) continue;
  const bare = ratio(fg, photo);
  const veiled = ratio(fg, veil);
  console.log(`info ${bare.toFixed(2)}:1 bare-photo → ${veiled.toFixed(2)}:1 veiled ${tok} (veil bg ${veil})`);
  if (veiled < min) { console.error(`FAIL veiled ${tok} below ${min}`); fail++; }
}

if (fail) { console.error(`\n${fail} contrast check(s) failed`); process.exit(1); }
console.log('\nContrast ok: all small-text tokens ≥ 4.5:1.');
