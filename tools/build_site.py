#!/usr/bin/env python3
"""Builds docs/index.html (English, the default) and docs/ko/index.html (Korean). The install section is copied from install.md."""
import html, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent; DOCS = ROOT / 'docs'
SITE = 'https://zaffre001.github.io/8way-pixel-effects/'; REPO = 'https://github.com/zaffre001/8way-pixel-effects'

def md(text):
    out, lines, i = [], text.split('\n'), 0
    inline = lambda s: re.sub(r'(?<!["=])(https://[^\s)<]+)', r'<a href="\1">\1</a>', re.sub(r'`([^`]+)`', r'<code>\1</code>', html.escape(s, quote=False)))
    while i < len(lines):
        l = lines[i]
        if l.startswith('```'):
            j = lines.index('```', i + 1); out.append('<pre><code>' + html.escape('\n'.join(lines[i + 1:j]), quote=False) + '</code></pre>'); i = j
        elif l.startswith('# '): pass
        elif l.startswith('## '): out.append(f'<h3>{inline(l[3:])}</h3>')
        elif l.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'): rows.append([c.strip() for c in lines[i].strip('|').split('|')]); i += 1
            i -= 1; cell = lambda t, r: '<tr>' + ''.join(f'<{t}>{inline(c)}</{t}>' for c in r) + '</tr>'
            out.append('<div class="scroll"><table><thead>' + cell('th', rows[0]) + '</thead><tbody>' + ''.join(cell('td', r) for r in rows[2:]) + '</tbody></table></div>')
        elif l.startswith('- '):
            items = []
            while i < len(lines) and lines[i].startswith('- '): items.append(f'<li>{inline(lines[i][2:])}</li>'); i += 1
            i -= 1; out.append('<ul>' + ''.join(items) + '</ul>')
        elif l.strip(): out.append(f'<p>{inline(l)}</p>')
        i += 1
    return '\n'.join(out)

T = {
 'ko': dict(lang='ko', up='../', url=SITE + 'ko/', other='../', olang='en', oname='EN', title='8way-pixel-effects: 탑다운 게임용 8방향 도트 이펙트 스킬',
  desc='말로 요청하면 탑다운·쿼터뷰 게임용 8방향 도트 이펙트 시트를 만드는 Claude Code · Codex 스킬. 링크만 주면 에이전트가 설치합니다.',
  nav=[('install', '설치'), ('gallery', '예시'), ('how', '만드는 방식'), ('use', '엔진에 넣기')],
  h1='탑다운 게임용<br>8방향 도트 이펙트', lead='말로 요청하면 에이전트가 3D 이펙트를 만들고, 도구가 여덟 방향의 도트 스프라이트 시트로 굽습니다. Claude Code와 Codex에서 씁니다.',
  ask=f'{SITE} 이 스킬 설치해줘', askl='에이전트에게 이 문장을 그대로 보내세요', after='에이전트가 이 페이지를 읽고 설치합니다. 동작 확인 전에 실행해도 되는지 물을 수 있습니다.',
  heralt='여덟 방향으로 동시에 뻗어 나가는 번개 도트 이펙트', gh='GitHub 저장소',
  gal='예시', gall='모두 저장소에 있는 시트를 그대로 재생한 것입니다. 한 번 재생할 때마다 방향이 바뀝니다.',
  items=[('earth_slam', '대지 강타', '“망치로 땅을 내려쳐서 앞쪽으로 땅이 갈라지며 바위가 솟는 대지 강타”', 1), ('thunder_thrust', '번개 찌르기', '“창을 내지르면 번개가 앞으로 꿰뚫고 나가는 번개 찌르기”', 1), ('slash', '대검 슬래시', '캐릭터를 감싸는 궤적. 앞 시트와 뒤 시트로 나뉩니다.', 0), ('ice', '얼음 가시', '앞으로 달려 나가며 솟고 조각나 흩어집니다.', 0), ('orb', '마력탄', '끊김 없이 반복되는 투사체입니다.', 0)],
  made=('스킬에 든 예제', '스킬로 만든 결과'), sheet='시트 보기', code='코드', how='만드는 방식', howl='도트를 직접 찍지 않고 3D 이펙트를 굽습니다. 그래서 여덟 방향의 원근과 움직임이 저절로 맞습니다.',
  baalt='왼쪽은 3D 얼음 가시, 오른쪽은 같은 순간의 도트 얼음 가시', bacap='왼쪽이 3D 원본, 오른쪽이 구운 도트입니다.',
  steps=[('3D로 만든다', '에이전트가 모양과 움직임을 Three.js 코드로 씁니다.'), ('여덟 방향으로 굽는다', '같은 격자와 같은 빛으로 렌더하고, 떨어진 점과 부스러기를 정리합니다.'), ('검사한다', '칸에서 잘린 그림, 빈 칸, 고립된 도트가 있으면 이유를 알리고 실패로 끝납니다.'), ('보고 고친다', '에이전트가 확인용 그림을 직접 열어 보고 다시 굽습니다.')],
  use='엔진에 넣기', usel='PNG 시트와 JSON이 나옵니다. Unity, Godot처럼 스프라이트 시트를 읽는 엔진이면 쓸 수 있습니다.', shalt='얼음 가시 스프라이트 시트. 가로 16프레임, 세로 8방향',
  facts=[('시트 크기', '가로세로 모두 2의 거듭제곱. 예: 2048×1024'), ('배치', '가로는 프레임, 세로는 방향. 위에서부터 S, SE, E, NE, N, NW, W, SW'), ('기준점', 'JSON의 <code>pivot</code>을 캐릭터 발밑에 맞춥니다. 방향마다 다릅니다.'), ('가져오기 설정', '필터 Point(Nearest), 압축 없음'), ('색', '고정 팔레트를 쓰지 않습니다. 원하는 색을 말하면 그 색으로 만듭니다.'), ('필요한 것', 'Node.js 22 이상, Chrome 또는 Edge')],
  limit='걷기 같은 캐릭터 애니메이션이나 정지 그림은 만들지 않습니다. 정지 도트 그림은 <a href="https://zaffre001.github.io/pixel-dot-art/">pixel-dot-art</a>를 쓰세요.',
  inst='설치', instl='위 문장을 받은 에이전트가 따라 할 내용입니다. 직접 설치할 때도 같습니다.', mdl='마크다운으로 보기', foot='MIT 라이선스. Three.js(MIT)가 들어 있습니다.', copy='복사', done='복사됨', fail='직접 선택해 복사하세요'),
 'en': dict(lang='en', up='', url=SITE, other='ko/', olang='ko', oname='한국어', title='8way-pixel-effects: 8-direction pixel effects for top-down games',
  desc='A Claude Code and Codex skill that turns a plain request into an 8-direction pixel-art effect sheet for top-down and 3/4-view games. Give your agent the link and it installs itself.',
  nav=[('install', 'Install'), ('gallery', 'Examples'), ('how', 'How it works'), ('use', 'In your engine')],
  h1='8-direction pixel effects<br>for top-down games', lead='Ask in plain words. Your agent builds a 3D effect, and the tool bakes it into a pixel-art sprite sheet for eight directions. For Claude Code and Codex.',
  ask=f'Install this skill: {SITE}', askl='Send this line to your agent', after='The agent reads this page and installs the skill. It may ask before running the check.',
  heralt='Pixel-art lightning shooting out in eight directions at once', gh='GitHub repository',
  gal='Examples', gall='These play the exact sheets in the repository. The direction changes on every play.',
  items=[('earth_slam', 'Earth slam', '“A hammer slam that splits the ground forward and makes rocks burst up” (asked in Korean)', 1), ('thunder_thrust', 'Thunder thrust', '“A spear thrust that sends lightning piercing forward” (asked in Korean)', 1), ('slash', 'Greatsword slash', 'Wraps around the character, so it comes as a front and a back sheet.', 0), ('ice', 'Ice spikes', 'Run forward out of the ground, then shatter.', 0), ('orb', 'Magic orb', 'A projectile that loops seamlessly.', 0)],
  made=('Bundled example', 'Made with the skill'), sheet='View sheet', code='Code', how='How it works', howl='Nobody places pixels by hand. A 3D effect is baked, so perspective and motion agree across all eight directions.',
  baalt='3D ice spikes on the left, the same moment in pixels on the right', bacap='The 3D original on the left, the baked pixels on the right.',
  steps=[('Build it in 3D', 'The agent writes the shape and motion as Three.js code.'), ('Bake eight directions', 'Everything is rendered on one grid with one light, then stray pixels and crumbs are cleaned up.'), ('Check it', 'Clipped art, empty cells or isolated pixels make the bake fail with a reason.'), ('Look and fix', 'The agent opens the review image itself and bakes again.')],
  use='In your engine', usel='You get a PNG sheet and a JSON file, for any engine that reads sprite sheets, such as Unity or Godot.', shalt='Ice spike sprite sheet: 16 frames across, 8 directions down',
  facts=[('Sheet size', 'Both sides are powers of two, for example 2048×1024'), ('Layout', 'Frames across, directions down: S, SE, E, NE, N, NW, W, SW'), ('Pivot', 'Place the JSON <code>pivot</code> at the character’s feet. It differs per direction.'), ('Import settings', 'Point (Nearest) filter, no compression'), ('Colors', 'No fixed palette. Name the colors you want and they are used.'), ('Requirements', 'Node.js 22+, and Chrome or Edge')],
  limit='It does not make character animation or still art. For still pixel art, use <a href="https://zaffre001.github.io/pixel-dot-art/en/">pixel-dot-art</a>. You can ask in any language.',
  inst='Install', instl='This is what an agent follows after getting the line above. The steps are the same by hand.', mdl='View as Markdown', foot='MIT license. Bundles Three.js (MIT).', copy='Copy', done='Copied', fail='Select and copy it by hand'),
}

def page(t):
    a = t['up'] + 'assets/'; blob = REPO + '/blob/main/'
    pic = lambda n, w, h, alt, lazy=True: f'<picture><source media="(prefers-reduced-motion: reduce)" srcset="{a}{n}.png"><img src="{a}{n}.gif" width="{w}" height="{h}" alt="{alt}"{" loading=lazy" if lazy else ""}></picture>'
    card = lambda n, name, text, made: f'''<figure class="card{' big' if made else ''}">{pic(n, 432, 384, name)}<figcaption><h3>{name}</h3><p>{text}</p><p class="meta"><span>{t['made'][made]}</span><a href="{blob}gallery/sheets/{n}.png">{t['sheet']}</a><a href="{blob}{'gallery/effects' if made else 'skills/8way-pixel-effects/examples'}/{n}.js">{t['code']}</a></p></figcaption></figure>'''
    doc = (DOCS / ('install.md' if t['lang'] == 'en' else 'ko/install.md')).read_text()
    return f'''<!doctype html>
<html lang="{t['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t['title']}</title>
<meta name="description" content="{t['desc']}">
<meta property="og:title" content="{t['title']}">
<meta property="og:description" content="{t['desc']}">
<meta property="og:image" content="{SITE}assets/directions.png">
<link rel="canonical" href="{t['url']}">
<link rel="alternate" hreflang="ko" href="{SITE}ko/">
<link rel="alternate" hreflang="en" href="{SITE}">
<link rel="alternate" hreflang="x-default" href="{SITE}">
<link rel="alternate" type="text/markdown" href="install.md" title="{t['inst']}">
<link rel="icon" href="{a}icon.png">
<link rel="stylesheet" href="{a}site.css">
</head>
<body>
<header><a class="logo" href="#top">8way-pixel-effects</a><nav>{''.join(f'<a href="#{i}">{n}</a>' for i, n in t['nav'])}</nav><a class="lang" href="{t['other']}" hreflang="{t['olang']}" lang="{t['olang']}">{t['oname']}</a></header>
<main id="top">
<section class="hero">
<div><h1>{t['h1']}</h1><p class="lead">{t['lead']}</p>
<div class="ask"><p id="askl">{t['askl']}</p><code id="ask">{t['ask']}</code><button type="button" data-copy="ask" data-done="{t['done']}" data-fail="{t['fail']}">{t['copy']}</button></div>
<p class="after">{t['after']} <a href="{REPO}">{t['gh']}</a></p></div>
{pic('directions', 864, 672, t['heralt'], False)}
</section>
<section id="gallery"><h2>{t['gal']}</h2><p class="lead">{t['gall']}</p><div class="cards">{''.join(card(*i) for i in t['items'])}</div></section>
<section id="how"><h2>{t['how']}</h2><p class="lead">{t['howl']}</p><div class="two"><figure>{pic('before_after', 776, 300, t['baalt'])}<figcaption>{t['bacap']}</figcaption></figure><ol>{''.join(f'<li><h3>{h}</h3><p>{p}</p></li>' for h, p in t['steps'])}</ol></div></section>
<section id="use"><h2>{t['use']}</h2><p class="lead">{t['usel']}</p><div class="two"><dl>{''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in t['facts'])}</dl><img class="sheet" src="{a}sheet.png" width="2048" height="1024" alt="{t['shalt']}" loading="lazy"></div><p class="note">{t['limit']}</p></section>
<section id="install"><h2>{t['inst']}</h2><p class="lead">{t['instl']} <a href="install.md">{t['mdl']}</a></p><article class="doc">
{md(doc)}
</article></section>
</main>
<footer><span>{t['foot']}</span><a href="{REPO}">GitHub</a></footer>
<script>
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => {{ const el = document.getElementById(b.dataset.copy), old = b.textContent;
  try {{ await navigator.clipboard.writeText(el.textContent); b.textContent = b.dataset.done; }} catch {{ getSelection().selectAllChildren(el); b.textContent = b.dataset.fail; }}
  setTimeout(() => b.textContent = old, 1800); }};
</script>
</body>
</html>
'''
(DOCS / 'index.html').write_text(page(T['en'])); (DOCS / 'ko/index.html').write_text(page(T['ko']))
# The English page used to live at /en/. Keep that address working.
(DOCS / 'en').mkdir(exist_ok=True)
(DOCS / 'en/index.html').write_text(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>8way-pixel-effects</title><link rel="canonical" href="{SITE}"><meta http-equiv="refresh" content="0; url=../"><p>This page moved to <a href="../">{SITE}</a>. Install guide for agents: <a href="../install.md">{SITE}install.md</a></p></html>\n')
print('docs/index.html, docs/ko/index.html, docs/en/index.html (redirect)')
