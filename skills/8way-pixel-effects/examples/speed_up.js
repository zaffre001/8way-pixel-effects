import { THREE, layer, rgb, clamp, lerp } from '8way-pixel-effects';
// Speed up: thick chevrons pointing forward stream backward past the feet in three lanes, shrinking away behind. Loops.
export const info = { title: 'Speed up', place: 'target', cell: 128, frames: 16, fps: 20, loop: true, center: [-.15, .35, 0], time: i => i / 16 };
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
  const C = { A: rgb(.02, .24, .20), B: rgb(.12, .72, .46), C: rgb(.55, 1., .55), D: rgb(.95, 1., .82) };
  // Chevron in the ground plane pointing +X, given height so it never turns into a line
  const sh = new THREE.Shape([[.32, 0], [-.10, .44], [-.34, .44], [.08, 0], [-.34, -.44], [-.10, -.44]].map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const list = [];
  [[-.7, 0, .0], [0, 1, .36], [.7, 2, .7]].forEach(([z, k, off]) => { for (let i = 0; i < 2; i++) { const m = solid(geo, C); root.add(m); list.push({ m, z, ph: i / 2 + off / 2, big: k === 1 ? 1.15 : .9 }); } });
  return t => {
    list.forEach(c => { const n = (c.ph + t) % 1, x = lerp(1.25, -1.55, n), grow = clamp(n / .12), die = clamp((n - .72) / .28);
      const s = c.big * grow * (1 - die * .8); c.m.visible = s > .2; c.m.position.set(x, .04 + .12 * Math.sin(n * Math.PI), c.z);
      c.m.rotation.set(0, 0, .12); c.m.scale.set(s, s * 1.3, s); c.m.U.k.value = n < .1 ? .25 : -die * .2; });
  };
}
