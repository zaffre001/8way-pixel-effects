import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Rain: thick slanted streaks fall over the area and each one leaves a widening ring ripple where it lands. Loops seamlessly.
export const info = { title: 'Rain', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [-.12, .6, 0], time: i => i / 16 };
const N = 10, FALL = .45, TOP = 1.5;
export function create(root) {
  const U = { A: rgb(.10, .16, .34), B: rgb(.34, .48, .78), C: rgb(.64, .80, .96), D: rgb(.94, .98, 1.) };
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), dir = V(.32, -1, .1).normalize();
  const drops = Array.from({ length: N }, (_, i) => { const a = R() * 6.28, r = Math.sqrt(R()) * 1.1; return { ph: (i + R() * .5) / N, x: Math.cos(a) * r, z: Math.sin(a) * r * .9 }; });
  // Ripples: one ground shader draws a ring per landed drop
  const ripple = Array.from({ length: N }, () => new THREE.Vector4());
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), layer({ ...U, P: { value: ripple } }, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform vec4 P[${N}]; varying vec2 q;
    void main(){ float h = -1.;
      for (int i = 0; i < ${N}; i++) { vec4 p = P[i]; if (p.w <= 0.) continue; float d = length((q - p.xy) * vec2(1., 1.)), w = .11 * (.5 + .5 * p.w);
        if (abs(d - p.z) < w) h = max(h, .3 + .5 * p.w);
        if (p.z > .2 && abs(d - p.z * .45) < w * .8) h = max(h, .25 + .3 * p.w); }
      if (h < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  ground.renderOrder = 1; root.add(ground);
  const L = dir.clone().multiplyScalar(-TOP / dir.y);
  const streaks = drops.map(d => t => { const n = (d.ph + t) % 1; if (n > FALL) return null; const k = n / FALL;
    const p = V(d.x, 0, d.z).addScaledVector(L, -(1 - k)); p.addScaledVector(dir, -.2); if (p.y < .1) return null;
    return { p, v: dir, s: .13, len: .55, heat: .55 + .35 * k }; });
  const B = new Bits(root, streaks, U);
  return t => { drops.forEach((d, i) => { const n = (d.ph + t) % 1, k = (n - FALL) / (1 - FALL);
      if (k < 0) ripple[i].set(0, 0, 0, 0); else ripple[i].set(d.x, d.z, .1 + .3 * Math.sqrt(k), 1 - k * .75); });
    B.update(t); };
}
