import { THREE, layer, rgb, rng, clamp, lerp } from '8way-pixel-effects';
// Fire breath: a widening stream pours forward along a spine that hooks upward and back at its end, then the stream pulls in from the mouth and splits into chunks.
export const info = { title: 'Fire breath', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.45, 1.35, 0], time: i => .03 + i * .045 };
const N = 70, LEN = 3.3;
export function create(root) {
  const U = { A: rgb(.50, .10, .02), B: rgb(.96, .45, .06), C: rgb(1, .82, .25), D: rgb(1, 1, .84) };
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), F = flame(root, N, U);
  // Spine: straight forward, then bending up and back like a breaking wave
  const spine = [], K = 120; let p = V(.35, 1.05, 0);
  for (let k = 0; k <= K; k++) { const u = k / K, a = Math.max(0, (u - .55) / .45) ** 1.2 * 3.0; spine.push(p.clone()); p = p.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(LEN / K)); }
  const at = u => spine[Math.round(clamp(u) * K)];
  const ps = Array.from({ length: N }, (_, i) => ({ u: i / (N - 1), a: R() * 6.283, w: R(), s: .85 + .3 * R(), g: R() }));
  return t => {
    const head = clamp(t / .28) ** .8, tail = clamp((t - .4) / .3) * .7, brk = clamp((t - .45) / .25);
    ps.forEach((q, i) => {
      const u = q.u;
      if (u > head || u < tail) return F.put(i, V(), [0, 0, 0], 0);
      const flow = (u * 7 - t * 9 + q.a) % 6.283, r = (.13 + .3 * Math.sin(Math.min(u, .7) / .7 * 1.57) * (1 - Math.max(0, u - .7) * 1.3)) * q.s * (1 + .15 * Math.sin(flow));
      let sz = r * clamp((head - u) / .08 + .35) * clamp((u - tail) / .1 + .3);
      sz *= q.g < brk * .55 ? 0 : 1 - brk * .35;   // the stream splits into chunks
      const off = r * .55 * q.w, c = at(u);
      F.put(i, V(c.x, c.y + Math.sin(q.a) * off * .6, Math.cos(q.a) * off), [sz * 1.15, sz, sz], 1.05 - .7 * u - .2 * brk); });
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
