import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Lava burst: a crack splits the ground and glows, heavy molten lumps are hurled up, splat on landing and cool into dark crust before crumbling.
export const info = { title: 'Lava burst', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.0, 1.15, 0], time: i => .02 + i * .058 };
export function create(root) {
  const C = { A: rgb(.16, .05, .06), B: rgb(.50, .12, .07), C: rgb(1., .42, .07), D: rgb(1., .88, .45) };
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), G = 17;
  // The crack: a jagged glowing line on the ground with a crusted rim
  const U = { ...C, open: { value: 0 }, cool: { value: 0 } };
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4).rotateX(-Math.PI / 2).translate(1.0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float open, cool; varying vec2 q;
    void main(){ float x = q.x - 1.0, line = (vn(vec2(q.x * 2.6, 1.), vec2(512.)) - .5) * .5 + (vn(vec2(q.x * 7., 5.), vec2(512.)) - .5) * .14;
      float d = abs(q.y - line), len = 1.25 - abs(x) * 1.0, w = open * (.07 + .1 * len) * step(abs(x), 1.15);
      float rim = w * 2.2 + .05 * open; if (d > rim || w <= .005) discard;
      float h = d < w ? mix(1., .62, d / w) - cool * .55 : .18 - cool * .1;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  crack.renderOrder = 1; root.add(crack);
  // Lumps: lumpy lit rock whose glow drains away after landing
  const L = Array.from({ length: 6 }, (_, i) => { const x = .25 + i * .3 + RR(-.05, .05), s = RR(.27, .36); return { o: V(x, .1, RR(-.1, .1)), v: V(RR(-.4, .5), RR(4.9, 6.0), (i % 2 ? 1 : -1) * RR(.7, 1.3)), s, b: .03 + R() * .07, spin: RR(4, 9) }; });
  const geo = new THREE.IcosahedronGeometry(1, 1); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const p = V().fromBufferAttribute(pos, i); p.multiplyScalar(.82 + .3 * Math.abs(Math.sin(p.x * 5 + p.y * 3 + p.z * 7))); pos.setXYZ(i, p.x, p.y, p.z); } geo.computeVertexNormals();
  const heat = new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1); geo.setAttribute('iHeat', heat);
  const lit = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying vec3 v; varying float k; void main(){ k = iHeat; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v; varying float k;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float tone = l < .12 ? 0. : l < .45 ? .12 : l < .8 ? .22 : .32; gl_FragColor = vec4(ramp(A, B, C, D, clamp(tone + k * .68, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), L.length);
  const out = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .04; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .5, 1.); }`, { depthWrite: true, side: THREE.BackSide }), L.length);
  out.instanceMatrix = lit.instanceMatrix; lit.renderOrder = 4; out.renderOrder = 3; lit.frustumCulled = out.frustumCulled = false; root.add(lit, out);
  // Crumbs of crust breaking off at the end
  const crumbs = []; L.forEach(l => { const land = 2 * l.v.y / G; for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(), v = V(Math.cos(a) * .9, RR(1.2, 2), Math.sin(a) * .9);
    crumbs.push(t => { const q = t - l.b - land - .2, n = q / .25; if (q < 0 || n > 1) return null; const p = V(l.o.x + l.v.x * land, .08, l.o.z + l.v.z * land).addScaledVector(v, q); p.y += -G * q * q / 2; if (p.y < .02) p.y = .02; return { p, v, s: .13 * (1 - n * .45), len: .15, heat: .25 - n * .2 }; }); } });
  const B = new Bits(root, crumbs, C);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => {
    U.open.value = easeOut(t / .08, 2) * (1 - clamp((t - .45) / .3)); U.cool.value = clamp((t - .3) / .4);
    L.forEach((l, i) => { const q = t - l.b, land = 2 * l.v.y / G; if (q < 0) { M.makeScale(0, 0, 0); lit.setMatrixAt(i, M); return; }
      const fl = Math.min(q, land), p = V(l.o.x + l.v.x * fl, l.o.y + l.v.y * fl - G * fl * fl / 2, l.o.z + l.v.z * fl);
      const after = Math.max(0, q - land), squash = after > 0 ? .55 : 1, gone = clamp((after - .2) / .1), s = l.s * easeOut(q / .05) * (1 - gone);
      E.set(fl * l.spin, fl * 2, 0); Q.setFromEuler(E); if (after > 0) { Q.identity(); p.y = s * .4; }
      M.compose(p, Q, V(s * (2 - squash), s * squash, s * (2 - squash))); if (s < .04) M.makeScale(0, 0, 0); lit.setMatrixAt(i, M); heat.setX(i, 1 - clamp(after / .14) * .7 - clamp(q / land) * .3); });
    lit.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
