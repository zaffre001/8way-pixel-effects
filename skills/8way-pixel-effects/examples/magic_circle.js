import { THREE, layer, rgb } from '8way-pixel-effects';
// A glowing magic circle on the ground: an outer ring of rune blocks and an inner ring turn in opposite directions around a fixed star.
export const info = { title: 'Magic circle', place: 'caster', cell: 128, frames: 16, fps: 12, loop: true, center: [0, .1, 0], time: i => i / 16 };
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.20, .05, .36), B: rgb(.52, .20, .88), C: rgb(.86, .55, 1.), D: rgb(1., .92, 1.) };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    float band(float r, float a, float b){ return step(a, r) * step(r, b); }
    float glyphs(float r, float ang, float n, float per, float r0, float r1){   // blocky runes in n sectors, pattern repeats every per sectors
      float s = ang / 6.2832 * n, id = mod(floor(s), per), u = fract(s), v = (r - r0) / (r1 - r0);
      if (v < 0. || v > 1. || u < .12 || u > .88) return 0.;
      vec2 c = floor(vec2((u - .12) / .76 * 3., v * 2.)), f = fract(vec2((u - .12) / .76 * 3., v * 2.));
      if (f.x < .12 || f.y < .14) return 0.;
      return step(.35, h21(vec2(id * 7. + c.x, c.y + 3.)));
    }
    void main(){
      float r = length(q), a = atan(q.y, q.x) + 3.1416, pi2 = 6.2832;
      float outer = band(r, 1.50, 1.62) + band(r, 1.08, 1.17);
      float g1 = glyphs(r, mod(a - T * pi2 * .25, pi2), 12., 3., 1.21, 1.46);       // outer ring: 3 of 12 sectors per loop
      float inner = band(r, .82, .91) + band(r, .30, .37);
      float g2 = glyphs(r, mod(a + T * pi2 * .25, pi2), 8., 2., .48, .76);        // inner ring turns the other way
      vec2 p = q; float st = 0.;
      for (int i = 0; i < 2; i++){ float th = float(i) * .7854; vec2 w = mat2(cos(th), sin(th), -sin(th), cos(th)) * p; st += step(abs(max(abs(w.x), abs(w.y)) - .27), .045); }
      st *= step(r, .5);
      float on = max(max(outer, inner), max(max(g1, g2), st)); if (on < .5) discard;
      float wave = .5 + .5 * sin(a * 2. - T * pi2 * 2.);
      float h = .30 + .22 * wave + .25 * max(g1, g2) + .15 * st + .12 * band(r, 1.53, 1.59);
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  m.frustumCulled = false; root.add(m);
  return t => { U.T.value = t; };
}
