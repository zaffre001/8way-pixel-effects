# 8way-pixel-effects

**English** | [한국어](README.ko.md)

**8-direction pixel-art effects for top-down and 3/4-view games.** An agent skill for Claude Code and OpenAI Codex: ask for an effect in plain words, get a sprite sheet.

[![Thirty-two of the bundled pixel effects playing at once](docs/assets/wall.gif)](https://zaffre001.github.io/8way-pixel-effects/gallery/)

**[Browse all 256 effects](https://zaffre001.github.io/8way-pixel-effects/gallery/)**: play them in eight directions and download the sheets.

## Install

Send this line to your agent:

```text
Install this skill: https://zaffre001.github.io/8way-pixel-effects/
```

It reads the guide and installs the skill. It may ask before running the check. By hand:

```bash
git clone https://github.com/zaffre001/8way-pixel-effects.git
cd 8way-pixel-effects
./install.sh --claude     # or --codex
```

`install.sh` creates a symlink, so `git pull` updates the skill. Use `--copy` to copy instead and `--uninstall` to remove it.

**Requirements:** Node.js 22+, and Chrome or Edge. Nothing to install from npm.

You can ask in any language.

## Usage

```text
Make a pixel effect where a hammer slam splits the ground forward and rocks burst up.
A green poison projectile in 64×64 cells that loops seamlessly.
A wind slash that wraps around the character. My character is 32 pixels tall.
```

## How it works

![3D original on the left, baked pixels on the right](docs/assets/before_after.gif)

Nobody places pixels by hand. The agent builds a 3D effect in Three.js, and the baker renders it from eight directions and turns it into pixel art, so perspective and motion agree in every direction.

![Lightning shooting out in eight directions](docs/assets/directions.gif)

## Output

| File | Contents |
|---|---|
| `sheets/name.png` | Sprite sheet. Frames across, directions down (S, SE, E, NE, N, NW, W, SW). Both sides are powers of two |
| `sheets/name.json` | Cell size, frame count, speed, and a `pivot` per direction |
| `sheets/name_front.png`, `_back.png` | Only for effects that wrap around the character: draw one in front and one behind |
| `review/name.png` | Enlarged review image |
| `preview.html` | Animated preview |

In your engine, use a Point (Nearest) filter with no compression, and place the `pivot` at the character's feet.

Baking fails with a reason if art is clipped by its cell, a cell is empty, or isolated pixels remain.

## Examples

The skill comes with 256 effects in 16 groups: slashes, thrusts and shots, hits, fire, ice, lightning, water, wind, earth, plants and animals, poison, holy, shadow, arcane, explosions, and status marks. Use a sheet as it is, or ask your agent to change it. Five of them:

| | |
|---|---|
| ![Earth slam](docs/assets/earth_slam.gif) | ![Thunder thrust](docs/assets/thunder_thrust.gif) |
| Earth slam · made with the skill | Thunder thrust · made with the skill |
| ![Greatsword slash](docs/assets/slash.gif) | ![Ice spikes](docs/assets/ice.gif) |
| Greatsword slash · bundled example | Ice spikes · bundled example |
| ![Magic orb](docs/assets/orb.gif) | [All sheets](docs/sheets) and [all code](skills/8way-pixel-effects/examples) |

## For agents collecting assets

| | |
|---|---|
| [`effects.json`](https://zaffre001.github.io/8way-pixel-effects/effects.json) | Every effect: description, size, speed, pivots, SHA-256, file URLs, license |
| [`8way-pixel-effects-sheets.zip`](https://github.com/zaffre001/8way-pixel-effects/releases/latest/download/8way-pixel-effects-sheets.zip) | All sheets and JSON in one download |
| [`llms.txt`](https://zaffre001.github.io/8way-pixel-effects/llms.txt) | How to read and collect them, in plain text |

## Good to know

- The S and N directions look shorter than the side directions because of the top-down view.
- It has not been tested inside a game engine yet.
- For still pixel art, use [pixel-dot-art](https://github.com/zaffre001/pixel-dot-art).

## License

- **The 256 effects are [CC0 1.0](docs/sheets/LICENSE)**: sheets, their JSON and the example code. Use, change, redistribute or sell them. No credit needed.
- The skill and its baking tool are [MIT](LICENSE). Bundles [Three.js](https://threejs.org) (MIT).
