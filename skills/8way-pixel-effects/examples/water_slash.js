import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Water slash: a band of water sweeps round the front; its lower edge sags into drips that fall away as drops while the band breaks.
export const info = { title: 'Water slash', place: 'caster', split: .95, cell: 128, frames: 16, fps: 20, loop: false, center: [0, .8, 0], time: i => .02 + i * .033 };
const SWING = .16, LIFE = .55, A0 = 115, A1 = -115, R = 1.45, COLS = 26, rad = Math.PI / 180;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, drip: { value: 0 }, A: rgb(.03, .12, .32), B: rgb(.10, .40, .82), C: rgb(.45, .80, 1.), D: rgb(.93, .98, 1.) };
  const band = new THREE.Group(); band.position.y = .95; band.rotation.x = -.22; band.rotation.z = .12; root.add(band);
  const NU = 140, NV = 16, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const f = i / NU, a = lerp(A0, A1, f) * rad, y = lerp(-.62, .2, j / NV), r = R + y * .25;
    p.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(f, y);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  band.add(new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float head, fade, drip; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){
      float f = q.x, back = head - f; if (back < 0.) discard;
      float k = clamp(f / max(head, .001), 0., 1.), w = mix(.12, .32, pow(k, .8)) * (1. - fade * .45);
      float n = fbm(vec2(f * 9., q.y * 4.));
      float b = 1. - abs(q.y) / w;
      float col = f * ${COLS}., c = floor(col), x = abs(fract(col) - .5) * 2.;
      float L = drip * (.12 + .38 * h21(vec2(c, 3.))) * k, y = -w - q.y;
      float d = 1. - x / mix(.55, .8, smoothstep(L - .1, L, y)) ; if (y < 0. || y > L + .04 || h21(vec2(c, 9.)) < .3) d = -1.;
      b = max(b, d);
      float sx = abs(fract(f * 5. + .1) - .5) * 2.; b = min(b, (1. - sx - fade * .75) * 4.);   // breaks into five chunky pieces
      if (fade > .98) b = -1.;
      if (b < 0.) discard;
      float h = clamp(.2 + b * .4 + (n - .4) * .4 + exp(-back * 4.) * .45 * (1. - fade) + smoothstep(.06, .0, abs(q.y - w * .4)) * .3, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`)));
  const Rr = rng(4), V = (...a) => new THREE.Vector3(...a);
  const drops = Array.from({ length: 6 }, (_, i) => { const f = .1 + .8 * (i + Rr()) / 6, a = lerp(A0, A1, f) * rad, b = .22 + Rr() * .2, s = .09 + Rr() * .03, o = V(Math.cos(a) * (R - .12), -.35 - Rr() * .2, Math.sin(a) * (R - .12));
    return t => { const q = t - b; if (q < 0 || q > .22) return null; const p = o.clone(); p.y -= 7 * q * q; return { p, v: V(0, -1, 0), s, len: s * 1.6 + q * .3, heat: .7 - q }; }; });
  const B = new Bits(band, drops, U);
  return t => { U.head.value = easeOut(t / SWING, 2); U.fade.value = clamp((t - .3) / (LIFE - .3)); U.drip.value = easeOut((t - .08) / .3, 2); B.update(t); };
}
