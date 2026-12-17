import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Split arrow: one green bolt flies out and forks into five bolts fanning forward, their trails eaten from behind until only the heads remain.
export const info = { title: 'Split arrow', place: 'caster', cell: 128, frames: 8, fps: 18, loop: false, center: [1.75, .95, 0], time: i => .02 + i * .052 };
const NB = 5, NS = 11, F = .95, Y = .95;
export function create(root) {
  const U = { A: rgb(.03, .20, .12), B: rgb(.12, .62, .30), C: rgb(.55, .96, .45), D: rgb(.96, 1., .84) };
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(NB * NS), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1. * pow(e, .8)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), NB * NS);
  mesh.frustumCulled = false; root.add(mesh);
  const dirs = Array.from({ length: NB }, (_, k) => { const a = (k - 2) * .3, p = [.10, -.12, .02, -.14, .12][k]; return new THREE.Vector3(Math.cos(p) * Math.cos(a), Math.sin(p), Math.cos(p) * Math.sin(a)); });
  const at = (k, s) => s < F ? new THREE.Vector3(.3 + s, Y, 0) : new THREE.Vector3(.3 + F, Y, 0).addScaledVector(dirs[k], s - F);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), S = new THREE.Vector3();
  return t => { const d = 2.75 * easeOut(t / .2, 2), eat = Math.max(0, (t - .1) * 9), brk = clamp((t - .26) / .14);
    for (let k = 0; k < NB; k++) for (let j = 0; j < NS; j++) { const s = d - j * .15, i = k * NS + j;
      if (s < 0 || s < eat || (j > 0 && brk > .5) || (k > 0 && s < F)) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); continue; }
      const r = .19 * (1 - j / NS) ** .8 * (j ? 1 : 1.2) * (1 - brk * .5); Q.setFromUnitVectors(X, s < F ? X : dirs[k]);
      M.compose(at(k, s), Q, S.set(r * (j ? 1.6 : 2.3), r, r)); mesh.setMatrixAt(i, M); heat.setX(i, (j ? .9 - j * .05 : 1.) - brk * .3); }
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
