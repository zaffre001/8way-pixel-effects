import { THREE, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Six great swords plunge point-down in a ring around the target, flash white together, then shatter into shards.
export const info = { title: 'Judgement swords', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.4, 0], time: i => .02 + i * .05 };
const N = 6;
export function create(root) {
  const R = rng(31), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.12, .14, .32), B: rgb(.50, .58, .82), C: rgb(.84, .90, 1.), D: rgb(1., 1., 1.), k: { value: 0 } };
  // One sword: blade with a point, crossguard, grip and pommel, built pointing down
  const parts = [new THREE.BoxGeometry(.34, 1.1, .13).translate(0, .75, 0), new THREE.ConeGeometry(.24, .34, 4).rotateY(Math.PI / 4).scale(1, 1, .4).rotateX(Math.PI).translate(0, .05, 0),
    new THREE.BoxGeometry(.8, .16, .18).translate(0, 1.35, 0), new THREE.BoxGeometry(.14, .3, .14).translate(0, 1.55, 0), new THREE.OctahedronGeometry(.1).translate(0, 1.75, 0)].map(g => g.toNonIndexed());
  const pos = [], nor = []; parts.forEach(g => { g.computeVertexNormals(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const mesh = new THREE.InstancedMesh(geo, layer(C, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .1 ? .25 : l < .45 ? .45 : l < .8 ? .68 : .92) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .035; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .7, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; [mesh, line].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 3 - i; root.add(m); });
  const sw = Array.from({ length: N }, (_, i) => ({ a: i / N * 6.28 + .52, b: i * .035, lean: .18 }));
  // Hexagram-like ground ring joining the swords, lit at the flash
  const U = { ...C, on: { value: 0 }, fade: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.RingGeometry(.95, 1.17, 6, 1, .52).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float on, fade; varying vec2 q; void main(){ float n = fbm(q * 3.); if (on < .5 || n < fade) discard; gl_FragColor = vec4(ramp(A, B, C, D, .6 + (1. - fade) * .35), 1.); }`));
  ring.position.y = .01; ring.renderOrder = 1; root.add(ring);
  // Shards
  const SH = 6, sg = new THREE.TetrahedronGeometry(.34), shm = new THREE.InstancedMesh(sg, mesh.material, SH); shm.frustumCulled = false; shm.renderOrder = 4; root.add(shm);
  const sh = Array.from({ length: SH }, (_, i) => ({ sw: i % N, y: R() * 1.6, v: V(R() - .5, R() * 1.5 + .5, R() - .5), s: .7 + R() * .7 }));
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0), BRK = .6;
  return t => {
    sw.forEach((s, i) => { const q = t - s.b, fall = clamp(q / .16), y = lerp(1.55, -.15, fall * fall);
      if (q < 0 || t > BRK) { mesh.setMatrixAt(i, Z); return; }
      const shake = fall >= 1 ? Math.exp(-(q - .16) * 30) * Math.sin(q * 90) * .08 : 0;
      E.set(Math.sin(s.a) * s.lean + shake, -s.a, -Math.cos(s.a) * s.lean * 0, 'YXZ'); Q.setFromEuler(new THREE.Euler(-s.lean - shake, -s.a + Math.PI / 2, 0, 'YXZ'));
      M.compose(V(Math.cos(s.a) * 1.06, y, Math.sin(s.a) * 1.06), Q, V(1, 1, 1)); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true;
    C.k.value = t > .42 && t < BRK ? .45 : 0; U.on.value = t > .32 ? 1 : 0; U.fade.value = clamp((t - BRK) / .25);
    sh.forEach((o, i) => { const q = t - BRK, n = q / .3; if (q < 0 || n > 1) { shm.setMatrixAt(i, Z); return; } const a = sw[o.sw].a;
      const p = V(Math.cos(a) * 1.06, o.y, Math.sin(a) * 1.06).addScaledVector(o.v, q * 2.2); p.y -= 4 * q * q; const s = o.s * (1 - n * .5);
      E.set(q * 9, q * 7 + i, 0); Q.setFromEuler(E); M.compose(p, Q, V(s, s, s)); shm.setMatrixAt(i, M); });
    shm.instanceMatrix.needsUpdate = true;
  };
}
