import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Fireball: a lobed core churns while tongues of flame peel off its surface and stream backwards. Loops seamlessly.
export const info = { title: 'Fireball', place: 'projectile', cell: 64, frames: 8, fps: 14, loop: true, center: [-.34, 0, 0], time: i => i / 8 };
export function create(root) {
  const U = { A: rgb(.45, .07, .03), B: rgb(.92, .32, .05), C: rgb(1, .70, .16), D: rgb(1, .97, .72) };
  const R = rng(7), LOBE = 5, TONG = 6, SEG = 5, V = (...a) => new THREE.Vector3(...a);
  const F = flame(root, 1 + LOBE + TONG * SEG, U);
  const tong = Array.from({ length: TONG }, (_, j) => ({ a: j / TONG * 6.283 + R() * .5, w: .9 + .3 * R(), off: R() }));
  return t => {
    let k = 0; const T = t * 6.283;
    F.put(k++, V(.22, 0, 0), [.34, .31, .31], 1);
    for (let i = 0; i < LOBE; i++) { const a = i / LOBE * 6.283 + T, r = .20 + .03 * Math.sin(T * 2 + i * 2);
      F.put(k++, V(.16 + .06 * Math.cos(T + i), Math.sin(a) * .2, Math.cos(a) * .2), [r, r, r], .88); }
    tong.forEach(g => { for (let s = 0; s < SEG; s++) { const n = (s / SEG + g.off / SEG + t) % 1, a = g.a + n * 1.3, r = (.2 + n * .42) * g.w, sz = .19 * (1 - n) ** .8;
      F.put(k++, V(.08 - n * 1.15, Math.sin(a) * r, Math.cos(a) * r), [n > .84 ? 0 : sz * (1.3 + n), sz, sz], .80 - n * .45); } });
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
