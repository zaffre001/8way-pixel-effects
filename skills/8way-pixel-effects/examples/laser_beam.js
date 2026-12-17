import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Laser beam: a thin hot beam slants from the hand down to the ground, where a burn point boils and spits sparks. Loops.
export const info = { title: 'Laser beam', place: 'caster', cell: 128, frames: 8, fps: 16, loop: true, center: [1.85, .55, 0], time: i => i / 8 };
const VS = `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.25 + .85 * pow(e, .6)), 0., 1.)), 1.); }`;
const glow = (parent, geo, U, n) => { const heat = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('iHeat', heat);
  const m = new THREE.InstancedMesh(geo, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false }), n); m.frustumCulled = false; parent.add(m); const M = new THREE.Matrix4();
  return { set(i, p, q, s, h) { M.compose(p, q, s); m.setMatrixAt(i, M); heat.setX(i, h); }, done() { m.instanceMatrix.needsUpdate = heat.needsUpdate = true; } }; };
export function create(root) {
  const U = { A: rgb(.36, .02, .10), B: rgb(.93, .10, .20), C: rgb(1., .56, .44), D: rgb(1., .97, .90) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(7), TAU = Math.PI * 2;
  const P0 = V(.35, 1.05, 0), P1 = V(3.3, .06, 0), dir = P1.clone().sub(P0), L = dir.length(); dir.normalize();
  const Qb = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir), Q0 = new THREE.Quaternion();
  const NS = 12, cyl = glow(root, new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateZ(-Math.PI / 2), U, NS + 1);
  const NB = 9, ball = glow(root, new THREE.IcosahedronGeometry(1, 2), U, NB + 2);
  const boil = Array.from({ length: NB }, (_, i) => ({ ph: i / NB, a: R() * TAU, d: .12 + .22 * R(), s: .8 + .4 * R() }));
  const sp = Array.from({ length: 10 }, (_, i) => { const ph = i / 10, a = R() * TAU, v = V(Math.cos(a) * 1.6 - .6, 2.2 + R() * 1.4, Math.sin(a) * 1.6);
    return t => { const n = (ph + t * 2) % 1; if (n > .8) return null; const q = n * .4, p = P1.clone().addScaledVector(v, q); p.y -= 6 * q * q; return { p, v: V(v.x, v.y - 12 * q, v.z), s: .045, len: .13, heat: .95 - n * .6 }; }; });
  const B = new Bits(root, sp, U);
  return t => {
    for (let j = 0; j < NS; j++) { const f = (j + .5) / NS, r = .115 + .035 * Math.sin(TAU * (2 * t - f * 3));
      cyl.set(j, P0.clone().addScaledVector(dir, f * L), Qb, V(L / NS * 1.06, r, r), .55); }
    cyl.set(NS, P0.clone().addScaledVector(dir, L / 2), Qb, V(L, .05, .05), 1.05); cyl.done();
    const mz = .2 * (1 + .12 * Math.sin(TAU * 2 * t)); ball.set(0, P0, Q0, V(mz, mz, mz), 1.05);
    boil.forEach((b, i) => { const n = (b.ph + t) % 1, r = (.30 * (1 - n) + .05) * b.s;
      ball.set(i + 1, V(P1.x + Math.cos(b.a) * b.d * (1 + n), P1.y + n * .55, Math.sin(b.a) * b.d * (1 + n)), Q0, V(r, r, r), .86 - n * .5); });
    ball.set(NB + 1, V(P1.x, .02, 0), Q0, V(.6, .02, .6), .45); ball.done(); B.update(t);
  };
}
