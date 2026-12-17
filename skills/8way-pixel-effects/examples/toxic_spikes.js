import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Toxic spikes: dark needles with glowing green tips stab up out of a slime puddle around the target, drip venom from their points, then sink back.
export const info = { title: 'Toxic spikes', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .62, 0], time: i => .02 + i * .056 };
export function create(root) {
  const R = rng(9), V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0);
  const C = { A: rgb(.10, .05, .15), B: rgb(.34, .18, .44), C: rgb(.52, .86, .18), D: rgb(.88, 1., .48) };
  const list = [];
  for (let i = 0; i < 10; i++) { const a = i * 2.4 + R() * .5, d = i < 2 ? .08 + .1 * R() : .3 + .35 * R(), rad = V(Math.cos(a), 0, Math.sin(a)), tilt = i < 2 ? .08 : .28 + .3 * R();
    const dir = V().addScaledVector(rad, Math.sin(tilt)).addScaledVector(UP, Math.cos(tilt)), h = i < 2 ? 1.45 - .2 * i : .8 + .5 * R();
    list.push({ p: rad.clone().multiplyScalar(d), q: new THREE.Quaternion().setFromUnitVectors(UP, dir), dir, h, w: .1 + .035 * R(), b: .04 + i * .024, e: .54 + i * .018 }); }
  const g = new THREE.ConeGeometry(1, 1, 4, 1).translate(0, .5, 0).toNonIndexed();
  const mesh = new THREE.InstancedMesh(g, layer({ ...C }, `varying vec3 v; varying float y; void main(){ y = position.y; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v; varying float y;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float h = l < .15 ? .06 : l < .5 ? .2 : .32;            // dark body, one tone per face
      if (y > .68) h += .5;                                    // poisoned tip
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), list.length);
  const line = new THREE.InstancedMesh(g, layer({ A: C.A }, `void main(){ vec3 p = position; float w = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz); if (h < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float r = length(p.xz); p.xz += (r > .001 ? p.xz / r : vec2(0.)) * .036 / max(w, .01); p.y += (p.y > .9 ? .06 : 0.) / h; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .5, 1.); }`, { depthWrite: true, side: THREE.BackSide }), list.length);
  line.instanceMatrix = mesh.instanceMatrix; mesh.frustumCulled = line.frustumCulled = false; mesh.renderOrder = 3; line.renderOrder = 2; root.add(line, mesh);
  // Slime puddle
  const S = { A: rgb(.07, .15, .05), B: rgb(.24, .48, .10), C: rgb(.50, .78, .20), D: rgb(.86, .98, .50), grow: { value: 0 }, fade: { value: 0 } };
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(S, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float grow, fade; varying vec2 q;
    void main(){ float n = fbm(q * 2.2 + 1.), f = 1. - length(q) / max(grow * (.75 + .5 * n), .001) - fade * (1.3 - n);
      if (f < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, f < .12 ? .12 : .38 + .3 * step(.6, n)), 1.); }`));
  pool.renderOrder = 1; root.add(pool);
  const height = (c, t) => { const q = t - c.b, up = q < 0 ? 0 : easeOut(q / .08, 3), down = clamp((t - c.e) / .14); return up * (1 - down * down); };
  // A bead swells on each tip, falls, and a second one follows
  const drips = []; list.forEach((c, i) => { for (let k = 0; k < 2; k++) { const t0 = c.b + .12 + k * .2 + R() * .05;
    drips.push(t => { const q = t - t0; if (q < 0 || t > c.e + .1) return null; const tip = V().copy(c.dir).multiplyScalar(c.h * height(c, t)).add(c.p);
      if (q < .1) return { p: tip.setY(tip.y - .02), v: V(0, -1, 0), s: .045 + .25 * q, len: .05 + .3 * q, heat: .95 };
      const f = q - .1; tip.y -= 6 * f * f + .05; return tip.y < .05 ? null : { p: tip, v: V(0, -1, 0), s: .065, len: .1, heat: .85 }; }); } });
  const B = new Bits(root, drips, { A: C.B, B: C.C, C: C.C, D: C.D }), M = new THREE.Matrix4();
  return t => {
    list.forEach((c, i) => { const s = height(c, t); M.compose(c.p, c.q, V(c.w * Math.min(1, s * 2), c.h * s, c.w * Math.min(1, s * 2))); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true; S.grow.value = lerp(.3, 1.1, easeOut(t / .12, 2)); S.fade.value = clamp((t - .62) / .26); B.update(t); };
}
