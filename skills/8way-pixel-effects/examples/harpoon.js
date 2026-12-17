import { THREE, Bits, layer, rgb, clamp, easeOut, lerp, rng } from '8way-pixel-effects';
// Harpoon: a barbed iron head shoots forward trailing a rope, bites with a spark, then is yanked back as the rope whips.
export const info = { title: 'Harpoon', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.75, .95, 0], time: i => .02 + i * .042 };
const OUT = .22, HOLD = .32, BACK = .62, HX = .35, HY = 1.0;
// Flat-toned solid with a dark back face one dot thicker behind it
const smooth = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i), a = m.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k, a); }
  const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; o.set([a[0] / l, a[1] / l, a[2] / l], i * 3); }
  g.setAttribute("oN", new THREE.BufferAttribute(o, 3)); return g; };
const solid = (geo, c, parent) => { const g = smooth(geo);
  const m = new THREE.Mesh(g, layer(c, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .14 : l < .45 ? .38 : l < .8 ? .66 : .93), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(g, layer({ A: c.A }, `attribute vec3 oN; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + oN * .036, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; parent.add(o, m); return m; };
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a), Rn = rng(3);
  const iron = { A: rgb(.10, .12, .16), B: rgb(.38, .42, .48), C: rgb(.66, .70, .74), D: rgb(.95, .96, .92) };
  const wood = { A: rgb(.24, .13, .05), B: rgb(.55, .34, .15), C: rgb(.78, .56, .28), D: rgb(.95, .82, .55) };
  const rope = { A: rgb(.30, .20, .08), B: rgb(.70, .56, .30), C: rgb(.88, .76, .48), D: rgb(1., .95, .75) };
  const head = new THREE.Group(); head.scale.setScalar(1.8); root.add(head);
  solid(new THREE.CylinderGeometry(.055, .055, .72, 6).rotateZ(Math.PI / 2).translate(-.36, 0, 0), wood, head);
  solid(new THREE.ConeGeometry(.13, .42, 6).rotateZ(-Math.PI / 2).translate(.21, 0, 0), iron, head);
  for (let k = 0; k < 3; k++) { const b = new THREE.Group(); b.rotation.x = k * Math.PI * 2 / 3 + .5; head.add(b);
    solid(new THREE.ConeGeometry(.1, .46, 5).translate(0, .23, 0).rotateZ(Math.PI * .78).translate(.06, .07, 0), iron, b); }
  const rg = { g: null }, RM = [];
  const mk = (geo, i) => { if (RM[i]) { RM[i].geometry.dispose(); RM[i].geometry = geo; } };
  let ropeMesh = null;
  const sparks = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2, v = V(-.6 - Rn(), Math.sin(a) * 2.2, Math.cos(a) * 2.2), s = .05 + Rn() * .03;
    return (t, tip) => { const q = t - OUT, n = q / .16; if (q < 0 || n > 1) return null; return { p: tip.clone().addScaledVector(v, q), v, s: s * (1 - n * .5), len: .12 * (1 - n * .5), heat: 1 - n * .6 }; }; });
  let tip = V(); const B = new Bits(root, sparks.map(f => t => f(t, tip)), { A: rgb(.45, .16, .03), B: rgb(.95, .55, .12), C: rgb(1., .85, .4), D: rgb(1., 1., .9) });
  return t => {
    let x, wob = 0, sag = 0, whip = 0;
    if (t < OUT) x = lerp(1.1, 2.5, easeOut(t / OUT, 2.5));
    else if (t < HOLD) { x = 2.5; wob = Math.sin((t - OUT) * 70) * .12 * (1 - (t - OUT) / (HOLD - OUT)); sag = .12; }
    else { const n = clamp((t - HOLD) / (BACK - HOLD)); x = lerp(2.5, 1.1, n * n * (3 - 2 * n)); sag = .12 * (1 - n); whip = .32 * Math.sin(n * Math.PI); }
    head.position.set(x, HY + .04 * Math.sin(clamp(t / OUT) * Math.PI), 0); head.rotation.z = wob; head.rotation.y = whip * .4;
    tip = V(x + .7, HY, 0);
    const tail = V(x - 1.2, head.position.y, 0), L = tail.x - HX;
    const pts = Array.from({ length: 14 }, (_, i) => { const f = i / 13; return V(HX + L * f, lerp(HY, tail.y, f) - sag * Math.sin(Math.PI * f) + whip * Math.sin(Math.PI * f * 2 + t * 30) * Math.sin(Math.PI * f) * .5, whip * Math.sin(Math.PI * f * 3) * Math.sin(Math.PI * f) * 1.5 + (t < HOLD ? .35 * Math.sin(Math.PI * f * 2 - t * 40) * Math.sin(Math.PI * f) : 0)); });
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .11, 6);
    if (ropeMesh) { ropeMesh.forEach(m => m.parent.remove(m)); ropeMesh[0].geometry.dispose(); }
    const g = new THREE.Group(); root.add(g); solid(geo, rope, g); ropeMesh = [g]; ropeMesh[0].geometry = geo; g.visible = L > .05;
    B.update(t);
  };
}
