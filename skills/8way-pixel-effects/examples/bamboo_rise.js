import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Bamboo spears: segmented stalks with sharp tips shoot up from the ground at slants, hold, then snap apart at the joints.
export const info = { title: 'Bamboo spears', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.25, .95, 0], time: i => .02 + i * .055 };
const MV = `mat4 mv(){
#ifdef USE_INSTANCING
return modelViewMatrix * instanceMatrix;
#else
return modelViewMatrix;
#endif
}
`;
const LV = MV + `varying vec3 v; void main(){ vec4 m = mv() * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LF = `uniform vec3 A, B, C, D; uniform float lift; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .1 ? .12 : l < .45 ? .38 : l < .8 ? .64 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + lift, 0., 1.)), 1.); }`;
const OV = MV + `uniform float w; void main(){ mat4 M = mv(); vec4 m = M * vec4(position, 1.); m.xyz += normalize(mat3(M) * normal) * w; gl_Position = projectionMatrix * m; }`;
const OF = `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`;
// Flat-lit solid with a dark back face one dot thicker behind it
const kit = U => { U.lift = U.lift || { value: 0 }; const f = layer(U, LV, LF, { depthWrite: true, side: THREE.FrontSide }), o = layer({ A: U.A, w: { value: .036 } }, OV, OF, { depthWrite: true, side: THREE.BackSide });
  return (p, geo, Mesh = THREE.Mesh, n) => { const a = new Mesh(geo, o, n), b = new Mesh(geo, f, n); a.renderOrder = 2; b.renderOrder = 3; a.frustumCulled = b.frustumCulled = false; if (n) a.instanceMatrix = b.instanceMatrix; p.add(a, b); return b; }; };
export function create(root) {
  const R = rng(7), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const U = { A: rgb(.07, .19, .09), B: rgb(.27, .55, .17), C: rgb(.58, .80, .28), D: rgb(.93, .96, .60) }, solid = kit(U);
  const stalks = [], Z = [-.55, .45, -.1, .6, -.4];
  for (let i = 0; i < 5; i++) { const f = i / 4, len = lerp(1.7, 2.6, f) * RR(.92, 1.05), r = RR(.13, .16), n = 4, sl = len / n;
    const g = new THREE.Group(); g.position.set(lerp(.25, 1.5, f), 0, Z[i]); g.rotation.set(Z[i] * .55, 0, -RR(.25, .42)); root.add(g);
    const segs = [];
    for (let k = 0; k < n; k++) { const s = new THREE.Group(); g.add(s);
      solid(s, k < n - 1 ? new THREE.CylinderGeometry(r, r, sl * .92, 7).translate(0, sl * .46, 0) : new THREE.CylinderGeometry(0, r, sl * 1.4, 7).translate(0, sl * .7, 0));
      if (k > 0) solid(s, new THREE.CylinderGeometry(r * 1.25, r * 1.25, .08, 7));
      segs.push({ s, y: k * sl, v: V(RR(-.5, 1), RR(-.2, .8), RR(-1, 1)), spin: V(RR(-7, 7), RR(-3, 3), RR(-7, 7)) }); }
    stalks.push({ g, segs, b: i * .035, e: .5 + i * .03 }); }
  const T = { A: rgb(.14, .08, .03), B: rgb(.36, .23, .11), C: rgb(.55, .40, .22), D: rgb(.75, .62, .40) };
  const dirt = []; stalks.forEach(st => { for (let i = 0; i < 4; i++) { const a = R() * 6.28, v = V(Math.cos(a) * RR(.6, 1.4), RR(1.6, 2.6), Math.sin(a) * RR(.6, 1.4)), s = RR(.06, .09);
    dirt.push(t => { const q = t - st.b, n = q / .3; if (q < 0 || n > 1) return null; const p = st.g.position.clone().addScaledVector(v, q); p.y = Math.max(.03, p.y - 7 * q * q); return { p, v: V(v.x, v.y - 14 * q, v.z), s: s * (1 - n * .5), len: s * 1.6, heat: .7 - n * .4 }; }); } });
  const B = new Bits(root, dirt, T);
  return t => { stalks.forEach(st => { const q = t - st.b, up = q < 0 ? 0 : easeOut(q / .09, 3) * (1 + .08 * Math.exp(-q * 14) * Math.sin(q * 50));
    st.g.visible = up > .02; st.g.scale.set(1, Math.max(up, .02), 1);
    st.segs.forEach((sg, k) => { const qb = t - st.e - (3 - k) * .025, n = qb / .3;
      if (qb < 0) { sg.s.position.set(0, sg.y, 0); sg.s.rotation.set(0, 0, 0); sg.s.scale.setScalar(1); sg.s.visible = true; return; }
      sg.s.visible = n < 1; sg.s.position.set(sg.v.x * qb, sg.y + sg.v.y * qb - 4 * qb * qb, sg.v.z * qb); sg.s.rotation.set(sg.spin.x * qb, sg.spin.y * qb, sg.spin.z * qb); sg.s.scale.setScalar(1 - n * .65); }); });
    U.lift.value = t < .12 ? .12 : 0; B.update(t); };
}
