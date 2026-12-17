import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Bat swarm: bats beat their wings as they stream forward past the caster in staggered lanes, then burst into shadow scraps.
export const info = { title: 'Bat swarm', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.5, 1.2, 0], time: i => .02 + i * .05 };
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
const wing = s => { const sh = new THREE.Shape(), P = [[.10, 0], [.20, .32], [.06, .66], [-.04, .52], [-.20, .50], [-.12, .36], [-.28, .26], [-.16, .14], [-.22, 0]];
  P.forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x, y * s)); return new THREE.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: false }).rotateX(Math.PI / 2); };
export function create(root) {
  const R = rng(23), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
  const U = { A: rgb(.08, .03, .13), B: rgb(.32, .17, .45), C: rgb(.56, .36, .70), D: rgb(.88, .66, .92) }, solid = kit(U), red = kit({ A: rgb(.4, 0, 0), B: rgb(1, .2, .15), C: rgb(1, .5, .3), D: rgb(1, .9, .6) });
  const ico = new THREE.IcosahedronGeometry(1, 1), gR = wing(1), gL = wing(-1);
  const bats = Array.from({ length: 5 }, (_, i) => { const g = new THREE.Group(); g.scale.setScalar(1.5); root.add(g);
    const b = new THREE.Group(); b.scale.set(.22, .15, .14); solid(b, ico); g.add(b);
    solid(g, new THREE.IcosahedronGeometry(.11, 1).translate(.22, .05, 0)); for (const s of [-1, 1]) { solid(g, new THREE.ConeGeometry(.045, .14, 4).translate(.2, .18, s * .06)); red(g, new THREE.IcosahedronGeometry(.035, 0).translate(.31, .08, s * .05)); }
    const w = [gR, gL].map(geo => { const p = new THREE.Group(); p.position.y = .04; solid(p, geo); g.add(p); return p; });
    const lane = [-.1, .9, -.9, .4, -.5][i];
    return { g, w, b: i * .06, z: lane, y: [1.25, .6, 1.7, 1.5, .85][i], x0: [-.3, -.9, -.6, -1.1, -.5][i], amp: RR(.1, .25), fp: R() * TAU, fl: RR(26, 32), roll: i % 2 ? -.8 : .8 }; });
  const pos = (c, t) => { const n = (t - c.b) / .46; return V(lerp(c.x0, c.x0 + 1.6, n), c.y + Math.sin(n * 7 + c.fp) * c.amp, c.z * .78 * (1 - .2 * n)); };
  const scraps = []; bats.forEach(c => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(), v = V(RR(.1, .7), Math.cos(a), Math.sin(a)), s = RR(.07, .1), e = c.b + .4;
    scraps.push(t => { const q = t - e, n = q / .3; if (q < 0 || n > 1) return null; return { p: pos(c, e).addScaledVector(v, q), v, s: s * (1 - n * .5), len: s * 2.2 * (1 - n * .4), heat: .55 - n * .4 }; }); } });
  const B = new Bits(root, scraps, U);
  return t => { bats.forEach(c => { const n = (t - c.b) / .46, k = clamp((n - .77) / .12), s = 1.35 * (1 - k * .6);
    c.g.visible = n > 0 && k < 1; if (!c.g.visible) return; const p = pos(c, t), d = pos(c, t + .01).sub(p);
    c.g.position.copy(p); c.g.rotation.set(c.roll, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)) * .6, 'YZX'); c.g.scale.setScalar(s);
    const f = Math.sin(t * c.fl + c.fp), a = .35 + .7 * f; c.w[0].rotation.x = -a; c.w[1].rotation.x = a; });
    B.update(t); };
}
