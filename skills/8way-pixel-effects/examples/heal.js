import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Heal: a green glow spreads over the floor while thick plus signs pop up one after another, rise and shrink away.
export const info = { title: 'Heal', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .05 };
const C = { A: rgb(.04, .24, .14), B: rgb(.18, .68, .30), C: rgb(.58, .94, .42), D: rgb(.94, 1., .82) };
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
const merge = gs => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gs.flatMap(x => [...x.toNonIndexed().attributes.position.array]), 3)); return g; };
export function create(root) {
  const U = { ...C, grow: { value: 0 }, fade: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float grow, fade; varying vec2 q;
    void main(){ float r = length(q), n = fbm(q * 2.6 + 3.), R = 1.3 * grow;
      float f = 1. - r / max(R, .01) + (n - .5) * .5, rim = smoothstep(.3, .05, f);
      f -= fade * 1.5 * (1.2 - n); if (f < .05 || R < .05) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.02 + n * .22 + rim * .5 * (1. - fade), 0., 1.)), 1.); }`));
  floor.renderOrder = 1; floor.frustumCulled = false; root.add(floor);
  const R = rng(7), P = [];
  for (let i = 0; i < 5; i++) { const a = i * 2.5 + .6, r = .55 + .3 * R();
    const g = solid(root, merge([new THREE.BoxGeometry(.54, .18, .18), new THREE.BoxGeometry(.18, .54, .18)]), C);
    P.push({ g, x: Math.cos(a) * r, z: Math.sin(a) * r, b: .03 + i * .08, y0: .4 + R() * .4, sz: .95 + .3 * R() }); }
  const Q = new THREE.Quaternion(), cam = new THREE.Vector3(), E = new THREE.Euler(), face = new THREE.Quaternion();
  return t => {
    root.getWorldQuaternion(Q); cam.set(0, Math.sin(.7), Math.cos(.7)).applyQuaternion(Q.invert()); face.setFromEuler(E.set(-Math.asin(cam.y), Math.atan2(cam.x, cam.z) + .45, 0, 'YXZ'));
    U.grow.value = easeOut(t / .2); U.fade.value = clamp((t - .5) / .28);
    P.forEach(p => { const q = t - p.b, n = q / .44, on = q >= 0 && n <= 1;
      const s = on ? easeOut(q / .06, 2) * (1 + .3 * Math.exp(-q * 20)) * Math.min(1, (1 - n) / .3) : 0;
      p.g.scale.setScalar(Math.max(s, 1e-4) * p.sz); p.g.position.set(p.x, p.y0 + easeOut(clamp(n), 2) * 1.0, p.z); p.g.quaternion.copy(face);
      p.g.U.k.value = q < .06 ? .45 : .22; p.g.U.fade.value = clamp((n - .72) / .28) * .5; });
  };
}
