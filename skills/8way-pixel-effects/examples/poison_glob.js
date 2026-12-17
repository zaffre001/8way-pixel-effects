import { THREE, Bits, layer, rgb } from '8way-pixel-effects';
// Poison glob: a wobbling slime drop flies forward while bubbles rise and pop inside it and strings of slime stretch and drip off its belly. Loops.
export const info = { title: 'Poison glob', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.12, -.28, 0], time: i => i / 8 };
const WOB = /* glsl */`uniform float T;
vec3 wob(vec3 p){ float k = 6.2832 * T;
  p.x *= p.x < 0. ? 1.5 : 1.;                     // tail stretched backward
  p.yz *= 1. - clamp(-p.x, 0., 1.) * .45;
  p += normalize(p + 1e-4) * (.05 * sin(p.y * 7. + k * 2.) + .04 * sin(p.z * 8. - k + p.x * 5.));
  p.y *= 1. + .08 * sin(k * 2.); p.x *= 1. - .06 * sin(k * 2.);
  return p; }`;
const L = 'normalize(vec3(-.55, .62, .50))';
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.05, .13, .09), B: rgb(.18, .52, .27), C: rgb(.46, .84, .34), D: rgb(.88, 1., .70) };
  const geo = new THREE.IcosahedronGeometry(.46, 4);
  const body = new THREE.Mesh(geo, layer(U, WOB + `varying vec3 n; void main(){ vec3 p = wob(position); n = normalize(mat3(modelViewMatrix) * normalize(p)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    `uniform vec3 A, B, C, D; varying vec3 n; void main(){ float l = dot(normalize(n), ${L});
      float h = l < -.1 ? .14 : l < .38 ? .40 : l < .80 ? .64 : .93; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const line = new THREE.Mesh(geo, layer(U, WOB + `void main(){ vec3 p = wob(position); p += normalize(p) * .04; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  body.renderOrder = 2; line.renderOrder = 1; root.add(line, body);
  // Bubbles rising inside, drawn through the body
  const bub = [[-.20, .16], [.10, -.18], [-.45, .02], [.22, .12], [-.05, -.02]];
  const bg = new THREE.IcosahedronGeometry(1, 2), bm = new THREE.InstancedMesh(bg, layer(U, `varying vec3 n; void main(){ n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying vec3 n; void main(){ vec3 m = normalize(n); float h = m.z < .3 ? .55 : dot(m, ${L}) > .55 ? 1. : .80; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthTest: false }), bub.length);
  bm.frustumCulled = false; bm.renderOrder = 5; root.add(bm);
  // Strings stretching from the belly, then breaking into falling drops
  const V = (...a) => new THREE.Vector3(...a), anc = [[-.30, .14], [-.02, -.16], [.20, .08], [-.56, -.04]];
  const str = anc.map(([x, z], i) => t => { const n = (i / anc.length + t) % 1, y = -.36 + Math.abs(x) * .12;
    if (n < .55) { const len = .05 + .16 * n / .55; return { p: V(x, y - len, z), v: V(0, -1, 0), s: .065, len, heat: .5 }; }
    const m = (n - .55) / .45, p = V(x - m * .45, y - .4 - .3 * m * m, z); return { p, v: V(-.4, -1, 0), s: .07 * (1 - m * .3), len: .08, heat: .55 }; });
  const B = new Bits(root, str, U); B.mesh.renderOrder = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => { U.T.value = t;
    bub.forEach(([x, z], i) => { const n = (i / bub.length + t) % 1, r = n > .86 ? 0 : .07 + .05 * Math.sin(Math.PI * n * .9);
      M.compose(V(x * (1 - n * .3), -.28 + .56 * n, z), Q, V(r, r, r)); bm.setMatrixAt(i, M); });
    bm.instanceMatrix.needsUpdate = true; B.update(t); };
}
