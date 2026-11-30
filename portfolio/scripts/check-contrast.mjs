// Contrast gate: asserts the small-text tokens stay ≥ 4.5:1 on their paper.
// Run: node scripts/check-contrast.mjs (no build, no browser).
// Also wired into CI (ci.yml) so token drift fails before a Lighthouse shot.
// Covers the "terracotta on light paper" trap plus the hero-veil math:
// bare light photo fails for 12px text, the 72% paper veil lifts it to pass.
//
// Non-hex tokens (oklch(), color-mix(), currentColor…) can't be ratioed by
// this script: they are reported as warnings, not silently skipped.
import { readFile } from 'node:fs/promises';

const cssUrl = new URL('../src/styles/global.css', import.meta.url);
const css = await readFile(cssUrl, 'utf8');

// Pull --color-* tokens out of @theme (light) and [data-theme="dark"].
// Brace-matched (not lazy-regex) so nested blocks can't truncate tokens.
const extractBlock = (src, startRe) => {
  const m = src.match(startRe);
  if (!m) return '';
  let i = m.index + m[0].length;
  let depth = 1;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (!depth) break; }
  }
  return src.slice(m.index + m[0].length, i);
};
const normalizeHex = (v) => {
  const h = v.trim();
  const m3 = h.match(/^#([0-9a-fA-F]{3})$/);
  if (m3) return '#' + [...m3[1]].map((c) => c + c).join('').toLowerCase();
  const m6 = h.match(/^#([0-9a-fA-F]{6})$/);
  if (m6) return '#' + m6[1].toLowerCase();
  return null;
};
const parseVars = (src) => {
  const out = {};
  const raw = {};
  for (const [, k, v] of src.matchAll(/--color-([\w-]+)\s*:\s*([^;]+);/g)) {
    raw[k] = v.trim();
    const hex = normalizeHex(v);
    if (hex) out[k] = hex;
  }
  return { hex: out, raw };
};
const light = parseVars(extractBlock(css, /@theme\s*{/));
const dark = parseVars(extractBlock(css, /\[data-theme="dark"\]\s*{/));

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
  // [label, fg token, bg token, min]
  ['light rust on paper (kicker/links)', light.hex.rust, light.hex.paper, 4.5, light.raw.rust, light.raw.paper],
  ['light rust on paper-raised', light.hex.rust, light.hex['paper-raised'], 4.5, light.raw.rust, light.raw['paper-raised']],
  ['light muted on paper (12px labels)', light.hex.muted, light.hex.paper, 4.5, light.raw.muted, light.raw.paper],
  ['light muted on paper-sunk (skills band)', light.hex.muted, light.hex['paper-sunk'], 4.5, light.raw.muted, light.raw['paper-sunk']],
  ['light ink-soft on paper (lede/chips)', light.hex['ink-soft'], light.hex.paper, 4.5, light.raw['ink-soft'], light.raw.paper],
  ['light ink on paper (body)', light.hex.ink, light.hex.paper, 7, light.raw.ink, light.raw.paper],
  ['dark rust on paper', dark.hex.rust, dark.hex.paper, 4.5, dark.raw.rust, dark.raw.paper],
  ['dark muted on paper', dark.hex.muted, dark.hex.paper, 4.5, dark.raw.muted, dark.raw.paper],
  ['dark ink-soft on paper', dark.hex['ink-soft'], dark.hex.paper, 4.5, dark.raw['ink-soft'], dark.raw.paper],
];

let fail = 0;
for (const [label, fg, bg, min, fgRaw, bgRaw] of checks) {
  if (!fg || !bg) {
    console.error(`FAIL missing/unparsable token for: ${label} (fg=${fgRaw ?? '∅'} bg=${bgRaw ?? '∅'} — non-hex tokens need a hex fallback or a browser check)`);
    fail++;
    continue;
  }
  const r = ratio(fg, bg);
  const ok = r >= min;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2)}:1 ${label} (${fg} on ${bg}, min ${min})`);
  if (!ok) fail++;
}

// Hero veil math: the light beach photo's measured average (sampled from
// hero-beach-light.jpg at the copy band). Override with PHOTO_AVG=#rrggbb
// when the photo changes; the gate re-derives the veil from it.
const photo = (process.env.PHOTO_AVG ?? '#B2AAA1').toLowerCase();
if (!/^#[0-9a-f]{6}$/.test(photo)) {
  console.error(`FAIL PHOTO_AVG=${process.env.PHOTO_AVG} is not #rrggbb`);
  process.exit(1);
}
const veil = mix(light.hex.paper ?? '#f1ece3', photo, 0.72);
for (const [tok, min] of [['rust', 4.5], ['muted', 4.5], ['ink-soft', 4.5]]) {
  const fg = light.hex[tok];
  if (!fg) {
    console.error(`FAIL missing token for veiled ${tok} (raw=${light.raw[tok] ?? '∅'})`);
    fail++;
    continue;
  }
  const bare = ratio(fg, photo);
  const veiled = ratio(fg, veil);
  console.log(`info ${bare.toFixed(2)}:1 bare-photo → ${veiled.toFixed(2)}:1 veiled ${tok} (veil bg ${veil}, photo avg ${photo})`);
  if (veiled < min) { console.error(`FAIL veiled ${tok} below ${min}`); fail++; }
}

if (fail) { console.error(`\n${fail} contrast check(s) failed`); process.exit(1); }
console.log('\nContrast ok: all small-text tokens ≥ 4.5:1.');
