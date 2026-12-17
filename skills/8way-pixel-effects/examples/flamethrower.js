import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Flamethrower: a narrow jet of fire roars forward from the hand and rolls up into billowing curls at its far end. Loops.
export const info = { title: 'Flamethrower', place: 'caster', cell: 128, frames: 8, fps: 16, loop: true, center: [1.85, .8, 0], time: i => i / 8 };
export function create(root) {
  const U = { A: rgb(.36, .06, .02), B: rgb(.90, .30, .04), C: rgb(1., .70, .16), D: rgb(1., .98, .74) };
  const R = rng(23), V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2, N = 64;
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.1 + .95 * pow(e, .8)), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  const balls = Array.from({ length: N }, (_, i) => ({ ph: i / N, a: R() * TAU, side: R() < .5 ? -1 : 1, s: .8 + .4 * R(), roll: .6 + .5 * R() }));
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const sp = Array.from({ length: 8 }, (_, i) => { const ph = i / 8, a = R() * TAU;
    return t => { const n = (ph + t * 2) % 1; if (n < .3) return null; return { p: V(.5 + n * 3., 1. + n * .9, Math.sin(a) * .5 * n), v: V(1, .4, 0), s: .045, len: .12, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, sp, U), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    balls.forEach((b, i) => { const n = (b.ph + t * 2) % 1, end = sm(.55, 1, n), ang = b.a + n * 14;
      const x = .45 + n * 2.9 - end * .3, y = 1.0 - n * .25 + end * .65 * b.roll + Math.sin(ang) * end * .28, z = b.side * end * .45 * b.roll + Math.cos(ang) * (.04 + end * .25);
      const r = (.07 + .12 * n + .26 * end) * b.s * (n > .9 ? 1 - (n - .9) / .1 * .7 : 1);
      M.compose(V(x, y, z), Q, V(r * (1.4 - end * .4), r, r)); mesh.setMatrixAt(i, M); heat.setX(i, 1.05 - n * .5 - end * .25); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
