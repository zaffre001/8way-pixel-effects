import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Feather storm: large white feathers whirl round the caster at several heights, then fling outward, tumbling and shrinking away.
export const info = { title: 'Feather storm', place: 'caster', split: .9, cell: 128, frames: 16, fps: 18, loop: false, center: [0, .9, 0], time: i => .02 + i * .05 };
const SPIN = .5;
export function create(root) {
  const C = { A: rgb(.20, .22, .42), B: rgb(.66, .70, .86), C: rgb(.88, .91, .98), D: rgb(1., 1., 1.) };
  const R = rng(44), N = 10, V = (...a) => new THREE.Vector3(...a);
  // Feather: long faceted vane with a raised spine, so it keeps a body when seen edge-on
  const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(1, .22, .32).translate(.2, 0, 0);
  const heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying vec3 v; varying float k; void main(){ k = iHeat; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; varying float k;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .12 ? .2 : l < .45 ? .42 : l < .8 ? .68 : .95) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal) * .036; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .7, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const fs = Array.from({ length: N }, (_, i) => ({ a: i / N * Math.PI * 2, y: .25 + (i % 4) * .38 + R() * .1, r: .85 + R() * .25, s: .42 + R() * .14, roll: (R() - .5) * 1.4, b: i * .018, w: 9 + R() * 2, out: SPIN + R() * .08, tum: (R() < .5 ? -1 : 1) * (10 + R() * 8), k: R() * .06 }));
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  const pos = (f, t) => { const q = t - f.b, a = f.a + easeOut(q / .7, 1.6) * f.w * .7, r = f.r * lerp(.55, 1, easeOut(q / .15)) + Math.max(0, t - f.out) * 2.6; return { a, r, p: V(Math.cos(a) * r, f.y + Math.max(0, t - f.out) * .8, Math.sin(a) * r) }; };
  const R2 = rng(5), down = fs.map(f => { const v = V(R2() - .5, .3 + R2() * .6, R2() - .5); return t => { const q = t - f.out - .1, n = q / .3; if (q < 0 || n > 1) return null; return { p: pos(f, f.out + .1).p.addScaledVector(v, q), v, s: .07 * (1 - n * .5), len: .1, heat: .6 }; }; });
  const B = new Bits(root, down, C);
  return t => {
    fs.forEach((f, i) => { const q = t - f.b, x = clamp((t - f.out) / .32); if (q < 0 || x >= 1) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
      const { a, p } = pos(f, t), s = f.s * Math.min(1, q / .06) * (1 - x) ** .7;
      E.set(f.roll + x * f.tum, -a - Math.PI / 2, .25 + x * f.tum * .5, 'YXZ'); Q.setFromEuler(E);
      M.compose(p, Q, V(s, s, s)); mesh.setMatrixAt(i, M); heat.setX(i, f.k); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
