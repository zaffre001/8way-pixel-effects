import { THREE, layer, rgb } from '8way-pixel-effects';
// Butterflies: three of them in different colours flutter on their own looping paths round the caster. Loops seamlessly.
export const info = { title: 'Butterflies', place: 'caster', cell: 128, frames: 16, fps: 14, loop: true, center: [0, 1.15, 0], time: i => i / 16 };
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
const TAU = Math.PI * 2;
// One wing (fore and hind) on the +Z side, lying flat, given a little thickness
const wing = s => { const sh = new THREE.Shape(), m = (f, ...a) => sh[f](...a.map((v, i) => i % 2 ? v * s : v));
  m('moveTo', .06, 0); m('bezierCurveTo', .25, .15, .48, .42, .36, .60); m('bezierCurveTo', .22, .70, .02, .55, -.02, .18);
  m('bezierCurveTo', -.10, .42, -.38, .50, -.40, .30); m('bezierCurveTo', -.42, .14, -.20, .02, -.06, 0); m('lineTo', .06, 0);
  return new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, s < 0 ? .035 : 0, 0); };
export function create(root) {
  const V = (...a) => new THREE.Vector3(...a);
  const pals = [[[.30, .07, .02], [.92, .44, .07], [1., .70, .22], [1., .94, .66]], [[.05, .08, .32], [.16, .40, .92], [.40, .76, 1.], [.90, 1., 1.]], [[.30, .04, .22], [.86, .30, .62], [1., .60, .82], [1., .92, .96]]];
  const body = kit({ A: rgb(.06, .04, .05), B: rgb(.20, .14, .16), C: rgb(.36, .28, .30), D: rgb(.55, .48, .50) });
  const bodyG = new THREE.CapsuleGeometry(.055, .38, 3, 6).rotateZ(Math.PI / 2), gR = wing(1), gL = wing(-1);
  const fl = pals.map((c, i) => { const U = { A: rgb(...c[0]), B: rgb(...c[1]), C: rgb(...c[2]), D: rgb(...c[3]), lift: { value: .04 } }, solid = kit(U), g = new THREE.Group(); root.add(g); g.scale.setScalar(1.25);
    body(g, bodyG); const w = [gR, gL].map(geo => { const p = new THREE.Group(); p.position.y = .04; solid(p, geo); g.add(p); return p; });
    return { g, w, ph: i / 3, k: [1, 2, 1][i], m: [2, 1, 3][i], fl: [4, 5, 3][i], r: [1.15, .9, 1.25][i], h: [1.0, 1.55, .65][i] }; });
  const pos = (b, t) => { const a = TAU * (b.ph + b.k * t * (b.ph > .5 ? -1 : 1)); return V(Math.cos(a) * b.r, b.h + Math.sin(TAU * (b.m * t + b.ph)) * .28, Math.sin(a) * b.r * .9); };
  return t => fl.forEach(b => { const p = pos(b, t), d = pos(b, t + .01).sub(p); b.g.position.copy(p); b.g.rotation.set(0, Math.atan2(-d.z, d.x), 0);
    const f = Math.sin(TAU * (b.fl * t + b.ph)), a = .15 + 1.05 * (.5 + .5 * f); b.w[0].rotation.x = -a; b.w[1].rotation.x = a; b.g.position.y += f * .06; });
}
