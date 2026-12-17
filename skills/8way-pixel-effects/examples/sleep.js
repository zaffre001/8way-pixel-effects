import { THREE, layer, rgb, clamp, easeOut, lerp } from '8way-pixel-effects';
// Sleep: chunky 3D Z letters rise one after another over the head, growing and swaying, then fall apart into their three strokes. Loops.
export const info = { title: 'Sleep', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [.0, 2.55, 0], time: i => i / 16 };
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
  const C = { A: rgb(.12, .10, .36), B: rgb(.44, .50, .96), C: rgb(.76, .86, 1.), D: rgb(1., 1., 1.) };
  const hold = new THREE.Group(); hold.position.y = 1.75; root.add(hold);   // stays facing the screen in every direction, like a status mark should
  const bar = new THREE.BoxGeometry(.5, .14, .14), diag = new THREE.BoxGeometry(.66, .14, .14);
  const Zs = [0, 1, 2].map(k => { const g = new THREE.Group(); hold.add(g);
    const parts = [[bar, 0, .23, 0, [-.1, .6]], [diag, 0, 0, Math.atan2(.46, .42), [.15, 0]], [bar, 0, -.23, 0, [.1, -.6]]].map(([geo, x, y, r, d]) => { const m = solid(geo, C); m.position.set(x, y, 0); m.rotation.z = r; g.add(m); return { m, y, r, d }; });
    return { g, parts, ph: k / 3 }; });
  const Q = new THREE.Quaternion();
  return t => {
    hold.quaternion.copy(root.quaternion).invert(); hold.rotateX(-.45);
    Zs.forEach(z => { const n = (z.ph + t) % 1, grow = easeOut(n / .15, 2), br = clamp((n - .72) / .28);
      z.g.position.set(lerp(-.95, .95, n) + .18 * Math.sin(n * 6.28 * 2), lerp(-.1, 1.7, n), 0); z.g.rotation.set(0, .45 + .3 * Math.sin(n * 6.28), .25 * Math.sin(n * 6.28 + 1));
      const s = lerp(.75, 1.7, n) * grow; z.g.scale.setScalar(s); z.g.visible = n > .01;
      z.parts.forEach(p => { p.m.position.set(p.d[0] * br * 1.2, p.y + p.d[1] * br * .6, 0); p.m.rotation.z = p.r + br * p.d[0] * 4; p.m.scale.setScalar(1 - br * .7); p.m.U.k.value = n < .08 ? .3 : 0; }); });
  };
}
