import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Plasma whip: a smooth glowing lash shoots out from the hand and coils tight round a target, then snaps apart into shrinking pieces.
export const info = { title: 'Plasma whip', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.1, .85, 0], time: i => .02 + i * .04 };
const N = 130, T = [1.75, 0, 0];
export function create(root) {
  const U = { A: rgb(.30, .03, .30), B: rgb(.86, .16, .76), C: rgb(1., .56, .95), D: rgb(1., .95, 1.) };
  const V = (...a) => new THREE.Vector3(...a);
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1.05 * pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), H = V(.2, 1.15, .25), K = V(.85, 1.85, .15), R = rng(9), cut = Array.from({ length: 7 }, () => .40 + R() * .14);
  const at = (s, rr) => { if (s < .3) { const u = s / .3, E = V(T[0] - rr, 1.3, 0); return V().copy(H).multiplyScalar((1 - u) ** 2).addScaledVector(K, 2 * u * (1 - u)).addScaledVector(E, u * u); }
    const u = (s - .3) / .7, a = Math.PI + u * Math.PI * 3.2; return V(T[0] + Math.cos(a) * rr, 1.3 - .95 * u, Math.sin(a) * rr); };
  return t => { const head = easeOut(t / .24, 2), rr = lerp(1.0, .6, easeOut((t - .08) / .2)), sq = .06 * Math.exp(-((t - .3) ** 2) * 300);
    for (let i = 0; i < N; i++) { const s = i / (N - 1), c = Math.min(6, Math.floor(s * 7)), n = clamp((t - cut[c]) / .16), loc = (s * 7) % 1;
      let r = (.22 - .07 * s) * (s <= head ? 1 : 0); if (Math.abs(loc - .5) > .5 - n * .5 - (n > 0 ? .08 : 0)) r = 0; r *= 1 - n * .35;
      if (r < .05) r = 0; const p = at(s, rr - sq); if (n > 0) p.y -= n * n * .3;
      M.compose(p, Q, V(r, r, r)); mesh.setMatrixAt(i, M); heat.setX(i, .92 - .25 * s + .3 * Math.exp(-(((s - head * .98) * 12) ** 2)) - n * .2); }
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
