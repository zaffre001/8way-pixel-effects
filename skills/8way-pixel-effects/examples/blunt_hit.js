import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Blunt hit: a squashed dust-brown ring bulges out with round puffs around it, then the puffs shrink away.
export const info = { title: 'Blunt hit', place: 'target', cell: 64, frames: 8, fps: 18, loop: false, center: [0, 1.0, 0], time: i => .01 + i * .04 };
export function create(root) {
  const R = rng(4), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const U = { A: rgb(.20, .12, .10), B: rgb(.62, .46, .32), C: rgb(.90, .80, .60), D: rgb(1., .98, .88), fade: { value: 0 } };
  const g = new THREE.Group(); g.position.y = 1.0; root.add(g);
  // Squashed ring: wide and short, facing the attacker, leaning back so it never goes edge-on
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .2, 6, 32), layer(U, `varying float a; void main(){ a = atan(position.y, position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float fade; varying float a;
    void main(){ float n = vn(vec2(a * 2. + 4., 1.), vec2(512.)); if (n < fade * 1.2 - .1) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.8 - fade * .55 + (n - .5) * .3, 0., 1.)), 1.); }`));
  const pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'; pivot.rotation.set(-.9, Math.PI / 2, 0); pivot.add(ring); g.add(pivot);
  // Puffs: balls merged with MAX so they read as one cloud
  const P = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.28 + RR(-.2, .2); return { d: V(RR(-.4, .3), Math.sin(a) * .55, Math.cos(a)).normalize(), s: RR(.17, .25), sp: RR(.7, 1.0) }; });
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(P.length), 1); geo.setAttribute('iHeat', heat);
  const puffs = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.2 + .8 * e), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), P.length);
  puffs.frustumCulled = false; puffs.renderOrder = 5; g.add(puffs);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => { const k = easeOut(t / .16, 2.5); ring.scale.set(.3 + .55 * k, (.3 + .55 * k) * .55, 1); U.fade.value = clamp((t - .1) / .2);
    P.forEach((b, i) => { const n = clamp((t - .02) / .34), sz = b.s * Math.sin(Math.min(1, n * 4) * 1.57) * (1 - n) ** .7, s = sz < .07 ? 0 : sz;
      M.compose(b.d.clone().multiplyScalar(.35 + .55 * easeOut(n, 2) * b.sp), Q, V(s, s, s)); puffs.setMatrixAt(i, M); heat.setX(i, .95 - n * .5); });
    puffs.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
