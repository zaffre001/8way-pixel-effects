#!/usr/bin/env python3
"""Builds what other people's agents read: docs/effects.json, docs/llms.txt, and the all-in-one zip.
Run after build_gallery.mjs.   python3 tools/build_catalog.py [zip path]"""
import hashlib, json, pathlib, re, shutil, sys, zipfile
ROOT = pathlib.Path(__file__).resolve().parent.parent; DOCS = ROOT / 'docs'; SHEETS = DOCS / 'sheets'; SRC = ROOT / 'skills/8way-pixel-effects/examples'
SITE = 'https://zaffre001.github.io/8way-pixel-effects/'; REPO = 'https://github.com/zaffre001/8way-pixel-effects'; RAW = 'https://raw.githubusercontent.com/zaffre001/8way-pixel-effects/main/'
ZIP = REPO + '/releases/latest/download/8way-pixel-effects-sheets.zip'; CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'
if not (SHEETS / 'LICENSE').exists(): shutil.copy(SRC / 'LICENSE', SHEETS / 'LICENSE')   # build_gallery.mjs empties the folder
effects, cat = [], None
for l in (ROOT / 'tools/catalog.txt').read_text().splitlines():
    if m := re.match(r'\[(\w+)\] (.+) \| (.+)', l): cat = m; continue
    if not l.strip() or l[0] == '#': continue
    id, ko, form = l.split(' | '); f = SHEETS / f'{id}.json'; m = json.loads(f.read_text())
    m = {**m, 'license': 'CC0-1.0', 'source': REPO}; f.write_text(json.dumps(m, indent=1, ensure_ascii=False) + '\n')   # a sheet copied on its own keeps its license
    png = SHEETS / f'{id}.png'; url = lambda s: f'{SITE}sheets/{id}{s}'
    files = {'sheet': url('.png'), **({'front': url('_front.png'), 'back': url('_back.png')} if m.get('split') else {}), 'meta': url('.json'), 'code': f'{RAW}skills/8way-pixel-effects/examples/{id}.js'}
    effects.append({'id': id, 'title': m['title'], 'title_ko': ko, 'category': cat[1], 'description': form, 'license': 'CC0-1.0', 'place': m['place'], 'loop': bool(m['loop']), 'split': bool(m.get('split')),
        'cell': m['cell'], 'frames': m['frames'], 'fps': m['fps'], 'sheet_size': m['sheet'], 'pivot': m['pivot'], 'bytes': png.stat().st_size, 'sha256': hashlib.sha256(png.read_bytes()).hexdigest(), 'files': files})
cats = {}; [cats.setdefault(e['category'], []).append(e) for e in effects]
top = {'name': '8way-pixel-effects', 'description': f'{len(effects)} pixel-art game effects (VFX), each a sprite sheet in eight directions, for top-down and 3/4-view games.', 'license': 'CC0-1.0', 'license_url': CC0, 'attribution_required': False,
    'homepage': SITE, 'repository': REPO, 'download_all': ZIP, 'count': len(effects), 'categories': {k: len(v) for k, v in cats.items()},
    'layout': {'columns': 'frames, left to right', 'rows': ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'], 'frame_rect': 'x = frame * cell, y = row * cell, width = height = cell', 'pivot': 'one [x, y] per row, in pixels from the top left of the cell; put it at the feet (caster, target) or at the position of the shot (projectile)',
        'split': 'draw back, then the character, then front; or use sheet alone', 'alpha': 'every pixel is fully opaque or fully transparent', 'import': 'nearest-neighbor filter, no compression'}}
(DOCS / 'effects.json').write_text(json.dumps(top, indent=1, ensure_ascii=False)[:-2] + ',\n "effects": [\n' + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False) for e in effects) + '\n ]\n}\n')
(DOCS / 'llms.txt').write_text(f'''# 8way-pixel-effects

> {top['description']} The effects are CC0 1.0: copy, change, redistribute, sell or train on them. No permission or credit needed.

## Collect the effects

- [effects.json]({SITE}effects.json): every effect with description, tags, size, speed, pivots, SHA-256 and absolute file URLs. Start here.
- [All sheets in one zip]({ZIP}): PNG and JSON files, effects.json and the license. Use this to take everything instead of {len(effects)} separate requests.
- One effect: `{SITE}sheets/<id>.png` and `{SITE}sheets/<id>.json`. No key, no login, cross-origin requests allowed.

## Read a sheet

- Frames go left to right. Rows from the top: S, SE, E, NE, N, NW, W, SW (S faces the bottom of the screen).
- Frame rectangle: x = frame * cell, y = row * cell, size = cell. Play at `fps`; repeat only if `loop` is true.
- `pivot` has one [x, y] per row. Put it at the character's feet, or at the shot's position for a projectile.
- If `split` is true: draw `<id>_back.png`, the character, then `<id>_front.png`. Or use `<id>.png` alone.
- Use nearest-neighbor filtering and no compression.

## License

- Effects (sheets, their JSON, `effects.json` and the example code in `skills/8way-pixel-effects/examples/`): [CC0 1.0]({CC0}).
- The skill and its baking tool: MIT. The bundled Three.js: MIT.

## Make new effects

- [Install guide for agents]({SITE}install.md): a skill for Claude Code and Codex that makes effects like these.
- [Repository]({REPO})

## Effects

''' + '\n'.join(f'### {k}\n\n' + '\n'.join(f"- [{e['id']}]({e['files']['sheet']}): {e['description']}" for e in v) + '\n' for k, v in cats.items()))
if len(sys.argv) > 1:
    with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED) as z:
        for f in [DOCS / 'effects.json', DOCS / 'llms.txt', SHEETS / 'LICENSE']: z.write(f, '8way-pixel-effects/' + f.name)
        for f in sorted(SHEETS.iterdir()):
            if f.suffix in ('.png', '.json') and f.name != 'index.json': z.write(f, '8way-pixel-effects/sheets/' + f.name)
print(f'docs/effects.json, docs/llms.txt: {len(effects)} effects')
