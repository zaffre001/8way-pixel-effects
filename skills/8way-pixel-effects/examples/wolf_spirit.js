import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Wolf spirit: a glowing spectral wolf bounds forward in one long leap, lands, and breaks apart into drifting pieces.
export const info = { title: 'Wolf spirit', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.52, 1.2, 0], time: i => .02 + i * .055 };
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
  const R = rng(17), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const U = { A: rgb(.07, .12, .34), B: rgb(.24, .46, .88), C: rgb(.52, .82, 1.), D: rgb(.92, 1., 1.) }, solid = kit(U);
  const wolf = new THREE.Group(); wolf.scale.setScalar(.84); wolf.scale.z = 1.5; root.add(wolf);
  const ico = new THREE.IcosahedronGeometry(1, 1), parts = [];
  const part = (x, y, z, geo, s = [1, 1, 1]) => { const g = new THREE.Group(); g.position.set(x, y, z); const m = new THREE.Group(); m.scale.set(...s); solid(m, geo); g.add(m); wolf.add(g);
    parts.push({ g, p: g.position.clone(), out: V(RR(-.9, .8), RR(-.2, 1.), z * 5 + RR(-.6, .6)), spin: RR(-6, 6) }); return g; };
  part(-.45, .02, 0, ico, [.44, .32, .27]); part(.22, .06, 0, ico, [.52, .40, .31]); part(.62, .30, 0, ico, [.26, .26, .2]);
  const head = part(.86, .45, 0, ico, [.25, .21, .2]);
  solid(head, new THREE.ConeGeometry(.11, .36, 5).rotateZ(-Math.PI / 2).translate(.3, -.07, 0));
  for (const s of [-1, 1]) solid(head, new THREE.ConeGeometry(.075, .24, 4).rotateZ(.35).translate(-.04, .27, s * .11));
  const tail = part(-.82, .12, 0, ico); tail.children[0].scale.set(.45, .13, .13); tail.children[0].position.x = -.38;
  const leg = (x, z) => { const g = part(x, -.05, z, new THREE.CylinderGeometry(.11, .075, .82, 6).translate(0, -.41, 0)); solid(g, new THREE.IcosahedronGeometry(.1, 0).scale(1.4, .8, 1).translate(.05, -.83, 0)); return g; };
  const legs = [leg(.34, .16), leg(.30, -.16), leg(-.52, .15), leg(-.48, -.15)];
  const path = t => { const u = clamp((t - .08) / .46); return { u, x: lerp(-.1, 1.1, u < 1 ? u * (1 - .3 * Math.sin(Math.PI * u)) : 1), y: Math.sin(Math.PI * u) * .75 }; };
  const wisps = Array.from({ length: 10 }, (_, i) => { const b = .06 + i * .05, z = RR(-.25, .25), y = RR(.9, 1.3), s = RR(.06, .09);
    return t => { const q = t - b, n = q / .3; if (q < 0 || n > 1) return null; const P = path(b); return { p: V(P.x - .9 - q * .8, P.y + y + q * .5, z), v: V(-1, .4, 0), s: s * (1 - n * .5), len: .2 * (1 - n * .5), heat: .8 - n * .5 }; }; });
  const B = new Bits(root, wisps, U);
  return t => { const P = path(t), air = Math.sin(Math.PI * P.u), k = clamp((t - .6) / .25);
    wolf.position.set(P.x, .9 + P.y - (t < .1 ? .12 * Math.sin(t * 31) : 0), 0); wolf.rotation.y = .55; wolf.rotation.z = P.u > 0 && P.u < 1 ? .32 * Math.cos(Math.PI * P.u) : 0;
    const run = Math.sin(t * 38), lp = P.u > 0 && P.u < 1;
    legs.forEach((g, i) => { const fr = i < 2, base = lp ? (fr ? 1.0 : -1.0) * air : (fr ? .6 : -.6) * run * (i % 2 ? -1 : 1); g.rotation.z = base + (fr ? .1 : -.1); });
    tail.rotation.z = .35 + .25 * air;
    parts.forEach(c => { const e = k * k; c.g.position.copy(c.p).addScaledVector(c.out, k * .9); c.g.position.y -= e * .4; if (k > 0) c.g.rotation.set(0, 0, c.spin * k);
      c.g.scale.setScalar(1 - k * .7); c.g.visible = k < 1; });
    U.lift.value = t > .55 && t < .65 ? .12 : 0; B.update(t); };
}
