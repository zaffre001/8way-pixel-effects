#!/usr/bin/env node
// Renders 3D effects in 8 directions and saves them as pixel-art sheets (both sides a power of two). Needs only Node 22+ and Chrome.
//   node bake.mjs                      bake every effects/*.js in the current folder
//   node bake.mjs slash orb            only these
//   node bake.mjs --dir work-folder slash
//   node bake.mjs --detail 0.5          dots twice as big (cell 128 -> 64), for small characters. 2 makes them finer
//   node bake.mjs slash --frames 16    same duration, smoother
//   node bake.mjs slash --tone 0.1 --outline
// Output: sheets/name.png and .json, review/name.png (for looking at), source/name.webp (3D original), preview.html
// Exits with code 1 if the check fails.
//     --tone  merge colors closer than this. Near 0 stays closer to the original, with softer shading
//     --cut   how much of a dot must be covered to be drawn   --outline  1-dot outer outline
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), names = [], opt = {}; let work = process.cwd();
for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i]; if (a === '--dir') { work = path.resolve(process.argv[++i] || '.'); continue; } if (a === '--help') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); process.exit(0); } if (!a.startsWith('--')) { names.push(a); continue; } const n = process.argv[i + 1]; opt[a.slice(2)] = n === undefined || n.startsWith('--') || isNaN(n) ? true : (i++, Number(n)); }
const die = m => { console.error('Failed: ' + m); process.exit(1); };
if (typeof WebSocket === 'undefined') die(`Node 22 or later is required (this is ${process.version}).`);
const fxDir = path.join(work, 'effects'); if (!fs.existsSync(fxDir)) die(`${fxDir} does not exist. Run this in your work folder or pass it with --dir.`);
if (!names.length) names.push(...fs.readdirSync(fxDir).filter(f => f.endsWith('.js') && /export\s+const\s+info\b/.test(fs.readFileSync(path.join(fxDir, f), 'utf8'))).map(f => f.slice(0, -3)));
for (const n of names) if (!fs.existsSync(path.join(fxDir, n + '.js'))) die(`effects/${n}.js does not exist.`);
for (const k of ['detail', 'frames']) if (opt[k] && Math.log2(opt[k]) % 1) die(`--${k} must be a power of two (got ${opt[k]}).`);
const { CHROME_PATH, LOCALAPPDATA } = process.env;
const chromePath = [CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe', LOCALAPPDATA && LOCALAPPDATA + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && fs.existsSync(p)) || die('Chrome was not found. Set its path in CHROME_PATH.');
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), base = u.startsWith('/work/') ? work : here, p = path.normalize(path.join(base, u.startsWith('/work/') ? u.slice(5) : u)); if (!p.startsWith(base + path.sep)) return r.writeHead(403).end();
  fs.readFile(p, (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-effects-'));
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
process.on('exit', () => chrome.kill());
const url = await new Promise((r, j) => { let s = ''; setTimeout(() => j(new Error('timed out')), 20000).unref(); chrome.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); chrome.once('exit', () => j(new Error(s.slice(-400)))); }).catch(e => die('Could not start Chrome. ' + e.message));
const ws = new WebSocket(url); await new Promise(r => (ws.onopen = r)); let id = 0; const wait = new Map(), logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); } else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 1500)); };
const send = (method, params = {}, sessionId) => new Promise((r, j) => { wait.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
let code = 0;
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId); await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/bake.html` }, sessionId);
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  for (let i = 0; !(await ev('window.ready')); i++) { if (i > 100) throw new Error('The page did not become ready.'); await new Promise(r => setTimeout(r, 100)); }
  for (const d of ['sheets', 'source', 'review']) fs.mkdirSync(path.join(work, d), { recursive: true });
  const put = (d, f, b) => fs.writeFileSync(path.join(work, d, f), Buffer.from(b, 'base64'));
  for (const n of names) { const r = await ev(`bake(${JSON.stringify(n)}, ${JSON.stringify(opt)})`); if (logs.length) throw new Error(logs.join('\n'));
    put('sheets', n + '.png', r.png); put('source', n + '.webp', r.source); put('review', n + '.png', r.review); if (r.front) { put('sheets', n + '_front.png', r.front); put('sheets', n + '_back.png', r.back); }
    fs.writeFileSync(path.join(work, 'sheets', n + '.json'), JSON.stringify(r.meta, null, 1) + '\n');
    const s = r.stats, where = l => ` at ${l.slice(0, 6).join(', ')}${l.length > 6 ? ` and ${l.length - 6} more` : ''} (direction, frame from 0)`, bad = [s.stray && `stray dots ${s.stray}`, s.crumbs && `crumbs ${s.crumbs}`, s.edge && `dots touching the cell edge ${s.edge}${where(s.edgeAt)}. Clipped: move center or make it smaller`, s.empty && `empty cells ${s.empty}${where(s.emptyAt)}. Shorten time or let the effect end later`].filter(Boolean); if (bad.length) code = 1;
    console.log(`${n}: ${r.meta.sheet.join('×')} (cell ${r.meta.cell}, ${r.meta.frames} frames × 8 directions) ${s.colors} colors | ${bad.length ? 'NEEDS A LOOK: ' + bad.join(', ') : 'check passed'}\n  dots per frame, east row: ${s.size.slice(2 * r.meta.frames, 3 * r.meta.frames).join(' ')}`); }
  // The preview holds every effect in sheets/. Images are embedded, so it opens as a single file.
  const uri = (t, f) => `data:image/${t};base64,` + fs.readFileSync(f).toString('base64'), fx = {};
  for (const f of fs.readdirSync(path.join(work, 'sheets')).filter(f => f.endsWith('.json'))) { const m = JSON.parse(fs.readFileSync(path.join(work, 'sheets', f))), at = (d, e) => path.join(work, d, m.name + e); if (!m.place || !fs.existsSync(at('source', '.webp'))) continue;
    fx[m.name] = { ...m, png: uri('png', at('sheets', '.png')), source: uri('webp', at('source', '.webp')), ...(m.split ? { front: uri('png', at('sheets', '_front.png')), back: uri('png', at('sheets', '_back.png')) } : {}) }; }
  fs.writeFileSync(path.join(work, 'preview.html'), fs.readFileSync(path.join(here, 'preview', 'template.html'), 'utf8').replace('/*DATA*/null', () => JSON.stringify({ fx, knight: uri('png', path.join(here, 'preview', 'knight.png')), slime: uri('png', path.join(here, 'preview', 'slime.png')) })));
} catch (e) { console.error('Failed: ' + e.message); code = 1; }
if (logs.length) console.error([...new Set(logs)].slice(0, 5).join('\n'));
ws.close(); chrome.kill(); server.close(); if (chrome.exitCode === null && chrome.signalCode === null) await new Promise(r => chrome.once('exit', r));
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
process.exit(code);
