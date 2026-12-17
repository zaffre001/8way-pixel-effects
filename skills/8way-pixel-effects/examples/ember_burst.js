import { THREE, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Ember burst: seven fat embers fly out of one point in high arcs, each a hot head with a short tail of shrinking blobs, and burn down as they fall.
export const info = { title: 'Ember burst', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.05, 0], time: i => .02 + i * .029 };
const NE = 7, NK = 5, G = 13;
export function create(root) {
  const U = { A: rgb(.38, .07, .03), B: rgb(.90, .36, .06), C: rgb(1., .74, .22), D: rgb(1., .98, .80) };
  const R = rng(17), V = (...a) => new THREE.Vector3(...a);
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(NE * NK), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.08 + pow(e, .6)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), NE * NK);
  mesh.frustumCulled = false; root.add(mesh);
  // Each ember follows a ballistic arc; its tail balls sit on the same arc a little earlier
  const em = Array.from({ length: NE }, (_, i) => { const a = (i + .3 * R()) / NE * 6.283 + .4, h = 2.6 + .8 * R(), up = 4.4 + 1.6 * R();
    return { v: V(Math.cos(a) * h, up, Math.sin(a) * h * 1.2), s: .25 + .06 * R(), life: .52 + .06 * R() }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    em.forEach((e, i) => { for (let k = 0; k < NK; k++) {
      const q = Math.max(0, t - k * .03), n = t / e.life, j = i * NK + k;
      const p = V(e.v.x * q, .7 + e.v.y * q - G * q * q / 2, e.v.z * q);
      let s = e.s * (1 - k * .17) * (1 - n * .6) * clamp(t / .03 + .4);
      if (n > 1 || p.y < .05 || s < .06 || (k > 0 && t < k * .03)) s = 0;
      M.compose(p, Q, V(s, s, s)); if (!s) M.makeScale(0, 0, 0); mesh.setMatrixAt(j, M); heat.setX(j, (1.1 - n * .6) * (1 - k * .16)); } });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
