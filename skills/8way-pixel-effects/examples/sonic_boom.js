import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Sonic boom: three nested vapour shells flare open backward from a point, a thick shock ring stands round the tip with a short needle ahead, then the shells tear into cloud pieces.
export const info = { title: 'Sonic boom', place: 'caster', cell: 128, frames: 8, fps: 18, loop: false, center: [1.75, .9, 0], time: i => .02 + i * .04 };
const Y = .9, TIP = 2.55;
export function create(root) {
  const C = { A: rgb(.12, .22, .40), B: rgb(.56, .72, .88), C: rgb(.86, .94, 1.), D: rgb(1., 1., 1.) };
  const vs = `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  // Shells: paraboloids (rounded nose, wide open mouth) with a torn trailing rim. Outer shells are collars: their front is cut open.
  const shells = [[0, .95, .55, 0], [.30, 1.25, .86, .22], [.62, 1.55, 1.12, .36]].map(([back, len, rad, cut], k) => {
    const pts = Array.from({ length: 14 }, (_, j) => { const f = j / 13; return new THREE.Vector2(rad * Math.sqrt(f) + .001, -len * f); });
    const U = { ...C, fade: { value: 0 }, cut: { value: cut }, seed: { value: k * 3.7 } };
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28).rotateZ(-Math.PI / 2), layer(U, vs, /* glsl */`
      uniform vec3 A, B, C, D; uniform float fade, cut, seed; varying vec2 q;
      void main(){ float n = fbm(vec2(q.x * 9. + seed, q.y * 3.5 + seed)), m = vn(vec2(q.x * 14. + seed, 2.), vec2(14., 512.));
        if (q.y < cut) discard;
        float end = .62 + m * .38 - fade * .55; if (q.y > end) discard;   // ragged trailing rim, eaten from the back
        if (n < .26 + fade * .62) discard;                             // tears open
        float h = (gl_FrontFacing ? .5 : .2) + (n - .5) * .4 + (1. - q.y) * .18 - float(${k}) * .06;
        if (end - q.y < .1) h = gl_FrontFacing ? .9 : .55;            // bright lip on each shell keeps the three layers apart
        gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, .02, .98)), 1.); }`));
    m.position.set(TIP - back, Y, 0); m.frustumCulled = false; m.renderOrder = 4 - k; root.add(m);
    return { m, U, k }; });
  // Thick shock ring standing round the tip
  const RU = { ...C, fade: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .2, 8, 36).rotateY(Math.PI / 2).rotateZ(.7), layer(RU, vs, /* glsl */`
    uniform vec3 A, B, C, D; uniform float fade; varying vec2 q;
    void main(){ float n = vn(vec2(q.x * 7., .5), vec2(7., 512.)); if (n < fade * 1.1 - .1) discard;
      float s = cos(q.y * 6.283); gl_FragColor = vec4(ramp(A, B, C, D, clamp(.45 + s * .3 + (1. - fade) * .2, 0., 1.)), 1.); }`));
  ring.position.set(TIP - .2, Y, 0); ring.frustumCulled = false; ring.renderOrder = 6; root.add(ring);
  // Short needle ahead of the tip
  const NU = { ...C, fade: { value: 0 } };
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0, .075, .7, 6).rotateZ(-Math.PI / 2).translate(.35, 0, 0), layer(NU, vs, `
    uniform vec3 A, B, C, D; uniform float fade; varying vec2 q; void main(){ if (q.y < fade) discard; gl_FragColor = vec4(ramp(A, B, C, D, .7 + .3 * q.y), 1.); }`));
  needle.position.set(TIP + .02, Y, 0); needle.frustumCulled = false; needle.renderOrder = 7; root.add(needle);
  // Torn cloud pieces peeling off the shells
  const R = rng(4), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 + .3, k = i % 3, x = TIP - .5 - k * .45, r = .45 + .3 * k, v = V(-1.2 - R(), Math.sin(a) * 1.4, Math.cos(a) * 1.4), s = .12 + .05 * R(), b = .11 + .03 * R();
    return t => { const q = t - b, n = q / .2; if (q < 0 || n > 1) return null; return { p: V(x + v.x * q, Y + Math.sin(a) * r + v.y * q, Math.cos(a) * r + v.z * q), v, s: s * (1 - n * .5), len: s * 1.5 * (1 - n * .3), heat: .62 - n * .25 }; }; });
  const B = new Bits(root, bits, C, new THREE.IcosahedronGeometry(1, 0));
  return t => {
    shells.forEach(({ m, U, k }) => { const g = easeOut((t - .01 - k * .015) / .07, 2); m.visible = g > .05; m.scale.set(.3 + .7 * g, .35 + .65 * g, .35 + .65 * g); U.fade.value = clamp((t - .12 + k * .02) / .17); });
    const r = lerp(.3, .62, easeOut((t - .01) / .1)); ring.scale.setScalar(r); RU.fade.value = clamp((t - .13) / .16);
    needle.scale.set(easeOut(t / .05), 1, 1); NU.fade.value = clamp((t - .14) / .12);
    B.update(t);
  };
}
