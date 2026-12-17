import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Five arcane darts fan out from the hand on curved paths and converge on one point ahead, where they burst into shards.
export const info = { title: 'Magic missiles', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.5, .95, 0], time: i => .02 + i * .032 };
const FLY = .30, GAP = .008, T = 9;
export function create(root) {
  const U = { A: rgb(.32, .03, .20), B: rgb(.86, .18, .52), C: rgb(1., .58, .78), D: rgb(1., .95, .95) };
  const V = (...a) => new THREE.Vector3(...a), N = 5 * T + 1, HIT = V(2.75, .95, 0);
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  // Each dart starts at the hand, swings out to one corner of a pentagon and curves back to the meeting point
  const darts = Array.from({ length: 5 }, (_, k) => { const a = k / 5 * Math.PI * 2 + .3, oy = Math.sin(a), oz = Math.cos(a);
    return { P: [V(.35, 1.15, 0), V(.55, 1.15 + oy * 1.3, oz * 1.5), V(2.1, .95 + oy * .9, oz * 1.2), HIT], b: k * GAP }; });
  const bez = (P, u, o) => { const m = 1 - u; return o.set(0, 0, 0).addScaledVector(P[0], m * m * m).addScaledVector(P[1], 3 * m * m * u).addScaledVector(P[2], 3 * m * u * u).addScaledVector(P[3], u * u * u); };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0), p = V(), q = V(), Z = V(0, 0, 0), I = new THREE.Quaternion();
  const ARRIVE = 4 * GAP + FLY, R = rng(7);
  const shards = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28 + R(), v = V(.6 + R() * 1.2, Math.sin(a) * 1.9, Math.cos(a) * 2.0), s = .16 + .05 * R();
    return t => { const k = t - ARRIVE, n = k / .2; if (k < 0 || n > 1) return null; return { p: HIT.clone().addScaledVector(v, (1 - Math.exp(-6 * k)) / 6 * 1.6), v, s: s * (1 - n * .6), len: s * 2.6 * (1 - n * .5), heat: 1 - n * .6 }; }; });
  const B = new Bits(root, shards, U, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => {
    darts.forEach((d, k) => { const u0 = clamp((t - d.b) / FLY) ** 1.15, live = t >= d.b && u0 < 1;
      for (let j = 0; j < T; j++) { const u = u0 - j * .045, i = k * T + j;
        if (!live || u < 0) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); continue; }
        bez(d.P, u, p); bez(d.P, Math.min(1, u + .01), q); q.sub(p).normalize(); Q.setFromUnitVectors(X, q);
        const s = j ? .2 * (1 - j / T) + .05 : .18; M.compose(p, Q, j ? V(s * 1.5, s, s) : V(.42, s, s)); mesh.setMatrixAt(i, M); heat.setX(i, j ? .85 - j * .06 : 1.05); } });
    const k = t - ARRIVE, s = k < 0 ? 0 : .8 * Math.max(0, 1 - k / .15) ** .7; M.compose(HIT, I, V(s, s, s)); mesh.setMatrixAt(N - 1, M); heat.setX(N - 1, 1.1);
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
