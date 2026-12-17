import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Explosion: a spiky white flash, then seven separate fire lobes of different sizes that cool into dark smoke lumps with glowing cracks and crumble.
export const info = { title: 'Explosion', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .045 };
const O = .95, COOL = .27;
// Lumpy puff: the ball surface bulges in a few big bumps, different for each instance
const LUMP = `vec3 lump(vec3 p){ float s = float(gl_InstanceID) * 1.7; return p * (1. + .16 * sin(p.x * 3.1 + s) * sin(p.y * 2.7 + s * 2.) * sin(p.z * 3.3 + 1.) + .08 * sin(p.y * 5. + p.x * 4. + s)); }`;
export function create(root) {
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const FIRE = { A: rgb(.55, .10, .04), B: rgb(.95, .38, .06), C: rgb(1, .72, .18), D: rgb(1, .96, .70) };
  const SM = { E: rgb(.09, .07, .09), F: rgb(.19, .15, .16), G: rgb(.30, .25, .24), K: rgb(1, .55, .12) };
  // Flash: radiating cones, the hottest one wins where they cross
  const NS = 12, cone = new THREE.ConeGeometry(.16, 1, 4).translate(0, .5, 0);
  const flash = new THREE.InstancedMesh(cone, layer({ ...FIRE }, `varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 C, D; varying float y; void main(){ gl_FragColor = vec4(y < .55 ? vec3(1.) : y < .8 ? D : C, 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), NS);
  flash.frustumCulled = false; flash.renderOrder = 8; root.add(flash);
  const spikes = Array.from({ length: NS }, (_, i) => { const y = 1 - 2 * (i + .5) / NS, r = Math.sqrt(1 - y * y), a = i * 2.4;
    return { d: V(Math.cos(a) * r, y * .8, Math.sin(a) * r).normalize(), L: i % 2 ? RR(1.0, 1.3) : RR(1.5, 1.9) }; });
  // Lobes: lit balls with a dark back face, so neighbours stay apart with a dark gap; later the same balls turn to cracked smoke
  const NL = 7, geo = new THREE.IcosahedronGeometry(1, 3), heat = new THREE.InstancedBufferAttribute(new Float32Array(NL), 1), hole = new THREE.InstancedBufferAttribute(new Float32Array(NL), 1);
  geo.setAttribute('iHeat', heat); geo.setAttribute('iHole', hole);
  const lob = new THREE.InstancedMesh(geo, layer({ ...FIRE, ...SM }, LUMP + /* glsl */`attribute float iHeat, iHole; varying float h, o; varying vec3 p, n, vw;
    void main(){ h = iHeat; o = iHole; p = position; n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); vw = (modelViewMatrix * instanceMatrix * vec4(lump(position), 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(lump(position), 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D, E, F, G, K; varying float h, o; varying vec3 p, n, vw;
    void main(){ float q = fbm(p.xy * 1.7 + p.z * 1.3 + 9.); if (q < o) discard;
      vec3 nn = normalize(cross(dFdx(vw), dFdy(vw))); if (nn.z < 0.) nn = -nn; float l = dot(normalize(nn * .7 + n * .3), normalize(vec3(-.55, .62, .5))); int b = l < -.05 ? 0 : l < .4 ? 1 : l < .78 ? 2 : 3;
      vec3 c;
      if (h > 1.) c = b == 0 ? B : b == 1 ? C : D;
      else if (h > .5) c = b == 0 ? A : b == 1 ? B : b == 2 ? C : D;
      else { c = b == 0 ? E : b < 3 ? F : G; float k = abs(fbm(p.yz * 1.5 + p.x * 1.2) - .5); if (k < h * .26) c = k < h * .08 ? C : K; }
      gl_FragColor = vec4(c, 1.); }`, { depthWrite: true, side: THREE.FrontSide }), NL);
  const line = new THREE.InstancedMesh(geo, layer({ A: SM.E }, LUMP + `attribute float iHole; varying float o; varying vec3 p; void main(){ o = iHole; p = position; vec3 q = lump(position) * (1. + .07 / max(length(instanceMatrix[0].xyz), .01)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(q, 1.); }`,
    `uniform vec3 A; varying float o; varying vec3 p; void main(){ if (fbm(p.xy * 1.7 + p.z * 1.3 + 9.) < o) discard; gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }), NL);
  line.instanceMatrix = lob.instanceMatrix; lob.frustumCulled = line.frustumCulled = false; lob.renderOrder = 4; line.renderOrder = 3; root.add(line, lob);
  const sz = [.62, .5, .44, .56, .38, .48, .34];
  const lobes = sz.map((s, i) => { const a = i * 6.283 / 6 + RR(-.25, .25), up = i === 0 ? 1 : RR(-.15, .55), d = i === 0 ? V(0, 1, 0) : V(Math.cos(a), up, Math.sin(a)).normalize();
    return { d, dist: i === 0 ? .85 : RR(.98, 1.15), s, b: RR(0, .05), rise: RR(.5, .9), q: RR(-.04, .04) }; });
  const bits = Array.from({ length: 9 }, (_, i) => { const a = i * 2.79, v = V(Math.cos(a) * RR(2.4, 3.4), RR(.8, 2.6), Math.sin(a) * RR(2.4, 3.4)), s = RR(.05, .07), L = RR(.3, .42);
    return t => { const q = t - .04, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, O, 0).addScaledVector(v, q); p.y -= 4 * q * q; return { p, v: V(v.x, v.y - 8 * q, v.z), s, len: .18 * (1 - n) + .06, heat: 1 - n * .5 }; }; });
  const B = new Bits(root, bits, FIRE), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
  return t => {
    spikes.forEach((s, i) => { const n = t / .1, L = n > 1 ? 0 : s.L * easeOut(n * 3, 2) * (1 - n * .5); Q.setFromUnitVectors(Y, s.d); M.compose(V(0, O, 0), Q, V(L > .05 ? 1.4 - n : 0, L, L > .05 ? 1.4 - n : 0)); flash.setMatrixAt(i, M); });
    flash.instanceMatrix.needsUpdate = true; Q.identity();
    lobes.forEach((l, i) => { const q = t - .04 - l.b, g = easeOut(q / .12, 2), cool = t - COOL - l.q, end = clamp((t - .42) / .26);
      const s = q < 0 ? 0 : l.s * (.3 + .7 * g) * (1 - end * .6), p = V(0, O, 0).addScaledVector(l.d, l.dist * (.35 + .65 * g) + Math.max(0, cool) * .3); p.y += Math.max(0, cool) * l.rise;
      M.compose(p, Q, V(s, s, s)); lob.setMatrixAt(i, M); heat.setX(i, q < .05 ? 1.2 : cool < 0 ? .8 : .45 - clamp(cool / .3) * .4); hole.setX(i, end * .5); });
    lob.instanceMatrix.needsUpdate = heat.needsUpdate = hole.needsUpdate = true; B.update(t);
  };
}
