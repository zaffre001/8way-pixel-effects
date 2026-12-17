import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Shadow step: a hooded shadow figure melts into a puddle, which shoots forward along the ground as a long pointed shadow with two glowing eyes and bursts in a splash.
export const info = { title: 'Shadow step', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.12, .7, 0], time: i => .02 + i * .056 };
const END = 2.25, L = 'normalize(vec3(-.55, .62, .50))';
export function create(root) {
  const C = { A: rgb(.05, .02, .10), B: rgb(.19, .08, .33), C: rgb(.40, .20, .64), D: rgb(.80, .62, 1.) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(9);
  // Standing figure: flared cloak, wide shoulders, pointed hood. A wavy cut line sinks through it with a bright rim.
  const BU = { ...C, lv: { value: 2.3 } };
  const bmat = layer(BU, `varying vec3 v, w; void main(){ w = position; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float lv; varying vec3 v, w;
    void main(){ float cut = lv + (vn(vec2(atan(w.z, w.x) * 2.5, 1.), vec2(512.)) - .5) * .4; if (w.y > cut) discard;
      vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, ${L});
      float h = l < .2 ? .08 : l < .6 ? .28 : .45; if (cut - w.y < .12) h = .8; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const body = new THREE.Group(); root.add(body);
  const part = (geo, x, y, z, rx = 0) => { geo.rotateX(rx); geo.translate(x, y, z); const m = new THREE.Mesh(geo, bmat); m.renderOrder = 5; body.add(m); };
  part(new THREE.CylinderGeometry(.30, .52, 1.25, 7), 0, .62, 0);
  part(new THREE.CylinderGeometry(.56, .30, .42, 7), 0, 1.38, 0);
  part(new THREE.CylinderGeometry(0, .27, .62, 6), .05, 1.86, 0);
  for (const z of [-1, 1]) part(new THREE.CylinderGeometry(.12, .19, .85, 5), 0, 1.05, z * .6, z * .35);
  // Ground shadow: puddle, then a long spear that runs forward, then a splash pool
  const G = { ...C, p1: { value: 0 }, head: { value: 0 }, tail: { value: 0 }, sp: { value: 0 }, brk: { value: 0 } };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.6).rotateX(-Math.PI / 2).translate(1.4, .01, 0), layer(G,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float p1, head, tail, sp, brk; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float n = fbm(q * vec2(2.2, 3.4) + 2.), d = p1 - length(q * vec2(.9, 1.1)) + (n - .5) * .35;
      float u = (q.x - tail) / max(head - tail, .001);
      if (u > 0. && u < 1. && head > tail + .05) d = max(d, .5 * sqrt(clamp(u * 5., 0., 1.)) * pow(1. - u, .8) - abs(q.y) + (n - .5) * .14);
      d = max(d, sp - length((q - vec2(${END}, 0.)) * vec2(.85, 1.)) + (n - .5) * .5) - brk * (1.2 - n);
      if (d < 0.) discard;
      float h = d < .07 ? .05 : .28 + .24 * step(.66, fbm(vec2(q.x * .9 - head * 1.5, q.y * 6.)));
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  ground.renderOrder = 1; root.add(ground);
  // Two eyes riding in the shadow, near its point
  const E = { A: rgb(.35, .08, .02), B: rgb(.95, .55, .10), C: rgb(1., .88, .30), D: rgb(1., 1., .85) };
  const egeo = new THREE.IcosahedronGeometry(1, 1);
  const eyes = [-1, 1].map(z => { const g = new THREE.Group(); root.add(g);
    const m = new THREE.Mesh(egeo, layer(E, `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      `uniform vec3 A, B, C, D; varying vec3 n; void main(){ float l = dot(normalize(n), ${L}); gl_FragColor = vec4(ramp(A, B, C, D, l < 0. ? .4 : l < .5 ? .7 : .95), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
    const o = new THREE.Mesh(egeo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.0 + normal * .45, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 7; o.renderOrder = 6; g.add(o, m); g.userData.z = z; return g; });
  // Splash crown: pointed droplets leaning outward
  const SU = { ...C, k: { value: 0 } }, cgeo = new THREE.CylinderGeometry(0, .11, .5, 5).translate(0, .25, 0);
  const smat = layer(SU, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, ${L});
      gl_FragColor = vec4(ramp(A, B, C, D, l < .15 ? .1 : l < .55 ? .36 : .62), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const crown = Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * 6.283, m = new THREE.Mesh(cgeo, smat); m.renderOrder = 4; root.add(m); return { m, a, h: .7 + .6 * R() }; });
  const bits = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283 + .3, v = V(Math.cos(a) * .6, 2.2 + R(), Math.sin(a) * 1.2), s = .07 + .03 * R();
    return t => { const q = t - .60, n = q / .3; if (q < 0 || n > 1) return null; return { p: V(END + Math.cos(a) * .35 + v.x * q, .45 + v.y * q - 7 * q * q, Math.sin(a) * .35 + v.z * q), v: V(v.x, v.y - 14 * q, v.z), s: s * (1 - n * .4), len: s * 2, heat: .45 - n * .2 }; }; });
  const B = new Bits(root, bits, C);
  const Eu = new THREE.Euler();
  return t => {
    BU.lv.value = lerp(2.25, -.15, easeOut(t / .19, 1.3)); const w = 1 + .2 * clamp(t / .19); body.scale.set(w, 1, w); body.visible = t < .22;
    G.p1.value = .68 * easeOut(t / .16) * (1 - clamp((t - .30) / .12));
    G.head.value = lerp(.3, END, easeOut((t - .17) / .2, 2)); G.tail.value = t < .17 ? 0 : lerp(-.1, END - .1, clamp((t - .30) / .2) ** 1.6);
    G.sp.value = .75 * easeOut((t - .44) / .07) * (t > .44 ? 1 : 0); G.brk.value = clamp((t - .58) / .3) * 1.1;
    const len = G.head.value - G.tail.value, open = t > .2 && t < .5 && len > .8 ? Math.min(1, (t - .2) / .04, (.5 - t) / .04) : 0;
    eyes.forEach(g => { g.position.set(G.head.value - .62, .1, g.userData.z * .15); g.scale.set(.10, .075 * open + .001, .085); g.rotation.x = g.userData.z * .5; g.visible = open > .2; });
    crown.forEach(c => { const up = easeOut((t - .44) / .1, 2) * (1 - clamp((t - .60) / .12)); c.m.visible = up > .05;
      Eu.set(Math.sin(c.a) * .7, 0, -Math.cos(c.a) * .7); c.m.quaternion.setFromEuler(Eu); c.m.position.set(END + Math.cos(c.a) * (.3 + .25 * up), 0, Math.sin(c.a) * (.3 + .25 * up)); c.m.scale.set(1, c.h * up + .001, 1); });
    B.update(t);
  };
}
