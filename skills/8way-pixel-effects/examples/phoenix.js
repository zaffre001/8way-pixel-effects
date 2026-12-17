import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Phoenix: a faceted fire bird flies forward, its broad wings beating down and forward while a flaming tail streams behind. Loops seamlessly.
export const info = { title: 'Phoenix', place: 'projectile', cell: 128, frames: 8, fps: 14, loop: true, center: [-.35, .1, 0], time: i => i / 8 };
export function create(root) {
  const U = { A: rgb(.45, .05, .06), B: rgb(.93, .33, .07), C: rgb(1., .72, .18), D: rgb(1., .97, .74) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(4);
  const LIT = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
    gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .12 ? .12 : l < .45 ? .36 : l < .8 ? .56 : .8) + k, 0., 1.)), 1.); }`;
  const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const OUT = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .04; gl_Position = projectionMatrix * m; }`;
  // Each solid part: one tone per face plus a dark back face a dot wider
  const solid = (geo, parent, k = 0) => {
    const a = new THREE.Mesh(geo, layer({ ...U, k: { value: k } }, VS, LIT, { depthWrite: true, side: THREE.FrontSide }));
    const b = new THREE.Mesh(geo, layer({ A: U.A }, OUT, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .55, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    a.renderOrder = 4; b.renderOrder = 3; a.frustumCulled = b.frustumCulled = false; parent.add(a, b); return a; };
  const bird = new THREE.Group(); root.add(bird);
  solid(new THREE.SphereGeometry(1, 7, 5).scale(.5, .2, .2), bird);
  const head = new THREE.Group(); head.position.set(.5, .14, 0); bird.add(head);
  solid(new THREE.SphereGeometry(.17, 6, 4), head, .1);
  solid(new THREE.ConeGeometry(.07, .2, 4).rotateZ(-Math.PI / 2).translate(.22, -.02, 0), head, .2);
  solid(new THREE.ConeGeometry(.08, .34, 4).rotateZ(.9).translate(-.12, .2, 0), head, -.05);   // crest
  // Wings: an extruded feathered outline, span along Z
  const wing = s => { const pts = [[.28, 0], [.18, .5], [.02, .95], [-.2, 1.45], [-.32, 1.2], [-.3, 1.05], [-.44, .92], [-.38, .7], [-.5, .56], [-.36, .3], [-.3, 0]];
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y * s))); const g = new THREE.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, .045, 0);
    const piv = new THREE.Group(); piv.position.set(.05, .06, .12 * s); bird.add(piv); solid(g, piv); return piv; };
  const wr = wing(-1), wl = wing(1);
  // Tail: three long feathers fanned behind
  const tail = new THREE.Group(); tail.position.set(-.45, 0, 0); bird.add(tail);
  [-.35, 0, .35].forEach((a, i) => { const sh = new THREE.Shape([[0, -.07], [-.6, -.13], [-.95, 0], [-.6, .13], [0, .07]].map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false }).rotateX(Math.PI / 2).rotateY(a).translate(0, -.04 * i, 0); solid(g, tail, i === 1 ? .05 : -.08); });
  // Flame streaming from the tail: balls, the hotter one wins
  const N = 14, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const fl = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.1 + pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation }), N);
  fl.frustumCulled = false; fl.renderOrder = 2; root.add(fl);
  const F = Array.from({ length: N }, (_, i) => ({ ph: i / N, a: R() * 6.28, z: (R() - .5) * .5 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    const w = Math.PI * 2 * t, flap = Math.sin(w);
    wr.rotation.x = -flap * .85; wl.rotation.x = flap * .85;      // up and down
    wr.rotation.y = wl.rotation.y = 0; wr.rotation.z = wl.rotation.z = 0;
    const fwd = Math.cos(w) * .35; wr.rotation.y = -fwd; wl.rotation.y = fwd;   // sweep forward on the down stroke
    bird.position.y = .15 + flap * .08; tail.rotation.z = flap * .12;
    F.forEach((b, i) => { const n = (b.ph + t) % 1, s = .2 * (1 - n) + .03;
      M.compose(V(-.95 - n * .9, bird.position.y - .05 + Math.sin(n * 6 + b.a) * .12, b.z * (1 + n)), Q, V(s * 1.3, s, s)); if (s < .07) M.makeScale(0, 0, 0); fl.setMatrixAt(i, M); heat.setX(i, .95 - n * .5); });
    fl.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
