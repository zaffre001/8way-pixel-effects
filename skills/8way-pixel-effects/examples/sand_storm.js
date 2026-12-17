import { THREE, layer, rgb } from '8way-pixel-effects';
// Sand storm: three low curved sheets of sand stream forward at different heights and speeds, torn by big gaps. Loops.
export const info = { title: 'Sand storm', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, center: [.9, .5, 0], time: i => i / 16 };
export function create(root) {
  const C = { A: rgb(.36, .18, .07), B: rgb(.74, .50, .24), C: rgb(.92, .74, .42), D: rgb(1., .94, .72) };
  const sheets = [
    { y: .1, w: 1.2, bend: .12, sp: 1, h: 0 },
    { y: .6, w: .85, bend: .18, sp: 2, h: .12 },
    { y: 1.1, w: .55, bend: .22, sp: 3, h: .24 }];
  const mats = sheets.map((s, k) => {
    const U = { ...C, T: { value: 0 } };
    const g = new THREE.PlaneGeometry(2.8, s.w * 2, 56, 16), p = g.attributes.position;
    // lay it flat, curl the sides up so it reads from every direction
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i) ; p.setXYZ(i, x + .9, s.y + (z / s.w) ** 2 * s.bend + Math.sin(x * 2 + k) * .06, z); }
    const m = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
      uniform vec3 A, B, C, D; uniform float T; varying vec2 q;
      void main(){ float sp = ${s.sp.toFixed(1)}, x = q.x * 4. - T * sp * 4.;
        float band = vn(vec2(x * .8, q.y * 5. + ${k}.), vec2(1e3, 5.)) , streak = vn(vec2(x * 1.5, q.y * 14.), vec2(1e3, 14.));
        float edge = min(q.x * 5., (1. - q.x) * 3.5) * .5 + .5 - abs(q.y - .5) * 2.4;
        float f = edge + (band - .5) * 1.6 + (streak - .5) * .9;
        if (f < .55) discard;
        gl_FragColor = vec4(ramp(A, B, C, D, clamp((f - .55) * 1.3 + streak * .3 + ${s.h.toFixed(2)}, 0., 1.)), 1.); }`));
    m.renderOrder = k; m.frustumCulled = false; root.add(m); return U; });
  return t => mats.forEach(U => { U.T.value = t; });
}
