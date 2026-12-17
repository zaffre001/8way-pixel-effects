# Writing effects/name.js

```js
import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
export const info = {
  title: 'Earth slam',     // name shown in the preview; use the user's language
  place: 'caster',         // what the origin sits on: caster = the character's feet (also for effects that reach forward), target = the feet of whoever is hit, projectile = the flying shot
  cell: 128, frames: 8, fps: 20, loop: false,   // cell and frames must be powers of two
  center: [.4, .5, 0],     // the local point at the middle of the cell. Move it forward for effects that reach forward, to use the whole cell
  time: i => .02 + i / 20, // time of frame i. For a loop, i / frame count, so 0 to 1
  // split: .9,            // only for effects that wrap around the character: saves separate front and back sheets, divided at an axis of this height
};
export function create(root, forward) {   // called once per direction
  /* add meshes to root */
  return t => { /* set everything to how it looks at time t */ };
}
```

**Coordinates:** local +X forward, +Y up, +Z right. The origin is at the character's feet. `root` is already rotated, so do not work out the direction yourself.
**Camera:** orthographic, looking down 40 degrees. 1 unit = 30 dots. A 128 cell is about 4.2 units, a 64 cell 2.1 units. Height appears at 0.77×, distance into the screen at 0.64×.
**Time:** the look must depend on `t` alone. Make random numbers with `rng(seed)` inside `create`, and never draw new ones per frame.

## Tools
- `rgb(r, g, b)`: a color uniform. 0 to 1, the exact sRGB value seen on screen (no tone mapping, no bloom).
- `layer(uniforms, vertexShader, fragmentShader, options)`: a material. Output `vec4(color * a, a)`. The fragment shader can use `ramp(A, B, C, D, h)` (dark to core, h 0 to 1), `fbm(vec2)`, `vn(vec2, period)` and `h21(vec2)`.
- `new Bits(parent, list, {A, B, C, D})`: sparks and debris. Each item in the list is `t => null or { p, v, s, len, heat }` (position, velocity, thickness, length, heat). Call its `update(t)`.

## Making it read as pixel art
- **One dot is 0.033 units.** Keep bit thickness `s` at 0.04 or more; anything smaller is cleaned away. That is the minimum for flying bits. **Main shapes and branches need 3 dots (0.1 units) or more.** Lines of 1 or 2 dots get lost at actual size. Ten thick bits beat thirty tiny ones.
- **Work in masses.** Translucent overlaps, faint halos and soft smoke turn into smudges. Cut with `discard` and paint the inside opaque. Only dots covered by half or more are drawn.
- **Four clear color steps.** A is dark and rich (it becomes the outline on light backgrounds), B is the main color and covers the most area, D, the core, is narrow. Shift the hue a little from A to D as well.
- **Large noise only.** One feature must be bigger than 4 dots (0.13 units).
- **Things that clump, like flame, magic or poison:** overlap several balls with `{ blendEquation: THREE.MaxEquation, depthTest: false }`. The hotter one wins and they become one mass.
- **Solid things, like rock or ice:** paint one tone per face, and put a dark back face (`THREE.BackSide`) one dot thicker behind each, so overlapping pieces stay apart (`ice.js`). Fix the light at the top left in view space, `(-.55, .62, .50)`. It must not turn with the direction.
- **Flat sheets** become a line from some directions. Lay them on the ground, give them thickness, or cross several of them. Camera-facing quads do not show direction, so do not use them for the main shape.
- **Things lined up front to back are squashed to 0.64× in S and N.** Vary their height as they go forward, and set the big ones off the centre line so the path in the middle stays visible. For zigzags, use fewer bends and longer segments.
- **Disappearing:** do not lower opacity. Open holes with a noise threshold, thin it out, or scatter it into pieces. Once something is thinner than a dot, stop drawing it (it turns into a dotted line).
- **Loops:** build the phase as `(i / N + t) % 1` and multiply `t` only by whole numbers.

## Common problems
- Touching the cell edge: move `center` forward, slow things down, or use a bigger cell.
- Empty cells: shorten the step in `time` so something remains through the last frame.
- A layer is missing: check `frustumCulled = false` and `renderOrder`.
