#!/usr/bin/env node
// Re-bakes every example into docs/sheets, writes examples/INDEX.md and docs/sheets/index.json from tools/catalog.txt,
// and builds the GIFs and stills in docs/assets. Needs Node 22+, Chrome and ffmpeg.
//   node tools/build_gallery.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), skill = path.join(root, 'skills/8way-pixel-effects'), sheets = path.join(root, 'docs/sheets'), out = path.join(root, 'docs/assets');
const NAMES = ['earth_slam', 'thunder_thrust', 'slash', 'ice', 'orb'], src = path.join(skill, 'examples');
// tools/catalog.txt: [category] English | Korean, then id | Korean title | what makes the form different
const cats = []; for (const l of fs.readFileSync(path.join(root, 'tools/catalog.txt'), 'utf8').split('\n')) { if (!l.trim() || l[0] === '#') continue; const c = l.match(/^\[(\w+)\] (.+) \| (.+)$/); if (c) cats.push({ id: c[1], en: c[2], ko: c[3], list: [] }); else { const [id, ko, form] = l.split(' | '); cats.at(-1).list.push({ id, ko, form }); } }
const all = cats.flatMap(c => c.list), have = fs.readdirSync(src).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
const odd = [...all.filter(e => !have.includes(e.id)).map(e => 'no file: ' + e.id), ...have.filter(h => !all.some(e => e.id === h)).map(h => 'not in catalog.txt: ' + h)]; if (odd.length) { console.error(odd.join('\n')); process.exit(1); }
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-effects-gallery-')); fs.mkdirSync(path.join(work, 'effects')); for (const e of all) fs.copyFileSync(path.join(src, e.id + '.js'), path.join(work, 'effects', e.id + '.js'));
for (let i = 0; i < all.length; i += 32) { for (const d of ['sheets', 'source', 'review']) fs.rmSync(path.join(work, d), { recursive: true, force: true }); execFileSync('node', [path.join(skill, 'scripts/bake.mjs'), '--dir', work, ...all.slice(i, i + 32).map(e => e.id)], { stdio: 'inherit' });
  for (const d of ['sheets', 'source']) fs.cpSync(path.join(work, d), path.join(work, 'all', d), { recursive: true }); }
fs.rmSync(sheets, { recursive: true, force: true }); fs.cpSync(path.join(work, 'all/sheets'), sheets, { recursive: true }); fs.rmSync(path.join(work, 'source'), { recursive: true }); fs.renameSync(path.join(work, 'all/source'), path.join(work, 'source'));
// The copies on the site are indexed PNGs with exactly the same pixels, about a third of the size, so cloning stays quick.
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const index = f => { const raw = x => execFileSync('ffmpeg', ['-v', 'error', '-i', x, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 30 }), px = raw(f), was = fs.readFileSync(f), w = was.readUInt32BE(16), h = was.readUInt32BE(20), pal = new Map([[0, 0]]), out = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; if (!px[p + 3]) continue; const k = px.readUInt32BE(p); if (!pal.has(k)) pal.set(k, pal.size); out[y * (w + 1) + 1 + x] = pal.get(k); }
  if (pal.size > 256) return; const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8); const plte = Buffer.alloc(pal.size * 3); for (const [k, i] of pal) if (i) plte.set([k >>> 24, (k >>> 16) & 255, (k >>> 8) & 255], i * 3);
  const png = Buffer.concat([was.subarray(0, 8), chunk('IHDR', head), chunk('PLTE', plte), chunk('tRNS', Buffer.from([0])), chunk('IDAT', zlib.deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); if (png.length >= was.length) return; fs.writeFileSync(f, png);
  const now = raw(f); for (let p = 0; p < px.length; p += 4) if (px[p + 3] !== now[p + 3] || (px[p + 3] && px.readUInt32BE(p) !== now.readUInt32BE(p))) { fs.writeFileSync(f, was); throw new Error('Indexing changed pixels in ' + f); } };
for (const f of fs.readdirSync(sheets)) if (f.endsWith('.png')) index(path.join(sheets, f));
for (const e of all) e.m = JSON.parse(fs.readFileSync(path.join(sheets, e.id + '.json')));
fs.writeFileSync(path.join(src, 'INDEX.md'), `# ${all.length} example effects\n\nSearch this file for a shape or a motion, then read only the one or two closest \`<id>.js\`. Format: \`id\` form (cell × frames; loop, split or where it sits).\n` + cats.map(c => `\n## ${c.en}\n` + c.list.map(e => `- \`${e.id}\` ${e.form} (${e.m.cell}×${e.m.frames}; ${[e.m.loop && 'loop', e.m.split && 'split', e.m.place].filter(Boolean).join(', ')})\n`).join('')).join(''));
fs.writeFileSync(path.join(sheets, 'index.json'), JSON.stringify(cats.map(c => ({ id: c.id, en: c.en, ko: c.ko, list: c.list.map(e => ({ id: e.id, en: e.m.title, ko: e.ko, cell: e.m.cell, frames: e.m.frames, fps: e.m.fps, loop: +!!e.m.loop, split: +!!e.m.split })) }))) + '\n');

// Two per category for the wall of effects at the top of the README
const WALLPICK = ['spin_slash', 'bite', 'shuriken', 'drill_thrust', 'critical_hit', 'shield_break', 'phoenix', 'fire_tornado', 'frost_nova', 'ice_armor', 'lightning_strike', 'tesla_coil', 'whirlpool', 'fountain', 'tornado', 'feather_storm', 'crystal_cluster', 'rolling_boulder', 'flower_bloom', 'bee_swarm', 'poison_glob', 'acid_pool', 'angel_wings', 'sun_flare', 'black_hole', 'skull_burst', 'magic_circle', 'portal_open', 'explosion', 'rocket', 'chest_open', 'confused'];
const load = f => { const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim().split(',').map(Number); return { w, h, d: execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 30 }) }; };
const WALL = cats.flatMap(c => WALLPICK.filter(n => c.list.some(e => e.id === n)));
const fx = Object.fromEntries([...new Set([...NAMES, ...WALL])].map(n => { const m = JSON.parse(fs.readFileSync(path.join(sheets, n + '.json'))); return [n, { m, dot: load(path.join(sheets, n + '.png')), src: load(path.join(work, 'source', n + '.webp')) }]; }));
const view = (w, h) => { const d = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set((x >> 4) + (y >> 4) & 1 ? [43, 46, 64, 255] : [38, 41, 57, 255], (y * w + x) * 4); return { w, h, d }; };
const blit = (to, im, sx, sy, w, h, dx, dy, k = 1) => { for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) { const X = dx + x, Y = dy + y; if (X < 0 || Y < 0 || X >= to.w || Y >= to.h) continue;
  const s = ((sy + Math.floor(y / k)) * im.w + sx + Math.floor(x / k)) * 4, t = (Y * to.w + X) * 4, a = im.d[s + 3] / 255; if (a) for (let c = 0; c < 3; c++) to.d[t + c] = Math.round(im.d[s + c] * a + to.d[t + c] * (1 - a)); } };
const DX = [0, .707, 1, .707, 0, -.707, -1, -.707], DY = [1, .707, 0, -.707, -1, -.707, 0, .707];
// Draw the effect at t seconds with the middle of its cell at (cx, cy). With pin, its pivot (the feet) goes there instead
const draw = (to, n, dir, t, cx, cy, pin) => { const { m, dot } = fx[n], f = m.loop ? Math.floor(t * m.fps) % m.frames : Math.floor(t * m.fps), C = m.cell, r = m.place === 'projectile' ? -52 + t * 130 : 0, [px, py] = pin ? m.pivot[dir] : [C / 2, C / 2];
  if (t >= 0 && f < m.frames) blit(to, dot, f * C, dir * C, C, C, Math.round(cx + DX[dir] * r) - px, Math.round(cy + DY[dir] * r * .64) - py); };
const save = (name, fps, count, shot, scale, still) => { const frames = Array.from({ length: count }, (_, i) => shot(i / fps)), { w, h } = frames[0], size = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`];
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...size, '-r', String(fps), '-i', '-', '-filter_complex', `scale=${w * scale}:${h * scale}:flags=neighbor,split[a][b];[a]palettegen=stats_mode=full:reserve_transparent=0[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, '-loop', '0', path.join(out, name + '.gif')], { input: Buffer.concat(frames.map(f => f.d)), maxBuffer: 1 << 30 });
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...size, '-i', '-', '-vf', `scale=${w * scale}:${h * scale}:flags=neighbor`, '-frames:v', '1', path.join(out, name + '.png')], { input: shot(still).d });
  console.log(`${name}.gif ${w * scale}×${h * scale}, ${count} frames, ${Math.round(fs.statSync(path.join(out, name + '.gif')).size / 1024)} KB`); };
const FPS = 20, len = n => { const m = fx[n].m; return m.loop ? .8 : m.frames / m.fps; }, ORDER = [2, 1, 0, 7, 6, 5, 4, 3];
fs.mkdirSync(out, { recursive: true });
for (const n of NAMES) { const beat = Math.ceil((len(n) + .15) * FPS) / FPS; save(n, FPS, Math.round(beat * 8 * FPS), t => { const v = view(144, 128), k = Math.floor(t / beat + 1e-6); draw(v, n, ORDER[k % 8], t - k * beat - .05, 72, 64); return v; }, 3, .05 + len(n) * .35); }
{ const beat = 1.0, four = [['earth_slam', 0], ['thunder_thrust', .05], ['slash', .15], ['ice', .05]];
  save('hero', FPS, beat * 8 * FPS, t => { const v = view(288, 240); four.forEach(([n, late], i) => { const k = Math.floor(t / beat + 1e-6); draw(v, n, ORDER[(k + [0, 4, 0, 4][i]) % 8], t - k * beat - late, 72 + (i % 2) * 144, 60 + (i >> 1) * 120); }); return v; }, 3, .3); }
{ const T = 2.4; save('wall', 15, T * 15, t => { const v = view(1024, 512); WALL.forEach((n, i) => { const m = fx[n].m, L = m.frames / m.fps, big = m.cell === 256, d = [2, 1, 0, 7, 6, 3][i % 6], late = (i * .37) % (T / 2 - .1), q = m.loop ? t : (t + late) % (T / 2); if (big) return; const { dot } = fx[n], C = m.cell, f = Math.floor(q * m.fps) % (m.loop ? m.frames : 1e9); if (f < m.frames) blit(v, dot, f * C, d * C, C, C, (i % 8) * 128 + (128 - C) / 2, (i >> 3) * 128 + (128 - C) / 2); }); return v; }, 1, .4); }
{ const beat = .85; save('directions', FPS, Math.round(beat * FPS), t => { const v = view(288, 224); [4, 3, 5, 2, 6, 1, 7, 0].forEach(d => draw(v, 'thunder_thrust', d, t - .05, 144 + DX[d] * 14, 130 + DY[d] * 9, true)); return v; }, 3, .2); }
{ const n = 'ice', { m, dot, src } = fx[n], C = m.cell, z = 5, w = 76, h = 60, ox = 34, oy = 30, beat = 1.3;
  save('before_after', FPS, Math.round(beat * FPS), t => { const v = view(w * z * 2 + 16, h * z), f = Math.floor((t - .1) * m.fps); if (f >= 0 && f < m.frames) { blit(v, src, (f * C + ox) * 2, (2 * C + oy) * 2, w * 2, h * 2, 0, 0, z / 2); blit(v, dot, f * C + ox, 2 * C + oy, w, h, w * z + 16, 0, z); } return v; }, 1, .55); }
fs.copyFileSync(path.join(sheets, 'ice.png'), path.join(out, 'sheet.png'));
fs.rmSync(work, { recursive: true, force: true });
