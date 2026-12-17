import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// A fist built from stone blocks punches straight up out of the ground under the target, holds, then crumbles into blocks.
export const info = { title: 'Stone fist', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.3, 0], time: i => .02 + i * .046 };
const SV = `varying vec3 v; varying float wy; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wy = w.y; vec4 m = viewMatrix * w; v = m.xyz; gl_Position = projectionMatrix * m; }`;
const SF = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; varying float wy; void main(){ if (wy < 0.) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))), h = l < .12 ? .10 : l < .45 ? .36 : l < .80 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
// A lit solid with one tone per face, plus a dark back face one dot thicker behind it
function solid(parent, geo, C, cy = 0) {
  const k = { value: 0 }, m = new THREE.Mesh(geo, layer({ ...C, k }, SV, SF, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `varying float wy; void main(){ vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vec3 p = position + normalize(position - vec3(0., ${cy.toFixed(2)}, 0.) + 1e-4) * .036 / max(s, vec3(.01)); vec4 w = modelMatrix * vec4(p, 1.); wy = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `uniform vec3 A; varying float wy; void main(){ if (wy < 0.) discard; gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; m.add(o); parent.add(m); m.userData.k = k; return m;
}
export function create(root) {
  const R = rng(17), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.13, .13, .19), B: rgb(.40, .41, .50), C: rgb(.64, .66, .70), D: rgb(.92, .91, .86) };
  const box = new THREE.BoxGeometry(1, 1, 1), fist = new THREE.Group(); root.add(fist); fist.scale.setScalar(1.3); fist.rotation.x = .0; fist.rotation.z = -.22;
  // forearm, palm, four curled fingers on top, thumb across the front
  const parts = [[0, .45, 0, .52, .9, .52], [0, 1.22, 0, .78, .62, .98], [.06, 1.66, -.36, .6, .3, .2], [.06, 1.7, -.12, .62, .32, .2], [.06, 1.7, .12, .62, .32, .2], [.06, 1.65, .36, .58, .28, .2],
    [.44, 1.4, -.36, .22, .34, .2], [.46, 1.42, -.12, .22, .36, .2], [.46, 1.42, .12, .22, .36, .2], [.44, 1.39, .36, .22, .32, .2], [.5, 1.08, -.05, .22, .22, .74]];
  const blocks = parts.map(([x, y, z, w, h, d]) => { const m = solid(fist, box, C); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.y = RR(-.08, .08); return m; });
  const slabs = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28 + RR(-.2, .2), m = solid(root, box, C), r = RR(.75, .9); m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(0, -a, 0); m.rotateZ(RR(.5, .8)); m.scale.set(RR(.4, .55), RR(.14, .2), RR(.4, .5)); return { m, s: m.scale.clone() }; });
  const END = .5, bits = [];
  parts.forEach(([x, y, z, w, h, d], i) => { for (let j = 0; j < (i < 2 ? 2 : i < 6 ? 1 : 0); j++) { const o = V(x, y * (1 - j * .25), z).multiplyScalar(1.3), v = V(x * 3 + RR(-.9, .9), RR(.4, 1.8), z * 3 + RR(-.9, .9)), s = RR(.2, .26), L = RR(.22, .28), hh = RR(.3, .8);
    bits.push(t => { const q = t - END, n = q / L; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y = Math.max(s * .5, p.y - 6 * q * q); return { p, v: V(v.x, v.y - 12 * q, v.z), s: s * (1 - n * .5), len: s * 1.2, heat: hh }; }); } });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, v = V(Math.cos(a) * RR(.8, 1.4), RR(1.6, 2.4), Math.sin(a) * RR(.8, 1.4)), s = RR(.1, .12);
    bits.push(t => { const n = t / .26; if (n > 1) return null; const p = V(0, .1, 0).addScaledVector(v, t); p.y -= 6 * t * t; return { p, v, s, len: s * 1.8, heat: .5 }; }); }
  const B = new Bits(root, bits, C);
  return t => { const up = easeOut(t / .12, 3) + .1 * Math.exp(-t * 10) * Math.sin(t * 30) * (t > .1 ? 1 : 0);
    fist.position.y = -2.7 * (1 - up); fist.visible = t < END; blocks.forEach(m => m.userData.k.value = t < .1 ? .15 : 0);
    slabs.forEach(s => { const k = clamp(t / .06) * (1 - clamp((t - END) / .3)); s.m.visible = k > .05; s.m.scale.copy(s.s).multiplyScalar(k); });
    B.update(t); };
}
