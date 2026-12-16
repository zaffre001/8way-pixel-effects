# Installing pixel-fx (for agents)

If the user gave you this link and asked you to install the skill, follow these steps. All it does is download the repository and copy one skill folder. No admin rights or extra packages are needed.

Repository: https://github.com/zaffre001/pixel-fx (MIT)

## 1. Pick the location

| Agent | Personal (default) | This project only |
|---|---|---|
| Claude Code | `~/.claude/skills/pixel-fx` | `.claude/skills/pixel-fx` |
| OpenAI Codex | `~/.agents/skills/pixel-fx` | `.agents/skills/pixel-fx` |

If that folder already exists, do not overwrite it. Ask the user whether to replace it.

## 2. Download and copy

macOS, Linux (for Claude Code; for Codex set `DEST` to `~/.agents/skills`):

```bash
DEST=~/.claude/skills
TMP=$(mktemp -d)
git clone --depth 1 https://github.com/zaffre001/pixel-fx.git "$TMP/pixel-fx"
mkdir -p "$DEST"
[ -e "$DEST/pixel-fx" ] && echo "already installed" || cp -R "$TMP/pixel-fx/skills/pixel-fx" "$DEST/"
```

Windows PowerShell:

```powershell
$dest = "$HOME\.claude\skills"
$tmp = Join-Path $env:TEMP "pixel-fx-src"
git clone --depth 1 https://github.com/zaffre001/pixel-fx.git $tmp
New-Item -ItemType Directory -Force $dest | Out-Null
if (Test-Path "$dest\pixel-fx") { "already installed" } else { Copy-Item -Recurse "$tmp\skills\pixel-fx" $dest }
```

## 3. Check that it works

It needs Node.js 22+ and Chrome (or Edge). Bake one example:

```bash
SKILL=~/.claude/skills/pixel-fx
WORK=$(mktemp -d)
mkdir "$WORK/effects" && cp "$SKILL/examples/orb.js" "$WORK/effects/"
node "$SKILL/scripts/bake.mjs" --dir "$WORK" orb
```

`검사 통과` ("check passed") means it works. If Node or Chrome is missing, tell the user instead of installing it on your own. Set `CHROME_PATH` if Chrome lives elsewhere.

## 4. Tell the user

- Where it was installed and the result of the check.
- If the skill does not show up, open a new session.
- What to ask for: "Make a pixel-art effect where a hammer slam splits the ground forward and rocks burst up, as an 8-direction sheet."

To uninstall, delete the installed `pixel-fx` folder.
