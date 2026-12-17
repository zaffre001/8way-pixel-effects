import { THREE, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Three solid five-point stars streak down at a slant with flaming tails and pop into chunky sparks on the ground.
export const info = { title: 'Star fall', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .042 };
export function create(root) {
  const R = rng(41), V = (...a) => new THREE.Vector3(...a);
  const S = { A: rgb(.50, .22, .06), B: rgb(1., .72, .16), C: rgb(1., .92, .45), D: rgb(1., 1., .88) };
  const T = { A: rgb(.32, .10, .42), B: rgb(.80, .30, .70), C: rgb(1., .66, .80), D: rgb(1., .95, .95) };
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .38 : .85; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: true, bevelThickness: .05, bevelSize: .03, bevelSegments: 1 }).translate(0, 0, -.07);
  const NS = 3, mesh = new THREE.InstancedMesh(geo, layer(S, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .1 ? .3 : l < .45 ? .5 : l < .8 ? .72 : .95), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), NS);
  const line = new THREE.InstancedMesh(geo, layer({ A: S.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .04; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), NS);
  line.instanceMatrix = mesh.instanceMatrix; [mesh, line].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 5 - i; root.add(m); });
  // Tails: balls merged with MAX blending, trailing back up the path
  const NT = 7, tg = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(NS * NT), 1); tg.setAttribute('iHeat', heat);
  const tail = new THREE.InstancedMesh(tg, layer(T, `attribute float iHeat; varying float h; void main(){ h = iHeat; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`, `uniform vec3 A, B, C, D; varying float h; void main(){ gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), NS * NT);
  tail.frustumCulled = false; tail.renderOrder = 1; root.add(tail);
  const dir = V(-.55, -1, .25).normalize(), st = [[.35, -.45, 0], [-.55, .35, .06], [.6, .55, .13]].map(([x, z, b]) => ({ g: V(x, 0, z), b, spin: R() * 6 }));
  const DUR = .3, LEN = 1.35, M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  // Impact chunks
  const NB = 4, bm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), mesh.material, NS * NB); bm.frustumCulled = false; bm.renderOrder = 5; root.add(bm);
  return t => {
    st.forEach((o, i) => { const q = t - o.b, f = clamp(q / DUR), head = o.g.clone().addScaledVector(dir, -LEN * (1 - f));
      if (q < 0 || f >= 1) mesh.setMatrixAt(i, Z); else { E.set(-1.05, 0, o.spin + q * 9); Q.setFromEuler(E); M.compose(head, Q, V(1, 1, 1)); mesh.setMatrixAt(i, M); }
      for (let j = 0; j < NT; j++) { const k = i * NT + j, g = (j + 1) / NT, after = Math.max(0, q - DUR), trail = Math.min(f * LEN, 1.7) * g;
        const s = .46 * (1 - g * .7) - after * .9 * (1 + g); if (q < 0 || s < .05) { tail.setMatrixAt(k, Z); continue; }
        M.compose(head.clone().addScaledVector(dir, -trail), Q0, V(s, s, s)); tail.setMatrixAt(k, M); heat.setX(k, .85 - g * .55); }
      for (let j = 0; j < NB; j++) { const k = i * NB + j, a = j / NB * 6.28 + i, qq = q - DUR, n = qq / .24; if (qq < 0 || n > 1) { bm.setMatrixAt(k, Z); continue; }
        const p = o.g.clone().add(V(Math.cos(a) * qq * 2.6, .1 + qq * 2.4 - 7 * qq * qq, Math.sin(a) * qq * 2.6)), s = .34 * (1 - n * .5);
        E.set(qq * 8, a, 0); Q.setFromEuler(E); M.compose(p, Q, V(s, s * 1.4, s)); bm.setMatrixAt(k, M); } });
    mesh.instanceMatrix.needsUpdate = tail.instanceMatrix.needsUpdate = heat.needsUpdate = bm.instanceMatrix.needsUpdate = true;
  };
}
