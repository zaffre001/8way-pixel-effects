import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Parry: two short golden arcs cross like clashing blades while a bright ring bursts outward unevenly and breaks.
export const info = { title: 'Parry', place: 'target', cell: 128, frames: 8, fps: 18, loop: false, center: [-.2, 1.1, 0], time: i => .01 + i * .032 };
export function create(root) {
  const R = rng(53), V = (...a) => new THREE.Vector3(...a);
  const U = { A: rgb(.30, .16, .04), B: rgb(.86, .62, .14), C: rgb(1., .90, .46), D: rgb(1., 1., .92), T: { value: 0 }, fade: { value: 0 } };
  const W = { A: rgb(.12, .18, .36), B: rgb(.48, .70, 1.), C: rgb(.82, .94, 1.), D: rgb(1., 1., 1.), T: U.T, fade: { value: 0 }, grow: { value: 0 } };
  const g = new THREE.Group(); g.position.y = 1.1; g.position.x = -.25; root.add(g);
  // Arcs: thick partial tori crossing in an X, sweeping in from their tails
  const arcMat = layer(U, `varying float a; void main(){ a = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float T, fade; varying float a;
    void main(){ if (a > T) discard; if (vn(vec2(a * 6. + 1., 0.), vec2(512.)) < fade * 1.2 - .1) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.45 + a * .55 - fade * .4, 0., 1.)), 1.); }`);
  [[.7, .3], [-.7, -.3]].forEach(([r, y]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.0, .17, 6, 24, 1.6), arcMat);
    const p = new THREE.Group(); p.rotation.order = 'YXZ'; p.rotation.set(.35, Math.PI / 2 + y, r + 2.35); p.add(m); g.add(p); });
  // Uneven ring: radius pushed out unevenly per angle, nearly flat and tilted so it reads from every side
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .18, 6, 64), layer(W, `uniform float grow; varying float a; void main(){ a = atan(position.y, position.x);
      float bump = .85 + .12 * sin(a * 3. + 1.) + .07 * sin(a * 5. + 2.); vec3 p = position; p.xy *= grow * bump; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float fade; varying float a; void main(){ if (vn(vec2(a * 2.2 + 9., 0.), vec2(512.)) < fade * 1.2 - .1) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.95 - fade * .6, 0., 1.)), 1.); }`));
  ring.rotation.x = -Math.PI / 2 + .22; g.add(ring);
  // A few sparks where the arcs cross
  const sp = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.28 + .4, v = V(-.6, Math.sin(a), Math.cos(a)).normalize().multiplyScalar(2.6 + R());
    return t => { const n = (t - .05) / .2; if (n < 0 || n > 1) return null; return { p: v.clone().multiplyScalar((1 - Math.exp(-5 * (t - .05))) / 5), v, s: .09, len: .16 * (1 - n * .5), heat: 1 - n * .5 }; }; });
  const B = new Bits(g, sp, U);
  return t => { U.T.value = easeOut(t / .07, 2); U.fade.value = clamp((t - .14) / .18); W.grow.value = .25 + .95 * easeOut(clamp((t - .03) / .24), 2.5); W.fade.value = clamp((t - .13) / .22); B.update(t); };
}
