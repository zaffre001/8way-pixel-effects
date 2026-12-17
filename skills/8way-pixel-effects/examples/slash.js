import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Greatsword slash: sweeps from back right, across the front, to the left. The leading end is hottest and widest; the trail cools and thins.
export const info = { title: 'Greatsword slash', place: 'caster', split: .95, cell: 128, frames: 8, fps: 20, loop: false, center: [0, .85, 0], time: i => .03 + i * .049 };
const SWING = .14, LIFE = .46, A0 = 118, A1 = -112, R = 1.80, rad = Math.PI / 180;

export function create(root) {
  const U = { T: { value: 0 }, head: { value: 0 }, fade: { value: 0 }, A: rgb(.27, .03, .10), B: rgb(.80, .08, .13), C: rgb(1., .42, .20), D: rgb(1., .95, .76) };
  const blade = new THREE.Group(); blade.position.y = .95; blade.rotation.x = -.10; root.add(blade);
  const NU = 120, NV = 10, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const f = i / NU, a = lerp(A0, A1, f) * rad, r = lerp(.55, R + .04, j / NV); p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(f, r);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  blade.add(new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T, head, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){
      float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), d = ${R.toFixed(2)} - q.y; if (d < 0.) discard;
      float w = mix(.05, 1.02, pow(k, 1.15)) * mix(1., .42, fade) * sqrt(clamp(back / .05 + .12, 0., 1.));
      float flow = fbm(vec2(f * 5. - T * 7., q.y * 5.5)), x = d / max(w, .001);
      float body = 1. - x + (flow - .5) * 1.25 * smoothstep(.12, .75, x);       // the inner side splits along the grain
      body -= smoothstep(0., .75, fade * 1.5 - f * .75) * 1.15 + fade * (1. - flow) * .9;   // breaks up along the grain, tail first
      if (body < 0. || w < .05) discard;                                         // a tail thinner than one dot would turn into a dotted line, so skip it
      float hot = exp(-back * 3.2) * (1. - fade);
      float edge = smoothstep(.17, .03, d) * smoothstep(.12, .55, k) * (1. - fade * .8);
      float h = clamp(body * .52 + (flow - .45) * .5 + hot * .34 + edge * .62 - fade * .18, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`)));
  // Sparks thrown off along the tangent
  const R_ = rng(11), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bits = Array.from({ length: 13 }, (_, i) => { const f = .3 + .7 * (i + R_() * .7) / 13, born = SWING * (1 - Math.sqrt(1 - f)) , a = lerp(A0, A1, f) * rad, life = .14 + .20 * R_(), sp = 2.2 + 2.6 * R_(), out = .25 + .5 * R_(), s = .040 + .022 * R_();
    const o = V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(R), v = V(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(sp).addScaledVector(V(Math.cos(a), .35, Math.sin(a)), out * 2.4);
    return t => { const q = t - born, n = q / life; if (q < 0 || n > 1) return null; const e = (1 - Math.exp(-5 * q)) / 5; return { p: V(0, 0, 0).copy(o).addScaledVector(v, e), v, s: s * (1 - n * .5), len: .17 * (1 - n * .7) + .04, heat: 1 - n * .75 }; }; });
  const B = new Bits(blade, bits, { A: U.A, B: U.B, C: U.C, D: U.D });
  return t => { U.T.value = t; U.head.value = easeOut(t / SWING, 2); U.fade.value = clamp((t - SWING) / (LIFE - SWING)); B.update(t); };
}
