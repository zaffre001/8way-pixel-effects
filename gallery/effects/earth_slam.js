import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Earth slam: the hammer dents the ground, a crack runs forward, and ever larger rocks rise along both sides before collapsing.
export const info = { title: 'Earth slam', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.42, .46, 0], time: i => .02 + i * .055 };
const HIT = .34, TIP = 2.5, RUN = .19, HOLD = .50;

// Solid objects with one tone per face. Anything below ground is cut off.
const VS = `uniform float grow, back; varying vec3 v; varying float wy; attribute vec3 out3;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.xyz += normalize(mat3(modelMatrix) * out3) * grow; wy = w.y; vec4 m = viewMatrix * w; v = m.xyz; m.z -= back; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D, G; uniform float glow, lift; varying vec3 v; varying float wy;
  void main(){ if (wy < 0.) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .50)));
    float h = l < .06 ? .12 : l < .46 ? .34 : l < .80 ? .62 : .92;
    vec3 c = ramp(A, B, C, D, clamp(h + lift, 0., 1.)); if (wy < glow) c = G;
    gl_FragColor = vec4(c, 1.); }`;
const LINE = `uniform vec3 L; varying float wy; void main(){ if (wy < 0.) discard; gl_FragColor = vec4(L, 1.); }`;

// soft: things that clump, like dust. Only the outer outline remains, no inner lines.
function solid(parent, geo, col, ink, soft) {
  const g = new THREE.Group(), u = { ...col, glow: { value: 0 }, lift: { value: 0 }, grow: { value: 0 }, back: { value: 0 } };
  const a = new THREE.Mesh(geo, layer(u, VS, FS, { depthWrite: true, side: THREE.FrontSide }));
  const b = new THREE.Mesh(geo, layer({ L: ink, grow: { value: .036 }, back: { value: soft ? .45 : .14 } }, VS, LINE, { depthWrite: !soft, side: THREE.BackSide }));
  a.renderOrder = soft ? 5 : 3; b.renderOrder = soft ? 4 : 2; a.frustumCulled = b.frustumCulled = false; g.add(b, a); parent.add(g); return { g, u };
}
// A rock made of three rings: base, shoulder and a slanted top
function rockGeo(RR, w, h, n) {
  const a0 = RR(0, 6), ox = RR(-.25, .25) * w, oz = RR(-.25, .25) * w, sl = RR(0, 6), rings = [[], [], []], ws = Math.min(.5, h * .5);
  for (let i = 0; i < n; i++) { const a = a0 + (i + RR(-.22, .22)) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = RR(.82, 1.12) * w, k = RR(.30, .42) * w;
    rings[0].push([c * r * 1.05, -ws, s * r * 1.05]); rings[1].push([c * r, h * RR(.42, .72), s * r]); rings[2].push([c * k + ox, h * .93 + (c * Math.cos(sl) + s * Math.sin(sl)) * k * Math.min(.6, h * .8), s * k + oz]); }
  const P = [], N = [], put = (...q) => q.forEach(p => { P.push(...p); N.push(p[0], p[1] > h * .85 ? w : .0001, p[2]); });
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [rings[k][i], rings[k][j], rings[k + 1][i], rings[k + 1][j]]; put(a, c, b, b, c, d); }
  for (let i = 1; i < n - 1; i++) put(rings[2][0], rings[2][i + 1], rings[2][i]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('out3', new THREE.Float32BufferAttribute(N, 3)); return g;
}
const lump = (RR, detail, j) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, RR(1 - j, 1 + j)); const s = m.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); }
  g.setAttribute('out3', p.clone()); return g; };

export function create(base) {
  const root = new THREE.Group(); root.scale.setScalar(1.2); base.add(root);
  const R = rng(58), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const G = rgb(1., .56, .14);
  const rockC = { A: rgb(.23, .14, .16), B: rgb(.44, .29, .22), C: rgb(.70, .50, .31), D: rgb(.95, .80, .54), G }, rockInk = rgb(.13, .07, .10);
  const dustC = { A: rgb(.50, .38, .30), B: rgb(.68, .54, .41), C: rgb(.84, .72, .55), D: rgb(.96, .88, .72), G }, dustInk = rgb(.36, .25, .22);

  // ── The crack in the ground
  const pts = [[HIT, 0], [.68, .11], [.98, -.10], [1.36, .10], [1.72, -.09], [2.10, .07], [TIP, -.02]], br = [[.68, .11, .92, .48], [.98, -.10, 1.22, -.50], [1.36, .10, 1.66, .50], [1.72, -.09, 2.02, -.46], [HIT, 0, .20, -.42], [HIT, 0, .14, .38]];
  const seg = []; for (let i = 0; i < 6; i++) seg.push(new THREE.Vector4(...pts[i], ...pts[i + 1])); br.forEach(b => seg.push(new THREE.Vector4(...b)));
  const U = { seg: { value: seg }, front: { value: 0 }, open: { value: 1 }, heat: { value: 1 }, H1: rgb(1., .93, .58), H2: G, H3: rgb(.74, .23, .10), K: rgb(.12, .06, .09), E: rgb(.60, .42, .27) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7).rotateX(-Math.PI / 2).translate(1.2, .004, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec4 seg[12]; uniform float front, open, heat; uniform vec3 H1, H2, H3, K, E; varying vec2 q;
    void main(){ float s = -9., rel = 0.;                                   // s: how deep inside the crack
      for (int i = 0; i < 12; i++) { vec2 a = seg[i].xy, d = seg[i].zw - a; float k = clamp(dot(q - a, d) / dot(d, d), 0., 1.); vec2 c = a + d * k;
        float w = i < 6 ? mix(.15, .05, smoothstep(1.3, 2.5, c.x)) : .085 * (1. - k * .75); w *= smoothstep(0., .28, front - c.x - (i < 6 ? 0. : .1)) * open;
        if (w > .032) { float e = w - length(q - c); s = max(s, e); rel = max(rel, e / w); } }
      float pit = .25 * open * step(.01, front) - length(q - vec2(${HIT}, 0.)) + (fbm(q * 6.) - .5) * .12; s = max(s, pit); rel = max(rel, pit / .25);
      float lip = .055 * smoothstep(0., .5, open); if (s < -lip || open < .22) discard;
      vec3 c = s < 0. ? E : K;                                  // narrows to the middle as it cools
      if (s > 0. && heat > .12 && rel > 1. - .85 * heat) c = rel > 1.35 - .9 * heat ? H1 : rel > 1.12 - .85 * heat ? H2 : H3;
      gl_FragColor = vec4(c, 1.); }`));
  ground.renderOrder = 0; ground.frustumCulled = false; root.add(ground);

  // ── Rocks: rise on alternating sides of the crack, larger toward the end. [forward, side, height, width, forward tilt, side tilt, number of sides]
  const rocks = [[.74, -.30, .42, .17, .10, -.45, 5], [.92, .33, .55, .19, .18, .42, 5], [1.22, -.40, .80, .22, .14, -.34, 6], [1.50, .44, .88, .23, .14, .36, 5], [1.84, -.42, 1.16, .25, .12, -.28, 6],
    [2.24, .06, 1.55, .32, .08, .06, 6], [2.06, .56, .62, .20, .12, .50, 5], [2.46, -.36, .66, .20, .30, -.40, 5],
    [.06, -.24, .24, .14, -.5, -.5, 4], [.08, .28, .26, .15, -.5, .5, 4]].map(([x, z, h, w, fw, sd, n]) => { const f = clamp((x - HIT) / (TIP - HIT));
      const s = solid(root, rockGeo(RR, w, h, n), rockC, rockInk); s.g.rotation.set(sd, 0, -fw); const ax = V(0, 1, 0).applyEuler(s.g.rotation);
      return { ...s, x, z, h, w, ax, b: .035 + f * RUN, e: HOLD + f * .10 }; });

  // ── Chunky debris and dust
  const parts = [], part = (kind, o) => parts.push({ ...o, ...solid(root, lump(RR, kind ? 1 : 0, kind ? .08 : .25), kind ? dustC : rockC, kind ? dustInk : rockInk, kind), kind, ax: V(RR(-1, 1), RR(-1, 1), RR(-1, 1)).normalize(), sp: RR(6, 12) });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .4; part(0, { b: .035, L: RR(.32, .44), s: RR(.08, .14), o: V(HIT, .12, 0), v: V(Math.cos(a) * RR(.7, 1.1) + .25, RR(2.2, 3.4), Math.sin(a) * RR(.8, 1.3)), gr: 10 }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + .2; part(1, { b: .035, L: RR(.34, .46), s: RR(.12, .23), o: V(HIT, .05, 0), v: V(Math.cos(a) * .62, .22, Math.sin(a) * .72), gr: 0 }); }
  rocks.forEach(r => { const big = r.h > .7;
    if (r.h > .5) part(1, { b: r.b, L: .30, s: .10 + r.w * .28, o: V(r.x, .04, r.z), v: V(.15, .25, Math.sign(r.z) * .9), gr: 0 });
    if (r.h > .5) part(0, { b: r.b, L: .30, s: RR(.055, .08), o: V(r.x, .2, r.z), v: V(RR(-.2, .6), RR(1.8, 2.6), Math.sign(r.z) * RR(.5, .9)), gr: 10 });
    for (let i = 0; i < (r.h > 1.3 ? 5 : big ? 3 : 1); i++) { const y = (i + .6) / (r.h > 1.3 ? 5 : 3) * r.h; part(0, { b: r.e, L: RR(.26, .36), s: r.w * RR(.36, .72), o: V(r.x + (i % 2 ? .65 : -.65) * r.w, 0, r.z + (i % 3 - 1) * .5 * r.w).addScaledVector(r.ax, y), v: V((i % 2 ? 1 : -1) * RR(.5, 1.2) - .2, RR(-1.2, .5), (i % 3 - 1) * RR(.5, 1.1)), gr: 13 }); }
    if (big) for (const k of [-1, 1]) part(1, { b: r.e + .04, L: k > 0 ? .36 : .30, s: (k > 0 ? .16 : .06) + r.w * .40, o: V(r.x + k * .08, .06, r.z), v: V(k * .35, .35, k * .35), gr: 0 }); });

  // ── First flash: a star lying on the ground, and sparks
  const FU = { H1: rgb(1., .97, .78), H2: rgb(1., .70, .24), n: { value: 0 } };
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), layer(FU, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 H1, H2; uniform float n; varying vec2 q; void main(){ float a = atan(q.y, q.x) / 6.28318 * 9., k = abs(fract(a) - .5) * 2., r = length(q), e = (.30 + .50 * k * k * (.6 + .4 * h21(vec2(mod(floor(a + .5), 9.), 3.)))) * (1. - n * .5);
      if (r > e || r < n * .55) discard; gl_FragColor = vec4(r < e * .62 ? H1 : H2, 1.); }`, { depthTest: false }));
  flash.position.set(HIT, .02, 0); flash.renderOrder = 1; root.add(flash);
  const sparks = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, v = V(Math.cos(a) * 2.1 + .5, RR(1.6, 3.2), Math.sin(a) * 2.1), L = RR(.16, .26); sparks.push(t => { const n = t / L; if (n > 1) return null; const p = V(HIT, .1, 0).addScaledVector(v, t); p.y -= 4 * t * t; return { p, v: V(v.x, v.y - 8 * t, v.z), s: .05 * (1 - n * .3), len: .17 * (1 - n * .5), heat: 1 - n * .6 }; }); }
  const B = new Bits(root, sparks, { A: rgb(.5, .14, .08), B: rgb(.9, .36, .10), C: rgb(1., .70, .24), D: rgb(1., .96, .74) });

  return t => {
    U.front.value = lerp(HIT + .25, TIP + .35, clamp(t / RUN)); U.open.value = 1 - easeOut((t - HOLD - .10) / .34, 1.6); U.heat.value = clamp(1.05 - t / .62);
    FU.n.value = t / .10; flash.visible = t < .10;
    for (const r of rocks) { const q = t - r.b, up = easeOut(q / .085, 3) * (1 + .10 * Math.exp(-q * 16) * Math.sin(q * 45)), down = clamp((t - r.e) / .11); r.g.visible = q > 0 && down < 1;
      r.g.position.set(r.x, 0, r.z).addScaledVector(r.ax, -(r.h + .1) * (1 - up) - r.h * down * down); r.u.lift.value = q < .05 ? .18 : 0; r.u.glow.value = .13 * clamp(1 - q / .30); }
    for (const p of parts) { const q = t - p.b, n = q / p.L; p.g.visible = q >= 0 && n < 1; if (!p.g.visible) continue;
      if (p.kind) { const d = (1 - Math.exp(-q * 7)) / 7 * 3.2; p.g.position.copy(p.o).addScaledVector(p.v, d); p.g.scale.setScalar(p.s * easeOut(.45 + n * 3, 2) * (1 - n ** 2.2 * .85)); }
      else { p.g.position.copy(p.o).addScaledVector(p.v, q); p.g.position.y = Math.max(p.s * .5, p.g.position.y - p.gr / 2 * q * q); p.g.quaternion.setFromAxisAngle(p.ax, p.sp * Math.min(q, .3)); const k = p.s * (1 - n ** 3 * .6); p.g.scale.setScalar(k); if (k < .05) p.g.visible = false; } }
    B.update(t);
  };
}
