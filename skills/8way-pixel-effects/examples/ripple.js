import { THREE, layer, rgb } from '8way-pixel-effects';
// Ripple: three uneven rings spread across the ground from offset points, cross each other and break apart.
export const info = { title: 'Ripple', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 0, 0], time: i => .02 + i * .05 };
export function create(root) {
  const U = { t: { value: 0 }, A: rgb(.04, .15, .34), B: rgb(.12, .42, .78), C: rgb(.40, .78, .96), D: rgb(.90, .99, 1.) };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 4.1).rotateX(-Math.PI / 2), layer(U,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float t; uniform vec3 A, B, C, D; varying vec2 q;
    float ring(vec2 c, float t0, float seed){ float k = t - t0; if (k <= 0.) return -1.;
      vec2 d = q - c; float l = length(d); vec2 n = d / max(l, .001);
      float r = 1.45 * (1. - exp(-k * 3.2)) * (1. + (fbm(n * 1.3 + seed) - .5) * .35);
      float fade = clamp((k - .30) / .42, 0., 1.), w = .15 * (1. - fade * .35);
      float b = 1. - abs(l - r) / w;
      b -= fade * (.35 + 1.6 * fbm(q * 2.6 + seed));
      return b; }
    void main(){
      float r1 = ring(vec2(.0, .0), .0, 1.), r2 = ring(vec2(.38, .30), .09, 5.), r3 = ring(vec2(-.30, -.34), .18, 9.);
      float b = max(r1, max(r2, r3)); if (b < 0.) discard;
      float cross = step(0., r1) + step(0., r2) + step(0., r3);
      float h = clamp(.18 + b * .45 + (cross - 1.) * .32 + (fbm(q * 3.) - .5) * .2, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; root.add(m);
  return t => { U.t.value = t; };
}
