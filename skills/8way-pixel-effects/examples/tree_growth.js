import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Tree growth: a trunk shoots up, a round canopy swells out of it, then it sheds leaves and breaks into shrinking clumps.
export const info = { title: 'Tree growth', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [.8, 1.45, 0], time: i => .02 + i * .068 };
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
  const R = rng(3), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const W = { A: rgb(.17, .08, .04), B: rgb(.43, .25, .12), C: rgb(.63, .42, .22), D: rgb(.84, .66, .40) }, wood = kit(W);
  const L = { A: rgb(.05, .18, .10), B: rgb(.17, .47, .18), C: rgb(.43, .72, .22), D: rgb(.84, .92, .42) }, leaf = kit(L);
  const tree = new THREE.Group(); tree.position.x = .8; root.add(tree);
  const trunk = new THREE.Group(); tree.add(trunk);
  wood(trunk, new THREE.CylinderGeometry(.13, .26, 1.75, 7).translate(0, .875, 0));
  wood(trunk, new THREE.CylinderGeometry(.06, .11, .8, 6).translate(0, .4, 0).rotateZ(-.8).translate(.05, 1.15, .05));
  wood(trunk, new THREE.CylinderGeometry(.06, .11, .7, 6).translate(0, .35, 0).rotateX(.9).translate(0, 1.3, .05));
  const ico = new THREE.IcosahedronGeometry(1, 1), clumps = [];
  const P = [[0, 2.2, 0, .78], [.6, 1.95, .25, .58], [-.6, 2.0, -.2, .6], [.2, 2.0, -.62, .55], [-.15, 1.9, .62, .55], [.1, 2.75, .05, .52], [.55, 2.5, -.35, .45], [-.5, 2.5, .35, .45]];
  P.forEach(([x, y, z, r], i) => { const g = new THREE.Group(); g.position.set(x, y, z); tree.add(g); leaf(g, ico);
    const a = Math.atan2(z, x), out = V(Math.cos(a) * RR(.6, 1.2), RR(.2, .9), Math.sin(a) * RR(.6, 1.2));
    clumps.push({ g, r, p: g.position.clone(), b: .14 + i * .025, e: .72 + R() * .14, out }); });
  const fall = []; for (let i = 0; i < 18; i++) { const a = R() * 6.28, rr = RR(.3, 1.0), o = V(.8 + Math.cos(a) * rr, RR(1.7, 2.8), Math.sin(a) * rr), b = RR(.5, .8), sw = RR(.15, .3), ph = R() * 6.28, s = RR(.06, .08), dz = R() < .5 ? 1 : -1;
    fall.push(t => { const q = t - b, n = q / .45; if (q < 0 || n > 1) return null; const p = o.clone(); p.y -= q * 2.2; p.z += Math.sin(q * 14 + ph) * sw * dz; p.x += q * .4;
      return { p, v: V(1, Math.cos(q * 14 + ph) * .8 * dz, 0), s: s * (1 - n * .4), len: .11 * (1 - n * .3), heat: .75 - n * .4 }; }); }
  const Bl = new Bits(root, fall, L);
  return t => {
    const g = easeOut(t / .22, 3), die = clamp((t - .82) / .2);
    trunk.scale.set(lerp(.4, 1, g) * (1 - die * .5), Math.max(.02, g * (1 - die)), lerp(.4, 1, g) * (1 - die * .5)); trunk.visible = g * (1 - die) > .03;
    clumps.forEach(c => { const q = t - c.b, up = q < 0 ? 0 : easeOut(q / .14, 2) * (1 + .12 * Math.exp(-q * 10) * Math.sin(q * 34)), sway = Math.sin(t * 30) * .04 * clamp((t - .5) * 6) * (t < c.e ? 1 : 0);
      const k = clamp((t - c.e) / .26), s = c.r * up * (1 - k * .7);
      c.g.position.copy(c.p).addScaledVector(c.out, k * .5); c.g.position.y -= 1.6 * k * k; c.g.position.x += sway; c.g.position.y *= Math.max(g, .02);
      c.g.scale.setScalar(Math.max(s, .001)); c.g.visible = s > .05 && k < 1; });
    L.lift.value = t > .5 && t < .7 ? .08 : 0; Bl.update(t); };
}
