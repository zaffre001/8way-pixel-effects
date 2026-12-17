import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Fountain: a jet climbs from one spout and spills into six arcs of water that fall outward into a rippling pool. Loops.
export const info = { title: 'Fountain', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [0, .75, 0], time: i => i / 16 };
const TOP = 1.3, VY = 1.4, G = 6, VR = 1.25, TF = .95;
export function create(root) {
  const U = { t: { value: 0 }, A: rgb(.04, .20, .40), B: rgb(.12, .55, .82), C: rgb(.50, .88, .98), D: rgb(.95, 1., 1.) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(2);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(.07, .12, TOP, 10, 6, true).translate(0, TOP / 2, 0), layer(U,
    `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform float t; uniform vec3 A, B, C, D; varying vec2 q; void main(){ float n = vn(vec2(q.x * 4., q.y * 4. - t * 12.), vec2(4., 4.)); gl_FragColor = vec4(ramp(A, B, C, D, .4 + n * .5), 1.); }`));
  jet.frustumCulled = false; root.add(jet);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.55, 48).rotateX(-Math.PI / 2), layer(U,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float t; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float l = length(q); float w = sin(l * 9. - t * 6.2832 * 2.), n = fbm(q * 2.5);
      if (l > 1.45 + (n - .5) * .2) discard;
      float h = .12 + smoothstep(.5, 1., w) * .3 * smoothstep(1.4, .4, l) + smoothstep(1.2, 1.4, l) * .25;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  pool.frustumCulled = false; root.add(pool);
  const list = [];
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + .3; for (let i = 0; i < 13; i++) { const ph = i / 13, s = .06 + .02 * R();
    list.push(t => { const n = (ph + t) % 1, q = n * TF, p = V(Math.cos(a) * VR * q, TOP + VY * q - G / 2 * q * q, Math.sin(a) * VR * q); if (p.y < 0) return null;
      return { p, v: V(Math.cos(a) * VR, VY - G * q, Math.sin(a) * VR), s, len: .17, heat: .85 - n * .45 }; }); } }
  for (let i = 0; i < 4; i++) { const ph = i / 4; list.push(t => { const n = (ph + t) % 1; return { p: V(0, TOP + .05 + n * .2, 0), v: V(0, 1, 0), s: .12 - n * .05, len: .14, heat: 1 }; }); }
  const B = new Bits(root, list, U);
  return t => { U.t.value = t; B.update(t); };
}
