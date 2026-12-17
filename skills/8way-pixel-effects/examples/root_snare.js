import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Root snare: thick roots burst up in a ring round the target and curl inward over it, hold, then crack into chunks and drop.
export const info = { title: 'Root snare', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .85, 0], time: i => .02 + i * .047 };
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
export function create(root) {
  const W = { A: rgb(.17, .08, .04), B: rgb(.44, .25, .12), C: rgb(.68, .47, .24), D: rgb(.92, .8, .52) };
  const NR = 6, NS = 9, R = rng(8), roots = Array.from({ length: NR }, (_, k) => ({ a: k / NR * 6.283 + R() * .3, r0: 1.25 + R() * .15, h: 1.9 + R() * .4, w: .5 + R() * .4, b: k * .025 }));
  const mesh = solid(root, new THREE.CylinderGeometry(.8, 1, 1, 6), W, NR * NS);
  const pt = (o, s, g) => { const d = V(Math.cos(o.a), 0, Math.sin(o.a)), tg = V(-d.z, 0, d.x), r = o.r0 * (1 - .82 * Math.pow(s, 1.6) * g);
    return d.multiplyScalar(r).addScaledVector(UP, o.h * s * (.55 + .45 * g)).addScaledVector(tg, o.w * Math.sin(s * 2.6) * s); };
  const bits = []; roots.forEach(o => { for (let i = 0; i < 3; i++) { const v = V(Math.cos(o.a) * (.4 + R()), 1.5 + R() * 1.3, Math.sin(o.a) * (.4 + R()) + (R() - .5)), s = .05 + .03 * R(), p0 = V(Math.cos(o.a) * o.r0, .05, Math.sin(o.a) * o.r0);
    bits.push(t => { const q = t - o.b, n = q / .3; if (q < 0 || n > 1) return null; const p = p0.clone().addScaledVector(v, q); p.y = Math.max(.04, p.y - 5 * q * q); return { p, v: V(v.x, v.y - 10 * q, v.z), s, len: s * 2, heat: .8 - n * .5 }; }); } });
  const B = new Bits(root, bits, W);
  return t => { const k = clamp((t - .5) / .27);
    roots.forEach((o, j) => { const q = t - o.b, grow = easeOut(q / .2, 2), curl = easeOut((q - .08) / .2, 2);
      for (let i = 0; i < NS; i++) { const id = j * NS + i, s0 = i / NS, s1 = (i + 1) / NS;
        if (q <= 0 || s1 > grow + .05 || (k > 0 && i % 3 === 2) || k > .93) { mesh.setMatrixAt(id, HIDE); continue; }
        const c = Math.floor(i / 3), drop = V(Math.cos(o.a) * .35 * k * (c + 1), -lerp(0, 1.6, k * k) * (c + 1) * .5, Math.sin(o.a) * .35 * k * (c + 1));
        const a = pt(o, s0, curl).add(drop), b = pt(o, s1, curl).add(drop); a.y = Math.max(a.y, 0); b.y = Math.max(b.y, .05);
        mesh.setMatrixAt(id, seg(a, b, lerp(.2, .07, s0) * (1 - k * .5))); } });
    mesh.instanceMatrix.needsUpdate = true; B.update(t); };
}
