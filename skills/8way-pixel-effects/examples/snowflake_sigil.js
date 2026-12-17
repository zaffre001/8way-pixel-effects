import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Snowflake sigil: a large six-armed snowflake with side branches grows outward on the ground, glints, then breaks into chunks from the tips inward.
export const info = { title: 'Snowflake sigil', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .1, 0], time: i => .02 + i * .046 };
export function create(root) {
  const U = { grow: { value: 0 }, fade: { value: 0 }, glint: { value: 0 }, A: rgb(.17, .12, .42), B: rgb(.42, .46, .90), C: rgb(.74, .84, 1.), D: rgb(1., 1., 1.) };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2).translate(0, .02, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float grow, fade, glint; uniform vec3 A, B, C, D; varying vec2 q;
    float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
    void main(){
      float r = length(q), a = atan(q.y, q.x), s = 1.0472, fa = abs(mod(a + s * .5, s) - s * .5);
      vec2 p = vec2(cos(fa), sin(fa)) * r; float R = 1.85 * grow;
      float d = seg(p, vec2(0.), vec2(R, 0.)) - mix(.12, .075, clamp(p.x / 1.85, 0., 1.));
      for (int i = 0; i < 2; i++) { float bx = (i == 0 ? .62 : 1.18) * grow, L = (i == 0 ? .5 : .38) * grow;
        d = min(d, seg(p, vec2(bx, 0.), vec2(bx, 0.) + vec2(.5, .866) * L) - .075); }
      d = min(d, abs(length(p) - .4 * grow) - .07);
      d = min(d, seg(p, vec2(R - .1, 0.), vec2(R - .28, .17)) - .07);
      float cell = vn(floor(q * 3.2) + .5, vec2(512.)), brk = fade * 1.25 - (1. - r / 1.9) * .6 - cell * .55;
      if (d > 0. || brk > .25) discard;
      float core = clamp(-d / .06, 0., 1.), h = (core < .4 ? .02 : .3 + core * .4) + glint * smoothstep(.35, 0., abs(r - glint * 2.2)) * .35 - fade * .15;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  m.frustumCulled = false; root.add(m);
  return t => { U.grow.value = easeOut(t / .3, 3); U.glint.value = clamp((t - .2) / .3); U.fade.value = clamp((t - .3) / .46); };
}
