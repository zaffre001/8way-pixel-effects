import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Finishing blow: light collapses to a point, then a huge tilted four-point star of two crossing blades flashes out over a floor ring that breaks and throws four chunks.
export const info = { title: 'Finishing blow', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.15, 0], time: i => .01 + i * .04 };
const SNAP = .14;
export function create(root, forward) {
  const C = { A: rgb(.30, .02, .10), B: rgb(.84, .12, .20), C: rgb(1., .62, .30), D: rgb(1., .97, .84) };
  const St = { A: rgb(.08, .06, .08), B: rgb(.26, .22, .25), C: rgb(.42, .37, .38), D: rgb(.58, .52, .50) };
  const R = rng(23), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), P = V(0, 1.2, 0);
  // Collapse: shards start in a wide shell and rush to the point
  const list = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28, d = V(Math.cos(a), RR(-.5, .6), Math.sin(a)).normalize(), r0 = RR(1.4, 1.8);
    return t => { const n = t / SNAP; if (n > 1) return null; const r = r0 * (1 - n * n); return { p: P.clone().addScaledVector(d, r), v: d, s: .1, len: .2 + .3 * n, heat: .3 + n * .7 }; }; });
  list.push(t => { const n = (t - SNAP + .05) / .07; if (n < 0 || n > 1) return null; return { p: P, v: V(0, 1, 0), s: .26 * (1 - n * .5), len: .26 * (1 - n * .5), heat: 1 }; });
  const B = new Bits(root, list, C, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  // Blades: long double-pointed diamonds of light, one steep and long, one flatter and shorter, crossing at the point
  // The star is laid in the screen plane so it never turns edge-on; its tilt flips with the side the attack faces
  const Y = V(0, 1, 0), toLocal = v => v.applyAxisAngle(Y, -root.rotation.y), sx = forward.x < -.1 ? -1 : 1, rad = Math.PI / 180;
  const RT = toLocal(V(1, 0, 0)), UP = toLocal(V(0, Math.cos(40 * rad), -Math.sin(40 * rad)));
  const inScreen = a => RT.clone().multiplyScalar(Math.cos(a * rad) * sx).addScaledVector(UP, Math.sin(a * rad));
  const blades = [[inScreen(58), 3.4, .36, 0], [inScreen(-28), 2.1, .24, .03]].map(([d, len, w, delay]) => {
    const U = { ...C, brk: { value: 0 } }, geo = new THREE.OctahedronGeometry(1, 0);
    const m = new THREE.Mesh(geo, layer(U, `varying vec3 o; varying float e; void main(){ o = position; e = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float brk; varying vec3 o; varying float e;
      void main(){ float x = abs(o.x), n = vn(vec2(o.x * 3.2 + 4., 0.), vec2(512.)); if (n < brk * 1.15 - .1 + x * brk * .3) discard;
        float h = 1.05 - x * .75 + e * .15 - brk * .35; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h < .4 ? .3 : h < .65 ? .55 : h < .85 ? .78 : 1., 0., 1.)), 1.); }`, { depthWrite: true }));
    const o = new THREE.Mesh(geo, layer({ A: C.A, brk: U.brk }, `varying vec3 o; void main(){ o = position; vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .045; gl_Position = projectionMatrix * m; }`,
      `uniform vec3 A; uniform float brk; varying vec3 o; void main(){ float x = abs(o.x), n = vn(vec2(o.x * 3.2 + 4., 0.), vec2(512.)); if (n < brk * 1.15 - .1 + x * brk * .3) discard; gl_FragColor = vec4(A * .7, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    const g = new THREE.Group(); g.add(o, m); m.renderOrder = 6; o.renderOrder = 5; g.position.copy(P); g.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()); root.add(g);
    return { g, U, len, w, delay }; });
  // Floor ring with four gaps where chunks break loose
  const RU = { ...C, f: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.RingGeometry(.7, 1, 64, 1).rotateX(-Math.PI / 2), layer(RU, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float f; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x), n = vn(vec2(a * 3., 0.), vec2(18.85, 512.)); if (cos(4. * a) > .8 || n < f * 1.1) discard;
      float x = (r - .7) / .3; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.9 - abs(x - .55) * 1.4 - f * .3, 0., 1.)), 1.); }`));
  ring.position.y = .01; ring.renderOrder = 1; ring.frustumCulled = false; root.add(ring);
  // Four floor chunks: lit stone with a dark back face
  const cg = new THREE.DodecahedronGeometry(1, 0);
  const chunks = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2, g = new THREE.Group();
    const f = new THREE.Mesh(cg, layer({ ...St }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
      uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
        gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .9), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
    const o = new THREE.Mesh(cg, layer({ A: St.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .04; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    f.renderOrder = 3; o.renderOrder = 2; g.add(o, f); root.add(g); return { g, a, sp: RR(.9, 1.2), up: RR(3., 3.5), s: RR(.22, .27), spin: V(RR(5, 9), RR(3, 6), RR(4, 8)) }; });
  root.traverse(o => { o.frustumCulled = false; });
  return t => {
    const q = t - SNAP, n = clamp(q / .44);
    blades.forEach(b => { const k = q - b.delay, grow = k < 0 ? 0 : easeOut(k / .05, 2), brk = clamp((n - .4) / .55);
      b.g.visible = grow > .02 && brk < .98; b.U.brk.value = brk; b.g.scale.set(b.len / 2 * grow * (1 + .06 * n), b.w * (1 - brk * .45) * (k < .04 ? 1.4 : 1), b.w * (1 - brk * .45)); });
    ring.visible = q > 0 && n < 1; ring.scale.setScalar(.8 + easeOut(n, 2) * .55); RU.f.value = clamp((n - .35) / .65);
    chunks.forEach(c => { const k = q - .01, life = k / .5; c.g.visible = k > 0 && life < 1; if (!c.g.visible) return; const r = .9 + c.sp * k;
      c.g.position.set(Math.cos(c.a) * r, Math.max(.12, c.s + c.up * k - 12 * k * k), Math.sin(c.a) * r); c.g.rotation.set(c.spin.x * k, c.spin.y * k, c.spin.z * k); c.g.scale.setScalar(c.s * (1 - life * life * .65)); });
    B.update(t);
  };
}
