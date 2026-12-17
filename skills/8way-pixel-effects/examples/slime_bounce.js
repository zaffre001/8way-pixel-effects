import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Slime shot: a glossy green blob bounces along, squashing flat on landing and stretching tall as it leaps, flinging two drops.
export const info = { title: 'Slime bounce', place: 'projectile', cell: 64, frames: 8, fps: 12, loop: true, center: [0, .6, 0], time: i => i / 8 };
export function create(root) {
  const C = { A: rgb(.04, .20, .12), B: rgb(.20, .62, .26), C: rgb(.52, .90, .36), D: rgb(.94, 1, .78) };
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const body = new THREE.Mesh(geo, layer(C, `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 n;
    void main(){ float l = dot(normalize(n), normalize(vec3(-.55, .62, .5)));
      float h = l < -.1 ? .12 : l < .35 ? .40 : l < .86 ? .62 : .97; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const line = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.0 + normal * .09, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  body.renderOrder = 3; line.renderOrder = 2; const g = new THREE.Group(); g.add(body, line); root.add(g);
  // A puddle that spreads under the blob only while it is squashed on the ground
  const U = { ...C, k: { value: 0 } };
  const splat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec2 q; void main(){ float r = length(q * vec2(.8, 1.)), a = atan(q.y, q.x), n = vn(vec2(a * 1.4, 0.), vec2(8.8, 1.));
      float f = k * (.62 + n * .18) - r; if (f < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, f > .1 ? .3 : .12), 1.); }`));
  splat.renderOrder = 1; root.add(splat);
  const V = (...a) => new THREE.Vector3(...a);
  const drops = [-1, 1].map(s => t => { const n = t % 1; if (n < .06 || n > .5) return null; const q = n - .04;
    return { p: V(-.15, .12 + 2.2 * q - 5 * q * q, s * (.32 + 1.1 * q)), v: V(-.2, 2.2 - 10 * q, s), s: .075, len: .12, heat: .6 }; });
  const B = new Bits(root, drops, C);
  return t => { const n = t % 1, imp = Math.max(0, 1 - Math.min(n, 1 - n) / .16), a = clamp((n - .1) / .8), hop = 4 * a * (1 - a);
    const sy = 1 - .5 * imp + .22 * Math.sin(Math.PI * 2 * n) * (n < .5 ? 1 : -.5) * (1 - imp), sx = 1 / Math.sqrt(sy), r = .40;
    g.scale.set(r * sx, r * sy, r * sx); g.position.set(0, r * sy + .7 * hop, 0); g.rotation.z = -.25 * Math.sin(Math.PI * 2 * n);
    U.k.value = .72 * imp; B.update(t); };
}
