import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Jet thrust: a blue flame roars backward out of a metal nozzle, with a row of bright shock diamonds standing inside it. Loops.
export const info = { title: 'Jet thrust', place: 'projectile', cell: 128, frames: 8, fps: 16, loop: true, center: [-1.45, 0, 0], time: i => i / 8 };
const L = 2.7;
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.08, .05, .36), B: rgb(.22, .34, .95), C: rgb(.58, .86, 1.), D: rgb(1., 1., 1.) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(12), TAU = Math.PI * 2;
  // Plume: a lathe whose radius pinches between the diamonds
  const prof = []; for (let i = 0; i <= 40; i++) { const y = i / 40 * L, k = y / L; prof.push(new THREE.Vector2(.25 * (1 + .9 * k) * (1 - .18 * Math.abs(Math.cos(Math.PI * y / .5))) * (1 - Math.pow(k, 3) * .8) + .01, y)); }
  const plume = new THREE.Mesh(new THREE.LatheGeometry(prof, 20).rotateZ(Math.PI / 2), layer(U, `varying vec2 q; varying float e; void main(){ q = uv; e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q; varying float e;
    void main(){ float n = vn(vec2(q.x * 6., q.y * 8. - T * 16.), vec2(6., 8.)) * .65 + vn(vec2(q.x * 12., q.y * 16. - T * 32.), vec2(12., 16.)) * .35;
      if (n < q.y * 1.15 - .45) discard;
      float h = (.78 - q.y * .5 + (n - .5) * .35) * (.35 + .75 * abs(e));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }));
  plume.renderOrder = 3; root.add(plume);
  // Shock diamonds
  const geo = new THREE.OctahedronGeometry(1, 0), heat = new THREE.InstancedBufferAttribute(new Float32Array(5), 1); geo.setAttribute('iHeat', heat);
  const dia = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h; void main(){ h = iHeat; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h; void main(){ gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), 5);
  dia.frustumCulled = false; dia.renderOrder = 4; root.add(dia);
  // Nozzle: solid metal with a dark back-face outline
  const ng = new THREE.CylinderGeometry(.27, .33, .32, 12, 1, true).rotateZ(Math.PI / 2).translate(.12, 0, 0);
  const M = { A: rgb(.10, .10, .14), B: rgb(.36, .38, .46), C: rgb(.64, .68, .76), D: rgb(.92, .94, 1.) };
  const noz = new THREE.Mesh(ng, layer(M, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .15 : l < .45 ? .4 : l < .8 ? .66 : .9), 1.); }`, { depthWrite: true, side: THREE.DoubleSide, depthTest: true }));
  const out = new THREE.Mesh(ng.clone().scale(1.08, 1.14, 1.14), layer({ A: M.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  noz.renderOrder = 6; out.renderOrder = 5; root.add(out, noz);
  const sp = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, a = R() * TAU, w = .1 + .15 * R();
    return t => { const n = (ph + t * 2) % 1; return { p: V(-.6 - n * 2.2, Math.sin(a) * w * (1 + n * 2), Math.cos(a) * w * (1 + n * 2)), v: V(-1, 0, 0), s: .05, len: .16, heat: .9 - n * .5 }; }; });
  const B = new Bits(root, sp, U), Mx = new THREE.Matrix4(), Q0 = new THREE.Quaternion();
  return t => { U.T.value = t;
    for (let i = 0; i < 5; i++) { const fl = 1 + .1 * Math.sin(TAU * (2 * t + i * .3)), k = 1 - i * .16; Mx.compose(V(-.5 - i * .5, 0, 0), Q0, V(.2 * k * fl, .13 * k, .13 * k)); dia.setMatrixAt(i, Mx); heat.setX(i, 1. - i * .08); }
    dia.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t); };
}
