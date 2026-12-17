import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// A mound of earth tunnels forward, throwing soil to both sides and leaving a torn furrow, then bursts and settles.
export const info = { title: 'Burrow', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.25, .45, 0], time: i => .02 + i * .045 };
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
const X0 = .35, X1 = 2.15, RUN = .56;
export function create(root) {
  const R = rng(13), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.18, .09, .04), B: rgb(.46, .27, .13), C: rgb(.68, .47, .26), D: rgb(.90, .76, .52) };
  const xAt = t => lerp(X0, X1, clamp(t / RUN) ** .85);
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const lumps = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.28, r = i ? .6 : 0, m = solid(root, geo, C);
    return { m, o: V(Math.cos(a) * r * .9, 0, Math.sin(a) * r), s: i ? RR(.5, .6) : .82, ph: RR(0, 6), e: RUN + RR(.0, .08) }; });
  const U = { ...C, head: { value: 0 }, fade: { value: 0 } };
  const furrow = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + .4, 1.6).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float head, fade; varying vec2 q;
    void main(){ float n = fbm(q * vec2(4., 6.) + 2.), w = .5 + .12 * (n - .5); float f = 1. - abs(q.y) / w + (n - .5) * .8; f = min(f, (head - q.x) * 4.); f = min(f, (q.x - ${X0.toFixed(2)}) * 6.); f -= fade * 1.6 * (1.2 - n);
      if (f < .15) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.05 + n * .4 + step(abs(q.y), .07) * .0 + (f > .5 ? .0 : .45), 0., .7)), 1.); }`));
  furrow.renderOrder = 1; root.add(furrow);
  const bits = [];
  for (let i = 0; i < 14; i++) { const b = RUN * (i + R()) / 14, side = i % 2 ? 1 : -1, v = V(RR(-.2, .6), RR(1.6, 2.6), side * RR(1.1, 2.0)), s = RR(.12, .17), L = RR(.3, .4), hh = RR(.2, .7);
    bits.push(t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; const p = V(xAt(b), .3, side * .5).addScaledVector(v, q); p.y = Math.max(s * .5, p.y - 6 * q * q); return { p, v: V(v.x, v.y - 12 * q, v.z), s: s * (1 - n * .5), len: s * 1.8, heat: hh }; }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, v = V(Math.cos(a) * RR(.8, 1.5) + .3, RR(1.8, 2.8), Math.sin(a) * RR(.8, 1.5)), s = RR(.2, .26), L = RR(.28, .34), b = RUN + .02;
    bits.push(t => { const q = t - b, n = q / L; if (q < 0 || n > 1) return null; const p = V(X1, .3, 0).addScaledVector(v, q); p.y = Math.max(s * .5, p.y - 6 * q * q); return { p, v: V(v.x, v.y - 12 * q, v.z), s: s * (1 - n * .5), len: s * 1.3, heat: .3 + R() * .5 }; }); }
  const B = new Bits(root, bits, C);
  return t => { const x = xAt(t), grow = easeOut(t / .1, 2);
    lumps.forEach(l => { const s = t > l.e ? 0 : l.s * grow; l.m.visible = s > .01; l.m.position.set(x + l.o.x, .02 + .04 * Math.sin(t * 40 + l.ph), l.o.z); l.m.scale.set(s, s * .75, s); l.m.rotation.set(l.ph, t * 6 + l.ph, 0); });
    U.head.value = x; U.fade.value = clamp((t - RUN) / .3); B.update(t); };
}
