import { THREE, layer, rgb, clamp, easeOut, lerp } from '8way-pixel-effects';
// Curse mark: a rune ring scrawls itself under the target while a spiked crimson eye opens above its head, stares, blinks shut and crumbles.
export const info = { title: 'Curse mark', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.35, 0], time: i => .02 + i * .047 };
export function create(root) {
  const U = { op: { value: 0 }, iris: { value: 0 }, fade: { value: 0 }, A: rgb(.20, .01, .08), B: rgb(.66, .06, .16), C: rgb(.98, .42, .22), D: rgb(1, .92, .52) };
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), layer(U,
    `varying vec2 q; void main(){ q = position.xy; vec4 c = modelViewMatrix * vec4(0., 2.55, 0., 1.); c.xy += position.xy; gl_Position = projectionMatrix * c; }`, /* glsl */`
    uniform float op, iris, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float x = q.x / 1.0, e = max(1. - x * x, 0.), up = op * .62 * e, lo = -op * .44 * e, h = -1.;
      float lid = .1 + .05 * e;
      if (abs(x) < 1.08) {
        if (q.y < up && q.y > lo) { vec2 c = q - vec2(0., (up + lo) * .5); float r = length(c * vec2(1., 1.));
          h = r < .36 ? (abs(c.x) < .07 * iris + .02 && abs(c.y) < .3 ? 0. : r < .26 ? .95 : .7) : .3; }
        else if (q.y < up + lid && q.y > lo - lid && e > .02) h = .5; }
      // spikes over the upper lid
      float a = atan(q.y + .3, q.x), r = length(q + vec2(0., .3)), k = abs(fract(a / .5236 + .5) - .5);
      if (h < 0. && q.y > up && a > .4 && a < 2.74 && r < .86 + .5 * op - k * 1.2 && k < .14 * (1. - (r - .6) * 1.2) && op > .2) h = .5;
      if (h < 0.) discard; if (fbm(q * 3.2) < fade * .8 + .1 * step(.01, fade)) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  eye.frustumCulled = false; eye.renderOrder = 5; root.add(eye);
  const G = { draw: { value: 0 }, fade: { value: 0 }, A: U.A, B: U.B, C: U.C, D: U.D };
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), layer(G,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float draw, fade; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x) / 6.2832 + .5; if (a > draw) discard;
      float ring = step(abs(r - 1.0), .07), rune = step(abs(r - .8), .1) * step(.5, fract(a * 9.)) * step(abs(fract(a * 18.) - .5), .3);
      float tick = step(abs(r - .62), .05);
      if (ring + rune + tick < .5) discard; if (fbm(q * 3.5 + 1.) < fade * .8 + .1 * step(.01, fade)) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, ring > .5 ? .62 : rune > .5 ? .42 : .3), 1.); }`));
  ring.position.y = .02; ring.renderOrder = 1; root.add(ring);
  return t => {
    G.draw.value = easeOut(t / .2, 2); const o = clamp((t - .14) / .14);
    const shut = clamp((t - .68) / .06); U.op.value = Math.max(0, easeOut(o, 3) * (1 + .12 * Math.sin(o * 9) * (1 - o)) * (1 - .85 * shut));
    U.iris.value = lerp(1.6, .7, clamp((t - .35) / .15)); U.fade.value = clamp((t - .64) / .13); G.fade.value = clamp((t - .6) / .16);
  };
}
