import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Magic orb: a body flying forward and a tail breaking up behind it. Loops seamlessly. The game moves it.
export const info = { title: 'Magic orb', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.36, .0, 0], time: i => i / 8 };
export function create(root) {
  const U = { A: rgb(.13, .09, .36), B: rgb(.22, .30, .86), C: rgb(.36, .80, .98), D: rgb(.95, 1., .98) };
  const R = rng(5), N = 46, V = (...a) => new THREE.Vector3(...a);
  // Overlap several balls with 'the hotter one wins' (MAX) so they read as one flame.
  const geo = new THREE.IcosahedronGeometry(1, 3), heat = new THREE.InstancedBufferAttribute(new Float32Array(N + 1), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.02 + 1.02 * pow(e, .8)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N + 1);
  mesh.frustumCulled = false; root.add(mesh);
  const tail = Array.from({ length: N }, (_, i) => ({ ph: i / N, a: R() * 6.28, w: .06 + .17 * R(), s: .75 + .5 * R(), spin: 1 + Math.floor(R() * 2) }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const sp = Array.from({ length: 7 }, (_, i) => { const ph = i / 7, a = i * 2.4, w = .32 + .10 * R();
    return t => { const n = (ph + t) % 1; if (n < .26 || n > .88) return null; return { p: V(.1 - n * 1.15, Math.sin(a) * w * (1 - n * .3), Math.cos(a) * w * (1 - n * .3)), v: V(-1, 0, 0), s: .052, len: .10 * (1 - n) + .06, heat: .8 - n * .55 }; }; });
  const B = new Bits(root, sp, U, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => {
    tail.forEach((b, i) => { const n = (b.ph + t) % 1, sw = Math.sin(n * 7 + b.a) * b.w * Math.sqrt(n) * 1.5, up = Math.cos(n * 6 + b.a * 1.7) * b.w * Math.sqrt(n) * 1.5, s = .25 * b.s * (1 - n) ** .9 + .016;
      M.compose(V(.02 - n * 1.28, up, sw), Q, V(s * (1.2 + n * 1.6), s, s)); mesh.setMatrixAt(i, M); heat.setX(i, .74 - n * .40); });
    const beat = 1 + .06 * Math.sin(t * Math.PI * 2); M.compose(V(.06, 0, 0), Q, V(.31 * beat, .29 / beat, .29 / beat)); mesh.setMatrixAt(N, M); heat.setX(N, 1.0);
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
