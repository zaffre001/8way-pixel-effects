import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Mushroom pop: mushrooms spring up one after another along the path, each cap squashes and puffs a cloud of spores, then they sink back.
export const info = { title: 'Mushroom pop', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.25, .55, 0], time: i => .02 + i * .047 };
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
  const Cp = { A: rgb(.3, .04, .07), B: rgb(.8, .16, .15), C: rgb(1, .46, .32), D: rgb(1, .86, .72) };
  const St = { A: rgb(.3, .24, .18), B: rgb(.74, .67, .54), C: rgb(.92, .88, .76), D: rgb(1, 1, .95) };
  const Sp = { A: rgb(.24, .3, .08), B: rgb(.58, .7, .2), C: rgb(.84, .92, .45), D: rgb(1, 1, .82) };
  const ms = [.45, .9, 1.4, 1.95, 2.45].map((x, i) => ({ p: V(x, 0, [.0, .42, -.38, .32, -.1][i]), s: lerp(.75, 1.15, i / 4), b: i * .065 })), N = ms.length;
  const stem = solid(root, new THREE.CylinderGeometry(.6, .75, 1, 7).translate(0, .5, 0), St, N), cap = solid(root, new THREE.SphereGeometry(1, 9, 4, 0, 6.283, 0, Math.PI / 2), Cp, N, 0, THREE.DoubleSide);
  // Spore puffs: overlapping balls where the hotter one wins, so each puff reads as one mass
  const NB = 5, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N * NB), 1); geo.setAttribute('iHeat', heat);
  const puff = new THREE.InstancedMesh(geo, layer(Sp, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.15 + .9 * pow(e, .7)), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), N * NB);
  puff.frustumCulled = false; puff.renderOrder = 6; root.add(puff); const R = rng(17), off = Array.from({ length: N * NB }, () => V(R() - .5, R() * .8, R() - .5));
  return t => { const k = clamp((t - .5) / .25);
    ms.forEach((m, i) => { const q = t - m.b, g = q < 0 ? 0 : easeOut(q / .08, 2) * (1 + .18 * Math.exp(-q * 14) * Math.sin(q * 50)), sink = 1 - k * k, s = m.s * g;
      const pf = clamp((q - .1) / .06), squash = 1 - .3 * Math.sin(pf * Math.PI), H = .8 * s * sink;
      if (s * sink < .08) { stem.setMatrixAt(i, HIDE); cap.setMatrixAt(i, HIDE); } else {
        Q.identity(); stem.setMatrixAt(i, M.compose(m.p, Q, S.set(.17 * s, H, .17 * s)));
        cap.setMatrixAt(i, M.compose(V(m.p.x, H * .92, m.p.z), Q, S.set(.36 * s / Math.sqrt(squash), .27 * s * squash * (.4 + .6 * sink), .36 * s / Math.sqrt(squash)))); }
      for (let j = 0; j < NB; j++) { const id = i * NB + j, u = (q - .12 - j * .012) / .3;
        if (u < 0 || u > 1) { puff.setMatrixAt(id, HIDE); heat.setX(id, 0); continue; }
        const o = off[id], r = (.15 + .22 * Math.sin(Math.PI * Math.min(1, u * 1.4)) * (1 - u * .6)) * m.s * (u > .75 ? 1 - (u - .75) * 4 : 1);
        puff.setMatrixAt(id, M.compose(V(m.p.x + o.x * u * 1.1, H + .25 + (o.y + .3) * u * 1.4, m.p.z + o.z * u * 1.1), Q.identity(), S.set(r, r, r))); heat.setX(id, .95 - u * .6); } });
    stem.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = puff.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
