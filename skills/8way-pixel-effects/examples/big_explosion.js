import { THREE, Bits, rgb, layer, clamp, easeOut, rng } from '8way-pixel-effects';
// Big explosion: a fireball climbs a stem into a mushroom cap, a ring of fire rolls along the floor, second bursts pop in the cap, then all of it turns to smoke and breaks apart.
export const info = { title: 'Big explosion', place: 'target', cell: 256, frames: 16, fps: 18, loop: false, center: [0, 1.9, 0], time: i => .02 + i * .06 };
// Balls overlapping into one mass. lit = shaded solid lumps (smoke), otherwise the hotter ball wins (fire).
function blobs(parent, list, C, lit) {
  const n = list.length, geo = new THREE.IcosahedronGeometry(1, 3), H = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), K = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  geo.setAttribute('iHeat', H); geo.setAttribute('iHole', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; attribute float iHole; varying float h, k; varying vec3 w, nv; void main(){ h = iHeat; k = iHole; w = (instanceMatrix * vec4(position, 1.)).xyz; nv = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, k; varying vec3 w, nv; void main(){ if (fbm(w.xy * 2.4 + w.z * 1.7 + 4.) < k) discard; ${lit ? 'float l = dot(nv, normalize(vec3(-.55, .62, .5))); float g = h + (l < -.1 ? 0. : l < .45 ? .22 : .42);' : 'if (nv.z < 0.) discard; float g = h * (.2 + .9 * pow(nv.z, .7));'} gl_FragColor = vec4(ramp(A, B, C, D, clamp(g, 0., 1.)), 1.); }`,
    lit ? { depthWrite: true, side: THREE.FrontSide } : { blendEquation: THREE.MaxEquation, depthTest: false }), n);
  mesh.frustumCulled = false; mesh.renderOrder = lit ? 4 : 6; parent.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  return t => { list.forEach((f, i) => { const r = f(t); if (!r) M.makeScale(0, 0, 0); else { M.compose(r.p, Q, S.setScalar(r.s)); H.setX(i, r.heat); K.setX(i, r.hole || 0); } mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = H.needsUpdate = K.needsUpdate = true; };
}
export function create(root) {
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const FIRE = { A: rgb(.42, .06, .06), B: rgb(.90, .30, .07), C: rgb(1., .70, .20), D: rgb(1., .97, .78) };
  const SMOKE = { A: rgb(.12, .08, .08), B: rgb(.27, .19, .17), C: rgb(.42, .31, .26), D: rgb(.58, .45, .36) };
  const parts = [];
  // stem: balls stacked up the column, rising in order
  for (let i = 0; i < 6; i++) parts.push({ y: .4 + i * .55, r: 0, a: 0, s: RR(.5, .62) - i * .02, b: i * .02, up: 1, hot: 1 - i * .04 });
  // cap: a ring of big balls and a dome on top, rolling outward
  for (let i = 0; i < 9; i++) parts.push({ y: 3.5 + RR(-.15, .15), r: 1.35, a: i * 2 * Math.PI / 9 + RR(-.15, .15), s: RR(.68, .85), b: .06, up: 1, roll: 1, hot: 1 });
  for (let i = 0; i < 3; i++) parts.push({ y: 3.9 + RR(0, .2), r: .5, a: i * 2.1, s: RR(.75, .9), b: .08, up: 1, hot: 1 });
  // floor ring of fire
  for (let i = 0; i < 14; i++) parts.push({ y: .2, r: 2.75, a: i * 2 * Math.PI / 14 + RR(-.1, .1), s: RR(.32, .42), b: 0, ring: 1, hot: .9 });
  const pos = (c, t) => { const g = easeOut((t - c.b) / (c.ring ? .32 : .3), 2), r = c.ring ? .5 + (c.r - .5) * g : c.r * (1 + (c.roll ? t * .25 : 0)) * g;
    return V(Math.cos(c.a) * r, c.ring ? c.y : .5 + (c.y - .5) * g + t * .3, Math.sin(c.a) * r); };
  const fire = [t => { const n = t / .14; if (n > 1) return null; return { p: V(0, .9, 0), s: .9 + 1.1 * easeOut(n), heat: 1.05 }; },
    ...parts.map(c => t => { const q = t - c.b, n = q / (c.ring ? .4 : .5); if (q < 0 || n > 1) return null; return { p: pos(c, t), s: c.s * (.4 + .6 * easeOut(q / .2)), heat: c.hot * (1 - n * .8), hole: n > .6 ? (n - .6) * 1.5 : 0 }; })];
  // second bursts inside the cap and on the stem
  for (let i = 0; i < 4; i++) { const p = V(RR(-1.4, 1.4), RR(2.2, 4.1), RR(-1.2, 1.2)), b = .26 + i * .06;
    fire.push(t => { const q = t - b, n = q / .22; if (q < 0 || n > 1) return null; return { p, s: .62 * easeOut(q / .06), heat: 1.08 - n * .6, hole: n > .5 ? (n - .5) * 1.6 : 0 }; }); }
  const smoke = parts.map(c => t => { const q = t - c.b - (c.ring ? .3 : .38); if (q < 0) return null; const n = q / .5; if (n > 1) return null;
    const p = pos(c, t); p.y += q * .6; return { p, s: c.s * (c.ring ? 1.05 : .95) * (1 - n * .3), heat: .08 + .18 * (1 - n), hole: n * n * .78 }; });
  const uf = blobs(root, fire, FIRE, false), us = blobs(root, smoke, SMOKE, true);
  const bits = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, v = V(Math.cos(a) * RR(2.5, 4.5), RR(2, 6), Math.sin(a) * RR(2.5, 4.5)), s = RR(.06, .09), L = RR(.4, .6);
    return t => { const n = t / L; if (n > 1) return null; const p = V(0, .8, 0).addScaledVector(v, t); p.y -= 5 * t * t; return { p, v: V(v.x, v.y - 10 * t, v.z), s, len: .25 * (1 - n) + .08, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, FIRE);
  return t => { uf(t); us(t); B.update(t); };
}
