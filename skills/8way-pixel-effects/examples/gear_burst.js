import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Gear burst: a machine pops in an orange flash, throwing solid brass gears and steel springs that tumble, land and shrink in steps.
export const info = { title: 'Gear burst', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .85, 0], time: i => .02 + i * .042 };
const LV = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LF = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
  gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .66 : .92), 1.); }`;
const lit = U => layer(U, LV, LF, { depthWrite: true, side: THREE.FrontSide });
const back = A => layer({ A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
function gearGeo(R, n) { const s = new THREE.Shape(), ri = R - .1, k = n * 4;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, r = [ri, R, R, ri][i % 4]; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const h = new THREE.Path(); h.absarc(0, 0, R * .32, 0, Math.PI * 2, true); s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, { depth: .13, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.065); }
class Helix extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { const a = u * Math.PI * 2 * 2.5; return o.set(Math.cos(a) * .22, (u - .5) * .9, Math.sin(a) * .22); } }
export function create(root) {
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), TAU = Math.PI * 2;
  const brass = { A: rgb(.24, .12, .03), B: rgb(.64, .42, .12), C: rgb(.92, .72, .30), D: rgb(1., .95, .70) };
  const steel = { A: rgb(.10, .12, .20), B: rgb(.38, .44, .54), C: rgb(.66, .73, .82), D: rgb(.95, .97, 1.) };
  const parts = [], O = V(0, .85, 0), N = 5;
  for (let i = 0; i < N; i++) { const spring = i % 3 === 2, r = spring ? .5 : RR(.42, .6), geo = spring ? new THREE.TubeGeometry(new Helix(), 60, .08, 6) : gearGeo(r, Math.max(6, Math.round(r * 22)));
    const g = new THREE.Group(), m = new THREE.Mesh(geo, lit(spring ? steel : brass)), o = new THREE.Mesh(geo, back((spring ? steel : brass).A));
    m.renderOrder = 3; o.renderOrder = 2; o.scale.setScalar(1 + .045 / (spring ? .24 : r)); g.add(o, m); root.add(g);
    const a = i / N * TAU + RR(-.3, .3), sp = RR(2.3, 2.7);
    parts.push({ g, v: V(Math.cos(a) * sp, RR(2.0, 2.8), Math.sin(a) * sp), ax: V(RR(-1, 1), RR(-1, 1), RR(-1, 1)).normalize(), w: RR(8, 16) * (R() < .5 ? -1 : 1), e: RR(.3, .4), r }); }
  // Flash: hot balls merged with MAX blending
  const F = { A: rgb(.40, .10, .02), B: rgb(.95, .42, .06), C: rgb(1., .80, .30), D: rgb(1., 1., .85) };
  const fg = new THREE.IcosahedronGeometry(1, 2), NF = 6, fh = new THREE.InstancedBufferAttribute(new Float32Array(NF), 1); fg.setAttribute('iHeat', fh);
  const flash = new THREE.InstancedMesh(fg, layer(F, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.2 + .9 * e), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), NF);
  flash.frustumCulled = false; flash.renderOrder = 6; root.add(flash);
  const fl = Array.from({ length: NF }, (_, i) => ({ d: i ? V(RR(-1, 1), RR(-.6, 1), RR(-1, 1)).normalize().multiplyScalar(RR(.25, .45)) : V(0, 0, 0), s: i ? RR(.22, .34) : .5 }));
  const sp = Array.from({ length: 12 }, () => { const v = V(RR(-1, 1), RR(.2, 1.2), RR(-1, 1)).normalize().multiplyScalar(RR(3, 5)), life = RR(.15, .3);
    return t => { const n = t / life; if (n > 1) return null; const p = O.clone().addScaledVector(v, t); p.y -= 4 * t * t; return { p, v, s: .045, len: .16 * (1 - n * .5), heat: 1 - n * .6 }; }; });
  const B = new Bits(root, sp, F), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion();
  return t => {
    parts.forEach(p => { const e = (1 - Math.exp(-2.2 * t)) / 2.2, s = 1 - Math.ceil(clamp((t - p.e) / .3) * 3) / 3 * .5;
      p.g.position.set(O.x + p.v.x * e, Math.max(p.r * .5, O.y + p.v.y * t - 4.6 * t * t), O.z + p.v.z * e);
      p.g.quaternion.setFromAxisAngle(p.ax, p.w * e); p.g.scale.setScalar(Math.max(1e-4, s * Math.min(1, .5 + t * 8))); });
    fl.forEach((f, i) => { const k = easeOut(t / .06, 2), s = f.s * k * (1 - clamp((t - .06) / .16)); M.compose(O.clone().addScaledVector(f.d, k), Q0, V(s, s, s)); flash.setMatrixAt(i, M); fh.setX(i, i ? .8 : 1.); });
    flash.instanceMatrix.needsUpdate = fh.needsUpdate = true; B.update(t);
  };
}
