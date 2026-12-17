---
name: 8way-pixel-effects
description: Makes pixel-art effects (VFX) for top-down, 3/4-view and other 2D games. Builds a directional 3D particle effect in Three.js, then bakes it into an 8-direction pixel-art sprite sheet (both sides a power of two) with JSON and an animated preview. Use it whenever someone asks for a pixel effect, pixel-art VFX, an effect sprite sheet, an 8-direction effect, or a slash, hit, projectile, explosion or spell effect for a 2D game, even if they do not name the skill. Also for Korean requests such as "도트 이펙트", "픽셀 이펙트", "도트 파티클", "이펙트 스프라이트 시트", "8방향 이펙트", "2D 게임 슬래시/타격/투사체/폭발/마법 이펙트". Not for still pixel art such as characters or icons, nor when a real-time 3D effect itself is the deliverable.
---

# Pixel-art effects

Do not place pixels by hand. **Build a 3D effect, and the baker turns it into an 8-direction pixel-art sheet.** Perspective and motion then agree across all eight directions on their own. The baker handles the grid, cleanup and sheet size, so spend your effort on shape and timing.

Needs Node 22+ and Chrome (or Edge). Nothing to install. Reply to the user in their own language.

## 1. Decide

Decide in your head, not in a file. Choose whatever the user left open yourself, and say so in your report.

- What bursts, in which direction, and why. One main shape, one or two supporting ones.
- Cell: 64 for small shots and hits, 128 for something character-sized, 256 for an ultimate. Dot size must be the same for every effect, so never change it per effect. Assume a character about 57 dots tall (1.9 units). If the game's characters are about half that, bake every effect with `--detail 0.5`.
- Frames: 8 for a short hit, 16 when there are several stages. 14 to 24 per second.

| Kind | Timing (seconds) |
|---|---|
| Slash | sweep .14, fade .3 |
| Hit | nearly full size on the first frame, .3 to .6 in all |
| Projectile | seamless loop of .5 to .8. The game moves it; the impact is a separate effect |
| Explosion, ground slam | flash 1 to 2 frames, expand .2, debris .4 |
| Things that rise | rise in sequence .2, hold .3, break .3 |

## 2. Write the 3D effect

Write it in `effects/name.js` in the work folder. **Read `references/authoring.md` first**, then search `examples/INDEX.md` (256 effects, one line each) for the shape or motion you need and read the one or two closest `.js` files, not the whole folder. If nothing is close, start from `slash.js` (sweeping surfaces), `orb.js` (blobs and tails) or `ice.js` (solid lit objects).

- If an example already is what was asked for, copy it and change only what the request names (color, size, timing).
- Otherwise take only the structure, and make shape, color and timing fresh for the request. A recolored example is not a new effect.

The examples are CC0 (`examples/LICENSE`), so anything based on them can be used without credit.

## 3. Bake

```bash
node <skill folder>/scripts/bake.mjs --dir <work folder> name
```
It checks size, stray dots, crumbs, clipping and empty cells, and exits with code 1 and a reason if anything is wrong. See `--help` for other options.

## 4. Look at it

Passing the check means it is clean, not that it looks good. **Open `review/name.png` yourself** (four directions, on dark and light backgrounds, with the 3D original at the bottom).

1. Can you tell what it is from a single cell? Does it split into three or four masses? Does the main shape stay bold at actual size, not enlarged?
2. Do all four directions read? Does any direction collapse into a line or a circle? **Look at the S row on its own.** Things lined up front to back are squashed and overlap there, so it is the weakest direction.
3. Is the biggest moment in the early frames? The dot counts the baker prints should rise fast and fall slowly (stay even for a loop).
4. Is the outline still visible on the light background?
5. Does it break up or thin out as it disappears?
6. Is the same shape repeated, or is it messy with tiny bits?

Fix the worst problem first and bake again. Two to four rounds is usually enough. If a change makes it worse, undo it.

## 5. Report

- Sheet path and size, cell, frame count, frames per second. Show the review image or `preview.html`.
- Rows from the top: S, SE, E, NE, N, NW, W, SW (S is toward the bottom of the screen). Place the JSON `pivot` (it differs per direction) at the character's feet. For an effect attached to a target, use the target's feet; for a projectile, the shot's position.
- In the engine: Point (Nearest) filter, no compression.
- Draw effects that reach forward behind the character for N, NE and NW, and in front otherwise. For effects split in two, draw `_back` behind the character and `_front` in front.
- What you chose yourself, and any remaining weakness.

There is no fixed palette. Colors come straight from the 3D effect. If the user gives a palette, use those colors in the effect.
