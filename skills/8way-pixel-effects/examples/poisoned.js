import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Poisoned: green bubbles swell over the head and pop in turn, each releasing a little skull that bobs up and shrinks away. Loops.
export const info = { title: 'Poisoned', place: 'target', cell: 128, frames: 16, fps: 14, loop: true, center: [0, 2.35, 0], time: i => i / 16 };
function solid(geo, col, out = .036) {
  const U = { ...col, k: { value: 0 } }, g = new THREE.Group();
  const f = new THREE.Mesh(geo, layer(U, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
     float h = l < .12 ? .14 : l < .45 ? .4 : l < .8 ? .66 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: col.A }, `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * ${out}; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  f.renderOrder = 3; o.renderOrder = 2; f.frustumCulled = o.frustumCulled = false; g.add(o, f); g.U = U; return g;
}
export function create(root) {
  const G = { A: rgb(.10, .22, .05), B: rgb(.36, .72, .10), C: rgb(.72, .96, .30), D: rgb(.96, 1., .78) };
  const S = { A: rgb(.26, .08, .32), B: rgb(.62, .74, .56), C: rgb(.86, .95, .76), D: rgb(1., 1., .95) };
  const hold = new THREE.Group(); hold.position.y = 1.9; root.add(hold);   // keeps facing the screen in every direction
  // Bubbles: overlapping balls, the hotter one wins so touching bubbles merge into one mass
  const N = 6, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const balls = new THREE.InstancedMesh(geo, layer(G, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; float r = 1. - e; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.25 + .8 * smoothstep(.0, .9, r)) + step(.86, e) * step(r, .2) * 0., 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  balls.frustumCulled = false; balls.renderOrder = 1; hold.add(balls);
  const sk = new THREE.Shape(); sk.absarc(0, .06, .21, -.55, Math.PI + .55, false); sk.lineTo(-.12, -.11); sk.lineTo(-.12, -.21); sk.lineTo(.12, -.21); sk.lineTo(.12, -.11); sk.closePath();
  for (const x of [-.085, .085]) { const e = new THREE.Path(); e.absarc(x, .03, .06, 0, Math.PI * 2, true); sk.holes.push(e); }
  const skGeo = new THREE.ExtrudeGeometry(sk, { depth: .12, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -.06);
  const R = rng(9), V = (...a) => new THREE.Vector3(...a);
  const pops = [0, 1, 2].map(k => { const m = solid(skGeo, S); hold.add(m); return { m, ph: k / 3, x: [-.85, .85, 0][k], y: [.1, .3, .75][k] }; });
  const bits = []; pops.forEach(p => { for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28 + R(), v = V(Math.cos(a) * 1.3, Math.sin(a) * 1.3 + .4, 0), s = lerp(.07, .1, R());
    bits.push(t => { const q = ((p.ph + t) % 1 - .5) / .22; if (q < 0 || q > 1) return null; return { p: V(p.x + v.x * q * .3, p.y + v.y * q * .3, 0), v, s: s * (1 - q * .5), len: s * 1.6, heat: .8 - q * .4 }; }); } });
  const B = new Bits(hold, bits, G), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    hold.quaternion.copy(root.quaternion).invert(); hold.rotateX(-.5);
    pops.forEach((p, k) => { const n = (p.ph + t) % 1, sw = easeOut(n / .5, 2), r = n < .5 ? lerp(.1, .46, sw) : 0;
      M.compose(V(p.x, p.y + n * .3, 0), Q, V(r, r, r)); balls.setMatrixAt(k, M); heat.setX(k, .75);
      const m2 = (n + .25) % 1, r2 = m2 < .4 ? .17 * Math.sin(m2 / .4 * Math.PI) : 0; M.compose(V(p.x * .6 + .3, p.y - .2 + m2 * .7, .1), Q, V(r2, r2, r2)); balls.setMatrixAt(k + 3, M); heat.setX(k + 3, .6);
      const q = (n - .5) / .5, pop = q < 0 ? 0 : easeOut(q / .15, 3) * (1 - clamp((q - .6) / .4));
      p.m.visible = pop > .25; p.m.scale.setScalar(pop * 2.2); p.m.position.set(p.x, p.y + .15 + q * .45, 0); p.m.rotation.set(0, .35, .25 * Math.sin(q * 9)); p.m.U.k.value = q < .1 ? .2 : 0; });
    balls.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
