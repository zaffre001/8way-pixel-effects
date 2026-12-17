import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// A spinning octahedron frame of solid bars expands from a flash, then bursts into its eight triangular faces that fly apart and shrink.
export const info = { title: 'Arcane explosion', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .04 };
const BURST = .30, END = .64, Y = 1.0;
export function create(root) {
  const C = { A: rgb(.24, .04, .30), B: rgb(.62, .16, .74), C: rgb(.95, .45, .90), D: rgb(1., .90, 1.) };
  const SV = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const SF = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .62 : .86; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
  // Back face grown by about one dot around the piece: the dark outline
  const OV = `uniform vec3 G; void main(){ vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (1. + .036 / max(s * G, vec3(.005))), 1.); }`;
  const solid = (geo, G) => { const g = new THREE.Group(), u = { ...C, k: { value: 0 } };
    const f = new THREE.Mesh(geo, layer(u, SV, SF, { depthWrite: true, side: THREE.FrontSide })); f.renderOrder = 3;
    const o = new THREE.Mesh(geo, layer({ A: C.A, G: { value: G } }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide })); o.renderOrder = 2;
    g.add(f, o); g.u = u; frame.add(g); return g; };
  const frame = new THREE.Group(); frame.position.y = Y; root.add(frame);
  const V = (...a) => new THREE.Vector3(...a), R = rng(4);
  const vs = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
  const edges = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (vs[i].dot(vs[j]) > -.5) edges.push([vs[i], vs[j], solid(new THREE.BoxGeometry(1, 1, 1), V(.5, .5, .5))]);
  const faces = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const n = V(sx, sy, sz).normalize(), m = solid(new THREE.CylinderGeometry(1, 1, 1, 3), V(1, .5, 1));
    m.quaternion.setFromUnitVectors(V(0, 1, 0), n); faces.push({ n, m, q0: m.quaternion.clone(), spin: V(R() - .5, R() - .5, R() - .5).normalize(), w: 8 + 8 * R(), sp: 1.6 + .8 * R() }); }
  // Core flash
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), layer({ ...C }, `varying float e; void main(){ e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, .55 + .45 * e), 1.); }`)); core.renderOrder = 4; frame.add(core);
  const Y1 = V(0, 1, 0), Qs = new THREE.Quaternion();
  return t => {
    const R0 = .35 + 1.05 * easeOut(t / BURST, 2.5), on = t < BURST; frame.rotation.set(.35, t * 4.5, .2);
    const cs = t < .1 ? .55 * (1 - t / .1) + .05 : 0; core.scale.setScalar(cs); core.visible = cs > 0;
    edges.forEach(([a, b, m]) => { m.visible = on; if (!on) return; const p = a.clone().add(b).multiplyScalar(R0 / 2), d = b.clone().sub(a);
      m.position.copy(p); m.quaternion.setFromUnitVectors(Y1, d.clone().normalize()); m.scale.set(.13, d.length() * R0 + .13, .13); m.children[0].material.uniforms.k.value = t < .08 ? .2 : 0; });
    faces.forEach(f => { const q = t - BURST, n = q / (END - BURST); f.m.visible = q >= 0 && n < 1; if (!f.m.visible) return;
      const d = R0 / 3 * Math.sqrt(3) + f.sp * (1 - Math.exp(-4 * q)) / 4 * 1.4, s = .72 * R0 * (1 - n) ** .8;
      f.m.position.copy(f.n).multiplyScalar(d); Qs.setFromAxisAngle(f.spin, q * f.w); f.m.quaternion.copy(Qs).multiply(f.q0); f.m.scale.set(s, .1, s); f.m.children[0].material.uniforms.k.value = q < .04 ? .25 : -.05 * n; });
  };
}
