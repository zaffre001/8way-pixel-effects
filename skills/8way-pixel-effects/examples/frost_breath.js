import { THREE, layer, rgb, easeOut, rng } from '8way-pixel-effects';
// Frost breath: a forward cone of tumbling hexagonal ice flakes blown from the mouth, growing as they fly, then shrinking away.
export const info = { title: 'Frost breath', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.5, .95, 0], time: i => .03 + i * .04 };
const VS = `attribute float iK; varying vec3 v; varying float k; void main(){ k = iK; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v; varying float k;
void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
  float h = l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OV = `void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vec3 p = position + normalize(position) * .036 / max(s, vec3(.01)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`;
export function create(root) {
  const C = { A: rgb(.07, .22, .40), B: rgb(.30, .66, .88), C: rgb(.68, .93, 1.), D: rgb(.97, 1., 1.) };
  const R = rng(7), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a), N = 56;
  // A hexagonal plate with thickness, so it never collapses to a line
  const geo = new THREE.CylinderGeometry(1, 1, .38, 6).toNonIndexed(), K = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iK', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N); mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const mouth = V(.3, 1.4, 0);
  // Flakes leave in an even stream on golden-angle spokes and grow with distance, so together they draw a clean widening cone.
  const fl = Array.from({ length: N }, (_, i) => { const a = i * 2.4, w = .55 + .45 * ((i * .618) % 1);
    return { b: (i / N) * .4, life: .3, dir: V(1, -.14 + Math.sin(a) * w * .5, Math.cos(a) * w * .5), reach: 2.55, size: RR(.34, .42), spin: V(RR(-5, 5), RR(-3, 3), RR(-5, 5)), r0: V(RR(0, 6), RR(0, 6), RR(0, 6)), k: RR(-.06, .06) }; });
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  return t => {
    fl.forEach((f, i) => { const q = t - f.b, n = q / f.life;
      if (q < 0 || n > 1) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
      const p = mouth.clone().addScaledVector(f.dir, f.reach * (n * .85 + .15 * easeOut(n, 2)));
      const s = f.size * (.25 + n * .9) * (n > .8 ? 1 - (n - .8) / .2 * .5 : 1);
      E.set(f.r0.x + f.spin.x * q, f.r0.y + f.spin.y * q, f.r0.z + f.spin.z * q); Q.setFromEuler(E);
      M.compose(p, Q, V(s, s, s)); mesh.setMatrixAt(i, M); K.setX(i, f.k + (n < .15 ? .2 : 0) - n * .12); });
    mesh.instanceMatrix.needsUpdate = K.needsUpdate = true;
  };
}
