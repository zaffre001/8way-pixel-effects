import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Fire whip: a burning lash swings from back right round to the front left, the tip lagging and cracking with a flash, then the rope breaks into burning chunks.
export const info = { title: 'Fire whip', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.7, .7, .2], time: i => .02 + i * .03 };
const LEN = 2.6, N = 64, SW = .2, A0 = 40, A1 = -34, rad = Math.PI / 180;
export function create(root) {
  const U = { A: rgb(.36, .03, .14), B: rgb(.88, .20, .12), C: rgb(1., .58, .14), D: rgb(1., .93, .58) };
  const R = rng(23), V = (...a) => new THREE.Vector3(...a);
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N + 1), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.06 + pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N + 1);
  mesh.frustumCulled = false; root.add(mesh);
  const cut = Array.from({ length: N }, () => R());   // where the rope will break
  // The rope: each point follows the root angle with a delay that grows toward the tip
  const ang = (t, f) => lerp(A0, A1, easeOut((t - f * .1) / SW, 2.2)) * rad;
  const rope = t => { const pts = [], hand = V(-.45, 1.25, .25); let p = hand.clone();
    for (let i = 0; i < N; i++) { const f = i / (N - 1), a = ang(t, f), ds = LEN / N, drop = lerp(.05, -.5, f) + .9 * Math.sin(f * 6.3 - t * 30) * f * (1 - clamp(t * 2.5)) * (1 - clamp(t * 3) * .4);
      p = p.clone().add(V(Math.cos(a) * ds, drop * ds, Math.sin(a) * ds)); pts.push(p); } return pts; };
  // Sparks thrown from the tip as it cracks
  const sp = Array.from({ length: 8 }, (_, i) => { const born = SW * .8 + i * .012, a = R() * 6.28, v = V(Math.cos(a) * 2.2, 1 + R() * 1.6, Math.sin(a) * 2.2);
    return t => { const q = t - born, n = q / .25; if (q < 0 || n > 1) return null; const o = rope(born)[N - 1]; return { p: o.clone().addScaledVector(v, q).add(V(0, -4 * q * q, 0)), v, s: .06 * (1 - n * .3), len: .14, heat: 1 - n * .6 }; }; });
  const B = new Bits(root, sp, U, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    const pts = rope(t), fade = clamp((t - SW - .06) / .3);
    pts.forEach((p, i) => { const f = i / (N - 1), gap = Math.sin(f * 31 + 1.3) * .5 + .5;
      let s = lerp(.2, .085, f) * (1 + .12 * Math.sin(f * 40 - t * 50)) * easeOut(t / .05);
      s *= gap < fade * .85 ? 0 : 1 - fade * .5;   // the rope breaks into chunks that shrink
      const drop = fade * fade * .5 * (cut[i] + .5);
      M.compose(V(p.x, p.y - drop, p.z), Q, V(s, s, s)); if (s < .04) M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); heat.setX(i, (.82 + f * .2) * (1 - fade * .35)); });
    const crack = clamp(1 - Math.abs(t - SW * .95) / .05), cs = .32 * crack;
    M.compose(pts[N - 1], Q, V(cs, cs, cs)); if (cs < .07) M.makeScale(0, 0, 0); mesh.setMatrixAt(N, M); heat.setX(N, 1.1);
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
