import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Wind slash: two pale crescents sweep around the caster in opposite directions on crossed tilts, then comb apart into streaks.
export const info = { title: 'Wind slash', place: 'caster', split: .95, cell: 128, frames: 8, fps: 20, loop: false, center: [0, .9, 0], time: i => .03 + i * .05 };
const rad = Math.PI / 180, SWING = .15, LIFE = .42;
const C = { A: rgb(.04, .24, .28), B: rgb(.22, .66, .60), C: rgb(.62, .94, .84), D: rgb(.96, 1., .95) };
function blade(root, a0, a1, R, y, tilt, delay) {
  const U = { ...C, T: { value: 0 }, head: { value: 0 }, fade: { value: 0 } };
  const g0 = new THREE.Group(); g0.position.y = y; g0.rotation.x = tilt; root.add(g0);
  const NU = 110, NV = 10, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const f = i / NU, a = lerp(a0, a1, f) * rad, r = lerp(.6, R, j / NV); p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(f, r);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T, head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){
      float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), d = ${R.toFixed(2)} - q.y;
      float w = mix(.08, .95, pow(k, 1.4)) * mix(1., .5, fade);
      float comb = vn(vec2(f * 3. - T * 5., q.y * 7.), vec2(512.)), x = d / max(w, .001);
      float body = 1. - x + (comb - .5) * 1.6 * smoothstep(.2, .8, x);
      body -= smoothstep(0., .7, fade * 1.6 - f * .7) * 1.2 + fade * (1. - comb) * 1.1;
      if (body < 0. || w < .1) discard;
      float hot = exp(-back * 3.) * (1. - fade), edge = smoothstep(.16, .03, d) * (1. - fade);
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(body * .45 + comb * .3 + hot * .3 + edge * .55 - fade * .2, 0., 1.)), 1.); }`));
  m.renderOrder = 2; m.frustumCulled = false; g0.add(m);
  const Rn = rng(Math.round(R * 100 + a0)), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bits = Array.from({ length: 6 }, (_, i) => { const f = .35 + .6 * i / 6, a = lerp(a0, a1, f) * rad, born = delay + SWING * f, life = .14 + .1 * Rn(), dir = Math.sign(a1 - a0);
    const o = V(Math.cos(a) * R, 0, Math.sin(a) * R), v = V(-Math.sin(a) * dir, 0, Math.cos(a) * dir).multiplyScalar(3.2).addScaledVector(V(Math.cos(a), 0, Math.sin(a)), 1.4);
    return t => { const q = t - born, n = q / life; if (q < 0 || n > 1) return null; return { p: o.clone().addScaledVector(v, q), v, s: .05, len: .22 * (1 - n * .6), heat: .9 - n * .5 }; }; });
  const B = new Bits(g0, bits, C);
  return t => { const q = t - delay; U.T.value = t; U.head.value = easeOut(q / SWING, 2); U.fade.value = clamp((q - SWING) / (LIFE - SWING)); m.visible = q > 0; B.update(t); };
}
export function create(root) {
  const a = blade(root, 135, -120, 1.7, .7, .32, 0), b = blade(root, -140, 115, 1.5, 1.15, -.34, .06);
  return t => { a(t); b(t); };
}
