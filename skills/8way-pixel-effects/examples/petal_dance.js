import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Petal dance: two rings of petals whirl round the body in opposite directions, rising and dipping as they go. Loops seamlessly.
export const info = { title: 'Petal dance', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, split: .9, center: [0, .9, 0], time: i => i / 16 };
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
function petalGeo() { const g = new THREE.SphereGeometry(1, 10, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = .55 + .45 * (x + 1) / 2; p.setXYZ(i, x * .38, y * .09 - z * z * .08, z * .26 * w); }
  g.computeVertexNormals(); return g; }
export function create(root) {
  const P1 = { A: rgb(.4, .07, .22), B: rgb(.93, .4, .62), C: rgb(1, .7, .82), D: rgb(1, .95, .97) };
  const P2 = { A: rgb(.3, .2, .02), B: rgb(.95, .75, .15), C: rgb(1, .92, .45), D: rgb(1, 1, .85) };
  const N = 5, g = petalGeo(), lo = solid(root, g, P1, N), hi = solid(root, g, P2, N), E = new THREE.Euler();
  const ring = (mesh, r, y, dir, off, t) => { for (let i = 0; i < N; i++) { const a = i / N * 6.283 + off + dir * 6.283 * t;
    E.set(.7 * dir, -a + (dir > 0 ? -1.4 : 1.4), .35 * Math.sin(a * 2 + i)); Q.setFromEuler(E);
    mesh.setMatrixAt(i, M.compose(V(Math.cos(a) * r, y + .16 * Math.sin(a * 2 + i * 1.3), Math.sin(a) * r), Q, S.set(1, 1, 1))); } mesh.instanceMatrix.needsUpdate = true; };
  const R = rng(2), sp = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, a0 = R() * 6.283, r = .75 + R() * .35;
    return t => { const n = (ph + t) % 1, a = a0 + 6.283 * t * (i % 2 ? 1 : -1); if (n > .7) return null; return { p: V(Math.cos(a) * r, .3 + n * 1.5, Math.sin(a) * r), v: V(-Math.sin(a), .4, Math.cos(a)), s: .045, len: .09, heat: .95 - n * .5 }; }; });
  const B = new Bits(root, sp, P1);
  return t => { ring(lo, .85, .35, 1, 0, t); ring(hi, 1.1, 1.5, -1, .6, t); B.update(t); };
}
