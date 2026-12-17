import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Torch: one tall flame tongue leans back from a wooden torch as if blown by wind, licking upward in a seamless loop.
export const info = { title: 'Torch flame', place: 'caster', cell: 128, frames: 8, fps: 12, loop: true, center: [-.55, 1.85, 0], time: i => i / 8 };
export function create(root) {
  const U = { A: rgb(.42, .05, .04), B: rgb(.92, .30, .05), C: rgb(1., .70, .16), D: rgb(1., .97, .72) };
  const WOOD = { A: rgb(.13, .06, .04), B: rgb(.36, .19, .09), C: rgb(.56, .33, .16), D: rgb(.78, .55, .30) };
  const R = rng(7), V = (...a) => new THREE.Vector3(...a);
  // Handle: a lit wooden shaft with a dark back face one dot wider
  const shaft = new THREE.CylinderGeometry(.11, .08, 1.3, 6).translate(0, .6, 0);
  const wood = new THREE.Mesh(shaft, layer(WOOD, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
     gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .15 : l < .45 ? .38 : l < .8 ? .62 : .85), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const rim = new THREE.Mesh(shaft, layer({ A: WOOD.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .04; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  wood.renderOrder = 2; rim.renderOrder = 1; wood.frustumCulled = rim.frustumCulled = false; root.add(wood, rim);
  // Flame: overlapping balls, the hotter one wins, rising and bending backward
  const N = 34, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N + 2), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1.0 * pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N + 2);
  mesh.frustumCulled = false; mesh.renderOrder = 5; root.add(mesh);
  const tongue = Array.from({ length: N }, (_, i) => ({ ph: i / N, a: R() * 6.28, w: .05 + .1 * R(), s: .8 + .4 * R() }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const sp = Array.from({ length: 5 }, (_, i) => { const ph = i / 5, a = i * 2.3;
    return t => { const n = (ph + t) % 1; if (n < .35) return null; return { p: V(-.3 - n * 1.2, 1.5 + n * 1.5, Math.sin(a + n * 6) * .3), v: V(-1, 1.2, 0), s: .055, len: .1, heat: 1 - n * .7 }; }; });
  const B = new Bits(root, sp, U, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => {
    tongue.forEach((b, i) => { const n = (b.ph + t) % 1, y = 1.3 + n * 2.3, back = -Math.pow(n, 1.4) * 1.5;
      const sway = Math.sin(n * 7 + b.a + t * Math.PI * 4) * b.w * (.4 + n), s = (.06 + .3 * Math.sin(Math.PI * Math.min(1, Math.pow(n, .6) * 1.15)) * (1 - n * .35)) * b.s;
      M.compose(V(back + sway * .5, y, sway), Q, V(s * 1.05, s * 1.25, s)); if (s < .09) M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); heat.setX(i, .9 - n * .5); });
    const beat = 1 + .07 * Math.sin(t * Math.PI * 4);
    M.compose(V(-.02, 1.32, 0), Q, V(.17 * beat, .2, .17 * beat)); mesh.setMatrixAt(N, M); heat.setX(N, .85);
    M.compose(V(-.18, 1.7, 0), Q, V(.24, .3 / beat, .24)); mesh.setMatrixAt(N + 1, M); heat.setX(N + 1, .82);
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
