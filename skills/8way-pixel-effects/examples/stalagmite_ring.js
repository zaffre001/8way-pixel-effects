import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Stone spikes burst up in a ring round the target, leaning inward like closing jaws, then crack into chunks.
export const info = { title: 'Stalagmite ring', place: 'target', split: .9, cell: 128, frames: 16, fps: 18, loop: false, center: [0, .75, 0], time: i => .02 + i * .056 };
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
  const R = rng(7), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.17, .10, .08), B: rgb(.47, .32, .22), C: rgb(.71, .55, .38), D: rgb(.96, .87, .66) };
  const geo = new THREE.CylinderGeometry(0, 1, 1, 5, 1).translate(0, .5, 0), N = 10, sp = [], bits = [];
  for (let i = 0; i < N; i++) { const a = i / N * 6.283 + RR(-.12, .12), r = RR(1.3, 1.4), h = RR(1.0, 1.4), w = RR(.32, .38), b = (i % 2) * .05 + i * .01, e = RR(.52, .6);
    const m = solid(root, geo, C, .35); m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    const dir = V(-Math.cos(a) * .28, 1, -Math.sin(a) * .28).normalize(); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    sp.push({ m, h, w, b, e });
    for (let j = 0; j < 3; j++) { const y = (j + .5) / 3 * h * .85, o = m.position.clone().addScaledVector(dir, y), v = V(Math.cos(a) * RR(.6, 1.6), RR(1, 2.2), Math.sin(a) * RR(.6, 1.6)).add(V(RR(-.4, .4), 0, RR(-.4, .4))), s = w * (1 - j * .25) * .55, L = RR(.24, .32), heat = RR(.3, .7);
      bits.push(t => { const q = t - e, n = q / L; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y = Math.max(s * .5, p.y - 5 * q * q); return { p, v: V(v.x, v.y - 10 * q, v.z), s: s * (1 - n * .6), len: s * 1.6 * (1 - n * .5), heat: heat * (1 - n * .3) }; }); }
    for (let j = 0; j < 2; j++) { const v = V(Math.cos(a) * RR(.5, 1.2), RR(1.4, 2.2), Math.sin(a) * RR(.5, 1.2)), s = RR(.05, .07);
      bits.push(t => { const q = t - b, n = q / .22; if (q < 0 || n > 1) return null; const p = m.position.clone().addScaledVector(v, q); p.y -= 5 * q * q; return { p, v, s, len: s * 2, heat: .5 }; }); } }
  const B = new Bits(root, bits, C);
  return t => {
    sp.forEach(c => { const q = t - c.b, s = q < 0 || t >= c.e ? 0 : easeOut(q / .08, 3) * (1 + .1 * Math.exp(-q * 16) * Math.sin(q * 55));
      c.m.visible = s > .01; c.m.scale.set(c.w * Math.min(1, s * 1.3), c.h * s, c.w * Math.min(1, s * 1.3)); c.m.userData.k.value = q < .07 ? .25 : c.e - t < .06 ? .2 : 0; });
    B.update(t); };
}
