import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Lava pool: dark crust plates drift slowly over bright molten seams while domes of lava swell and pop. Loops seamlessly.
export const info = { title: 'Lava pool', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [0, .1, 0], time: i => i / 16 };
export function create(root) {
  const C = { A: rgb(.12, .05, .07), B: rgb(.38, .12, .10), C: rgb(1., .45, .05), D: rgb(1., .90, .40) };
  const R = rng(13), V = (...a) => new THREE.Vector3(...a);
  // Pool: Voronoi plates whose seams glow; the plates circle a little so the loop closes
  const U = { ...C, T: { value: 0 } };
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.0, 48).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float T; varying vec2 q;
    void main(){ float a = atan(q.y, q.x), r = length(q * vec2(1., 1.1));
      float edge = 1.55 + (vn(vec2(a * 2.5 + 20., 3.), vec2(15.7, 512.)) - .5) * .45; if (r > edge) discard;
      vec2 p = (q + vec2(cos(T * 6.2832), sin(T * 6.2832)) * .14 * (1. - r / 1.8)) * 1.35; vec2 i = floor(p); float f1 = 9., f2 = 9.; vec2 id;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(x, y); vec2 o = c + .2 + .6 * vec2(h21(c), h21(c + 31.)); float d = length(p - o);
        if (d < f1) { f2 = f1; f1 = d; id = c; } else if (d < f2) f2 = d; }
      float seam = f2 - f1, rim = smoothstep(edge - .22, edge - .02, r), crust = .09 + r * .07;   // more crust toward the rim
      float h = seam < crust ? .98 - seam * 2. : (seam < crust + .07 ? .42 : .14 + .12 * h21(id)) ;
      if (rim > .5) h = min(h, .2 + h21(id) * .1);
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  pool.renderOrder = 1; root.add(pool);
  // Bubbles: bright domes, the hotter one wins, swelling then popping
  const N = 5, geo = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const dome = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ float k = e > .8 ? 1. : e > .45 ? .78 : .45; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * k, 0., 1.)), 1.); }`, { depthWrite: true }), N);
  dome.frustumCulled = false; dome.renderOrder = 3; root.add(dome);
  const bub = Array.from({ length: N }, (_, i) => { const a = i * 2.4 + R(), r = .25 + .8 * R(); return { p: V(Math.cos(a) * r, 0, Math.sin(a) * r), ph: i / N, s: .3 + .12 * R() }; });
  const sp = []; bub.forEach(b => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + b.ph * 5, v = V(Math.cos(a) * .9, 2.2, Math.sin(a) * .9);
    sp.push(t => { const n = (b.ph + t) % 1, q = (n - .72) * 1.33; if (q < 0 || q > .3) return null; const p = V(b.p.x, .15, b.p.z).addScaledVector(v, q); p.y -= 5 * q * q; return { p, v: V(v.x, v.y - 10 * q, v.z), s: .07, len: .1, heat: .95 - q * 2 }; }); } });
  const B = new Bits(root, sp, C);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    U.T.value = t;
    bub.forEach((b, i) => { const n = (b.ph + t) % 1, s = n < .72 ? b.s * Math.pow(n / .72, .7) : 0; M.compose(b.p, Q, V(s, s * .75, s)); if (s < .07) M.makeScale(0, 0, 0); dome.setMatrixAt(i, M); heat.setX(i, .7 + n * .35); });
    dome.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
