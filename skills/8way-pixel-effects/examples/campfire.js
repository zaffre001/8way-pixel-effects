import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Campfire: crossed logs on the ground with flames licking up between them and breaking into tongues. Loops seamlessly.
export const info = { title: 'Campfire', place: 'target', cell: 64, frames: 8, fps: 12, loop: true, center: [0, .55, 0], time: i => i / 8 };
export function create(root) {
  const R = rng(83), V = (...a) => new THREE.Vector3(...a);
  const W = { A: rgb(.16, .07, .04), B: rgb(.38, .20, .10), C: rgb(.60, .36, .18), D: rgb(.85, .58, .30) };
  const U = { A: rgb(.52, .12, .02), B: rgb(.97, .42, .05), C: rgb(1, .76, .18), D: rgb(1, 1, .76) };
  [0, 1.05, 2.1].forEach((a, i) => { const lg = new THREE.CylinderGeometry(.1, .11, 1.25, 6).rotateZ(Math.PI / 2);
    const l = solid(root, lg, W); l.rotation.set(0, a + .3, .18 * (i % 2 ? 1 : -1)); l.position.y = .12 + i * .05; l.k.value = -.05; });
  const T = 4, SEG = 5, F = flame(root, 1 + T * SEG, U, 6);
  const tg = Array.from({ length: T }, (_, j) => ({ a: j / T * 6.283 + .4, r: .12 + .1 * R(), h: .9 + .35 * R(), off: R() }));
  return t => {
    let k = 0; const P = t * 6.283;
    F.put(k++, V(0, .3, 0), [.3, .26, .3], .95);
    tg.forEach((g, j) => { for (let s = 0; s < SEG; s++) { const n = (s / SEG + g.off + t) % 1, sw = Math.sin(P * 2 + n * 4 + j) * .1 * n;
      const sz = .23 * (1 - n) ** .7; F.put(k++, V(Math.cos(g.a) * g.r * (1 - n) + sw, .3 + n * g.h, Math.sin(g.a) * g.r * (1 - n) + sw * .6), [n > .85 ? 0 : sz, sz * 1.4, sz], 1 - .55 * n); } });
    F.done();
  };
}

// Overlapping flame balls blended with MAX, so the hottest wins and they melt into one mass.
function flame(root, N, U, order = 5) {
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1.0 * pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; mesh.renderOrder = order; root.add(mesh);
  const M = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), S = new THREE.Vector3();
  return { put(i, p, s, h, q = Q0) { if (!(s[0] > .035)) { M.makeScale(0, 0, 0); } else M.compose(p, q, S.set(...s)); mesh.setMatrixAt(i, M); heat.setX(i, h); },
    done() { mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; } };
}

// A solid lit one tone per face, with a dark back face one dot thicker behind it as the outline.
function solid(parent, geo, C, grow = .036) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.Mesh(geo, layer({ ...C, k: { value: 0 } }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float h = l < .1 ? .12 : l < .45 ? .38 : l < .8 ? .62 : .82; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * ${grow}, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; g.add(o, m); g.k = m.material.uniforms.k; return g;
}
