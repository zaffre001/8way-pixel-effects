import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Snake bite: a coiled snake rears back, strikes far forward with its jaws open, holds the bite, recoils, then breaks into chunks.
export const info = { title: 'Snake bite', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.75, .7, 0], time: i => .02 + i * .055 };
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
  const R = rng(4), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const U = { A: rgb(.05, .17, .07), B: rgb(.24, .52, .13), C: rgb(.56, .78, .22), D: rgb(.93, .95, .55) }, solid = kit(U);
  const ivory = kit({ A: rgb(.40, .36, .30), B: rgb(.85, .82, .72), C: rgb(.96, .94, .86), D: rgb(1, 1, 1) }), eye = kit({ A: rgb(.4, .2, 0), B: rgb(.95, .7, .1), C: rgb(1, .9, .3), D: rgb(1, 1, .7) });
  const N = 70, NC = 38, body = solid(root, new THREE.IcosahedronGeometry(1, 1), THREE.InstancedMesh, N);
  const chunk = Array.from({ length: 10 }, () => V(RR(-1, 1), RR(.3, 1.2), RR(-1, 1)));
  const head = new THREE.Group(); root.add(head);
  solid(head, new THREE.CylinderGeometry(.07, .2, .48, 6).rotateZ(-Math.PI / 2).scale(1, .6, 1.05).translate(.2, .05, 0));
  eye(head, new THREE.IcosahedronGeometry(.05, 0).translate(.08, .13, .12)); eye(head, new THREE.IcosahedronGeometry(.05, 0).translate(.08, .13, -.12));
  for (const s of [-1, 1]) ivory(head, new THREE.ConeGeometry(.045, .17, 4).rotateX(Math.PI).translate(.34, -.06, s * .06));
  const jaw = new THREE.Group(); jaw.position.set(-.02, -.02, 0); head.add(jaw); solid(jaw, new THREE.CylinderGeometry(.05, .15, .42, 6).rotateZ(-Math.PI / 2).scale(1, .5, .95).translate(.19, -.03, 0));
  const pose = t => { const s = easeOut((t - .12) / .09, 2), r = easeOut((t - .42) / .16, 2);
    let H = V(.1, 1.15, 0).lerp(V(2.05, .55, 0), s).lerp(V(1.0, .9, 0), r), C = V(-.4, .85, 0).lerp(V(1.0, 1.05, 0), s).lerp(V(.45, .75, 0), r);
    if (t < .12) H.x -= Math.sin(t * 40) * .05; if (t > .22 && t < .42) H.y += Math.sin(t * 90) * .02; return { H, C }; };
  const coil = u => { const a = Math.PI + u * 2.7 * Math.PI, r = .18 + .5 * u; return V(-.15 + Math.cos(a) * r, .15 + .04 * u, Math.sin(a) * r); };
  const P0 = coil(1), drops = Array.from({ length: 6 }, (_, i) => { const b = .23 + i * .03, z = RR(-.12, .12), vx = RR(-.3, .3);
    return t => { const q = t - b, n = q / .25; if (q < 0 || n > 1) return null; const p = V(2.4 + vx * q, .45 - 3 * q * q, z); return { p, v: V(0, -1, 0), s: .085 * (1 - n * .4), len: .13, heat: .7 - n * .3 }; }; });
  const B = new Bits(root, drops, { A: rgb(.2, .05, .3), B: rgb(.55, .2, .7), C: rgb(.7, .9, .3), D: rgb(.95, 1, .7) });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0), S = new THREE.Vector3();
  return t => { const { H, C } = pose(t), k = clamp((t - .6) / .27);
    for (let i = 0; i < N; i++) { const u = i / (N - 1), p = i < NC ? coil(i / (NC - 1)) : (() => { const s = (i - NC + 1) / (N - NC); return P0.clone().multiplyScalar((1 - s) ** 2).addScaledVector(C, 2 * s * (1 - s)).addScaledVector(H, s * s); })();
      const r = lerp(.08, .19, clamp(u / .45)) * (u > .8 ? lerp(1, .78, (u - .8) / .2) : 1), c = chunk[Math.floor(i / 7)];
      p.addScaledVector(c, k * .7); p.y -= k * k * .3; const sc = r * (1 - k * .75) * (k >= 1 ? 0 : 1); M.compose(p, Q, S.set(sc, sc * .85, sc)); body.setMatrixAt(i, M); }
    body.instanceMatrix.needsUpdate = true;
    const d = H.clone().sub(C).normalize(); head.position.copy(H).addScaledVector(V(.9, 1, 0), k * .6); head.quaternion.setFromUnitVectors(X, d); head.scale.setScalar(Math.max(.01, 1.55 * (1 - k * .75))); head.visible = k < 1;
    jaw.rotation.z = t > .1 && t < .22 ? -.8 : t < .42 ? -.25 : -.05;
    U.lift.value = t > .2 && t < .27 ? .12 : 0; B.update(t); };
}
