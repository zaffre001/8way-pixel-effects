import { THREE, layer, rgb } from '8way-pixel-effects';
// Ice armor: four heater-shaped ice shields circle the body facing outward, bobbing gently. Loops seamlessly.
export const info = { title: 'Ice armor', place: 'caster', cell: 128, frames: 16, fps: 14, loop: true, split: .9, center: [0, .95, 0], time: i => i / 16 };
const VS = `attribute float iK; varying vec3 v; varying float k; void main(){ k = iK; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v; varying float k;
void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
  float h = l < .15 ? .12 : l < .45 ? .38 : l < .8 ? .62 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OV = `void main(){ vec3 p = position + normalize(position * vec3(1., 1., 3.)) * vec3(.036, .036, .03); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`;
export function create(root) {
  const C = { A: rgb(.06, .24, .42), B: rgb(.30, .68, .86), C: rgb(.70, .95, 1.), D: rgb(.96, 1., 1.) };
  // Heater shield outline, extruded and bevelled so its faces catch the light
  const sh = new THREE.Shape(); sh.moveTo(-.27, .36); sh.lineTo(.27, .36); sh.lineTo(.27, .02); sh.quadraticCurveTo(.25, -.24, 0, -.42); sh.quadraticCurveTo(-.25, -.24, -.27, .02); sh.lineTo(-.27, .36);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -.03).toNonIndexed();
  const N = 4, K = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iK', K);
  const mesh = new THREE.InstancedMesh(geo, layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N); mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1.45, 1.45, 1.45);
  return t => {
    for (let i = 0; i < N; i++) { const a = (i / N + t) * Math.PI * 2, y = .98 + .08 * Math.sin((i / N + t * 2) * Math.PI * 2);
      P.set(Math.cos(a) * .92, y, Math.sin(a) * .92); E.set(-.12, Math.PI / 2 - a, 0); Q.setFromEuler(E); M.compose(P, Q, S); mesh.setMatrixAt(i, M);
      K.setX(i, .04 * Math.sin((i / N + t * 2) * Math.PI * 2)); }
    mesh.instanceMatrix.needsUpdate = K.needsUpdate = true;
  };
}
