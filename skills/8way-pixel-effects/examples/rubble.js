import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// A broken brick wall gives way: its blocks tumble forward, bounce on the ground in puffs of dust, then sink and break up.
export const info = { title: 'Rubble', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [.45, .7, 0], time: i => .02 + i * .042 };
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
  const R = rng(23), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.24, .08, .06), B: rgb(.62, .28, .18), C: rgb(.82, .50, .34), D: rgb(.97, .84, .66) };
  const G = { A: rgb(.34, .31, .30), B: rgb(.58, .55, .52), C: rgb(.76, .74, .70), D: rgb(.92, .91, .88) };
  const box = new THREE.BoxGeometry(1, 1, 1), ang = .75, ax = V(Math.sin(ang), 0, Math.cos(ang)), list = [], dust = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { if (r === 2 && c === 3) continue;
    const w = .66, h = .48, along = (c - 1.5 + (r % 2) * .5) * .68, o = ax.clone().multiplyScalar(along).setY(.25 + r * .49), m = solid(root, box, C);
    m.scale.set(.44, h, w * RR(.85, .98));
    const b = .04 + (2 - r) * .05 + RR(0, .04), v = V(RR(.6, 1.5), RR(.2, 1.), RR(-.6, .6)), spin = V(RR(-9, 9), RR(-4, 4), RR(-9, 9)), land = b + (Math.sqrt(.36 * .36 + 4.5 * 2 * (o.y - .24)) / 9 + .03), sink = RR(.46, .56);
    list.push({ m, o, b, v, spin, h, sink, ry: ang });
    for (let j = 0; j < 2; j++) { const dv = V(RR(-.8, .8), RR(.6, 1.2), RR(-.8, .8)), s = RR(.1, .14), L = RR(.22, .3);
      dust.push(t => { const q = t - land, n = q / L; if (q < 0 || n > 1) return null; const p = V(o.x + v.x * (land - b) * .9, .1, o.z + v.z * (land - b) * .9).addScaledVector(dv, q); return { p, v: V(dv.x, .2, dv.z), s: s * (1 - n * .7), len: s * 1.5 * (1 - n * .5), heat: .7 - n * .5 }; }); } }
  const B = new Bits(root, dust, G);
  return t => { list.forEach(c => { const q = Math.max(0, t - c.b), y0 = c.o.y + c.v.y * q - 4.5 * q * q, floor = c.h * .5, k = 1 - .6 * clamp((t - c.sink) / .2);
      const flying = y0 > floor, x = c.o.x + c.v.x * Math.min(q, .35), z = c.o.z + c.v.z * Math.min(q, .35), rq = Math.min(q, .3);
      c.m.position.set(x, flying ? y0 : floor * k, z); c.m.rotation.set(c.spin.x * rq, c.ry + c.spin.y * rq, c.spin.z * rq);
      c.m.scale.set(.44 * k, c.h * k, .6 * k); c.m.visible = k > .08; c.m.userData.k.value = 0; });
    B.update(t); };
}
