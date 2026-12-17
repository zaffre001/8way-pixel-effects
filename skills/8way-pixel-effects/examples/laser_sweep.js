import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Laser sweep: a green beam swings across the front from right to left, scorching a glowing line into the ground that cools and breaks into chunks.
export const info = { title: 'Laser sweep', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.0, .3, 0], time: i => .02 + i * .046 };
const SWEEP = .42, A0 = 56, A1 = -56, RG = 1.8, rad = Math.PI / 180;
const VS = `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.25 + .85 * pow(e, .6)), 0., 1.)), 1.); }`;
const glow = (parent, geo, U, n) => { const heat = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('iHeat', heat);
  const m = new THREE.InstancedMesh(geo, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false }), n); m.frustumCulled = false; m.renderOrder = 5; parent.add(m); const M = new THREE.Matrix4();
  return { set(i, p, q, s, h) { M.compose(p, q, s); m.setMatrixAt(i, M); heat.setX(i, h); }, done() { m.instanceMatrix.needsUpdate = heat.needsUpdate = true; } }; };
export function create(root) {
  const G = { A: rgb(.03, .20, .12), B: rgb(.12, .72, .40), C: rgb(.58, 1., .55), D: rgb(.95, 1., .88) };
  const H = { T: { value: 0 }, head: { value: 0 }, A: rgb(.24, .05, .03), B: rgb(.82, .28, .06), C: rgb(1., .68, .20), D: rgb(1., .98, .78) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(3);
  // The burned line: an arc ribbon on the ground, revealed behind the beam
  const NU = 90, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= 2; j++) { const f = i / NU, a = lerp(A0, A1, f) * rad, r = RG + (j - 1) * .3; p.push(Math.cos(a) * r, .02, Math.sin(a) * r); uv.push(f, j - 1);
    if (i < NU && j < 2) { const q = i * 3 + j, b = q + 3; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const line = new THREE.Mesh(g, layer(H, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T, head; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float back = head - q.x; if (back < 0.) discard;
      float n = fbm(vec2(q.x * 16., q.y * 1.5 + 3.)), fade = clamp((T - .46 - q.x * .1) / .34, 0., 1.);
      float sx = abs(fract(q.x * 6.) - .5) * 2.;
      if (fade > 0. && sx > 1. - fade * .7) discard;
      float body = 1. - abs(q.y) * (1. + fade * .8) + (n - .5) * .3;
      if (body < .12) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.3 + .7 * exp(-back * 3.) + (n - .5) * .35 - fade * .25 + (1. - abs(q.y)) * .15, 0., 1.)), 1.); }`));
  line.renderOrder = 1; root.add(line);
  const P0 = V(.3, 1.1, 0), beam = glow(root, new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).rotateZ(-Math.PI / 2), G, 2), ball = glow(root, new THREE.IcosahedronGeometry(1, 2), G, 6);
  const puffs = Array.from({ length: 4 }, () => ({ x: (R() - .5) * .3, z: (R() - .5) * .3, s: .14 + .1 * R(), k: R() * 6 }));
  const sp = Array.from({ length: 14 }, (_, i) => { const f = (i + R() * .6) / 14, born = f * SWEEP, a = lerp(A0, A1, f) * rad, o = V(Math.cos(a) * RG, .05, Math.sin(a) * RG), v = V(Math.cos(a) * .8 + Math.sin(a) * .9, 2. + 1.5 * R(), Math.sin(a) * .5 - Math.cos(a) * .9), life = .2 + .12 * R();
    return t => { const q = t - born, n = q / life; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y -= 6 * q * q; return { p, v: V(v.x, v.y - 12 * q, v.z), s: .045, len: .14 * (1 - n * .5), heat: 1 - n * .6 }; }; });
  const B = new Bits(root, sp, H), Q0 = new THREE.Quaternion(), Q = new THREE.Quaternion();
  return t => {
    const k = easeOut(t / SWEEP, 1.6), a = lerp(A0, A1, k) * rad, hit = V(Math.cos(a) * RG, .03, Math.sin(a) * RG), on = 1 - clamp((t - SWEEP - .03) / .08);
    H.T.value = t; H.head.value = k;
    const d = hit.clone().sub(P0), L = d.length(); d.normalize(); Q.setFromUnitVectors(V(1, 0, 0), d); const mid = P0.clone().addScaledVector(d, L / 2);
    beam.set(0, mid, Q, V(L, .13 * on, .13 * on), .55); beam.set(1, mid, Q, V(L, .06 * on, .06 * on), 1.05); beam.done();
    ball.set(0, P0, Q0, V(.17 * on, .17 * on, .17 * on), 1.);
    puffs.forEach((u, i) => { const s = u.s * on * (1 + .25 * Math.sin(t * 50 + u.k)); ball.set(i + 1, V(hit.x + u.x, .08 + s * .5, hit.z + u.z), Q0, V(s, s, s), .9); });
    ball.set(5, V(hit.x, .02, hit.z), Q0, V(.35 * on, .02, .35 * on), .6); ball.done(); B.update(t);
  };
}
