// Turns a 3D render into pixel art. No fixed palette: colors come straight from the 3D effect.
// The cleanup rules (stuck pixels, small islands) are ported from dotlib/cleanup.py in github.com/zaffre001/pixel-dot-art (MIT).
//
//  1. Gather many source pixels per dot and keep only dots covered by half or more, fully opaque
//  2. A dot's color is the median, not the mean: no blended in-between colors, so edges stay crisp
//  3. Merge only nearly equal colors, across the whole sheet, so colors do not flicker between frames
//  4. Clean up isolated pixels, pixels joined only diagonally, and small islands

const lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const gam = c => 255 * Math.min(1, Math.max(0, c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055));
export function toLab(r, g, b) { r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; }
export function toRgb([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => Math.round(gam(v))); }
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

// px: premultiplied RGBA (drawn over black), D*S pixels per side. Purely additive light has zero alpha, so coverage is measured by brightness.
export function sampleCell(px, D, S, cut = .5) {
  const out = new Array(D * D).fill(null), n = S * S, R = [], G = [], B = [];
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    let cov = 0; R.length = G.length = B.length = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const p = ((y * S + j) * D * S + x * S + i) * 4, a = Math.max(px[p], px[p + 1], px[p + 2], px[p + 3]); cov += a;
      if (a > 90) { const k = 255 / a; R.push(px[p] * k); G.push(px[p + 1] * k); B.push(px[p + 2] * k); } }
    if (cov / 255 / n < cut || !R.length) continue;
    const mid = v => v.sort((a, b) => a - b)[v.length >> 1];
    // Picking each channel separately could invent a color, so use the real sample nearest the median
    const r = R.slice(), g = G.slice(), b = B.slice(), m = [mid(R), mid(G), mid(B)]; let best = 0, bd = 1e9;
    for (let i = 0; i < r.length; i++) { const d = (r[i] - m[0]) ** 2 + (g[i] - m[1]) ** 2 + (b[i] - m[2]) ** 2; if (d < bd) { bd = d; best = i; } }
    out[y * D + x] = toLab(r[best], g[best], b[best]);
  }
  return out;
}

// Merge similar colors. The number of colors is not fixed, only the distance at which two count as the same.
export function mergeColors(cells, tone = .06) {
  const bins = new Map();
  for (const c of cells) for (const l of c) if (l) { const k = l.map(v => Math.round(v * 50)).join(); const b = bins.get(k) || [0, 0, 0, 0]; b[0]++; b[1] += l[0]; b[2] += l[1]; b[3] += l[2]; bins.set(k, b); }
  const pts = [...bins.values()].map(b => ({ n: b[0], c: [b[1] / b[0], b[2] / b[0], b[3] / b[0]] })).sort((a, b) => b.n - a.n);
  let cen = []; for (const p of pts) if (!cen.some(c => dist(c, p.c) < tone)) cen.push(p.c);
  const near = l => { let b = 0, d = 1e9; for (let i = 0; i < cen.length; i++) { const e = dist(cen[i], l); if (e < d) { d = e; b = i; } } return b; };
  for (let it = 0; it < 6; it++) { const s = cen.map(() => [0, 0, 0, 0]); for (const p of pts) { const q = s[near(p.c)]; q[3] += p.n; for (let i = 0; i < 3; i++) q[i] += p.c[i] * p.n; }
    cen = s.filter(q => q[3]).map(q => [q[0] / q[3], q[1] / q[3], q[2] / q[3]]); }
  return { colors: cen.map(toRgb), labs: cen, cells: cells.map(c => Int16Array.from(c, l => l ? near(l) : -1)) };
}

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const around = (p, W, off) => { const x = p % W, y = (p / W) | 0, r = []; for (const [a, b] of off) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < W && v < W) r.push(v * W + u); } return r; };
const top = list => { const m = new Map(); let b, n = 0; for (const v of list) { const c = (m.get(v) || 0) + 1; m.set(v, c); if (c > n) { n = c; b = v; } } return b; };

// A dot with no same-colored neighbour above, below, left or right takes its most common neighbour. Transparent (-1) counts as a color.
function fixStuck(g, W) { let total = 0;
  for (let pass = 0; pass < 8; pass++) { const up = []; for (let p = 0; p < g.length; p++) { const nb = around(p, W, N4).map(q => g[q]); if (!nb.includes(g[p])) up.push([p, top(nb)]); }
    if (!up.length) break; for (const [p, v] of up) { const nb = around(p, W, N4).map(q => g[q]); if (!nb.includes(g[p])) { g[p] = nb.includes(v) ? v : top(nb); total++; } } }
  return total; }
function islands(g, W, same) { const seen = new Uint8Array(g.length), out = [];
  for (let s = 0; s < g.length; s++) if (!seen[s] && g[s] !== -1) { const c = [s]; seen[s] = 1; for (let i = 0; i < c.length; i++) for (const q of around(c[i], W, N4)) if (!seen[q] && g[q] !== -1 && same(g[q], g[s])) { seen[q] = 1; c.push(q); } out.push(c); }
  return out; }
export function cleanCell(g, W, { minBlob = 3, minTone = 3 } = {}) {
  const st = { dropped: 0, merged: 0, stuck: 0 };
  st.stuck += fixStuck(g, W);
  for (const c of islands(g, W, () => true)) if (c.length < minBlob) { for (const p of c) g[p] = -1; st.dropped += c.length; }          // loose crumbs
  for (const c of islands(g, W, (a, b) => a === b)) if (c.length < minTone) { const s = new Set(c), nb = c.flatMap(p => around(p, W, N4).filter(q => !s.has(q) && g[q] !== -1).map(q => g[q])); if (nb.length) { const v = top(nb); for (const p of c) g[p] = v; st.merged += c.length; } }
  st.stuck += fixStuck(g, W);
  return st;
}
// Count what is left: [dots with no same-colored neighbour, crumbs under 3 dots, dots on the cell edge, dots drawn]
export function lintCell(g, W, minBlob = 3) { let stray = 0, edge = 0, dots = 0;
  for (let p = 0; p < g.length; p++) { if (g[p] === -1) continue; dots++; if (!around(p, W, N4).some(q => g[q] === g[p])) stray++; const x = p % W, y = (p / W) | 0; if (!x || !y || x === W - 1 || y === W - 1) edge++; }
  return [stray, islands(g, W, () => true).filter(c => c.length < minBlob).length, edge, dots]; }
// 1-dot outer outline, in a darker version of the color it touches rather than black (sel-out).
export function outlineCell(g, W, dark) { const add = [];
  for (let p = 0; p < g.length; p++) if (g[p] === -1) { const nb = around(p, W, N4).map(q => g[q]).filter(v => v !== -1); if (nb.length) add.push([p, dark[top(nb)]]); }
  for (const [p, v] of add) g[p] = v; }
