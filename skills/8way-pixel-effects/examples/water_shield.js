import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Water shield: a curved curtain of water pours down in front of the caster from a bright lip, splashing at its foot. Loops.
export const info = { title: 'Water shield', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, center: [.45, 1.0, 0], time: i => i / 16 };
export function create(root) {
  const U = { t: { value: 0 }, A: rgb(.02, .18, .36), B: rgb(.07, .50, .72), C: rgb(.42, .86, .94), D: rgb(.92, 1., .98) };
  const g = new THREE.CylinderGeometry(1.05, 1.15, 2.0, 40, 8, true, Math.PI / 2 - 1.1, 2.2).translate(0, 1.0, 0);
  const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float t; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){
      float n = vn(vec2(q.x * 16., q.y * 3. + t * 9.), vec2(16., 3.)), n2 = vn(vec2(q.x * 7. + 3., q.y * 2. + t * 6.), vec2(7., 2.));
      float side = min(q.x, 1. - q.x) * 9. - (1. - q.y) * 1.1 + n2 * .9;
      float b = min(side, .7 + (n - .5) * 1.3);
      if (b < .15) discard;
      float lip = smoothstep(.86, .97, q.y);
      float h = clamp(.25 + n * .55 + n2 * .15 + lip * .6 - smoothstep(.3, .0, side) * .3, 0., 1.);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  m.frustumCulled = false; root.add(m);
  const R = rng(3), V = (...a) => new THREE.Vector3(...a);
  const drops = Array.from({ length: 14 }, (_, i) => { const a = (R() - .5) * 2.0, ph = i / 14, v = V(Math.cos(a) * (.5 + R()), 1.2 + R() * 1.0, Math.sin(a) * (.5 + R()));
    return t => { const n = (ph + t) % 1, q = n * .45; if (n > .9) return null; const p = V(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15).addScaledVector(v, q); p.y -= 6 * q * q; if (p.y < 0) return null;
      return { p, v: V(v.x, v.y - 12 * q, v.z), s: .06, len: .1, heat: .85 - n * .4 }; }; });
  const B = new Bits(root, drops, U);
  return t => { U.t.value = t; B.update(t); };
}
