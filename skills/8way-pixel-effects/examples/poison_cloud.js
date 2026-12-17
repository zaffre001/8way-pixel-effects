import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Poison cloud: a lumpy violet cloud shaped like a skull hangs over the target, its lumps bulging in turn while venom drips from its jaw. Loops.
export const info = { title: 'Poison cloud', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [0, 1.5, 0], time: i => i / 16 };
export function create(root) {
  const U = { A: rgb(.15, .05, .20), B: rgb(.43, .17, .55), C: rgb(.72, .42, .84), D: rgb(.97, .84, 1.) };
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), O = V(0, 1.78, 0), lumps = [];
  for (let i = 0; i < 26; i++) { const y = -.3 + 1.25 * R(), a = R() * 6.283, rr = Math.sqrt(Math.max(0, 1 - y * y));       // cranium dome
    lumps.push({ p: V(Math.cos(a) * rr * .82, y * .72, Math.sin(a) * rr * .82), r: .32 + .16 * R(), ph: R(), k: 1 + Math.floor(R() * 2) }); }
  for (const z of [-.34, 0, .34]) lumps.push({ p: V(.42, -.62, z), r: .27, ph: R(), k: 1 });                                   // jaw
  for (const z of [-.5, .5]) lumps.push({ p: V(.05, -.55, z), r: .30, ph: R(), k: 2 });
  const N = lumps.length, geo = new THREE.IcosahedronGeometry(1, 3), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; float k = h * (.05 + pow(e, .7)); gl_FragColor = vec4(ramp(A, B, C, D, k < .3 ? .12 : k < .55 ? .42 : k < .8 ? .66 : .9), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 1; root.add(mesh);
  // Eye sockets, glowing pupils, nose and mouth: a flat face that always turns toward the camera
  const face = [[0, .02, -.32, .19, .25, .02, 0], [0, .02, .32, .19, .25, .02, 0], [0, -.32, 0, .11, .13, .02, 0], [0, -.58, 0, .42, .07, .02, 0], [0, -.01, -.32, .085, .085, .01, 1], [0, -.01, .32, .085, .085, .01, 1]];
  const fm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), layer({ ...U, O: { value: O }, S: { value: 1 } }, `uniform vec3 O; uniform float S; varying float g; void main(){ g = instanceMatrix[0].x < .1 ? 1. : 0.;
      vec4 c = modelViewMatrix * vec4(O, 1.), l = instanceMatrix * vec4(position, 1.);
      gl_Position = projectionMatrix * (c + vec4(l.x * S, l.y * S - .05, 1.2 + l.z, 0.)); }`,
    `uniform vec3 A, D; varying float g; void main(){ gl_FragColor = vec4(g > .5 ? vec3(.75, 1., .35) : A * .45, 1.); }`, { depthTest: false }), face.length);
  fm.frustumCulled = false; fm.renderOrder = 5; root.add(fm);
  const drops = Array.from({ length: 5 }, (_, i) => { const x = .3 - .25 * i, z = [.25, -.3, .05, .4, -.15][i];
    return t => { const n = (i / 5 + t) % 1; if (n > .8) return null; return { p: V(x, O.y - .7 - 1.3 * n * n, z), v: V(0, -1, 0), s: .075, len: .09 + .08 * n, heat: .5 }; }; });
  const B = new Bits(root, drops, U); B.mesh.renderOrder = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => { const sw = 1 + .05 * Math.sin(t * 6.2832);
    lumps.forEach((b, i) => { const r = b.r * (1 + .14 * Math.sin(6.2832 * (b.k * t + b.ph))) * sw;
      M.compose(V().copy(b.p).multiplyScalar(sw).add(O), Q, V(r, r * .92, r)); mesh.setMatrixAt(i, M); heat.setX(i, .7 + b.p.y * .22); });
    fm.material.uniforms.S.value = sw; face.forEach((f, i) => { M.compose(V(f[2], f[1], i * .01), Q, V(f[3], f[4], f[5])); fm.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = fm.instanceMatrix.needsUpdate = true; B.update(t); };
}
