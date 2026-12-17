#!/usr/bin/env node
// Re-bakes the example effects and builds the GIFs and stills in docs/assets. Needs Node 22+, Chrome and ffmpeg.
//   node tools/build_gallery.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), skill = path.join(root, 'skills/8way-pixel-effects'), sheets = path.join(root, 'gallery/sheets'), out = path.join(root, 'docs/assets');
const NAMES = ['earth_slam', 'thunder_thrust', 'slash', 'ice', 'orb'];
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-effects-gallery-')); fs.mkdirSync(path.join(work, 'effects'));
for (const d of [path.join(skill, 'examples'), path.join(root, 'gallery/effects')]) for (const f of fs.readdirSync(d)) fs.copyFileSync(path.join(d, f), path.join(work, 'effects', f));
execFileSync('node', [path.join(skill, 'scripts/bake.mjs'), '--dir', work, ...NAMES], { stdio: 'inherit' });
fs.rmSync(sheets, { recursive: true, force: true }); fs.cpSync(path.join(work, 'sheets'), sheets, { recursive: true });

const load = f => { const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim().split(',').map(Number); return { w, h, d: execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1 << 30 }) }; };
const fx = Object.fromEntries(NAMES.map(n => { const m = JSON.parse(fs.readFileSync(path.join(sheets, n + '.json'))); return [n, { m, dot: load(path.join(sheets, n + '.png')), src: load(path.join(work, 'source', n + '.webp')) }]; }));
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
{ const beat = .85; save('directions', FPS, Math.round(beat * FPS), t => { const v = view(288, 224); [4, 3, 5, 2, 6, 1, 7, 0].forEach(d => draw(v, 'thunder_thrust', d, t - .05, 144 + DX[d] * 14, 130 + DY[d] * 9, true)); return v; }, 3, .2); }
{ const n = 'ice', { m, dot, src } = fx[n], C = m.cell, z = 5, w = 76, h = 60, ox = 34, oy = 30, beat = 1.3;
  save('before_after', FPS, Math.round(beat * FPS), t => { const v = view(w * z * 2 + 16, h * z), f = Math.floor((t - .1) * m.fps); if (f >= 0 && f < m.frames) { blit(v, src, (f * C + ox) * 2, (2 * C + oy) * 2, w * 2, h * 2, 0, 0, z / 2); blit(v, dot, f * C + ox, 2 * C + oy, w, h, w * z + 16, 0, z); } return v; }, 1, .55); }
fs.copyFileSync(path.join(sheets, 'ice.png'), path.join(out, 'sheet.png'));
fs.rmSync(work, { recursive: true, force: true });
