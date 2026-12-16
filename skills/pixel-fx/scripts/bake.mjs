#!/usr/bin/env node
// 3D 이펙트를 8방향으로 렌더해 도트 시트(가로세로 2의 거듭제곱)로 저장한다. Node 22 이상과 Chrome 만 있으면 된다.
//   node bake.mjs                      지금 폴더의 effects/*.js 를 모두 굽는다
//   node bake.mjs slash orb            고른 것만
//   node bake.mjs --dir 작업폴더 slash
//   node bake.mjs --detail 0.5          도트를 두 배 크게(칸 128 → 64). 작은 캐릭터용. 2 를 주면 더 촘촘하다
//   node bake.mjs slash --frames 16    같은 길이를 더 부드럽게
//   node bake.mjs slash --tone 0.1 --outline
// 결과: sheets/이름.png 와 .json, review/이름.png(눈으로 볼 확인용), source/이름.webp(3D 원본), preview.html
// 검사를 통과하지 못하면 종료 코드 1 이다.
//     --tone  이 거리보다 가까운 색은 하나로 합친다. 0 에 가까우면 원본 색에 더 가깝고 부드럽다
//     --cut   칸이 이만큼 덮여야 도트를 찍는다   --outline  바깥 윤곽 1도트
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), names = [], opt = {}; let work = process.cwd();
for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i]; if (a === '--dir') { work = path.resolve(process.argv[++i] || '.'); continue; } if (a === '--help') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); process.exit(0); } if (!a.startsWith('--')) { names.push(a); continue; } const n = process.argv[i + 1]; opt[a.slice(2)] = n === undefined || n.startsWith('--') || isNaN(n) ? true : (i++, Number(n)); }
const die = m => { console.error('실패: ' + m); process.exit(1); };
if (typeof WebSocket === 'undefined') die(`Node 22 이상이 필요합니다(지금 ${process.version}).`);
const fxDir = path.join(work, 'effects'); if (!fs.existsSync(fxDir)) die(`${fxDir} 폴더가 없습니다. 작업 폴더에서 실행하거나 --dir 로 지정하세요.`);
if (!names.length) names.push(...fs.readdirSync(fxDir).filter(f => f.endsWith('.js') && /export\s+const\s+info\b/.test(fs.readFileSync(path.join(fxDir, f), 'utf8'))).map(f => f.slice(0, -3)));
for (const n of names) if (!fs.existsSync(path.join(fxDir, n + '.js'))) die(`effects/${n}.js 가 없습니다.`);
for (const k of ['detail', 'frames']) if (opt[k] && Math.log2(opt[k]) % 1) die(`--${k} 는 2의 거듭제곱이어야 합니다(받은 값: ${opt[k]}).`);
const { CHROME_PATH, LOCALAPPDATA } = process.env;
const chromePath = [CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:/Program Files/Google/Chrome/Application/chrome.exe', LOCALAPPDATA && LOCALAPPDATA + '/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && fs.existsSync(p)) || die('Chrome 을 찾지 못했습니다. CHROME_PATH 로 경로를 지정하세요.');
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), base = u.startsWith('/work/') ? work : here, p = path.normalize(path.join(base, u.startsWith('/work/') ? u.slice(5) : u)); if (!p.startsWith(base + path.sep)) return r.writeHead(403).end();
  fs.readFile(p, (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelfx-'));
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
process.on('exit', () => chrome.kill());
const url = await new Promise((r, j) => { let s = ''; setTimeout(() => j(new Error('시간 초과')), 20000).unref(); chrome.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); chrome.once('exit', () => j(new Error(s.slice(-400)))); }).catch(e => die('Chrome 을 띄우지 못했습니다. ' + e.message));
const ws = new WebSocket(url); await new Promise(r => (ws.onopen = r)); let id = 0; const wait = new Map(), logs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); } else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push(m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 1500)); };
const send = (method, params = {}, sessionId) => new Promise((r, j) => { wait.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
let code = 0;
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId); await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/bake.html` }, sessionId);
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  for (let i = 0; !(await ev('window.ready')); i++) { if (i > 100) throw new Error('페이지가 준비되지 않았습니다.'); await new Promise(r => setTimeout(r, 100)); }
  for (const d of ['sheets', 'source', 'review']) fs.mkdirSync(path.join(work, d), { recursive: true });
  const put = (d, f, b) => fs.writeFileSync(path.join(work, d, f), Buffer.from(b, 'base64'));
  for (const n of names) { const r = await ev(`bake(${JSON.stringify(n)}, ${JSON.stringify(opt)})`); if (logs.length) throw new Error(logs.join('\n'));
    put('sheets', n + '.png', r.png); put('source', n + '.webp', r.source); put('review', n + '.png', r.review); if (r.front) { put('sheets', n + '_front.png', r.front); put('sheets', n + '_back.png', r.back); }
    fs.writeFileSync(path.join(work, 'sheets', n + '.json'), JSON.stringify(r.meta, null, 1) + '\n');
    const s = r.stats, bad = [s.stray && `고립·끼인 도트 ${s.stray}`, s.crumbs && `부스러기 ${s.crumbs}`, s.edge && `칸 끝에 닿은 도트 ${s.edge} (잘렸다. center 를 옮기거나 크기를 줄인다)`, s.empty && `빈 칸 ${s.empty} (time 을 줄이거나 늦게 끝나게 한다)`].filter(Boolean); if (bad.length) code = 1;
    console.log(`${n}: ${r.meta.sheet.join('×')} (칸 ${r.meta.cell}, ${r.meta.frames}프레임 × 8방향) 색 ${s.colors} | ${bad.length ? '확인 필요: ' + bad.join(', ') : '검사 통과'}\n  동쪽 줄의 프레임별 도트 수: ${s.size.slice(2 * r.meta.frames, 3 * r.meta.frames).join(' ')}`); }
  // 미리보기에는 sheets 에 있는 이펙트를 모두 담는다. 그림을 안에 넣어 파일 하나로 열린다.
  const uri = (t, f) => `data:image/${t};base64,` + fs.readFileSync(f).toString('base64'), fx = {};
  for (const f of fs.readdirSync(path.join(work, 'sheets')).filter(f => f.endsWith('.json'))) { const m = JSON.parse(fs.readFileSync(path.join(work, 'sheets', f))), at = (d, e) => path.join(work, d, m.name + e); if (!m.place || !fs.existsSync(at('source', '.webp'))) continue;
    fx[m.name] = { ...m, png: uri('png', at('sheets', '.png')), source: uri('webp', at('source', '.webp')), ...(m.split ? { front: uri('png', at('sheets', '_front.png')), back: uri('png', at('sheets', '_back.png')) } : {}) }; }
  fs.writeFileSync(path.join(work, 'preview.html'), fs.readFileSync(path.join(here, 'preview', 'template.html'), 'utf8').replace('/*DATA*/null', () => JSON.stringify({ fx, knight: uri('png', path.join(here, 'preview', 'knight.png')), slime: uri('png', path.join(here, 'preview', 'slime.png')) })));
} catch (e) { console.error('실패: ' + e.message); code = 1; }
if (logs.length) console.error([...new Set(logs)].slice(0, 5).join('\n'));
ws.close(); chrome.kill(); server.close(); if (chrome.exitCode === null && chrome.signalCode === null) await new Promise(r => chrome.once('exit', r));
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {}
process.exit(code);
