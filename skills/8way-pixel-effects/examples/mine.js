import { THREE, Bits, rgb, layer, clamp, easeOut, rng } from '8way-pixel-effects';
// Land mine: the pressure plate sinks and its light blinks, then an upward cone of dirt clods and fire blasts out of the ground.
export const info = { title: 'Land mine', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.62, 0], time: i => .02 + i * .05 };
const BOOM = .2;
// Balls overlapping into one mass. lit = shaded solid lumps (smoke), otherwise the hotter ball wins (fire).
function blobs(parent, list, C, lit) {
  const n = list.length, geo = new THREE.IcosahedronGeometry(1, 3), H = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), K = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  geo.setAttribute('iHeat', H); geo.setAttribute('iHole', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; attribute float iHole; varying float h, k; varying vec3 w, nv; void main(){ h = iHeat; k = iHole; w = (instanceMatrix * vec4(position, 1.)).xyz; nv = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, k; varying vec3 w, nv; void main(){ if (fbm(w.xy * 2.4 + w.z * 1.7 + 4.) < k) discard; ${lit ? 'float l = dot(nv, normalize(vec3(-.55, .62, .5))); float g = h + (l < -.1 ? 0. : l < .45 ? .22 : .42);' : 'if (nv.z < 0.) discard; float g = h * (.2 + .9 * pow(nv.z, .7));'} gl_FragColor = vec4(ramp(A, B, C, D, clamp(g, 0., 1.)), 1.); }`,
    lit ? { depthWrite: true, side: THREE.FrontSide } : { blendEquation: THREE.MaxEquation, depthTest: false }), n);
  mesh.frustumCulled = false; mesh.renderOrder = lit ? 4 : 6; parent.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  return t => { list.forEach((f, i) => { const r = f(t); if (!r) M.makeScale(0, 0, 0); else { M.compose(r.p, Q, S.setScalar(r.s)); H.setX(i, r.heat); K.setX(i, r.hole || 0); } mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = H.needsUpdate = K.needsUpdate = true; };
}
// Solid object: one tone per face lit from the top left of the screen, and a dark back face one dot thicker behind it.
function solid(parent, geo, C, k = { value: 0 }) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.Mesh(geo, layer({ ...C, k }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .1 ? .12 : l < .45 ? .38 : l < .8 ? .62 : .9) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * .036, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; g.add(o, m); return g;
}
export function create(root) {
  const R = rng(23), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const METAL = { A: rgb(.12, .14, .12), B: rgb(.28, .32, .27), C: rgb(.45, .50, .42), D: rgb(.68, .72, .62) };
  const LAMP = { A: rgb(.35, .03, .03), B: rgb(.70, .08, .06), C: rgb(1., .30, .20), D: rgb(1., .85, .70) };
  const FIRE = { A: rgb(.42, .10, .03), B: rgb(.96, .44, .06), C: rgb(1., .78, .25), D: rgb(1., .98, .80) };
  const DIRT = { A: rgb(.18, .11, .06), B: rgb(.38, .25, .13), C: rgb(.55, .39, .22), D: rgb(.72, .56, .36) };
  const k = { value: 0 }, mine = new THREE.Group(); root.add(mine);
  solid(mine, new THREE.CylinderGeometry(.55, .62, .14, 10).translate(0, .07, 0).toNonIndexed(), METAL);
  const plate = solid(mine, new THREE.CylinderGeometry(.36, .38, .1, 10).translate(0, .18, 0).toNonIndexed(), METAL);
  solid(plate, new THREE.CylinderGeometry(.1, .1, .1, 6).translate(0, .26, 0).toNonIndexed(), LAMP, k);
  // the cone: balls rise in waves, spreading wider the higher they go
  const fire = [t => { const q = t - BOOM, n = q / .08; if (q < 0 || n > 1) return null; return { p: V(0, .3, 0), s: .7, heat: 1.1 }; }];
  for (let i = 0; i < 24; i++) { const a = i * 2.4, hy = .25 + 2.5 * (i / 23), s = .14 + hy * .13, b = BOOM + hy * .03;
    fire.push(t => { const q = t - b, n = q / .4; if (q < 0 || n > 1) return null; const y = .15 + hy * easeOut(q / .14, 2), r = (y - .15) * .36;
      return { p: V(Math.cos(a) * r, y, Math.sin(a) * r), s: s * (.5 + .5 * easeOut(q / .08)) * (1 - n * .3), heat: 1.05 - n * .7 - y * .06, hole: n > .55 ? (n - .55) * 1.8 : 0 }; }); }
  const smoke = Array.from({ length: 8 }, (_, i) => { const a = i * 2.2, hy = RR(2.0, 2.6), s = RR(.34, .44);
    return t => { const q = t - BOOM - .26, n = q / .42; if (q < 0 || n > 1) return null; const y = hy + q * .6, r = .2 + (y - 1.6) * .6; return { p: V(Math.cos(a) * r, y, Math.sin(a) * r), s: s * (1 - n * .3), heat: .08 + .2 * (1 - n), hole: n * n * .8 }; }; });
  const uf = blobs(root, fire, FIRE, false), us = blobs(root, smoke, DIRT, true);
  const clods = Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, v = V(Math.cos(a) * RR(.4, .9), RR(3.4, 4.2), Math.sin(a) * RR(.4, .9)), s = RR(.08, .12), L = RR(.4, .55);
    return t => { const q = t - BOOM, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, .2, 0).addScaledVector(v, q); p.y -= 7 * q * q; return { p, v: V(v.x, v.y - 14 * q, v.z), s, len: s * 1.6, heat: RR(.2, .7) * 0 + .2 + .5 * ((i * 7) % 3) / 2 }; }; });
  const B = new Bits(root, clods, DIRT);
  return t => { plate.position.y = -.07 * easeOut(t / .08); k.value = Math.floor(t * 40) % 2 ? .4 : 0; mine.visible = t < BOOM + .03; uf(t); us(t); B.update(t); };
}
