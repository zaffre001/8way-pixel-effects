import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Bubble shot: a big hollow wobbling water bubble with a thick rim and bright highlight flies forward, trailed by three small bubbles. Loops seamlessly.
export const info = { title: 'Bubble shot', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.3, 0, 0], time: i => i / 8 };
export function create(root) {
  const C = { A: rgb(.05, .18, .40), B: rgb(.18, .56, .88), C: rgb(.56, .90, 1.), D: rgb(1., 1., 1.) };
  // Only a thick rim and the highlight are drawn, so the middle stays open
  const mat = hollow => layer({ ...C }, `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 n;
    void main(){ float rim = 1. - n.z, hi = dot(n, normalize(vec3(-.5, .55, .67)));
      if (hi > .9) { gl_FragColor = vec4(D, 1.); return; }
      if (rim < ${hollow}) discard;
      float h = rim > .88 ? .0 : rim > .6 ? .36 : .62;
      if (n.x > .3 && n.y < -.2 && rim < .6) h = .88;                // lower right reflection
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { side: THREE.FrontSide });
  const body = new THREE.Mesh(new THREE.SphereGeometry(.6, 32, 20), mat('.3'));
  body.frustumCulled = false; body.renderOrder = 3; root.add(body);
  const R = rng(4), trail = Array.from({ length: 3 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mat('.0')); m.frustumCulled = false; m.renderOrder = 2; root.add(m);
    return { m, ph: i / 3, z: (R() - .5) * .6, y: (R() - .5) * .4, s: .15 + R() * .04 }; });
  return t => { const w = Math.sin(t * Math.PI * 4), w2 = Math.cos(t * Math.PI * 2);
    body.scale.set(1 + .09 * w, 1 - .08 * w + .03 * w2, 1 - .05 * w2);
    trail.forEach(b => { const n = (b.ph + t) % 1, s = b.s * (1 - n * .5); b.m.position.set(-.62 - n * .45, b.y + Math.sin(n * 6.28 + b.z * 9) * .06, b.z * (1 + n * .5)); b.m.scale.setScalar(s); b.m.visible = n < .9; }); };
}
