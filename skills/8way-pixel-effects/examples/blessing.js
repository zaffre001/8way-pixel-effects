import { THREE, Bits, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Big white feathers drift down around the target while a golden ground ring closes in, flares, and breaks into arcs.
export const info = { title: 'Blessing', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.25, 0], time: i => .03 + i * .06 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .22 : l < .45 ? .45 : l < .8 ? .7 : .95; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .04; gl_Position = projectionMatrix * m; }`;
export function create(root) {
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), N = 7;
  const F = { A: rgb(.36, .30, .52), B: rgb(.80, .80, .93), C: rgb(.96, .95, 1.), D: rgb(1., 1., 1.) };
  // A feather: a long flattened diamond with a bent tip
  const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(.13, .05, .36);
  const mesh = new THREE.InstancedMesh(geo, layer(F, VS, FS, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer({ A: F.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .7, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; [mesh, line].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 3 - i; root.add(m); });
  const fe = Array.from({ length: N }, (_, i) => ({ a: i / N * 6.28 + R() * .5, r: lerp(.55, 1.15, R()), y0: lerp(2.5, 3.1, R()), b: i * .045, sp: 1 + R(), ph: R() * 6.28 }));
  // Ring on the ground
  const U = { A: rgb(.46, .22, .05), B: rgb(.93, .68, .20), C: rgb(1., .90, .52), D: rgb(1., 1., .86), r: { value: 1.6 }, fade: { value: 0 }, hot: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float r, fade, hot; varying vec2 q;
    void main(){ float d = length(q), a = atan(q.y, q.x), n = vn(vec2(a * 2.55, 1.), vec2(16., 99.));
      float w = .14 + hot * .06, x = 1. - abs(d - r) / w; float f = x - fade * 1.6 * (1. - n) - fade * .3;
      if (f < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.2 + x * .55 + hot * .35 - fade * .2, 0., 1.)), 1.); }`));
  ring.position.y = .01; ring.renderOrder = 1; root.add(ring);
  const bits = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28, s = .05 + .02 * R();
    return t => { const q = t - .62, n = q / .3; if (q < 0 || n > 1) return null; return { p: V(Math.cos(a) * .7, .1 + q * 3.4, Math.sin(a) * .7), v: V(0, 1, 0), s, len: .2 * (1 - n) + .06, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, bits, U);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  return t => {
    fe.forEach((f, i) => { const q = Math.max(0, t - f.b), fall = clamp(q / .75), y = lerp(f.y0, .25, easeOut(fall, 1.4)), sw = Math.sin(q * 6 * f.sp + f.ph);
      const s = q > .7 ? Math.max(0, 1 - (q - .7) / .2) : 1, r = f.r * (1 - fall * .35);
      E.set(sw * .7, f.a + q * 2, .5 + sw * .5); Q.setFromEuler(E);
      M.compose(V(Math.cos(f.a + q) * r + sw * .15, y, Math.sin(f.a + q) * r), Q, V(s, s, s)); mesh.setMatrixAt(i, s < .25 ? new THREE.Matrix4().makeScale(0, 0, 0) : M); });
    mesh.instanceMatrix.needsUpdate = true;
    U.r.value = lerp(1.65, .72, easeOut(t / .62, 2)); U.hot.value = clamp(1 - Math.abs(t - .64) / .1); U.fade.value = clamp((t - .7) / .25); B.update(t);
  };
}
