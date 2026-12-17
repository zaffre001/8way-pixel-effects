import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Vacuum pull: four fat comma-shaped streams spiral into a dark point ahead, dragging chunks with them, then the point snaps shut with a small ring.
export const info = { title: 'Vacuum pull', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.4, .78, 0], time: i => .02 + i * .045 };
const PULL = .48, RD = 1.4, K = 2.8;
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a), R = rng(9);
  const U = { A: rgb(.12, .05, .26), B: rgb(.40, .26, .78), C: rgb(.72, .64, 1.), D: rgb(.97, .94, 1.), rh: { value: RD }, spin: { value: 0 }, rad: { value: 0 }, brk: { value: 0 } };
  // The swirl lies in a plane tipped back from the ground, so it opens up from every side
  const P = V(1.4, .85, 0), n = V(.3, .95, 0).normalize(), e1 = V(n.y, -n.x, 0), e2 = V(0, 0, 1);
  const plane = new THREE.Group(); plane.matrixAutoUpdate = false; plane.matrix.makeBasis(e1, e2, n).setPosition(P); root.add(plane);
  const arms = edge => layer(U, `varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float rh, spin; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x), best = 9., k = 0.;
      for (int i = 0; i < 4; i++) { float th = float(i) * 1.5708 + spin;
        float w = .03 + .16 * pow(clamp(r / ${RD.toFixed(2)}, 0., 1.), 1.6) + ${edge};
        float d = mod(a - th - ${K.toFixed(2)} * (1. - r / ${RD.toFixed(2)}) + 3.1416, 6.2832) - 3.1416, m = r < rh && r > .1 ? abs(d) * r / sqrt(1. + pow(r * ${(K / RD).toFixed(3)}, 2.)) / w : 9.;
        float ah = th + ${K.toFixed(2)} * (1. - rh / ${RD.toFixed(2)}), wh = (.03 + .16 * pow(rh / ${RD.toFixed(2)}, 1.6)) * 1.02 + ${edge};
        m = min(m, length(q - rh * vec2(cos(ah), sin(ah))) / wh);              // round comma head
        if (m < best) { best = m; k = r / max(rh, .01); } }
      if (best > 1.) discard;
      ${edge === '0.' ? 'float h = clamp(.12 + k * .4 + (1. - best) * .22, 0., 1.); gl_FragColor = vec4(ramp(A, B, C, D, h), 1.);' : 'gl_FragColor = vec4(A * .7, 1.);'} }`, { depthTest: false });
  const disc = new THREE.CircleGeometry(RD * 1.25, 96);
  const top = new THREE.Mesh(disc, arms('0.')), under = new THREE.Mesh(disc, arms('.035'));
  under.position.z = -.05; top.renderOrder = 3; under.renderOrder = 2; plane.add(under, top);
  // The dark point: black centre with a bright rim
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), layer(U, `varying float e; void main(){ e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float e; void main(){ gl_FragColor = vec4(e > .5 ? A * .45 : e > .25 ? B : D, 1.); }`, { depthTest: false, side: THREE.FrontSide }));
  core.position.copy(P); core.renderOrder = 6; root.add(core);
  // Small ring when it snaps shut
  const ring = new THREE.Mesh(new THREE.CircleGeometry(.8, 48), layer(U, `varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float rad, brk; varying vec2 q; void main(){ float r = length(q); if (abs(r - rad) > .06 || vn(vec2(atan(q.y, q.x) * 1.3 + 4., 0.), vec2(512.)) < brk) discard; gl_FragColor = vec4(r > rad ? C : D, 1.); }`, { depthTest: false }));
  ring.renderOrder = 7; plane.add(ring);
  // Four chunks dragged inward along the swirl
  const at = (r, th, up) => P.clone().addScaledVector(e1, Math.cos(th) * r).addScaledVector(e2, Math.sin(th) * r).addScaledVector(n, up);
  const chunks = Array.from({ length: 4 }, (_, i) => { const th0 = i * 1.5708 + .8, r0 = 1.45 + R() * .25, s = .13 + R() * .04;
    return t => { const r = r0 * (1 - easeOut(t / PULL, 1.6) * .95); if (r < .18) return null; const th = th0 + K * 1.1 * (1 - r / r0);
      return { p: at(r, th, .1), v: at(r - .1, th + .3, .1).sub(at(r, th, .1)), s: s * (.45 + .55 * r / r0), len: s * 1.5, heat: .92 }; }; });
  const B = new Bits(root, chunks, U); B.mesh.renderOrder = 5;
  return t => {
    const f = clamp(t / PULL), rh = RD * (1 - .9 * f ** 1.6); U.rh.value = t < PULL ? rh : 0; U.spin.value = f * 2.4 + Math.max(0, t - PULL) * 20;
    top.visible = under.visible = t < PULL;
    const snap = clamp((t - PULL) / .06); core.scale.setScalar(t < PULL ? .14 + .14 * easeOut(f) : .28 * (1 - snap)); core.visible = snap < 1;
    const rq = clamp((t - PULL - .03) / .2); ring.visible = rq > 0 && rq < 1; U.rad.value = .2 + .45 * easeOut(rq); U.brk.value = rq * 1.05 - .3; B.update(t);
  };
}
