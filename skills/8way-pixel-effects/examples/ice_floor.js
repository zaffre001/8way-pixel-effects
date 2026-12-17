import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Ice floor: hexagonal ice plates pop up across the ground in a widening fan ahead of the caster, hold, then tip and shrink away row by row.
export const info = { title: 'Ice floor', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.45, .25, 0], time: i => .04 + i * .055 };
const VS = `attribute float iK; varying vec3 v; varying float k; void main(){ k = iK; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v; varying float k;
void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
  float h = l < .2 ? .1 : l < .5 ? .36 : l < .75 ? .62 : .86; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OV = `void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vec3 p = position + normalize(position) * .036 / max(s, vec3(.01)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`;
export function create(root) {
  const C = { A: rgb(.04, .20, .27), B: rgb(.16, .55, .64), C: rgb(.55, .90, .92), D: rgb(.94, 1., .98) };
  const R = rng(13), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a), S = .3;
  const cells = [];
  for (let r = 0; r < 9; r++) for (let c = -5; c <= 5; c++) { const x = .35 + r * S * .87, z = (c + (r % 2) * .5) * S;
    if (Math.abs(z) > .25 + x * .42 || x > 2.75) continue; const d = Math.hypot(x, z * .6);
    cells.push({ p: V(x, .06, z), b: d * .085, e: .5 + d * .09 + RR(0, .06), tx: RR(-.12, .12), tz: RR(-.12, .12), k: RR(-.06, .1), sz: RR(.92, 1.02) }); }
  const N = cells.length, geo = new THREE.CylinderGeometry(1, 1, 1, 6).rotateY(Math.PI / 6).toNonIndexed(), K = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iK', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N); mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  return t => {
    cells.forEach((c, i) => { const q = t - c.b, up = q < 0 ? 0 : easeOut(q / .08, 2) * (1 + .15 * Math.exp(-q * 20) * Math.sin(q * 50)), g = clamp((t - c.e) / .2);
      const w = S * .55 * c.sz * (1 - g * .8) * Math.min(1, up * 1.3), hgt = .14 * up * (1 - g * .4) + .001;
      E.set(c.tx * (1 + g * 4), 0, c.tz * (1 + g * 4)); Q.setFromEuler(E); M.compose(V(c.p.x, hgt / 2 + g * .08, c.p.z), Q, g >= 1 ? V(0, 0, 0) : V(w, hgt, w)); mesh.setMatrixAt(i, M);
      K.setX(i, c.k + (q < .07 ? .25 : 0) - g * .1); });
    mesh.instanceMatrix.needsUpdate = K.needsUpdate = true;
  };
}
