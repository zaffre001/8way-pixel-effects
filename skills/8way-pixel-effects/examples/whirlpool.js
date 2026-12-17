import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Whirlpool: foam spiral arms turn on the ground and sink into a dark centre, dragging bits of debris inward. Loops seamlessly.
export const info = { title: 'Whirlpool', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [0, -.1, 0], time: i => i / 16 };
const RAD = 1.55, DIP = .45, ARMS = 3;
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.02, .08, .18), B: rgb(.06, .32, .50), C: rgb(.30, .66, .78), D: rgb(.88, .98, 1.) };
  const g = new THREE.RingGeometry(.02, RAD, 96, 24).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)) / RAD; p.setY(i, -DIP * Math.max(0, 1 - r) ** 2.2); }
  const disc = new THREE.Mesh(g, layer(U, `varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec3 w;
    void main(){ float r = length(w.xz) / ${RAD.toFixed(2)}, a = atan(w.z, w.x) / 6.28318 + .5;
      float edge = vn(vec2(a * 12. + T * 12., r * 3.), vec2(12., 512.));
      if (r > .82 + edge * .2) discard;
      float s = fract(a * ${ARMS}. + log(r + .05) * 1.6 + T * ${ARMS}.);     // spiral, one arm passes per loop
      float arm = smoothstep(.0, .08, s) * smoothstep(.5, .3, s);
      float h = mix(.38, .78, arm) + (edge - .5) * .2;
      h = mix(h, .3, smoothstep(.75, .95, r));
      h *= smoothstep(.10, .32, r);                                    // dark eye
      if (r < .1) h = 0.;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)) * (r < .1 ? .7 : 1.), 1.); }`));
  disc.frustumCulled = false; disc.renderOrder = 1; root.add(disc);
  // Debris spiralling in and sinking
  const R = rng(12), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 9 }, (_, i) => { const ph = i / 9, a0 = R() * 6.28, s = .07 + R() * .04;
    return t => { const n = (ph + t) % 1, r = RAD * .8 * (1 - n * .88), a = a0 + n * 7, y = -DIP * (n * .88) ** 2.2 + .05;
      if (n > .9) return null; return { p: V(Math.cos(a) * r, y, Math.sin(a) * r), v: V(-Math.sin(a), 0, Math.cos(a)), s: s * (1 - n * .4), len: s * 2.4, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, bits, U);
  return t => { U.T.value = t; B.update(t); };
}
