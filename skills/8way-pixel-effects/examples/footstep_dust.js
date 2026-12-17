import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Footstep dust: each heel kicks a short comet of three dust lumps backward and up, stretched along their flight, which shrink into clods.
export const info = { title: 'Footstep dust', place: 'caster', cell: 64, frames: 8, fps: 16, loop: false, center: [-.7, .5, 0], time: i => .02 + i * .04 };
export function create(root) {
  const R = rng(41), SC = .85, RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.30, .20, .12), B: rgb(.64, .50, .32), C: rgb(.84, .74, .54), D: rgb(.97, .93, .80) };
  const P = [];
  [[-.2, 0, -1], [.2, .06, 1]].forEach(([z, d, sd]) => { for (let i = 0; i < 3; i++) {
    const v = V(-(1.3 + i * .7), .9 + i * .35, sd * (.2 + i * .25)), s = [.3, .22, .15][i] * SC, b = d + i * .05, life = .3;
    P.push(t => { const q = t - b; if (q < 0) return null; const e = (1 - Math.exp(-6 * q)) / 6, k = clamp(q / life), sp = Math.exp(-6 * q);
      return [V(-.05 + v.x * e, .22 + v.y * e - q * q * 1.5, z + v.z * e), s * (.5 + .5 * easeOut(q / .06)) * (1 - k ** 1.4), 1.15 + sp * .9, v]; }); } });
  const geo = new THREE.IcosahedronGeometry(1, 1), heat = new THREE.InstancedBufferAttribute(new Float32Array(P.length), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying float h, e, l; void main(){ h = iHeat; vec3 n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); e = n.z; l = dot(n, normalize(vec3(-.55, .62, .5))); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e, l; void main(){ if (e < 0.) discard; float k = e < .35 ? .05 : l < .2 ? .36 : l < .6 ? .62 : .88; gl_FragColor = vec4(ramp(A, B, C, D, k * h), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), P.length);
  mesh.frustumCulled = false; root.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0);
  return t => { P.forEach((f, i) => { const r = f(t); if (!r || r[1] < .05) M.makeScale(0, 0, 0); else { Q.setFromUnitVectors(X, r[3].clone().normalize()); M.compose(r[0], Q, V(r[1] * r[2], r[1] * .85, r[1] * .85)); }
    mesh.setMatrixAt(i, M); heat.setX(i, r ? 1 - .4 * clamp((t - (i % 3) * .02) / .3) : 0); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
