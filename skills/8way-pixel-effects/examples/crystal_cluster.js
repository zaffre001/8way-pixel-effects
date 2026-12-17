import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// A cluster of tall magenta gem prisms grows out of the ground ahead, a gleam runs across their faces, then they shatter.
export const info = { title: 'Crystal cluster', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.0, .8, 0], time: i => .02 + i * .055 };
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
  const R = rng(31), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.26, .04, .30), B: rgb(.66, .16, .70), C: rgb(.93, .50, .90), D: rgb(1., .94, 1.) };
  const geo = new THREE.LatheGeometry([new THREE.Vector2(.001, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, .78), new THREE.Vector2(.001, 1)], 6);
  const base = V(1.05, 0, 0), spec = [[0, 0, 2.0, .30], [-.32, .28, 1.45, .24], [.3, -.3, 1.5, .25], [.05, -.62, 1.05, .2], [-.1, .66, 1.15, .21], [.42, .25, .9, .18], [-.45, -.18, .95, .19]];
  const list = [], bits = [];
  spec.forEach(([dx, dz, h, w], i) => { const m = solid(root, geo, C, .45); m.position.set(base.x + dx, 0, dz); const dir = V(dx * 1.1, 1, dz * 1.1).normalize();
    m.quaternion.setFromUnitVectors(V(0, 1, 0), dir); m.rotation.y; const b = i * .035, e = .56 + RR(0, .07); list.push({ m, h, w, b, e, z: dz });
    for (let j = 0; j < 3; j++) { const o = m.position.clone().addScaledVector(dir, (j + .5) / 3 * h * .9), v = V(dx * 2 + RR(-.5, .5), RR(.8, 2), dz * 2 + RR(-.5, .5)), s = w * .55 * (1 - j * .2), L = RR(.22, .3), hh = RR(.4, .9);
      bits.push(t => { const q = t - e, n = q / L; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y = Math.max(.05, p.y - 5 * q * q); return { p, v: V(v.x, v.y - 10 * q, v.z), s: s * (1 - n * .6), len: s * 2.2 * (1 - n * .5), heat: hh }; }); } });
  const B = new Bits(root, bits, C);
  return t => { const g = -1.2 + 2.6 * clamp((t - .26) / .22);
    list.forEach(c => { const q = t - c.b, s = q < 0 || t >= c.e ? 0 : easeOut(q / .12, 2.5); c.m.visible = s > .01;
      c.m.scale.set(c.w * Math.min(1, .4 + s), c.h * s, c.w * Math.min(1, .4 + s)); c.m.userData.k.value = .42 * Math.exp(-(c.z - g) * (c.z - g) * 14) + (q < .05 ? .2 : 0); });
    B.update(t); };
}
