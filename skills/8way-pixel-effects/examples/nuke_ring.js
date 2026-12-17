import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Shock ring: a dome of pressure swells from the blast point, a hard dust ring races out along the ground, and rocks are lifted and dropped.
export const info = { title: 'Shock ring', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .45, 0], time: i => .02 + i * .046 };
export function create(root) {
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), TAU = Math.PI * 2;
  const P = { T: { value: 0 }, A: rgb(.10, .20, .36), B: rgb(.42, .64, .86), C: rgb(.80, .93, 1.), D: rgb(1., 1., 1.) };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, Math.PI / 2), layer(P, `varying float e; varying vec3 o; void main(){ o = position; e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying float e; varying vec3 o;
    void main(){ if (e < 0.) discard; float n = fbm(vec2(atan(o.z, o.x) * 2.5, o.y * 5. - T * 6.)), fade = clamp((T - .34) / .4, 0., 1.);
      float shell = .9 - e + (n - .5) * .25 - fade * .55, cap = 0.;
      if (shell < 0. && cap < .5) discard; if (n < fade * .9) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.35 + shell * 1.2 + (n - .5) * .3 - fade * .2, 0., 1.)), 1.); }`));
  dome.renderOrder = 4; root.add(dome);
  const G = { T: { value: 0 }, A: rgb(.24, .12, .05), B: rgb(.60, .38, .18), C: rgb(.88, .70, .42), D: rgb(1., .94, .78) };
  const ring = new THREE.Mesh(new THREE.RingGeometry(.84, 1., 72, 1).rotateX(-Math.PI / 2), layer(G, `varying vec3 o; void main(){ o = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec3 o;
    void main(){ float r = length(o.xz), a = atan(o.z, o.x), n = fbm(vec2(a * 4., r * 3.)), fade = clamp((T - .4) / .35, 0., 1.);
      float k = (r - .84) / .16; if (k + (n - .5) * .5 < .1 || n < fade) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(k * .75 + (n - .5) * .4 + .15 - fade * .2, 0., 1.)), 1.); }`));
  ring.position.y = .02; ring.renderOrder = 2; root.add(ring);
  // Flash at the blast point
  const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), layer(P, `varying float e; void main(){ e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, .5 + .5 * e), 1.); }`));
  fl.renderOrder = 5; root.add(fl);
  const RING = t => 1.75 * easeOut(t / .42, 2.4);
  const rocks = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU + RR(-.15, .15), r0 = RR(.6, 1.5), born = .42 * (1 - Math.pow(1 - r0 / 1.75, 1 / 2.4)), v = V(Math.cos(a) * RR(.4, 1), RR(2.2, 3.6), Math.sin(a) * RR(.4, 1)), s = RR(.07, .12), life = RR(.4, .55), h = RR(.2, .6);
    return t => { const q = t - born, n = q / life; if (q < 0 || n > 1) return null; const p = V(Math.cos(a) * r0, .05, Math.sin(a) * r0).addScaledVector(v, q); p.y = Math.max(.05, p.y - 6 * q * q); return { p, v: V(v.x, v.y - 12 * q, v.z), s: s * (1 - n * .5), len: s * 1.6, heat: h }; }; });
  const B = new Bits(root, rocks, { A: rgb(.14, .08, .05), B: rgb(.40, .26, .15), C: rgb(.64, .48, .30), D: rgb(.85, .74, .55) }, new THREE.DodecahedronGeometry(1, 0));
  return t => { P.T.value = G.T.value = t;
    const rd = 1.75 * easeOut(t / .36, 2.2); dome.scale.set(rd, rd * .75, rd); const rg = RING(t); ring.scale.set(rg, 1, rg);
    const f = .45 * (1 - clamp(t / .14)); fl.scale.setScalar(Math.max(1e-4, f)); fl.position.y = .35; B.update(t); };
}
