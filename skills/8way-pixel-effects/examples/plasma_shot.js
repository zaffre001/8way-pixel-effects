import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Plasma shot: a capsule-shaped bolt squeezed by bright rings that slide back along it and shrink off the tail. Loops; the game moves it.
export const info = { title: 'Plasma shot', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.22, 0, 0], time: i => i / 8 };
const VS = `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1.0 * pow(e, 1.3)), 0., 1.)), 1.); }`;
const glow = (parent, geo, U, n) => { const heat = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('iHeat', heat);
  const m = new THREE.InstancedMesh(geo, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false }), n); m.frustumCulled = false; parent.add(m); const M = new THREE.Matrix4();
  return { set(i, p, q, s, h) { M.compose(p, q, s); m.setMatrixAt(i, M); heat.setX(i, h); }, done() { m.instanceMatrix.needsUpdate = heat.needsUpdate = true; } }; };
export function create(root) {
  const U = { A: rgb(.16, .02, .30), B: rgb(.55, .10, .78), C: rgb(.92, .45, 1.), D: rgb(1., 1., 1.) };
  const V = (...a) => new THREE.Vector3(...a), Q0 = new THREE.Quaternion(), TAU = Math.PI * 2, R = rng(9);
  const body = glow(root, new THREE.CapsuleGeometry(1, 1.4, 6, 16).rotateZ(-Math.PI / 2), U, 4);
  const NR = 4, ring = glow(root, new THREE.TorusGeometry(1, .34, 8, 24).rotateY(Math.PI / 2), U, NR);
  const tail = Array.from({ length: 3 }, (_, i) => ({ ph: i / 3, a: R() * TAU }));
  return t => {
    const beat = 1 + .07 * Math.sin(TAU * 2 * t);
    body.set(0, V(.0, 0, 0), Q0, V(.3 * beat, .26 / beat, .26 / beat), .5);
    tail.forEach((b, i) => { const n = (b.ph + t) % 1, s = .2 * (1 - n) + .03; body.set(i + 1, V(-.55 - n * .55, Math.sin(b.a + n * 6) * .06, Math.cos(b.a + n * 6) * .06), Q0, V(s, s, s), .62 - n * .3); });
    for (let i = 0; i < NR; i++) { const n = (i / NR + t) % 1, x = .5 - n * 1.3, r = (.3 - n * .14) * (n < .1 ? n / .1 * .3 + .7 : 1);
      ring.set(i, V(x, 0, 0), Q0, V(r * 1.4, r, r), 1.1 - n * .25); }
    body.done(); ring.done();
  };
}
