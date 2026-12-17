import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// A blazing sun disc hangs in the air while uneven flame rays turn around it. Loops seamlessly.
export const info = { title: 'Sun flare', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [0, 1.6, 0], time: i => i / 16 };
export function create(root) {
  const R = rng(13), U = { A: rgb(.55, .12, .04), B: rgb(.96, .45, .08), C: rgb(1., .80, .22), D: rgb(1., .98, .78) };
  const NR = 11, PER = 5, N = 1 + NR * PER;
  const geo = new THREE.IcosahedronGeometry(1, 3), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.1 + .95 * pow(e, .6)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  // Rays lie in a ring around the vertical axis, each tilted a little out of plane so every direction sees them spread
  const rays = Array.from({ length: NR }, (_, i) => ({ a: i / NR * 6.28 + R() * .3, tilt: (R() - .5) * 1.1, len: .6 + R() * .5, w: .17 + R() * .07, beat: 1 + Math.floor(R() * 3), ph: R() * 6.28, curl: (R() - .5) * .6 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a), O = V(0, 1.6, 0);
  return t => {
    const beat = 1 + .05 * Math.sin(t * 6.283 * 2); M.compose(O, Q, V(.62 * beat, .62 * beat, .62 * beat)); mesh.setMatrixAt(0, M); heat.setX(0, 1);
    rays.forEach((r, i) => { const a = r.a + t * 6.283, L = r.len * (1 + .3 * Math.sin(t * 6.283 * r.beat + r.ph));
      for (let j = 0; j < PER; j++) { const f = (j + 1) / PER, d = .5 + L * f, aa = a + r.curl * f;
        const p = V(Math.cos(aa) * d, Math.sin(r.tilt) * d * .6 + Math.cos(aa * 1) * 0, Math.sin(aa) * d).add(O); p.y += Math.sin(aa) * d * .25;
        const s = r.w * (1 - f * .65); M.compose(p, Q, V(s, s, s)); mesh.setMatrixAt(1 + i * PER + j, M); heat.setX(1 + i * PER + j, .8 - f * .45); } });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
