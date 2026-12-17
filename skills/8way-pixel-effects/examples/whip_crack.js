import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Whip crack: an S-curved lash rolls forward to full length, a star cracks at the tip, then the lash breaks into chunks.
export const info = { title: 'Whip crack', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [1.45, .75, 0], time: i => .03 + i * .045 };
const OUT = .15, N = 52;
export function create(root) {
  const U = { A: rgb(.16, .07, .04), B: rgb(.50, .28, .13), C: rgb(.80, .58, .30), D: rgb(1., .88, .58) };
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  const R = rng(4), cut = Array.from({ length: 7 }, () => R()), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const at = (s, t) => { const L = 2.75 * easeOut(t / OUT, 2) + .15, ph = 2 * Math.PI * (s * 1.15 - t * 3), env = Math.sin(Math.PI * Math.min(1, s * 1.1)) ** .6;
    return V(.25 + s * L, 1.05 - s * .75 + .22 * Math.sin(ph + 1.2) * env, .62 * Math.sin(ph) * env); };
  const sc = { A: rgb(.45, .18, .04), B: rgb(.98, .66, .18), C: rgb(1., .93, .55), D: rgb(1., 1., 1.) };
  const dirs = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.28; return V(.35, Math.sin(a), Math.cos(a)).normalize(); });
  const bits = dirs.map((d, i) => t => { const q = t - OUT, n = q / .2; if (q < 0 || n > 1) return null; const tip = at(1, OUT);
    return { p: tip.addScaledVector(d, .12 + q * 1.6), v: d, s: (i % 2 ? .065 : .09) * (1 - n * .5), len: (i % 2 ? .28 : .42) * (1 - n * .7), heat: 1 - n * .7 }; });
  const Bt = new Bits(root, bits, sc);
  return t => { const br = clamp((t - .2) / .16);
    for (let i = 0; i < N; i++) { const s = i / (N - 1), seg = Math.floor(s * 7), gone = br > .2 + cut[seg] * .6 || Math.abs(s * 7 - seg - .5) > .5 - br * .18;
      const r = gone ? 0 : lerp(.15, .095, s) * (1 - br * .3); M.compose(at(s, Math.min(t, .3)), Q, V(r, r, r)); mesh.setMatrixAt(i, M); heat.setX(i, .78 + (t < OUT + .04 && s > .8 ? .2 : 0)); }
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; Bt.update(t); };
}
