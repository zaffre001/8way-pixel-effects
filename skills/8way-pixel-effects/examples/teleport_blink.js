import { THREE, Bits, layer, rgb, clamp, easeOut, lerp, rng } from '8way-pixel-effects';
// Teleport blink: body-tall crystal strips fan apart sideways from the caster, then collapse inward to one bright point that pops into a few chips.
export const info = { title: 'Teleport blink', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .95, 0], time: i => .02 + i * .042 };
const OPEN = .22, SHUT = .42, POP = .5;
export function create(root) {
  const C = { A: rgb(.18, .05, .30), B: rgb(.52, .22, .82), C: rgb(.84, .56, 1.), D: rgb(1., .93, 1.) };
  const N = 7, geo = new THREE.BoxGeometry(1, 1, 1), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying vec3 v; varying float k; void main(){ k = iHeat; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; varying float k;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .12 ? .2 : l < .45 ? .4 : l < .8 ? .62 : .85) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal) * .036; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  // Strips spread on a slanted line so they part sideways in every view
  const S = Array.from({ length: N }, (_, i) => { const f = i / (N - 1) * 2 - 1; return { z: f * 1.25, x: f * .9 + (i % 2 ? .12 : -.12), h: 1.9 - Math.abs(f) * .5, w: .2 - Math.abs(f) * .04, k: (1 - Math.abs(f)) * .12 }; });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), layer(C, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 D; void main(){ gl_FragColor = vec4(D, 1.); }`));
  core.position.y = .95; core.renderOrder = 5; root.add(core);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a);
  const R = rng(8), chips = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.28 + .3, v = V(Math.cos(a) * 1.8, 1 + R() * 1.6 - .8, Math.sin(a) * 1.8);
    return t => { const q = t - POP, n = q / .2; if (q < 0 || n > 1) return null; return { p: V(0, .95, 0).addScaledVector(v, q), v, s: .1 * (1 - n * .5), len: .14 * (1 - n * .5), heat: .9 - n * .4 }; }; });
  const B = new Bits(root, chips, C);
  return t => {
    const open = easeOut(t / OPEN, 2), shut = clamp((t - OPEN) / (SHUT - OPEN)) ** 1.6, grow = Math.min(1, t / .05);
    S.forEach((s, i) => { const k = lerp(lerp(.15, 1, open), 0, shut), h = s.h * lerp(1, .04, shut) * grow, w = s.w * lerp(1, .5, shut);
      if (t > SHUT) M.makeScale(0, 0, 0); else M.compose(V(s.x * k, lerp(s.h / 2, .95, shut), s.z * k), Q, V(w, h, w)); mesh.setMatrixAt(i, M); heat.setX(i, s.k + shut * .3); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
    const c = t < SHUT - .06 ? 0 : t < POP ? .22 * clamp((t - SHUT + .06) / .06) : Math.max(0, .22 - (t - POP) * 2.5); core.scale.setScalar(c); core.visible = c > .01;
    B.update(t);
  };
}
