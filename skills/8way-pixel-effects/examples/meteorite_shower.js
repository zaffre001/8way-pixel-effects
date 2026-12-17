import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Four burning rocks fall one after another across the target area; each lands with a ring of fire and flying stone.
export const info = { title: 'Meteorite shower', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.05, 0], time: i => .02 + i * .045 };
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
  const R = rng(41), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.13, .07, .08), B: rgb(.36, .22, .20), C: rgb(.60, .38, .28), D: rgb(.98, .78, .44) };
  const F = { A: rgb(.48, .07, .04), B: rgb(.90, .30, .07), C: rgb(1., .68, .22), D: rgb(1., .97, .78) };
  const spots = [[.62, -.5, .1], [-.55, .5, .2], [.62, .6, .3], [-.6, -.55, .4]], FALL = .16, from = V(-.35, 1.0, -.2);
  const geo = new THREE.IcosahedronGeometry(1, 0), rocks = [], fire = [], bits = [];
  const U = { ...F, S: { value: spots.map(() => new THREE.Vector4()) } };
  spots.forEach(([x, z, land], i) => { const m = solid(root, geo, C); const P = V(x, .3, z); rocks.push({ m, P, land });
    for (let j = 0; j < 4; j++) { const s = .26 - j * .05;
      fire.push(t => { const q = (t - land + FALL) / FALL; if (q < 0 || q > 1) return null; const p = P.clone().addScaledVector(from, 1 - q + .3 + j * .13); return { p, v: from.clone().negate(), s, len: .3 + j * .05, heat: 1 - j * .22 }; }); }
    for (let j = 0; j < 3; j++) { const a = j / 3 * 6.28 + RR(0, 1), v = V(Math.cos(a) * RR(.5, 1.0), RR(1.6, 2.4), Math.sin(a) * RR(.5, 1.0)), s = RR(.13, .17), L = RR(.2, .26), hh = RR(.3, .9);
      bits.push(t => { const q = t - land, n = q / L; if (q < 0 || n > 1) return null; const p = P.clone().addScaledVector(v, q); p.y = Math.max(s * .5, p.y - 6 * q * q); return { p, v: V(v.x, v.y - 12 * q, v.z), s: s * (1 - n * .5), len: s * 1.8, heat: hh * (1 - n * .4) }; }); } });
  const Fb = new Bits(root, fire, F, undefined, { blendEquation: THREE.MaxEquation, depthTest: false }), Bb = new Bits(root, bits, F);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform vec4 S[4]; varying vec2 q;
    void main(){ float best = -1., h = 0.;
      for (int i = 0; i < 4; i++) { float age = S[i].z; if (age < 0. || age > 1.) continue; float d = length(q - S[i].xy), n = fbm((q - S[i].xy) * 5. + float(i) * 3.), r = .2 + .38 * sqrt(age);
        float f = min(1. - abs(d - r * .75) / (r * .45), 1.) + (n - .5) * .7 - age * 1.1; if (f > best) { best = f; h = (1. - age) * .8 + n * .3 - d * .4; } }
      if (best < .15) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, .0, 1.)), 1.); }`));
  ring.renderOrder = 1; root.add(ring);
  return t => { rocks.forEach((r, i) => { const q = t - r.land; let s = .5, p;
      if (q < -FALL) s = 0; else if (q < 0) p = r.P.clone().addScaledVector(from, -q / FALL); else { p = r.P; s = .5 * (1 - clamp((q - .2) / .18)); }
      r.m.visible = s > .03; if (p) r.m.position.copy(p); r.m.scale.setScalar(s); r.m.rotation.set(t * 9 + i, t * 5, 0); r.m.userData.k.value = q < .06 ? .35 : 0;
      U.S.value[i].set(r.P.x, r.P.z, q / .42, 0); });
    Fb.update(t); Bb.update(t); };
}
