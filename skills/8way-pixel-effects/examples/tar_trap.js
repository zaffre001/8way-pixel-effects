import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Tar trap: a glossy black pool spreads under the target while tapering arms rise from it, curl inward to grab, and sink back, over and over.
export const info = { title: 'Tar trap', place: 'target', cell: 128, frames: 16, fps: 14, loop: true, center: [0, .6, 0], time: i => i / 16 };
// A tapered tube along f(u); the radius is stored so the shader can grow the arm from its root
function tube(f, r0, r1, N = 24, S = 7) { const p = [], nr = [], uu = [], rr = [], ix = [], T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= N; i++) { const u = i / N, c = f(u), r = r0 + (r1 - r0) * u; T.subVectors(f(Math.min(1, u + .01)), f(Math.max(0, u - .01))).normalize(); A.crossVectors(T, X).normalize(); B.crossVectors(T, A);
    for (let j = 0; j <= S; j++) { const a = j / S * 6.2832, n = A.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); p.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nr.push(n.x, n.y, n.z); uu.push(u); rr.push(r);
      if (i < N && j < S) { const q = i * (S + 1) + j, b = q + S + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
  g.setAttribute('u', new THREE.Float32BufferAttribute(uu, 1)); g.setAttribute('rr', new THREE.Float32BufferAttribute(rr, 1)); g.setIndex(ix); return g; }
export function create(root) {
  const R = rng(3), C = { A: rgb(.03, .02, .05), B: rgb(.11, .09, .15), C: rgb(.42, .36, .52), D: rgb(.88, .84, .96) };
  const LIGHT = `float l = dot(normalize(n), normalize(vec3(-.55, .62, .5)));`;
  const arms = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283 + R() * .5, d = .55 + .35 * R(), H = .95 + .5 * R(), ca = Math.cos(a), sa = Math.sin(a);
    const f = u => new THREE.Vector3(ca * d * (1 - .75 * u * u), H * Math.sin(u * 1.9) / Math.sin(1.9) + .0, sa * d * (1 - .75 * u * u));
    const U = { ...C, L: { value: 0 } };
    const m = new THREE.Mesh(tube(f, .21, .06), layer(U, `attribute float u, rr; uniform float L; varying vec3 n;
      void main(){ n = normalize(normalMatrix * normal); float k = clamp((L - u) / .15, 0., 1.); vec3 c = position - normal * rr; gl_Position = projectionMatrix * modelViewMatrix * vec4(c + normal * rr * k, 1.); }`,
      `uniform vec3 A, B, C, D; varying vec3 n; void main(){ ${LIGHT} gl_FragColor = vec4(ramp(A, B, C, D, l < -.2 ? .3 : l < .35 ? .55 : l < .8 ? .72 : .97), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
    m.frustumCulled = false; m.renderOrder = 3; root.add(m); return { U, ph: i / 6 * 2 % 1 }; });
  // The pool: flat, with glossy streaks that drift round
  const P = { ...C, T: { value: 0 } };
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(P, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float T; varying vec2 q;
    void main(){ float r = length(q * vec2(1., 1.15)), a = atan(q.y, q.x) / 6.2832, e = vn(vec2(a * 10. + T * 10., 0.), vec2(10., 1.));
      if (r > 1.15 + (e - .5) * .35 + .04 * sin(T * 12.566 + a * 25.)) discard;
      float s = vn(vec2(a * 8. - T * 8., r * 3.), vec2(8., 512.)), h = s > .78 ? .3 : r > 1.02 + (e - .5) * .35 ? .22 : .05;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  pool.renderOrder = 1; root.add(pool);
  return t => { P.T.value = t; arms.forEach(a => { const n = (a.ph + t) % 1; a.U.L.value = n < .35 ? n / .35 * 1.15 : n < .55 ? 1.15 : n < .85 ? 1.15 * (1 - (n - .55) / .3) : -.2; }); };
}
