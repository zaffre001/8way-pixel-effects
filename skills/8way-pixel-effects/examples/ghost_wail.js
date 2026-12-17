import { THREE, layer, rgb, clamp, easeOut, lerp } from '8way-pixel-effects';
// Ghost wail: a huge screaming ghost face lunges forward, stretching a long wispy tail behind it, then tears apart into ragged holes.
export const info = { title: 'Ghost wail', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.3, 1.0, 0], time: i => .02 + i * .036 };
export function create(root) {
  const U = { fade: { value: 0 }, mouth: { value: 0 }, A: rgb(.10, .05, .26), B: rgb(.44, .42, .82), C: rgb(.78, .80, 1), D: rgb(1, 1, 1) };
  const face = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 3), layer(U,
    `varying vec3 n, o; void main(){ o = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float fade, mouth; uniform vec3 A, B, C, D; varying vec3 n, o;
    void main(){ if (vn(o.xy * 2.2 + o.z * 1.5 + 7., vec2(512.)) < fade * 1.1) discard;
      vec2 f = n.xy; float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .15 ? .36 : l < .6 ? .66 : .9;
      vec2 e = vec2(abs(f.x), f.y) - vec2(.27, .24); e = vec2(e.x * .87 + e.y * .5, e.y * .87 - e.x * .5);
      if (length(e * vec2(1.3, .7)) < .17) h = 0.;
      if (abs(f.y - .5 + abs(f.x) * .55) < .05 && abs(f.x) > .1 && abs(f.x) < .42) h = .12;
      if (length((f - vec2(0., -.34)) * vec2(1.05, .55 / max(mouth, .35))) < .26) h = f.y < -.5 ? .12 : 0.;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  face.renderOrder = 6; root.add(face);
  const N = 12, geo = new THREE.IcosahedronGeometry(1, 1), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const T = { ...U };
  const tail = new THREE.InstancedMesh(geo, layer(T, `attribute float iHeat; varying float h, e; varying vec3 w; void main(){ h = iHeat; w = (instanceMatrix * vec4(position, 1.)).xyz; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform float fade; uniform vec3 A, B, C, D; varying float h, e; varying vec3 w; void main(){ if (e < 0. || vn(w.xz * 2. + w.y * 1.5, vec2(512.)) < fade * 1.1) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.3 + .7 * e), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  tail.frustumCulled = false; tail.renderOrder = 2; root.add(tail);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a);
  return t => {
    const run = easeOut(t / .34, 3), x = lerp(.3, 2.15, run), str = 1 + .35 * Math.sin(clamp(t / .4) * Math.PI);
    face.position.set(x, 1.25 + .08 * Math.sin(t * 14), 0); face.scale.set(str, 1.3 / Math.sqrt(str), 1 / Math.sqrt(str) * .95);
    U.mouth.value = clamp(t / .14) * (1.1 + .15 * Math.sin(t * 40)); U.fade.value = clamp((t - .36) / .26) * .85;
    for (let i = 0; i < N; i++) { const k = (i + 1) / N, px = lerp(x - .3, .0, k * Math.min(1, run * 1.3 + .1)), s = lerp(.55, .12, k) * (1 - .3 * U.fade.value);
      M.compose(V(px, 1.2 - k * .55 + Math.sin(k * 7 - t * 18) * .1, Math.sin(k * 5 + t * 12) * .14 * k), Q, V(s * 1.4, s, s)); tail.setMatrixAt(i, M); heat.setX(i, .78 - k * .4); }
    tail.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
