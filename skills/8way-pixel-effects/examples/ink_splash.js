import { THREE, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Ink splash: sharp-edged blots of black ink are flung forward, slap flat on the ground and shrink away.
export const info = { title: 'Ink splash', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.2, .45, 0], time: i => .02 + i * .05 };
export function create(root) {
  const R = rng(13), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.01, .01, .03), B: rgb(.04, .04, .06), C: rgb(.12, .12, .16), D: rgb(.42, .44, .52) };
  const shape = new THREE.Shape(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, r = i % 2 ? .55 + .2 * R() : .9 + .3 * R(); i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(r, 0); }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .25, bevelEnabled: false }).translate(0, 0, -.125).rotateX(-Math.PI / 2);
  const blots = Array.from({ length: 7 }, (_, i) => ({ v: V(1.9 + 1.6 * R(), .6 + R() * .9, (i - 3) * .8 + (R() - .5) * .3), size: .42 + .22 * R(), spin: (R() - .5) * 8, end: .5 + R() * .2 }));
  const mesh = new THREE.InstancedMesh(geo, layer({ ...C }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float h = l < .2 ? .25 : l < .6 ? .42 : l < .85 ? .62 : .8; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), blots.length);
  mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec3 p = position * vec3(1.12, 1.5, 1.12); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }), blots.length);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), G = 14;
  return t => {
    blots.forEach((b, i) => { const land = (b.v.y + Math.sqrt(b.v.y ** 2 + 2 * G * .85)) / G, q = Math.min(t, land), p = V(.3, .85, 0).addScaledVector(b.v, q); p.y = Math.max(.02, .85 + b.v.y * q - G / 2 * q * q);
      const fly = t < land, sp = clamp((t - land) / .08), sh = 1 - clamp((t - b.end) / .2), s = b.size * (sh > 0 ? sh ** .7 : 0);
      E.set(fly ? .5 * Math.sin(t * b.spin) : 0, Math.atan2(-b.v.z, b.v.x) + (fly ? t * b.spin : land * b.spin), fly ? .4 : 0); Q.setFromEuler(E);
      M.compose(p, Q, fly ? V(s * 1.4, s * .9, s * .8) : V(s * (1.4 + .3 * sp), s * (.9 - .5 * sp), s * (.8 + .4 * sp))); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
