import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Cannonball: a solid iron ball rolls forward with a spinning highlight band, trailing puffs of smoke. Loops seamlessly.
export const info = { title: 'Cannonball', place: 'projectile', cell: 64, frames: 8, fps: 16, loop: true, center: [-.36, .05, 0], time: i => i / 8 };
export function create(root) {
  const I = { A: rgb(.07, .07, .10), B: rgb(.24, .25, .30), C: rgb(.52, .55, .62), D: rgb(.92, .94, 1.) };
  const S = { A: rgb(.20, .18, .18), B: rgb(.42, .40, .40), C: rgb(.64, .62, .60), D: rgb(.86, .84, .80) };
  const V = (...a) => new THREE.Vector3(...a);
  // Iron ball: flat tones per light band, light fixed at top left in view space; a band on the ball spins with it
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 3), layer(I, `varying vec3 n, o; void main(){ o = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 n, o;
    void main(){ float l = dot(normalize(n), normalize(vec3(-.55, .62, .50)));
      float h = l < -.1 ? .14 : l < .45 ? .40 : l < .85 ? .62 : .98;
      if (abs(o.x) < .06 && o.y > 0.) h = max(h, .62) + .12;                       // spinning band
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { side: THREE.FrontSide, depthWrite: true }));
  ball.renderOrder = 4; root.add(ball);
  const back = new THREE.Mesh(new THREE.IcosahedronGeometry(.34, 3), layer({ A: I.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { side: THREE.BackSide, depthWrite: true }));
  back.renderOrder = 3; root.add(back);
  // Smoke puffs: rolling clumps that grow, drift up and shrink away
  const R = rng(3), N = 14, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const smoke = new THREE.InstancedMesh(geo, layer(S, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.25 + .8 * e), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  smoke.frustumCulled = false; smoke.renderOrder = 2; root.add(smoke);
  const puffs = Array.from({ length: N }, (_, i) => ({ ph: i / N, a: R() * 6.28, s: .8 + .4 * R() }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const sp = Array.from({ length: 4 }, (_, i) => { const ph = i / 4, a = i * 2.2; return t => { const n = (ph + t) % 1; if (n > .5) return null;
    return { p: V(-.25 - n * .9, .1 + Math.sin(a) * .15 + n * .2, Math.cos(a) * .2), v: V(-1, .2, 0), s: .045, len: .09, heat: .95 - n }; }; });
  const B = new Bits(root, sp, { A: rgb(.4, .12, .03), B: rgb(.9, .4, .08), C: rgb(1., .75, .3), D: rgb(1., .95, .8) });
  return t => {
    ball.rotation.z = -t * Math.PI * 2;
    puffs.forEach((b, i) => { const n = (b.ph + t) % 1, s = (.08 + .13 * Math.sin(Math.PI * Math.min(1, n * 1.15))) * b.s;
      M.compose(V(-.28 - n * .9, .02 + n * .28 + Math.sin(b.a + n * 6) * .05, Math.cos(b.a + n * 6) * .09), Q, V(s, s, s)); smoke.setMatrixAt(i, M); heat.setX(i, .95 - n * .7); });
    smoke.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
