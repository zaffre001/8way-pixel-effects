import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Iaido: a still glint, then one long cut line appears in a single frame, opens into a bright lens, and shatters into shards.
export const info = { title: 'Iaido', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.0, .95, 0], time: i => .02 + i * .048 };
const CUT = .16, OPEN = .36, BREAK = .5, END = .82, NS = 6;
export function create(root) {
  const C = { A: rgb(.30, .03, .10), B: rgb(.84, .18, .24), C: rgb(1., .74, .68), D: rgb(1., 1., 1.) };
  const S = { reveal: { value: 0 }, open: { value: 0 }, thin: { value: .065 } };
  const R = rng(13), V = (x, y, z) => new THREE.Vector3(x, y, z), shards = [];
  for (let k = 0; k < NS; k++) {
    const g = new THREE.PlaneGeometry(1, 1, 24, 6).translate(.5, 0, 0), uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (k + pos.getX(i)) / NS, pos.getY(i) * 2);
    const U = { ...C, ...S, sh: { value: 1 }, off: { value: V(0, 0, 0) } };
    for (const tw of [.62, -.62]) {   // two crossed sheets, so the lens keeps its width from every side
    const m = new THREE.Mesh(g, layer({ ...U, tw: { value: tw } }, /* glsl */`uniform float open, thin, sh, tw; uniform vec3 off; varying vec2 q;
      void main(){ float u = uv.x, v = uv.y, b = max(0., 1. - pow(abs(2. * u - 1.), 2.)), w = thin * pow(b, .3) + open * pow(b, .8);
        float zc = (${((k + .5) / NS).toFixed(3)} - .5) * 3.2, z = (u - .5) * 3.2; z = zc + (z - zc) * sh;
        vec3 p = vec3(1.05, .95, z) + normalize(vec3(tw, .8, 0.)) * v * w * sh + off; q = vec2(u, v); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float reveal, open, sh; varying vec2 q;
      void main(){ if (1. - q.x > reveal) discard; float x = abs(q.y), n = fbm(q * vec2(14., 3.));
        if (sh < 1. && x > .55 + (n - .5) * .9 + sh * .6) discard;
        float h = clamp(.18 + (1. - x) * .62 + (n - .5) * .25 + (open > .3 ? .1 : .3) - (1. - sh) * .2, 0., 1.);
        gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
    m.frustumCulled = false; root.add(m); }
    const a = R() * 6.28; shards.push({ U, d: V(.3 + R() * .5, Math.sin(a) * .8 + .2, (k / (NS - 1) - .5) * 1.4 + Math.cos(a) * .3), delay: R() * .06 });
  }
  const glint = t => { if (t > CUT + .02) return null; const p = 1 + .3 * Math.sin(t * 60); return { p: V(.3, 1.0, .32), v: V(1, .2, 0), s: .06 * p, len: .14 * p, heat: .9 }; };
  const sparks = Array.from({ length: 6 }, (_, i) => { const z = (i % 2 ? 1 : -1) * (1.5 + R() * .2), v = V(R() * .8, .5 + R(), Math.sign(z) * (1.2 + R()));
    return t => { const q = t - CUT, n = q / .22; if (q < 0 || n > 1) return null; return { p: V(1.05, .95, z).addScaledVector(v, q), v, s: .05, len: .15 * (1 - n * .6), heat: 1 - n * .6 }; }; });
  const Bt = new Bits(root, [glint, ...sparks], C);
  return t => { S.reveal.value = clamp((t - CUT) / .03) * 1.001; S.open.value = .4 * easeOut((t - CUT - .06) / (OPEN - CUT - .06), 3);
    shards.forEach(s => { const q = clamp((t - BREAK - s.delay) / (END - BREAK)); s.U.sh.value = Math.max(.001, 1 - q * .85); s.U.off.value.copy(s.d).multiplyScalar(easeOut(q, 2) * .6); if (q >= 1) s.U.sh.value = 0; });
    Bt.update(t); };
}
