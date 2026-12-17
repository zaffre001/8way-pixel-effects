import { THREE, layer, rgb, clamp, lerp } from '8way-pixel-effects';
// Confused: a thick spiral spins above the head while three solid question marks circle round it, bobbing and wobbling. Loops.
export const info = { title: 'Confused', place: 'target', cell: 128, frames: 16, fps: 14, loop: true, center: [0, 2.35, 0], time: i => i / 16 };
function solid(geo, col, out = .036) {
  const U = { ...col, k: { value: 0 } }, g = new THREE.Group();
  const f = new THREE.Mesh(geo, layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
     float h = l < .12 ? .14 : l < .45 ? .4 : l < .8 ? .66 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: col.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * ${out}; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  f.renderOrder = 3; o.renderOrder = 2; f.frustumCulled = o.frustumCulled = false; g.add(o, f); g.U = U; return g;
}
export function create(root) {
  const Y = { A: rgb(.38, .20, .04), B: rgb(.96, .74, .14), C: rgb(1., .94, .44), D: rgb(1., 1., .88) };
  const P = { A: rgb(.30, .04, .26), B: rgb(.84, .24, .68), C: rgb(1., .58, .88), D: rgb(1., .94, 1.) };
  const hold = new THREE.Group(); hold.position.y = 2.25; root.add(hold);   // the mark looks the same from every direction
  // Flat spiral tube, two turns
  const pts = []; for (let i = 0; i <= 48; i++) { const f = i / 48, a = f * Math.PI * 4, r = lerp(.08, .62, f); pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  const spiral = solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, .085, 6), Y); hold.add(spiral);
  // Question mark: a hooked tube and a chunky dot
  const hook = new THREE.CatmullRomCurve3([[-.17, .27], [-.12, .41], [0, .46], [.14, .40], [.17, .27], [.08, .15], [0, .08], [0, -.04]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const qm = [0, 1, 2].map(k => { const g = new THREE.Group(), a = solid(new THREE.TubeGeometry(hook, 24, .065, 6), P), d = solid(new THREE.BoxGeometry(.14, .14, .14), P);
    d.position.y = -.2; g.add(a, d); hold.add(g); return { g, a, d, k }; });
  return t => {
    hold.quaternion.copy(root.quaternion).invert();
    const T = t * Math.PI * 2;
    spiral.rotation.set(0, -T, 0); spiral.rotation.order = 'ZXY'; spiral.rotation.x = .9; spiral.position.y = .1;
    qm.forEach(q => { const a = T + q.k / 3 * Math.PI * 2, s = 1.55 + .12 * Math.sin(T * 2 + q.k);
      q.g.position.set(Math.cos(a) * 1.05, .05 + .14 * Math.sin(T * 2 + q.k * 2), Math.sin(a) * .5); q.g.rotation.set(-.3, .35 * Math.sin(T + q.k), .25 * Math.sin(T * 2 + q.k));
      q.g.scale.setScalar(s); q.a.U.k.value = q.d.U.k.value = Math.sin(a) > .6 ? .12 : 0; });
  };
}
