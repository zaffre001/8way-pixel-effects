import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Murder of crows: black crows burst outward from the caster in a fan, flapping, then fly off shrinking into the distance.
export const info = { title: 'Crow flight', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.45, 1.1, 0], time: i => .02 + i * .04 };
// Flat-toned solid with a dark back face one dot thicker behind it. Light fixed at the top left of the screen.
const solid = (geo, P, o = {}) => {
  const sm = geo.clone(), p = sm.attributes.position, n = sm.attributes.normal, acc = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(key(i), a); }
  sm.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => { const a = acc.get(key(i)), l = Math.hypot(...a) || 1; return a.map(x => x / l); }).flat(), 3));
  const U = { ...P, k: { value: o.k || 0 }, clip: { value: -9 } };
  const VS = w => `varying vec3 v; varying float wy; void main(){ vec4 m = modelMatrix * vec4(position + normal * ${w}, 1.); wy = m.y; v = (viewMatrix * m).xyz; gl_Position = projectionMatrix * viewMatrix * m; }`;
  const body = new THREE.Mesh(geo, layer(U, VS('0.'), `uniform vec3 A, B, C, D; uniform float k, clip; varying vec3 v; varying float wy;
    void main(){ if (wy < clip) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .12 ? .14 : l < .45 ? .38 : l < .8 ? .62 : .86) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: o.side ?? THREE.FrontSide }));
  const line = new THREE.Mesh(sm, layer(U, VS((o.ow ?? .04).toFixed(3)), `uniform vec3 A; uniform float clip; varying float wy; varying vec3 v; void main(){ if (wy < clip) discard; gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  body.renderOrder = 3; line.renderOrder = 2; body.frustumCulled = line.frustumCulled = false;
  const g = new THREE.Group(); g.add(line, body); g.U = U; return g;
};
export function create(root) {
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const P = { A: rgb(.03, .03, .07), B: rgb(.13, .13, .24), C: rgb(.30, .33, .52), D: rgb(.72, .78, 1.) };
  const Y = { A: rgb(.25, .10, .02), B: rgb(.75, .55, .12), C: rgb(.95, .82, .30), D: rgb(1., 1., .7) };
  const wingS = new THREE.Shape([[.14, 0], [-.2, 0], [-.42, .62], [-.12, .52], [.06, .3]].map(p => new THREE.Vector2(...p)));
  const wingG = new THREE.ExtrudeGeometry(wingS, { depth: .06, bevelEnabled: false }).translate(0, 0, -.03).rotateX(Math.PI / 2);
  const crows = [];
  for (let i = 0; i < 5; i++) { const f = i / 4, ang = lerp(-2.1, 2.1, f) + RR(-.1, .1), d = RR(1.25, 1.4), y = [.6, 1.6, .9, 1.7, .7][i], b = [.06, 0, .12, .03, .09][i];
    const c = new THREE.Group(); root.add(c);
    const add = (geo, pal, pos, sc, par = c) => { const g = solid(geo, pal); g.position.set(...pos); g.scale.set(...sc); par.add(g); return g; };
    add(new THREE.OctahedronGeometry(1, 0), P, [0, 0, 0], [.34, .15, .15]); add(new THREE.IcosahedronGeometry(.13, 0), P, [.32, .07, 0], [1, 1, 1]);
    add(new THREE.ConeGeometry(.05, .16, 4).rotateZ(-Math.PI / 2), Y, [.48, .05, 0], [1, 1, 1]); add(new THREE.BoxGeometry(.24, .05, .2), P, [-.36, .02, 0], [1, 1, 1]);
    const wl = new THREE.Group(), wr = new THREE.Group(); c.add(wl, wr); add(wingG, P, [0, 0, 0], [1, 1, 1], wr); add(wingG, P, [0, 0, 0], [1, 1, -1], wl);
    const C = { c, wl, wr, ang, d, y, b, ph: R() * 6.28 }; crows.push(C);
  }
  return t => {
    crows.forEach(C => { const q = t - C.b, k = easeOut(q / .55, 2), on = q > 0; C.c.visible = on; if (!on) return;
      const r = lerp(.45, C.d, k); C.c.position.set(Math.cos(C.ang) * r, lerp(lerp(.9, C.y, .4), C.y, k), Math.sin(C.ang) * r);
      C.c.rotation.set(0, -C.ang, .25 * (1 - k)); C.c.scale.setScalar(1.25 * lerp(.6, 1, easeOut(q / .1)) * (1 - .4 * clamp((t - .4) / .22)));
      const fl = Math.sin(q * 26 + C.ph) * .75; C.wr.rotation.x = fl; C.wl.rotation.x = -fl; });
  };
}
