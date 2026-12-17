import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Dodge roll: dust puffs kick up along the ground and curl backward over the rolling path, then shrink into clods.
export const info = { title: 'Dodge roll', place: 'caster', cell: 128, frames: 8, fps: 16, loop: false, center: [.9, .45, 0], time: i => .03 + i * .065 };
const ROLL = .26;
export function create(root) {
  const U = { A: rgb(.24, .13, .07), B: rgb(.60, .42, .25), C: rgb(.84, .70, .50), D: rgb(.99, .93, .78) };
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), N = 26;
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  // Each puff is born under the roller and curls up and back along a half loop.
  const puffs = Array.from({ length: N }, (_, i) => { const f = i / (N - 1), side = (i % 2 ? 1 : -1);
    return { f, b: f * ROLL, x: lerp(.0, 1.75, f), z: side * (.12 + .28 * R()), r: lerp(.62, .38, f) * (.8 + .4 * R()), s: lerp(.30, .2, f) * (.8 + .4 * R()), L: .26 + .12 * R(), side }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const R2 = rng(7), clods = Array.from({ length: 8 }, (_, i) => { const f = .1 + i / 9, b = f * ROLL, v = V(-.6 - R2(), 1.6 + R2(), (i % 2 ? 1 : -1) * (.5 + R2())), o = V(lerp(0, 1.75, f), .05, 0), s = .055 + .03 * R2();
    return t => { const q = t - b, n = q / .4; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y = Math.max(.04, p.y - 5 * q * q); return { p, v: V(v.x, v.y - 10 * q, v.z), s, len: s * 1.8, heat: .55 - n * .2 }; }; });
  const B = new Bits(root, clods, U);
  return t => {
    puffs.forEach((p, i) => { const q = t - p.b, n = clamp(q / p.L);
      if (q < 0 || n >= 1) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); return; }
      const ph = easeOut(n, 2) * Math.PI * 1.15, s = p.s * (n < .15 ? .5 + n / .3 : 1) * (1 - n) ** .8;
      M.compose(V(p.x - Math.sin(ph) * p.r * .8, .08 + (1 - Math.cos(ph)) * p.r * .75, p.z * (1 + n)), Q, V(s * 1.3, s, s)); mesh.setMatrixAt(i, M); heat.setX(i, .95 - n * .55); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
