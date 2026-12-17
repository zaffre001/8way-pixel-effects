import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// A square stone rune plate lights its glyph as it arms, then four pointed rune blades shoot up from its corners around a rising rune square, and everything breaks apart.
export const info = { title: 'Rune trap', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .045 };
const ARM = .26, FIRE = .30, END = .70, S = 1.9;
export function create(root) {
  const St = { A: rgb(.10, .09, .13), B: rgb(.30, .29, .34), C: rgb(.47, .46, .52), D: rgb(.66, .65, .70) };
  const E = { A: rgb(.22, .05, .42), B: rgb(.58, .22, .95), C: rgb(.80, .62, 1.), D: rgb(.96, .94, 1.) };
  const SV = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const SF = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .62 : .86; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`;
  const OV = `void main(){ vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (1. + .072 / max(s, vec3(.01))), 1.); }`;
  // Four stone tiles make the plate
  const tiles = [-1, 1].flatMap(a => [-1, 1].map(b => { const g = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1);
    const f = new THREE.Mesh(geo, layer({ ...St }, SV, SF, { depthWrite: true, side: THREE.FrontSide })); f.renderOrder = 3;
    const o = new THREE.Mesh(geo, layer({ A: St.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .5, 1.); }`, { depthWrite: true, side: THREE.BackSide })); o.renderOrder = 2;
    g.add(f, o); g.home = new THREE.Vector3(a * S / 4, .09, b * S / 4); g.dir = new THREE.Vector3(a, 0, b); root.add(g); return g; }));
  // Glyph painted on top: frame, circle, cross and corner marks, lit by a sweep around the centre
  const U = { ...E, arm: { value: 0 }, fade: { value: 0 } };
  const glyph = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2).translate(0, .185, 0), layer(U,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float arm, fade; varying vec2 q;
    void main(){ vec2 a = abs(q) * ${(1.5 / S).toFixed(3)}; float r = length(a), m = max(a.x, a.y);
      float on = step(abs(m - .58), .05) + step(abs(r - .40), .05) + step(min(a.x, a.y), .045) * step(r, .40) + step(abs(a.x - a.y), .06) * step(.46, m) * step(m, .58);
      if (on < .5) discard; float ang = fract(atan(q.x, q.y) / 6.2832 + .5);
      float lit = arm * 1.15 - ang; if (lit < 0. || fbm(q * 6.) < fade * 1.3 - .1) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.45 + smoothstep(.15, 0., lit) * .45 + arm * .15 - fade * .3, 0., 1.)), 1.); }`));
  glyph.renderOrder = 4; root.add(glyph);
  // Four flat rune blades with pointed tops, faces turned to the centre, shooting up from the plate's corners
  const H = 1.9, W = .4, sh = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H - .42], [0, H], [-W / 2, H - .42]].map(([x, y]) => new THREE.Vector2(x, y)));
  const bg = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }).translate(0, 0, -.05);
  const P = { ...E, cut: { value: 0 } };
  const CUT = `if (fbm(w.xz * 3. + w.y * 2.2) < cut * 1.3 - .2 + w.y * cut * .25) discard;`;
  const BV = o => `varying vec3 v, w, o; void main(){ o = position; vec4 q = modelMatrix * vec4(position, 1.); vec4 m = viewMatrix * q; m.xyz += normalize(mat3(viewMatrix) * mat3(modelMatrix) * normal) * ${o}; w = q.xyz; v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const bm = layer(P, BV('0.'), /* glsl */`uniform vec3 A, B, C, D; uniform float cut; varying vec3 v, w, o;
    void main(){ ${CUT} vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float h = l < .12 ? .14 : l < .45 ? .38 : l < .8 ? .6 : .8;
      float y = o.y / ${H.toFixed(2)}, rune = step(abs(o.x), .07) * step(.12, y) * step(y, .7) + step(abs(fract(y * 4.) - .5), .06) * step(abs(o.x), .13) * step(y, .75);   // carved glyph strokes
      if (abs(o.z) > .04 && rune > .5) h = 1.; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const bo = layer({ A: E.A, cut: P.cut }, BV('.04'), `uniform vec3 A; uniform float cut; varying vec3 v, w, o; void main(){ ${CUT} gl_FragColor = vec4(A * .55, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  const blades = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b], i) => { const g = new THREE.Group(), f = new THREE.Mesh(bg, bm), o = new THREE.Mesh(bg, bo);
    f.renderOrder = 6; o.renderOrder = 5; g.add(o, f); g.position.set(a * .8, .18, b * .8); g.rotation.set(0, Math.atan2(a, b) + .4, 0); g.rotateX(.14); root.add(g); return { g, b: FIRE + i * .025 }; });
  // Bright rune square that rises between the blades
  const Q = { ...E, fade: { value: 0 } };
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), layer(Q, `varying vec2 q; void main(){ q = position.xz / .575; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float fade; varying vec2 q;
    void main(){ vec2 a = abs(q); float m = max(a.x, a.y), d = a.x + a.y;
      float on = step(.74, m) + step(abs(d - .6), .13) + step(m, .2);
      if (on < .5 || fbm(q * 2.5 + 3.) < fade * 1.3 - .15) discard; gl_FragColor = vec4(ramp(A, B, C, D, m > .74 && m < .87 ? .72 : .98), 1.); }`));
  sq.renderOrder = 7; root.add(sq);
  const R = rng(9), V = (...a) => new THREE.Vector3(...a);
  // Shards shed by the blades as they break
  const bits = Array.from({ length: 8 }, (_, i) => { const c = blades[i % 4].g.position, y = .5 + (i >> 2) * .7 + R() * .3, v = V(c.x * (1 + R()), 1 + R(), c.z * (1 + R())), s = .09 + .03 * R(), b = .5 + R() * .08;
    return t => { const q = t - b, n = q / .2; if (q < 0 || n > 1) return null; const p = V(c.x, y, c.z).addScaledVector(v, q); p.y -= 3 * q * q; return { p, v, s: s * (1 - n * .5), len: s * 2.2, heat: .8 - n * .5 }; }; });
  const B = new Bits(root, bits, E);
  root.traverse(o => { o.frustumCulled = false; });
  return t => {
    U.arm.value = clamp(t / ARM); const q = t - FIRE, fade = clamp((t - .5) / .18); U.fade.value = fade; P.cut.value = fade; Q.fade.value = fade;
    blades.forEach(k => { const u = t - k.b, up = u < 0 ? 0 : easeOut(u / .07, 2) * (1 + .1 * Math.exp(-u * 25) * Math.sin(u * 80)); k.g.visible = up > .03 && fade < .97; k.g.scale.set(1, Math.max(up, .01), 1); });
    const r = easeOut((t - FIRE - .03) / .14, 2); sq.visible = r > 0 && fade < .97; sq.position.y = .22 + 1.15 * r; sq.scale.setScalar(.55 + .45 * r); sq.rotation.y = t * 1.5;
    const crum = clamp((t - .5) / .2), shake = q > 0 && q < .12 ? Math.sin(q * 160) * .025 : 0;
    tiles.forEach(g => { const s = 1 - crum * crum * .9; g.position.copy(g.home).addScaledVector(g.dir, crum * .12 + shake); g.position.y = .09 - crum * .08; g.scale.set((S / 2 - .04) * s, .18 * s, (S / 2 - .04) * s); g.visible = s > .2; });
    glyph.visible = crum < .6; B.update(t);
  };
}
