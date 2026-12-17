import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Sand burst: a curved fan of sand is flung up and forward with a hard bright leading edge, then sifts apart into clumps and grains.
export const info = { title: 'Sand burst', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.0, .6, 0], time: i => .05 + i * .036 };
export function create(root) {
  const U = { A: rgb(.38, .20, .08), B: rgb(.78, .56, .26), C: rgb(.93, .78, .44), D: rgb(1., .96, .78), head: { value: 0 }, fade: { value: 0 } };
  // A wedge of a cone opening forward and up: u runs across the fan, v outward
  const NU = 40, NV = 24, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU, v = j / NV, a = lerp(-.9, .9, u), r = lerp(.25, 2.1, v), e = lerp(.35, 1.05, Math.cos((u - .5) * Math.PI) ** 2) * (.8 + .3 * v);
    p.push(Math.cos(a) * Math.cos(e) * r + .2, Math.sin(e) * r * .9, Math.sin(a) * Math.cos(e) * r); uv.push(u, v);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const fan = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float head, fade; varying vec2 q;
    void main(){ float n = fbm(vec2(q.x * 4., q.y * 2.5 - head * 2.)), side = 1. - abs(q.x - .5) * 2.;
      float lead = head - q.y + (n - .5) * .12 * (1. - side), tail = q.y - head * .2 + fade * .6;
      float body = min(min(lead * 9., tail * 4.), 1.) + (n - .5) * 1.1 - fade * 1.5 * (1. - n * .4); body = min(body, side * 3. + (n - .5));
      if (body < .15 || lead < 0.) discard;
      float h = body < .4 ? .04 : lead < .06 ? .95 : lead < .14 ? .7 : .38 + (n - .5) * .45 + side * .1;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h - fade * .2, 0., 1.)), 1.); }`));
  fan.rotation.x = .65; fan.scale.setScalar(1.15); fan.frustumCulled = false; fan.renderOrder = 3; root.add(fan);
  // Clumps and grains flung past the edge
  const R = rng(19), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const bits = Array.from({ length: 6 }, (_, i) => { const a = RR(-.7, .7), sp = RR(2.4, 4.2), v = V(Math.cos(a) * sp, RR(1.2, 2.6), Math.sin(a) * sp), b = RR(.08, .2), s = RR(.15, .21), L = RR(.3, .45);
    return t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; const e = (1 - Math.exp(-3 * q)) / 3, P = V(.4, .4, 0).addScaledVector(v, e); P.y -= 3 * q * q; if (P.y < .03) return null;
      return { p: P, v: V(v.x, v.y - 6 * q, v.z), s: s * (1 - n * .5), len: s * 2.2, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, bits, U);
  return t => { U.head.value = easeOut(t / .22, 2) * 1.05; U.fade.value = clamp((t - .24) / .42); B.update(t); };
}
