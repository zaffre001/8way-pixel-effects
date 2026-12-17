# Installing 8way-pixel-effects (for agents)

If the user gave you this link and asked you to install the skill, follow these steps. All it does is download the repository and copy one skill folder. No admin rights or extra packages are needed.

Repository: https://github.com/zaffre001/8way-pixel-effects (MIT; the 256 bundled effects are CC0)

## 1. Pick the location

| Agent | Personal (default) | This project only |
|---|---|---|
| Claude Code | `~/.claude/skills/8way-pixel-effects` | `.claude/skills/8way-pixel-effects` |
| OpenAI Codex | `~/.agents/skills/8way-pixel-effects` | `.agents/skills/8way-pixel-effects` |

If that folder already exists, do not overwrite it. Ask the user whether to replace it.

## 2. Download and copy

macOS, Linux (for Claude Code; for Codex set `DEST` to `~/.agents/skills`):

```bash
DEST=~/.claude/skills
TMP=$(mktemp -d)
git clone --depth 1 https://github.com/zaffre001/8way-pixel-effects.git "$TMP/8way-pixel-effects"
mkdir -p "$DEST"
[ -e "$DEST/8way-pixel-effects" ] && echo "already installed" || cp -R "$TMP/8way-pixel-effects/skills/8way-pixel-effects" "$DEST/"
```

Windows PowerShell:

```powershell
$dest = "$HOME\.claude\skills"
$tmp = Join-Path $env:TEMP "8way-pixel-effects-src"
git clone --depth 1 https://github.com/zaffre001/8way-pixel-effects.git $tmp
New-Item -ItemType Directory -Force $dest | Out-Null
if (Test-Path "$dest\8way-pixel-effects") { "already installed" } else { Copy-Item -Recurse "$tmp\skills\8way-pixel-effects" $dest }
```

## 3. Check that it works

It needs Node.js 22+ and Chrome (or Edge). Bake one example:

```bash
SKILL=~/.claude/skills/8way-pixel-effects
WORK=$(mktemp -d)
mkdir "$WORK/effects" && cp "$SKILL/examples/orb.js" "$WORK/effects/"
node "$SKILL/scripts/bake.mjs" --dir "$WORK" orb
```

`check passed` means it works. If Node or Chrome is missing, tell the user instead of installing it on your own. Set `CHROME_PATH` if Chrome lives elsewhere.

## 4. Tell the user

- Where it was installed and the result of the check.
- If the skill does not show up, open a new session.
- What to ask for: "Make a pixel-art effect where a hammer slam splits the ground forward and rocks burst up, as an 8-direction sheet."

To uninstall, delete the installed `8way-pixel-effects` folder.
