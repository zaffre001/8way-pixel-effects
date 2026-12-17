import { THREE, Bits, layer, rgb, easeOut, rng } from '8way-pixel-effects';
// Icicle drop: a cluster of icicles grows downward in the air above the target, falls one by one, and shatters into chunks on landing.
export const info = { title: 'Icicle drop', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.55, 0], time: i => .02 + i * .058 };
const VS = `attribute float iK; varying vec3 v; varying float k; void main(){ k = iK; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v; varying float k;
void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
  float h = l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OV = `void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec3 c = vec3(0., -.35, 0.);
  vec3 p = position + normalize(position - c) * .036 / max(s, vec3(.01)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`;
export function create(root) {
  const C = { A: rgb(.12, .16, .42), B: rgb(.38, .55, .92), C: rgb(.70, .86, 1.), D: rgb(.98, 1., 1.) };
  const R = rng(3), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a), G = 24;
  // Icicle: a short root on top, a long point below. Origin at the root.
  const top = new THREE.CylinderGeometry(.75, 1, .18, 6).translate(0, -.09, 0).toNonIndexed(), cone = new THREE.CylinderGeometry(1, 0, 1, 6, 1, true).translate(0, -.68, 0).toNonIndexed();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...top.attributes.position.array, ...cone.attributes.position.array], 3));
  const ic = [[0, 0, 0, 1.75], [.7, -.2, .07, 1.35], [-.55, .55, .14, 1.45]]
    .map(([x, z, d, L], i) => ({ p: V(x, 3.25 + RR(-.08, .08), z), L, w: .3 + L * .06, grow: d * .6, drop: .18 + d * .9 }));
  const NC = 4, ch = []; ic.forEach((c, i) => { for (let j = 0; j < NC; j++) { const a = j / NC * 6.28 + R() * .8, sp = RR(.8, 1.3);
    ch.push({ c, v: V(Math.cos(a) * sp, RR(1.6, 2.4), Math.sin(a) * sp), rot: V(RR(-9, 9), RR(-9, 9), RR(-9, 9)), w: c.w * RR(.7, .9), L: c.L * RR(.3, .42) }); } });
  const N = ic.length + ch.length, K = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('iK', K);
  const mesh = new THREE.InstancedMesh(g, layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N); mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(g, layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const GR = 22, land = c => c.drop + Math.sqrt(2 * (c.p.y - c.L * 1.2) / GR);
  const bits = []; ic.forEach(c => { const t0 = land(c); for (let j = 0; j < 3; j++) { const a = R() * 6.28, v = V(Math.cos(a) * 1.4, RR(1.2, 2), Math.sin(a) * 1.4), s = RR(.08, .11);
    bits.push(t => { const q = t - t0, n = q / .18; if (q < 0 || n > 1) return null; const p = V(c.p.x, .12, c.p.z).addScaledVector(v, q); p.y -= 6 * q * q; return { p, v, s: s * (1 - n * .4), len: s * 2, heat: .9 - n * .3 }; }); } });
  const B = new Bits(root, bits, C), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return t => {
    ic.forEach((c, i) => { const q = t - c.grow, gr = q < 0 ? 0 : easeOut(q / .16, 3), fall = Math.max(0, t - c.drop), y = c.p.y - .5 * GR * fall * fall;
      const s = t >= land(c) ? 0 : gr; M.compose(V(c.p.x, y, c.p.z), Q, V(c.w * Math.min(1, s * 1.5), c.L * s * 1.0, c.w * Math.min(1, s * 1.5))); mesh.setMatrixAt(i, M);
      K.setX(i, (q < .08 ? .3 : 0) + (fall > 0 ? .08 : 0)); });
    const E = new THREE.Euler(); ch.forEach((b, j) => { const q = t - land(b.c), n = q / .3, i = ic.length + j;
      if (q < 0 || n > 1) { mesh.setMatrixAt(i, Z); return; } const p = V(b.c.p.x, .25, b.c.p.z).addScaledVector(b.v, q); p.y = Math.max(.12, p.y - 9 * q * q);
      const s = 1 - n * .55; E.set(b.rot.x * q, b.rot.y * q, b.rot.z * q); M.compose(p, Q.clone().setFromEuler(E), V(b.w * s, b.L * s, b.w * s)); mesh.setMatrixAt(i, M); K.setX(i, q < .05 ? .3 : 0); });
    mesh.instanceMatrix.needsUpdate = K.needsUpdate = true; B.update(t);
  };
}
