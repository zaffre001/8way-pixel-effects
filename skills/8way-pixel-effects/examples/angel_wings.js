import { THREE, layer, rgb, clamp, easeOut, lerp, rng } from '8way-pixel-effects';
// Angel wings: two feathered wings unfold from the shoulders behind the caster, beat once, then shed their feathers.
export const info = { title: 'Angel wings', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [-.3, 1.9, 0], time: i => .02 + i * .05 };
const C = { A: rgb(.24, .20, .46), B: rgb(.76, .78, .93), C: rgb(.94, .95, 1.), D: rgb(1., 1., .94) };
const VS = `varying vec3 v, lp; void main(){ lp = position; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const CUT = `if (fade > 0. && fbm(lp.xy * 4. + lp.z * 3. + 5.) < fade) discard;`;
const FS = `uniform vec3 A, B, C, D; uniform float k, fade; varying vec3 v, lp; void main(){ ${CUT}
  vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
  float h = l < .12 ? .1 : l < .45 ? .36 : l < .8 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
// A lit solid with one tone per face and a dark back face one dot larger behind it.
function solid(parent, geo, C) {
  geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()), s = geo.boundingBox.getSize(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z);
  const U = { ...C, k: { value: 0 }, fade: { value: 0 } }, g = new THREE.Group(); g.position.copy(c);
  const m = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer(U, VS, `uniform vec3 A; uniform float fade; varying vec3 v, lp; void main(){ ${CUT} gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  o.scale.set(1 + .07 / Math.max(s.x, .05), 1 + .07 / Math.max(s.y, .05), 1 + .07 / Math.max(s.z, .05)); m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false;
  g.add(m, o); parent.add(g); g.U = U; return g;
}
export function create(root) {
  const F = [], R = rng(12), V = (...a) => new THREE.Vector3(...a);
  for (const s of [-1, 1]) {
    const out = V(-.8, .15, s).normalize(), nrm = V(0, 1, 0).cross(out).normalize();
    const rows = [[6, 2.0, 1.3, .42, 0], [4, 1.1, .9, .36, .18]];
    rows.forEach(([n, l0, l1, w, k], row) => { for (let j = 0; j < n; j++) { const f = j / (n - 1), L = lerp(l0, l1, f);
      const g = solid(root, new THREE.OctahedronGeometry(1, 0).scale(L / 2, w / 2, .16).translate(L / 2, 0, 0), C); g.U.k.value = k + .08;
      F.push({ g, s, out, nrm, f, row, L, a1: lerp(row ? 72 : 78, row ? 0 : -42, f) * Math.PI / 180, a0: lerp(-60, -100, f) * Math.PI / 180,
        drift: V(R() - .5, -.6 - R() * .6, s * (.3 + R() * .6)), d: .5 + R() * .12 }); } }); }
  const M = new THREE.Matrix4(), x = V(), y = V(), base = V();
  return t => {
    const open = easeOut(t / .32, 3), beat = Math.sin(clamp((t - .28) / .2) * Math.PI) * .22;
    F.forEach(p => { const a = lerp(p.a0, p.a1, open) - beat * (1 - p.f * .5);
      x.copy(p.out).multiplyScalar(Math.cos(a)).addScaledVector(V(0, 1, 0), Math.sin(a)).normalize(); y.crossVectors(p.nrm, x);
      M.makeBasis(x, y, p.nrm); p.g.quaternion.setFromRotationMatrix(M);
      base.set(-.22, 1.42, p.s * .16).addScaledVector(p.out, p.row ? .05 : .12);
      const q = Math.max(0, t - p.d), n = clamp(q / .26); base.addScaledVector(p.drift, q * 1.4);
      p.g.position.copy(base).addScaledVector(x, p.L / 2 * lerp(.55, 1, open) * (1 - n)); p.g.scale.setScalar(Math.max(1e-4, lerp(.55, 1, open) * (1 - n))); p.g.rotation.z += q * 4 * p.s; });
  };
}
