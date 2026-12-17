import { THREE, layer, rgb, clamp, lerp } from '8way-pixel-effects';
// Slow: heavy segmented rings sink and sag down the body while fat drops fall from them; at the ground the rings break into chunks. Loops.
export const info = { title: 'Slow', place: 'target', cell: 128, frames: 16, fps: 14, loop: true, center: [0, .9, 0], time: i => i / 16 };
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
  const C = { A: rgb(.10, .06, .22), B: rgb(.36, .26, .62), C: rgb(.62, .56, .88), D: rgb(.92, .90, 1.) };
  const NS = 6, arc = Math.PI * 2 / NS * .86;
  // One arc of the ring, centred on its own origin so it can shrink in place
  const seg = new THREE.TorusGeometry(.95, .14, 5, 5, arc).rotateZ(-arc / 2).translate(-.95, 0, 0).rotateX(Math.PI / 2);
  const drop = new THREE.LatheGeometry([[0, -.2], [.12, -.13], [.14, -.02], [.07, .1], [0, .22]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
  const rings = [0, 1].map(k => ({ ph: k / 2, segs: Array.from({ length: NS }, (_, i) => { const m = solid(seg, C); root.add(m); return { m, a: (i + k * .5) / NS * Math.PI * 2 }; }) }));
  const drops = Array.from({ length: 4 }, (_, i) => { const m = solid(drop, C); root.add(m); return { m, ph: i / 4 + .12, a: i * 2.4 + .4 }; });
  return t => {
    rings.forEach(r => { const n = (r.ph + t) % 1, y = lerp(1.75, .05, n ** 1.4), rad = lerp(.86, 1.12, n), die = clamp((n - .8) / .2);
      r.segs.forEach((s, i) => { const sag = .3 * n * (1 + Math.sin(s.a * 2 + r.ph * 6.28)) * (1 - die);
        s.m.position.set(Math.cos(s.a) * rad * 1.06, y - sag, Math.sin(s.a) * rad * 1.06); s.m.rotation.set(0, -s.a, 0);
        const sc = (rad / .95) * (1 - die * .75) * clamp(n / .08); s.m.scale.set(sc * (1 - die * .3), sc * lerp(1, .6, n), sc); s.m.visible = sc > .15; s.m.U.k.value = -n * .12; }); });
    drops.forEach(d => { const n = (d.ph + t) % 1, y = lerp(1.6, 0, n * n), land = clamp((n - .85) / .15);
      d.m.position.set(Math.cos(d.a) * 1.25, y, Math.sin(d.a) * 1.25); d.m.scale.set(1.5 + land, 1.6 * clamp(n / .1) * (1 - land * .8), 1.5 + land); d.m.visible = land < .9 && n > .02; });
  };
}
