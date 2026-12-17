import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Black hole: a pitch-dark ball wrapped in a tilted, blazing accretion ring that spins and swallows bits drawn in from around it. Loops.
export const info = { title: 'Black hole', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, split: 1.0, center: [0, 1.0, 0], time: i => i / 16 };
export function create(root, fwd) {
  const Y = 1.0, TAU = Math.PI * 2, V = (...a) => new THREE.Vector3(...a), R = rng(4);
  const U = { T: { value: 0 }, A: rgb(.32, .04, .10), B: rgb(.86, .28, .10), C: rgb(1, .68, .26), D: rgb(1, .97, .84) };
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.52, 3), layer({ A: rgb(.02, .01, .04), B: rgb(.16, .05, .26), C: rgb(.48, .22, .78) },
    `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C; varying vec3 n; void main(){ float r = 1. - n.z; gl_FragColor = vec4(r > .78 ? C : r > .55 ? B : A, 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  ball.position.y = Y; ball.renderOrder = 2; root.add(ball);
  // Keep the ring tilt fixed in screen space so it reads the same in every direction.
  const hold = new THREE.Group(); hold.rotation.y = -Math.atan2(-fwd.z, fwd.x); hold.position.y = Y; root.add(hold);
  const disk = new THREE.Group(); disk.rotation.set(-.12, 0, -.28); hold.add(disk); disk.updateMatrix(); hold.updateMatrix(); const DM = hold.matrix.clone().multiply(disk.matrix);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.68, 1.62, 128, 6).rotateX(-Math.PI / 2), layer(U,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x) / 6.2832 + .5;
      float n = vn(vec2(a * 10. - T * 2., r * 3.), vec2(10., 512.)), s = vn(vec2(a * 24. - T * 4. + r * 4., r * 9.), vec2(24., 512.));
      float edge = 1. - (r - .68) / .94; if (edge + (n - .5) * .7 < .18) discard;
      float h = edge * .85 + (s - .5) * .55 + .08; if (r < .82) h = 1.;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: false, depthTest: true }));
  ring.renderOrder = 3; disk.add(ring);
  // Bits spiralling in along the ring plane
  const bits = Array.from({ length: 14 }, (_, i) => { const ph = i / 14, a0 = R() * TAU, up = (R() - .5) * .5, s = .05 + .03 * R();
    return t => { const n = (ph + t) % 1; if (n > .86) return null; const r = 2.0 - 1.45 * n ** .7, a = a0 + n * 4.2;
      const p = V(Math.cos(a) * r, up * (1 - n), Math.sin(a) * r).applyMatrix4(DM);
      return { p, v: V(-Math.sin(a), 0, Math.cos(a)).transformDirection(DM), s, len: .1 + .14 * n, heat: .35 + .6 * n }; }; });
  const B = new Bits(root, bits, U);
  return t => { U.T.value = t; ball.scale.setScalar(1 + .04 * Math.sin(t * TAU * 2)); B.update(t); };
}
