import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Avalanche: a wide wall of snow boulders tumbles forward from the caster, the front row largest, then the lumps burst into chunks.
export const info = { title: 'Avalanche', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.95, .85, 0], time: i => .02 + i * .044 };
const VS = `attribute float iK; varying vec3 v; varying float k; void main(){ k = iK; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v; varying float k;
void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
  float h = l < .1 ? .14 : l < .42 ? .4 : l < .75 ? .66 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OV = `void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vec3 p = position + normalize(position) * .036 / max(s, vec3(.01)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`;
export function create(root) {
  const C = { A: rgb(.24, .26, .48), B: rgb(.70, .76, .92), C: rgb(.90, .94, 1.), D: rgb(1., 1., 1.) };
  const R = rng(31), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  // A slanted wave: big lumps on a diagonal front line, a second higher row riding on top behind them, so it reads from the side too.
  const L = [], row = [[-.95, 0, .52], [-.32, 0, .6], [.32, 0, .56], [.95, 0, .5], [-.62, 1, .44], [0, 1, .5], [.62, 1, .42], [0, 2, .36]];
  row.forEach(([z, k, r], i) => L.push({ z, r: r * RR(.92, 1.05), lift: k * .5, x0: -.25 - k * .3 + z * .35, b: k * .04 + RR(0, .03), e: .44 + RR(0, .08) - k * .04, sp: RR(3.1, 3.4), ax: RR(-.3, .3), k: k * .04 + RR(-.04, .02), bob: RR(0, 6) }));
  const N = L.length, geo = new THREE.IcosahedronGeometry(1, 0), K = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iK', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N); mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const X = (c, t) => c.x0 + c.sp * Math.max(0, t - c.b) * (1 - .35 * Math.max(0, t - c.b));
  const bits = []; L.forEach(c => { for (let j = 0; j < 3; j++) { const v = V(RR(.6, 1.6), RR(1., 1.8), RR(-.9, .9)), s = c.r * RR(.42, .52), life = RR(.18, .24), h = RR(.35, .9);
    bits.push(t => { const q = t - c.e, n = q / life; if (q < 0 || n > 1) return null; const p = V(X(c, c.e), c.r + c.lift, c.z).addScaledVector(v, q); p.y = Math.max(s * .7, p.y - 7 * q * q); return { p, v: V(v.x, v.y - 14 * q, v.z), s: s * (1 - n * .5), len: s * 1.2, heat: h }; }); } });
  const B = new Bits(root, bits, C, new THREE.IcosahedronGeometry(1, 0)), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  return t => {
    L.forEach((c, i) => { const q = t - c.b, x = X(c, t), grow = q < 0 ? 0 : easeOut(q / .1, 2), on = t < c.e ? 1 : 0, roll = (x - c.x0) / c.r;
      E.set(c.ax * roll, 0, -roll); Q.setFromEuler(E); const s = c.r * grow * on, y = c.r + c.lift + Math.abs(Math.sin(roll * 1.5 + c.bob)) * .12;
      M.compose(V(x, y, c.z), Q, V(s, s * .9, s)); mesh.setMatrixAt(i, M); K.setX(i, c.k); });
    mesh.instanceMatrix.needsUpdate = K.needsUpdate = true; B.update(t);
  };
}
