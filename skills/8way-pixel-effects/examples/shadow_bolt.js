import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Shadow bolt: a bone-white skull with glowing sockets flies forward, dragging a ragged violet-black tail that tears into chunks. Loops.
export const info = { title: 'Shadow bolt', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.42, .02, 0], time: i => i / 8 };
const solid = U => layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
  `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
   float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
const line = A => layer({ A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .036; gl_Position = projectionMatrix * m; }`,
  `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
export function create(root) {
  const bone = { A: rgb(.24, .12, .34), B: rgb(.62, .54, .74), C: rgb(.86, .82, .93), D: rgb(1, 1, 1), k: { value: 0 } };
  const eye = { A: rgb(.1, .3, .1), B: rgb(.4, .95, .35), C: rgb(.75, 1, .55), D: rgb(1, 1, .9), k: { value: .5 } };
  const skull = new THREE.Group(); skull.position.set(.06, .04, 0); root.add(skull);
  const part = (geo, U, p, s, outline = true) => { const m = new THREE.Mesh(geo, solid(U)); m.position.set(...p); m.scale.set(...s); m.renderOrder = 6; skull.add(m);
    if (outline) { const o = new THREE.Mesh(geo, line(bone.A)); o.position.copy(m.position); o.scale.copy(m.scale); o.renderOrder = 5; skull.add(o); } };
  part(new THREE.IcosahedronGeometry(1, 1), bone, [0, .04, 0], [.27, .25, .24]);
  part(new THREE.BoxGeometry(1, 1, 1), bone, [.12, -.17, 0], [.2, .12, .26]);
  for (const z of [-.1, .1]) part(new THREE.IcosahedronGeometry(1, 0), eye, [.2, .06, z * 1.15], [.1, .09, .09], false);
  // Ragged tail: overlapping balls, the hotter one wins
  const U = { A: rgb(.07, .02, .12), B: rgb(.26, .08, .42), C: rgb(.56, .22, .82), D: rgb(.86, .62, 1) };
  const R = rng(9), N = 30, V = (...a) => new THREE.Vector3(...a);
  const geo = new THREE.IcosahedronGeometry(1, 1), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.2 + .8 * e), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 1; root.add(mesh);
  const tail = Array.from({ length: N }, (_, i) => ({ ph: i / N, a: R() * 6.28, w: .1 + .16 * R(), s: .7 + .6 * R() }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const sh = Array.from({ length: 5 }, (_, i) => { const ph = i / 5, a = i * 2.5;
    return t => { const n = (ph + t) % 1; if (n < .3 || n > .85) return null; return { p: V(-.2 - n * 1.1, Math.sin(a) * .34 * n, Math.cos(a) * .34 * n), v: V(-1, Math.sin(a) * .3, 0), s: .06, len: .14, heat: .55 - n * .3 }; }; });
  const B = new Bits(root, sh, U, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => {
    tail.forEach((b, i) => { const n = (b.ph + t) % 1, rag = Math.sin(n * 9 + b.a) * b.w * Math.sqrt(n) * 1.6, s = .26 * b.s * (1 - n) ** .8 + .02;
      M.compose(V(-.08 - n * 1.25, Math.cos(n * 7 + b.a) * b.w * n * 1.4, rag), Q, V(s * (1.3 + n * 1.5), s, s)); mesh.setMatrixAt(i, M); heat.setX(i, .62 - n * .4); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
    skull.rotation.x = Math.sin(t * Math.PI * 2) * .15; eye.k.value = .45 + .1 * Math.sin(t * Math.PI * 4); B.update(t);
  };
}
