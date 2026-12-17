import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Void rift: a tall jagged tear rips open across the caster's facing, shows a dark void with a few big stars, then snaps shut and spits out chunky shards.
export const info = { title: 'Void rift', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.2, 0], time: i => .02 + i * .045 };
const OPEN = .18, SNAP = .5;
export function create(root) {
  const U = { W: { value: 0 }, T: { value: 0 }, A: rgb(.06, .03, .20), B: rgb(.16, .22, .58), C: rgb(.36, .78, .96), D: rgb(.92, 1, 1) };
  // The tear stands in a plane across the facing, turned 40 degrees so it keeps its width in side views; a dark copy behind gives it thickness.
  const mat = K => layer({ ...U, K: { value: K } }, `varying vec2 q; void main(){ q = position.xy - vec2(0., 1.2); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float W, T, K; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ if (W < .01) discard;
      float y = q.y / 1.35, side = sign(q.x), prof = W * pow(max(1. - y * y, 0.), .7);
      float jag = (vn(vec2(q.y * 4., side * 5. + 3.), vec2(512.)) - .5) * .45 * W + (h21(vec2(floor(q.y * 5.), side)) - .5) * .2 * W;
      float d = abs(q.x) - prof - jag, lip = (.16 + .14 * W) * pow(max(1. - y * y, 0.), .4);
      if (abs(y) > 1. || d > lip) discard;
      float h;
      if (K > .5) h = 0.;
      else if (d < 0.) { vec2 g = floor(q * 4. + vec2(0., T * 2.)); h = h21(g) > .9 && fract(q.x * 4.) > .3 && fract(q.y * 4. + T * 2.) > .3 ? .85 : .06 + .12 * step(.5, vn(q * 1.5 + T, vec2(512.))); }
      else h = d < lip * .5 ? 1. : .62;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { side: THREE.DoubleSide });
  const g = new THREE.Group(); g.rotation.y = Math.PI / 2 + .7; root.add(g);
  const geo = new THREE.PlaneGeometry(2.4, 3.0, 1, 1).translate(0, 1.2, 0);
  const front = new THREE.Mesh(geo, mat(0)), back = new THREE.Mesh(geo, mat(1)); back.position.z = -.09; back.scale.set(1.06, 1.03, 1);
  front.renderOrder = 3; back.renderOrder = 2; front.frustumCulled = back.frustumCulled = false; g.add(back, front);
  const R = rng(17), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 6 }, (_, i) => { const y = 1.2 + (i / 5 - .5) * 2.0, a = R() * 6.28, sp = 2.6 + 1.2 * R(), v = V(Math.cos(a) * sp, (R() - .3) * 1.2, Math.sin(a) * sp), s = .13 + .04 * R();
    return t => { const q = t - SNAP - .02, n = q / .2; if (q < 0 || n > 1) return null; const p = V(0, y, 0).addScaledVector(v, q * (1 - n * .4)); return { p, v, s: s * (1 - n * .55), len: s * 2.2, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, U);
  return t => { U.T.value = t;
    U.W.value = t < SNAP ? .6 * easeOut(t / OPEN, 3) * (1 + .05 * Math.sin(t * 30)) : .6 * (1 - clamp((t - SNAP) / .04)); B.update(t); };
}
