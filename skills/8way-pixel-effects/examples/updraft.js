import { THREE, layer, rgb } from '8way-pixel-effects';
// Updraft: a wide wind ribbon winds upward in a spiral column, lifting tumbling pebbles that ride the same spiral. Loops.
export const info = { title: 'Updraft', place: 'caster', cell: 128, frames: 16, fps: 16, loop: true, center: [0, 1.15, 0], time: i => i / 16 };
const H = 2.4, TURNS = 2;
export function create(root) {
  const U = { A: rgb(.12, .22, .36), B: rgb(.42, .66, .84), C: rgb(.76, .92, .98), D: rgb(.98, 1., 1.), T: { value: 0 } };
  // Helical band: width runs up the column, so it never turns edge-on
  const NU = 200, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= 1; j++) { const f = i / NU, a = f * TURNS * Math.PI * 2, r = .55 + f * .45, y = f * H + j * .42;
    p.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(f, j); if (i < NU && j < 1) { const q = i * 2; ix.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const band = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float T; varying vec2 q;
    void main(){ float s = fract(q.x * 2. - T * 2.); if (s < .18) discard;
      float k = (s - .18) / .82, w = mix(.55, 1., k); if (abs(q.y - .5) * 2. > w) discard;
      if (q.x > .9 && k < (q.x - .9) * 10.) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.3 + k * .62 - abs(q.y - .5) * .4, 0., 1.)), 1.); }`));
  band.frustumCulled = false; band.renderOrder = 1; root.add(band);
  // Pebbles: faceted rocks with a dark back face
  const R = { A: rgb(.16, .11, .10), B: rgb(.42, .34, .30), C: rgb(.66, .58, .50), D: rgb(.88, .84, .76) }, N = 7, geo = new THREE.DodecahedronGeometry(1, 0);
  const mesh = new THREE.InstancedMesh(geo, layer(R, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .15 : l < .45 ? .40 : l < .8 ? .66 : .9), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: R.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal) * .036; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a);
  return t => { U.T.value = t;
    for (let i = 0; i < N; i++) { const n = (i / N + t) % 1, a = (n * 1.2 + i * .37) * Math.PI * 2, r = .5 + n * .45, s = (.13 + (i % 3) * .03) * Math.min(1, n * 6, (1 - n) * 5);
      E.set(i + n * 8, i * 2 + n * 6, 0); Q.setFromEuler(E); M.compose(V(Math.cos(a) * r, .1 + n * H * .95, Math.sin(a) * r), Q, V(s, s * .8, s)); mesh.setMatrixAt(i, M); }
    mesh.instanceMatrix.needsUpdate = true; };
}
