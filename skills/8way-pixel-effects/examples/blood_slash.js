import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Blood slash: a jagged, saw-toothed arc tears diagonally across the front, then bursts into a spray of heavy red drops that fall away.
export const info = { title: 'Blood slash', place: 'caster', split: .95, cell: 128, frames: 16, fps: 22, loop: false, center: [.15, .85, 0], time: i => .02 + i * .036 };
const SWING = .12, LIFE = .44, A0 = 105, A1 = -105, R = 1.75, rad = Math.PI / 180;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.24, .02, .06), B: rgb(.62, .04, .09), C: rgb(.90, .17, .16), D: rgb(1., .62, .52) };
  const arc = new THREE.Group(); arc.position.y = 1.0; arc.rotation.set(0, 0, .22); root.add(arc);
  const NU = 140, NV = 8, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const f = i / NU, a = lerp(A0, A1, f) * rad, r = lerp(.6, R, j / NV); p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(f, r);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  arc.add(new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), tooth = fract(f * 9.), saw = .26 * tooth * smoothstep(.05, .3, k);
      float outer = ${R.toFixed(2)} - saw, d = outer - q.y; if (d < 0.) discard;           // saw-toothed outer edge
      float w = mix(.2, 1.0, k) * (1. - fade * .5), x = d / w, n = fbm(vec2(f * 8., q.y * 4.));
      float body = 1. - x + (n - .5) * .5 - smoothstep(0., .6, fade * 1.6 - f * .6) * 1.2 - fade * (1. - n) * 1.1;
      if (body < 0.) discard;
      float h = d < .1 ? .95 : x < .45 ? .66 : x < .8 ? .40 : .14;
      gl_FragColor = vec4(ramp(A, B, C, D, h - fade * .1), 1.); }`)));
  // The arc breaks into a spray: drops leave along the blade as it fades, tail first
  const Rn = rng(4), V = (x, y, z) => new THREE.Vector3(x, y, z), drops = [];
  for (let i = 0; i < 12; i++) { const f = (i + Rn()) / 12, a = lerp(A0, A1, f) * rad, r = R - .2 - .4 * Rn(), born = SWING + .06 + (1 - f) * .12 + Rn() * .03;
    const o = V(Math.cos(a) * r, 0, Math.sin(a) * r), v = V(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(1.2 + Rn()).addScaledVector(V(Math.cos(a), 0, Math.sin(a)), .9 + Rn()), s = .09 + .05 * Rn(), life = .2 + .1 * Rn();
    drops.push(t => { const q = t - born, n = q / life; if (q < 0 || n > 1) return null; const pp = V(0, 0, 0).copy(o).addScaledVector(v, q); pp.y -= 4.5 * q * q;
      return { p: pp, v: V(v.x, v.y - 9 * q, v.z), s: s * (1 - n * .5), len: s * (1.6 - n * .6), heat: .75 - n * .4 }; }); }
  const B = new Bits(arc, drops, { A: U.A, B: U.B, C: U.C, D: U.D });
  return t => { U.head.value = easeOut(t / SWING, 2); U.fade.value = clamp((t - SWING) / (LIFE - SWING)); B.update(t); };
}
