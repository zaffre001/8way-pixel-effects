import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Leaf blade: a sharp leaf spins flat like a saw as it flies, with two smaller leaves tumbling in its wake. Loops seamlessly.
export const info = { title: 'Leaf blade', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.08, .05, 0], time: i => i / 8 };
// Faceted solid: one tone per face, light fixed at the top left, and a dark back face one dot thicker behind it.
const VS = `varying vec3 v; void main(){ vec4 p = vec4(position, 1.);
#ifdef USE_INSTANCING
p = instanceMatrix * p;
#endif
vec4 m = modelViewMatrix * p; v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
float l = dot(n, normalize(vec3(-.55, .62, .5))); float h = l < .12 ? .1 : l < .45 ? .36 : l < .8 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const VO = `void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
vec3 N = mat3(modelMatrix) * n; float L = length(N); vec4 w = modelMatrix * p; w.xyz += N / max(L, 1e-6) * .036; gl_Position = L < 1e-6 ? vec4(9., 9., 9., 1.) : projectionMatrix * viewMatrix * w; }`;
function solid(parent, geo, col, n = 0, k = 0, side = THREE.FrontSide) {
  const mk = (mat, o) => { const m = n ? new THREE.InstancedMesh(geo, mat, n) : new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = o; return m; };
  const body = mk(layer({ ...col, k: { value: k } }, VS, FS, { depthWrite: true, side }), 3);
  const line = mk(layer({ A: col.A }, VO, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }), 2);
  if (n) { line.instanceMatrix = body.instanceMatrix; parent.add(line); } else body.add(line);
  parent.add(body); return body;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), Dv = V(), Pv = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
// Unit cylinder or cone (height 1 along Y) stretched from a to b with radius r
const seg = (a, b, r) => { Dv.subVectors(b, a); const L = Dv.length(); Q.setFromUnitVectors(UP, Dv.divideScalar(L || 1)); return M.compose(Pv.addVectors(a, b).multiplyScalar(.5), Q, S.set(r, L + r * .5, r)); };
// Pointed lens-shaped leaf with a little thickness so it never turns into a line
function leafGeo(len, wid, thick) { const g = new THREE.SphereGeometry(1, 12, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = Math.pow(1 - x * x, .75) / Math.max(Math.sqrt(1 - x * x), 1e-3);
    p.setXYZ(i, x * len, y * thick * w + Math.abs(z) * wid * w * .55, z * wid * w); }
  g.computeVertexNormals(); return g; }
export function create(root) {
  const L = { A: rgb(.04, .2, .12), B: rgb(.16, .55, .22), C: rgb(.5, .84, .3), D: rgb(.9, 1, .6) };
  const main = solid(root, leafGeo(.76, .36, .1), L), tw = solid(root, leafGeo(.34, .17, .06), L, 2, -.05);
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(.8, 0, -.2)), R = rng(9);
  const sp = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, a = i * 2.4;
    return t => { const n = (ph + t) % 1; if (n < .15 || n > .85) return null; return { p: V(-.2 - n * 1.0, Math.sin(a) * .3 * (1 - n * .3), Math.cos(a) * .4), v: V(-1, 0, 0), s: .045, len: .12 * (1 - n) + .05, heat: .9 - n * .6 }; }; });
  const B = new Bits(root, sp, L), E = new THREE.Euler();
  return t => { const a = t * Math.PI * 2;
    main.quaternion.copy(tilt).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -a)); main.position.set(.15, .02 * Math.sin(a * 2), 0);
    [0, 1].forEach(j => { const n = (t + j * .5) % 1; E.set(a * 2 + j, a + j * 2, a * (j ? -1 : 1)); Q.setFromEuler(E);
      const s = 1 - n * .55; tw.setMatrixAt(j, M.compose(V(-.42 - n * .55, (j ? .18 : -.12) + .1 * Math.sin(a + j * 3), (j ? -.22 : .25)), Q, S.set(s, s, s))); });
    tw.instanceMatrix.needsUpdate = true; B.update(t); };
}
