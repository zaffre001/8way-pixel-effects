import { THREE, layer, rgb, rng, lerp } from '8way-pixel-effects';
// Burning: six solid flame tongues with wide bases and hooked tips lick up round the body in turn, banded yellow, orange and red. Loops.
export const info = { title: 'Burning', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, split: .9, center: [0, 1.0, 0], time: i => i / 16 };
const N = 6;
// Bend shared by the flame and its outline: the tip hooks sideways in view space, so the curl reads from every direction
const BEND = /* glsl */`attribute float iCurl; vec4 bent(vec3 p){ vec4 m = modelViewMatrix * instanceMatrix * vec4(p, 1.); float y = clamp(position.y, 0., 1.), H = length(instanceMatrix[1].xyz);
  m.x += iCurl * H * (y * y * .55 + y * y * y * y * .9); return m; }`;
export function create(root) {
  const C = { A: rgb(.34, .04, .03), B: rgb(.86, .17, .05), C: rgb(1, .55, .10), D: rgb(1, .92, .38) }, R = rng(17);
  const P = [[0, -.06], [.62, -.04], [.92, .05], [1, .16], [.86, .34], [.58, .54], [.3, .74], [.1, .9], [0, 1]];
  const geo = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 7).toNonIndexed();
  const curl = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iCurl', curl);
  // Three flat bands: yellow heart low in the middle, orange body, red rim and tip
  const mesh = new THREE.InstancedMesh(geo, layer(C, BEND + `varying float y, e; void main(){ y = position.y; vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); e = normalize(mat3(modelViewMatrix * instanceMatrix) * (normal / (sc * sc))).z; gl_Position = projectionMatrix * bent(position); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying float y, e;
    void main(){ float g = .2 + pow(max(e, 0.), 1.5) * .95 - y * .75; gl_FragColor = vec4(g > .62 ? D : g > .3 ? C : B, 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, BEND + `void main(){ vec4 m = bent(position); vec3 n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); m.xy += normalize(n.xy + 1e-4) * .04; m.y += position.y > .95 ? .03 : 0.; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; mesh.frustumCulled = line.frustumCulled = false; mesh.renderOrder = 3; line.renderOrder = 2; root.add(line, mesh);
  const fl = Array.from({ length: N }, (_, i) => ({ a: i / N * 6.283 + R() * .4, r: lerp(.52, .6, R()), y: [.0, .6, .2, .75, .05, .45][i], h: lerp(1.55, 1.9, R()), w: lerp(.27, .32, R()), ph: (i * 4 % N) / N, c: i % 2 ? 1 : -1 }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a);
  return t => {
    fl.forEach((f, i) => { const n = (t + f.ph) % 1, s = Math.sin(n * 6.283), lick = .78 + .32 * s + .1 * Math.sin(n * 18.85);
      M.compose(V(Math.cos(f.a) * f.r, f.y, Math.sin(f.a) * f.r), Q, V(f.w * (1.08 - .15 * s), f.h * lick, f.w * (1.08 - .15 * s))); mesh.setMatrixAt(i, M);
      curl.setX(i, f.c * (.17 + .1 * Math.sin(n * 12.566))); });
    mesh.instanceMatrix.needsUpdate = curl.needsUpdate = true;
  };
}
