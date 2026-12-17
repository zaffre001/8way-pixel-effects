# 8way-pixel-effects 설치 안내 (에이전트용)

사용자가 이 링크를 주며 설치를 부탁했다면 아래 순서로 진행한다. 하는 일은 저장소를 받아 스킬 폴더 하나를 복사하는 것뿐이다. 관리자 권한이나 추가 패키지는 필요 없다.

저장소: https://github.com/zaffre001/8way-pixel-effects (MIT, 들어 있는 이펙트 256개는 CC0)

## 1. 설치할 위치를 고른다

| 에이전트 | 개인 설치(기본) | 이 프로젝트에만 |
|---|---|---|
| Claude Code | `~/.claude/skills/8way-pixel-effects` | `.claude/skills/8way-pixel-effects` |
| OpenAI Codex | `~/.agents/skills/8way-pixel-effects` | `.agents/skills/8way-pixel-effects` |

그 폴더가 이미 있으면 덮어쓰지 말고, 새 판으로 바꿀지 사용자에게 먼저 묻는다.

## 2. 받아서 복사한다

macOS, Linux (Claude Code 기준. Codex 는 `DEST` 를 `~/.agents/skills` 로 바꾼다):

```bash
DEST=~/.claude/skills
TMP=$(mktemp -d)
git clone --depth 1 https://github.com/zaffre001/8way-pixel-effects.git "$TMP/8way-pixel-effects"
mkdir -p "$DEST"
[ -e "$DEST/8way-pixel-effects" ] && echo "이미 있습니다" || cp -R "$TMP/8way-pixel-effects/skills/8way-pixel-effects" "$DEST/"
```

Windows PowerShell:

```powershell
$dest = "$HOME\.claude\skills"
$tmp = Join-Path $env:TEMP "8way-pixel-effects-src"
git clone --depth 1 https://github.com/zaffre001/8way-pixel-effects.git $tmp
New-Item -ItemType Directory -Force $dest | Out-Null
if (Test-Path "$dest\8way-pixel-effects") { "이미 있습니다" } else { Copy-Item -Recurse "$tmp\skills\8way-pixel-effects" $dest }
```

## 3. 동작을 확인한다

Node.js 22 이상과 Chrome(또는 Edge)이 필요하다. 예제 하나를 구워 본다.

```bash
SKILL=~/.claude/skills/8way-pixel-effects
WORK=$(mktemp -d)
mkdir "$WORK/effects" && cp "$SKILL/examples/orb.js" "$WORK/effects/"
node "$SKILL/scripts/bake.mjs" --dir "$WORK" orb
```

`check passed` 가 나오면 끝이다. Node 나 Chrome 이 없으면 마음대로 설치하지 말고 사용자에게 알린다. Chrome 이 다른 곳에 있으면 `CHROME_PATH` 로 지정한다.

## 4. 사용자에게 알린다

- 설치한 위치와 확인 결과.
- 스킬이 목록에 안 보이면 새 세션을 연다.
- 이렇게 요청하면 된다: "망치로 땅을 내려치면 앞으로 땅이 갈라지며 바위가 솟는 도트 이펙트를 8방향 시트로 만들어줘."

지울 때는 설치한 `8way-pixel-effects` 폴더를 지운다.
