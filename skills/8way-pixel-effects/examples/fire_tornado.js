import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Fire tornado: bands of flame spin around a widening funnel and climb it, peeling off at the top. Loops seamlessly.
export const info = { title: 'Fire tornado', place: 'target', cell: 128, frames: 16, fps: 20, loop: true, center: [0, 1.5, 0], time: i => i / 16 };
const NB = 5, PB = 14;
export function create(root) {
  const U = { A: rgb(.36, .04, .14), B: rgb(.84, .20, .14), C: rgb(1, .58, .22), D: rgb(1, .93, .68) };
  const R = rng(61), V = (...a) => new THREE.Vector3(...a), F = flame(root, NB * PB, U), Y = V(0, 1, 0), Q = new THREE.Quaternion();
  const off = Array.from({ length: NB * PB }, () => R());
  return t => {
    for (let b = 0; b < NB; b++) { const n = (b / NB + t) % 1, y = .1 + n * 2.9, rad = .2 + n * .9, spin = -t * 6.283 * 2 - b * 1.1;
      for (let k = 0; k < PB; k++) { const i = b * PB + k, a = k / PB * 6.283 + spin + off[i] * .3;
        if (k / PB > .8 - Math.max(0, n - .55) * 1.3) { F.put(i, V(), [0, 0, 0], 0); continue; }
        const sz = (.2 + .04 * n) * (1 - k / PB * .45) * (n < .06 ? 0 : 1); Q.setFromAxisAngle(Y, -a);
        F.put(i, V(Math.sin(a) * rad, y, -Math.cos(a) * rad).add(V(0, 0, 0)), [sz * 2.2, sz * .8, sz], 1 - .5 * n - .25 * k / PB, Q.clone()); } }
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
