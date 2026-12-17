import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Bee swarm: striped bees buzz round the target on tilted, crossing orbits, wings beating. Loops seamlessly.
export const info = { title: 'Bee swarm', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [0, 1.0, 0], time: i => i / 16 };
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
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
  const Y = kit({ A: rgb(.35, .17, .02), B: rgb(.90, .62, .08), C: rgb(1., .82, .24), D: rgb(1., .96, .66) });
  const K = kit({ A: rgb(.05, .03, .02), B: rgb(.16, .11, .07), C: rgb(.30, .22, .14), D: rgb(.50, .40, .30) });
  const Wg = kit({ A: rgb(.30, .40, .55), B: rgb(.72, .84, .95), C: rgb(.86, .94, 1.), D: rgb(1., 1., 1.) });
  const ell = new THREE.Shape(); ell.absellipse(0, .2, .13, .2, 0, TAU);
  const wingG = new THREE.ExtrudeGeometry(ell, { depth: .035, bevelEnabled: false }).rotateX(Math.PI / 2).rotateY(.35);
  const sph = new THREE.IcosahedronGeometry(1, 1), band = (x, r) => new THREE.CylinderGeometry(r, r, .075, 8).rotateZ(Math.PI / 2).translate(x, 0, 0);
  const bees = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group(); g.scale.setScalar(1.3); root.add(g);
    const body = new THREE.Group(); body.scale.set(.34, .21, .21); Y(body, sph); g.add(body);
    K(g, band(-.02, .215)); K(g, band(-.16, .185)); K(g, new THREE.IcosahedronGeometry(.14, 1).translate(.36, .02, 0)); K(g, new THREE.ConeGeometry(.06, .16, 5).rotateZ(Math.PI / 2).translate(-.4, 0, 0));
    const wings = [1, -1].map(s => { const w = new THREE.Group(); w.position.set(.03, .16, s * .04); w.scale.z = s; Wg(w, wingG); g.add(w); return w; });
    const tilt = new THREE.Euler((i % 2 ? .5 : -.5) + R() * .2, i * .45, (i % 3 - 1) * .35), dir = i % 2 ? 1 : -1;
    return { g, wings, tilt, dir, r: 1.0 + R() * .3, h: .9 + R() * .4, ph: (i * 5 % 6) / 6 + R() * .05, fp: R() * TAU };
  });
  const pos = (b, t) => V(Math.cos(TAU * (b.ph + b.dir * t)) * b.r, Math.sin(TAU * (3 * t + b.ph * 2)) * .12, Math.sin(TAU * (b.ph + b.dir * t)) * b.r).applyEuler(b.tilt).add(V(0, b.h, 0));
  const Q = new THREE.Quaternion(), X = V(1, 0, 0);
  return t => bees.forEach(b => { const p = pos(b, t), d = pos(b, t + .01).sub(p); d.y *= .5; b.g.position.copy(p); b.g.quaternion.copy(Q.setFromUnitVectors(X, d.normalize()));
    const f = .15 + .85 * (.5 + .5 * Math.sin(TAU * 5 * t + b.fp)); b.wings[0].rotation.x = -f; b.wings[1].rotation.x = f; });
}
