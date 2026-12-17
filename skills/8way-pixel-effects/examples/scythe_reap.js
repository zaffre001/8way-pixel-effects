import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Scythe reap: a long hooked crescent sweeps open far ahead, drags inward toward the caster, then snaps into chunks.
export const info = { title: 'Scythe reap', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.5, .8, 0], time: i => .02 + i * .04 };
const DRAW = .13, PULL = .34, LIFE = .64, A0 = 118, A1 = -86, R = 1.55, rad = Math.PI / 180;
export function create(root) {
  const U = { T: { value: 0 }, head: { value: 0 }, fade: { value: 0 }, A: rgb(.10, .05, .20), B: rgb(.36, .22, .64), C: rgb(.52, .86, .70), D: rgb(.94, 1., .90) };
  const g0 = new THREE.Group(); g0.position.y = .95; root.add(g0);
  const blade = new THREE.Group(); blade.rotation.z = -.35; blade.rotation.x = -.1; g0.add(blade);
  const NU = 110, NV = 8, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const f = i / NU, a = lerp(A0, A1, f) * rad, hook = smooth(.68, 1, f) ** 2;          // the far tip curls in toward the caster
    const w = .55 * Math.sin(Math.PI * Math.min(1, f * 1.08)) ** .55 + .02, r = R - hook * .75 - (j / NV) * w;
    p.push(Math.cos(a) * r - .25 - hook * .2, 0, Math.sin(a) * r); uv.push(f, j / NV);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  blade.add(new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T, head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, v = q.y; if (f > head) discard;
      float n = fbm(vec2(f * 7., v * 2.3));
      float gap = abs(fract(f * 5. + (n - .5) * .5) - .5);                 // cracks that widen into separate chunks
      if (gap > .5 - fade * .22 || v > 1. - fade * .55 + (n - .5) * .3) discard;
      float hot = exp(-(head - f) * 6.) * (1. - fade);
      float h = clamp(.22 + (1. - v) * .45 + (n - .5) * .35 + hot * .4 + smoothstep(.25, 0., v) * .25 - fade * .25, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`)));
  const Rn = rng(7), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bits = Array.from({ length: 8 }, (_, i) => { const f = .15 + .8 * i / 8, born = DRAW * f, a = lerp(A0, A1, f) * rad, sp = 1.4 + Rn() * 1.4, s = .05 + .02 * Rn();
    const o = V(Math.cos(a) * R - .25, 0, Math.sin(a) * R), v = V(-Math.sin(a), .4, Math.cos(a)).multiplyScalar(-sp);
    return t => { const q = t - born, n = q / .26; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: s * (1 - n * .5), len: .16 * (1 - n * .6), heat: 1 - n * .7 }; }; });
  const Bt = new Bits(blade, bits, U);
  return t => { U.T.value = t; U.head.value = easeOut(t / DRAW, 2) * 1.001;
    const pull = easeOut((t - DRAW) / (PULL - DRAW), 2); g0.position.x = lerp(.55, -.15, pull); g0.scale.setScalar(lerp(1, .8, pull)); blade.rotation.y = pull * .35;
    U.fade.value = clamp((t - PULL) / (LIFE - PULL)); Bt.update(t); };
}
function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
