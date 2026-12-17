import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Geyser: a cracked rock vent bursts open and six ragged water spikes jet up at different heights, flat spray tears sideways off their tips, then heavy drops rain down in arcs.
export const info = { title: 'Geyser', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.3, 0], time: i => .02 + i * .046 };
const BREAK = .36, BEND = .08;
export function create(root) {
  const W = { T: { value: 0 }, A: rgb(.03, .14, .28), B: rgb(.08, .44, .70), C: rgb(.42, .82, .95), D: rgb(.93, 1., 1.) };
  const S = { A: rgb(.09, .08, .08), B: rgb(.30, .26, .24), C: rgb(.47, .42, .38), D: rgb(.64, .59, .53) };
  const R = rng(31), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const LINE = `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`;
  // Jets ripple and bend outward: the bend is added after the instance transform, along the jet's own lean
  const WOB = `uniform float T; vec4 wob(vec3 p){ float k = instanceMatrix[3].x * 7. + instanceMatrix[3].z * 5.; p.xz *= 1. + .3 * sin(p.y * 11. - T * 50. + k) * step(.06, p.y);
    vec4 w = instanceMatrix * vec4(p, 1.); vec2 d = normalize(instanceMatrix[0].xz + vec2(1e-4)); w.xz += d * ${BEND.toFixed(2)} * length(instanceMatrix[1].xyz) * p.y * p.y; return w; }`;
  const OUT = `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz) * .04; gl_Position = projectionMatrix * m; }`;
  const pair = (geo, mat, C, n, order, vs = OUT) => { const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.InstancedMesh(geo, layer({ A: C.A, T: W.T }, vs, LINE, { depthWrite: true, side: THREE.BackSide }), n);
    o.instanceMatrix = m.instanceMatrix; m.frustumCulled = o.frustumCulled = false; m.renderOrder = order + 1; o.renderOrder = order; root.add(o, m); return m; };
  // Water spikes: tall thin cones leaning outward, with streaks rushing up them and white foam near the tip
  const spikes = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.28 + RR(-.3, .3), r = RR(.22, .4);
    return { p: V(Math.cos(a) * r, 0, Math.sin(a) * r), a, lean: [.06, .26, .14, .32, .2, .28][i], h: [2.7, 1.7, 2.3, 1.25, 2.0, 1.5][i], w: RR(.2, .26), b: [0, .05, .02, .08, .035, .065][i] }; });
  const sg = new THREE.CylinderGeometry(0, 1, 1, 10, 14).translate(0, .5, 0);
  const sm = pair(sg, layer(W, WOB + `varying vec3 o; varying float e; void main(){ o = position; e = abs(normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z); gl_Position = projectionMatrix * modelViewMatrix * wob(position); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec3 o; varying float e;
    void main(){ float a = atan(o.z, o.x), n = vn(vec2(a * 1.6, o.y * 3.5 - T * 14.), vec2(10.05, 512.));
      float h = .2 + e * .42 + (n - .5) * .5 + smoothstep(.62, .9, o.y) * .45; h = h < .3 ? .2 : h < .55 ? .45 : h < .8 ? .7 : .95;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true }), W, 6, 3, WOB + OUT.replace('instanceMatrix * vec4(position, 1.)', 'wob(position)'));
  // Cracked vent: rock slabs pushed up and out around the hole
  const rocks = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28 + RR(-.2, .2), r = RR(.52, .7); return { a, r, s: V(RR(.22, .3), RR(.14, .2), RR(.17, .24)), rot: V(RR(-.4, .4), RR(0, 6), RR(.2, .6)) }; });
  const rm = pair(new THREE.DodecahedronGeometry(1, 0), layer({ ...S }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .9), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), S, 7, 1);
  // White foam boiling in the vent
  const FU = { ...W, f: { value: 0 } };
  const foam = new THREE.Mesh(new THREE.CircleGeometry(.62, 32).rotateX(-Math.PI / 2).translate(0, .06, 0), layer(FU, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform float T, f; uniform vec3 A, B, C, D; varying vec2 q; void main(){ float n = fbm(q * 4. + T * 3.), r = length(q) / .62; if (r + (n - .5) * .5 > f) discard; gl_FragColor = vec4(ramp(A, B, C, D, n > .55 ? .95 : n > .4 ? .7 : .45), 1.); }`));
  foam.frustumCulled = false; foam.renderOrder = 2; root.add(foam);
  // Each jet bends outward as it rises, so the tips spill over like water
  const tipOf = (s, f = 1) => { const d = V(Math.cos(s.a), 0, Math.sin(s.a)), h = s.h * f; return s.p.clone().addScaledVector(d, Math.sin(s.lean) * h + BEND * s.h * f * f).setY(Math.cos(s.lean) * h); };
  // Spray: long flat streaks torn sideways off every tip; then heavy drops peel off and fall in arcs
  const spray = [], drops = [];
  spikes.forEach((s, i) => { const n = [7, 3, 6, 2, 5, 3][i];
    for (let j = 0; j < n; j++) { const side = j % 2 ? 1 : -1, a = s.a * .3 + side * 1.5708 + RR(-.5, .5) + (i % 2) * 1.57, sp = RR(2.2, 3.), v = V(Math.cos(a) * sp, RR(0, .3), Math.sin(a) * sp), b = s.b + .08 + j * .035, L = RR(.18, .24), th = RR(.085, .1);
      spray.push(t => { const q = t - b, k = q / L; if (q < 0 || k > 1 || t > BREAK + .1) return null; const p = tipOf(s, .97).addScaledVector(v, q); p.y -= 3 * q * q; return { p, v: V(v.x, v.y - 6 * q, v.z), s: th * (1 - k * .5), len: .5 * (1 - k * .5), heat: .97 - k * .3 }; }); }
    for (let j = 0; j < 3; j++) { const f = RR(.45, 1), a = s.a + RR(-.6, .6), sp = RR(.9, 1.7), v = V(Math.cos(a) * sp, RR(.5, 1.5), Math.sin(a) * sp), b = BREAK + RR(-.02, .1), L = RR(.28, .34), th = RR(.1, .14);
      drops.push(t => { const q = t - b, k = q / L; if (q < 0 || k > 1) return null; const p = tipOf(s, f).addScaledVector(v, q); p.y -= 7 * q * q; if (p.y < .05) return null;
        return { p, v: V(v.x, v.y - 14 * q, v.z), s: th * (1 - k * .45), len: th * (1.2 + k * .6), heat: .75 - k * .4 }; }); } });
  const B1 = new Bits(root, spray, W), B2 = new Bits(root, drops, W, new THREE.IcosahedronGeometry(1, 1));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => { W.T.value = t;
    spikes.forEach((s, i) => { const q = t - s.b, up = q < 0 ? 0 : easeOut(q / .09, 2) * (1 + .08 * Math.sin(q * 60) * Math.exp(-q * 12)), brk = clamp((t - BREAK - i * .015) / .14);
      const h = s.h * up * (1 - brk), w = s.w * Math.min(1, up * 1.5) * (1 - brk * .4);
      E.set(0, -s.a, -s.lean, 'YZX'); Q.setFromEuler(E); M.compose(s.p, Q, V(w, Math.max(h, 1e-4), w)); if (h < .1) M.makeScale(0, 0, 0); sm.setMatrixAt(i, M); });
    const op = easeOut(t / .06, 2), sink = clamp((t - .56) / .14);
    rocks.forEach((r, i) => { const d = r.r * lerp(.7, 1, op) + sink * .1, k = op * (1 - sink * sink); E.set(r.rot.x, r.rot.y, r.rot.z * op); Q.setFromEuler(E);
      M.compose(V(Math.cos(r.a) * d, r.s.y * .4 * op - sink * .1, Math.sin(r.a) * d), Q, r.s.clone().multiplyScalar(k)); if (k < .3) M.makeScale(0, 0, 0); rm.setMatrixAt(i, M); });
    sm.instanceMatrix.needsUpdate = rm.instanceMatrix.needsUpdate = true;
    FU.f.value = easeOut(t / .08) * (1 - clamp((t - .45) / .2)) * 1.1; foam.visible = FU.f.value > .15; B1.update(t); B2.update(t);
  };
}
