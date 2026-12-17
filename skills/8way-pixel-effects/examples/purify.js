import { THREE, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Dark corruption flakes peel off the target, spiral upward, turn to light one by one, and shrink away.
export const info = { title: 'Purify', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.25, 0], time: i => .02 + i * .05 };
export function create(root) {
  const R = rng(19), N = 8, V = (...a) => new THREE.Vector3(...a);
  // Ramp runs from corrupted (low) to purified (high), so one value carries the change
  const C = { A: rgb(.13, .05, .20), B: rgb(.36, .18, .46), C: rgb(.70, .95, .84), D: rgb(1., 1., .90) };
  const geo = new THREE.TetrahedronGeometry(1, 0); geo.scale(1, .45, 1);
  const lit = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iLit', lit);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iLit; varying vec3 v; varying float k; void main(){ k = iLit; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; varying float k;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float f = l < .2 ? 0. : l < .6 ? .5 : 1.; float h = k < .5 ? .1 + f * .26 : .62 + f * .36; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .04; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; [mesh, line].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 3 - i; root.add(m); });
  const fl = Array.from({ length: N }, (_, i) => ({ a: i / N * 6.28 * 2.3, y: lerp(.25, 1.7, R()), b: R() * .2, lit: .3 + R() * .3, s: lerp(.32, .42, R()), spin: V(R() * 6, R() * 6, R() * 6) }));
  // Dark stain on the ground that is burnt away from the centre outwards
  const U = { ...C, fade: { value: 0 } };
  const stain = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float fade; varying vec2 q;
    void main(){ float d = length(q), n = fbm(q * 2.6 + 4.); float f = 1. - d / 1.2 + (n - .5) * .7; float edge = fade * 1.4 - d;
      if (f < .08 || edge > .12) discard; gl_FragColor = vec4(ramp(A, B, C, D, edge > -.12 ? .8 : .05 + n * .3), 1.); }`));
  stain.position.y = .01; stain.renderOrder = 0; root.add(stain);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return t => {
    fl.forEach((f, i) => { const q = Math.max(0, t - f.b), up = easeOut(q / .8, 1.6), r = lerp(.45, .95, up), a = f.a + q * 3.2;
      const s = f.s * (q < .05 ? q / .05 : 1) * (q > f.lit + .25 ? Math.max(0, 1 - (q - f.lit - .25) / .2) : 1);
      if (s < .05) { mesh.setMatrixAt(i, Z); return; }
      E.set(f.spin.x * q, f.spin.y * q, f.spin.z * q); Q.setFromEuler(E);
      M.compose(V(Math.cos(a) * r, f.y + up * 1.4, Math.sin(a) * r), Q, V(s, s, s)); mesh.setMatrixAt(i, M); lit.setX(i, q > f.lit ? 1 : 0); });
    mesh.instanceMatrix.needsUpdate = lit.needsUpdate = true; U.fade.value = clamp((t - .15) / .55);
  };
}
