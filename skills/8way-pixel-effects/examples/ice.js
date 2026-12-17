import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Ice spikes: 3D crystals burst from the ground one after another, running forward, stand for a moment, then shatter.
export const info = { title: 'Ice spikes', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.62, .38, 0], time: i => .02 + i * .055 };
const RUN = .20, HOLD = .50;
export function create(root) {
  const R = rng(21), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.11, .20, .44), B: rgb(.25, .52, .84), C: rgb(.55, .86, .97), D: rgb(.96, 1., 1.) };
  const list = []; const NROW = 5;
  for (let i = 0; i < NROW; i++) { const f = i / (NROW - 1), x = lerp(.34, 1.48, f), big = lerp(.62, 1.42, f ** 1.1);
    list.push({ p: V(x, 0, (i % 2 ? 1 : -1) * RR(.03, .12)), h: big, w: .12 + .125 * big, tilt: RR(.12, .26), side: RR(-.12, .12), b: f * RUN, e: HOLD + f * .10 });
    for (const s of [-1, 1]) if (R() < .7) list.push({ p: V(x + RR(-.05, .05), 0, s * RR(.24, .36)), h: big * RR(.40, .58), w: .10 + .065 * big, tilt: RR(.05, .25), side: s * RR(.10, .30), b: f * RUN + .03, e: HOLD + f * .10 + RR(-.05, .03) }); }
  const geo = new THREE.CylinderGeometry(.0, 1, .56, 5, 1).translate(0, .72, 0).toNonIndexed(), low = new THREE.CylinderGeometry(1, .62, .44, 5, 1, true).translate(0, .22, 0).toNonIndexed();
  const join = n => new THREE.Float32BufferAttribute([...geo.attributes[n].array, ...low.attributes[n].array], 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', join('position'));
  const life = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1); g.setAttribute('iLife', life);
  // Light always comes from the top left of the screen. If it turned with the direction, mixed sheets would look wrong.
  const mesh = new THREE.InstancedMesh(g, layer({ ...C }, `attribute float iLife; varying vec3 v; varying float y, k; void main(){ y = position.y; k = iLife; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 v; varying float y, k;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
      float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float h = l < .12 ? .10 : l < .45 ? .36 : l < .80 ? .66 : .95;      // one tone per face
      h += (y - .45) * .16 + k;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), list.length);
  mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  // Inner lines: a dark back face one dot thicker behind each crystal keeps overlapping crystals apart
  const line = new THREE.InstancedMesh(g, layer({ A: C.A }, `void main(){ vec3 p = position; float w = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz), r = length(p.xz);
    p.xz += (r > .001 ? p.xz / r : vec2(0.)) * .036 / max(w, .01); p.y += (p.y > .9 ? .06 : 0.) / max(h, .01); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }), list.length);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  // Frost on the ground
  const U = { ...C, T: { value: 0 }, front: { value: 0 }, fade: { value: 0 } };
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1).rotateX(-Math.PI / 2).translate(.92, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float front, fade; varying vec2 q;
    void main(){ float w = mix(.14, .40, clamp(q.x / 1.5, 0., 1.)), n = fbm(q * vec2(5., 7.) + 3.);
      float f = 1. - abs(q.y) / w + (n - .5) * 1.3; float lead = front - q.x - q.y * q.y * 2.6 + (n - .5) * .5; f = min(f, lead * 5.); f = min(f, (q.x - .05) * 6.); f -= fade * 1.7;
      if (f < .12) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.12 + n * .45 + smoothstep(.22, .0, lead) * .5 * step(front, 1.6) - fade * .15, 0., .9)), 1.); }`));
  frost.renderOrder = 1; root.add(frost);
  // Broken pieces
  const bits = []; list.forEach(c => { for (let i = 0; i < (c.h > .6 ? 4 : 1); i++) { const y = RR(.15, .95) * c.h, v = V(RR(-.2, 1.3), RR(.5, 1.9), RR(-.9, .9)), s = RR(.050, .095), L = RR(.20, .34), o = V(c.p.x + Math.sin(c.tilt) * y, y, c.p.z + c.side * y * .6), h = RR(.45, 1);
    bits.push(t => { const q = t - c.e, n = q / L; if (q < 0 || n > 1) return null; const p = V(o.x, o.y, o.z).addScaledVector(v, q); p.y = Math.max(.03, p.y - 5.5 * q * q); return { p, v: V(v.x, v.y - 11 * q, v.z), s: s * (1 - n * .45), len: s * 2. * (1 - n * .4), heat: h * (1 - n * .35) }; }); }
    const z = c.side * 2; for (let i = 0; i < 1; i++) { const v = V(RR(.2, 1.), RR(1., 1.8), z + RR(-.4, .4)), s = RR(.036, .05); bits.push(t => { const q = t - c.b, n = q / .2; if (q < 0 || n > 1) return null; const p = V(c.p.x, .1, c.p.z).addScaledVector(v, q); p.y -= 4 * q * q; return { p, v, s, len: s * 2.4, heat: .95 - n * .4 }; }); } });
  const B = new Bits(root, bits, C), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  return t => {
    list.forEach((c, i) => { const q = t - c.b, up = q < 0 ? 0 : easeOut(q / .07, 3) * (1 + .12 * Math.exp(-q * 18) * Math.sin(q * 60)), gone = t >= c.e ? 0 : 1;
      E.set(c.side, 0, -c.tilt); Q.setFromEuler(E); const s = Math.max(0, up) * gone; M.compose(c.p, Q, V(c.w * Math.min(1, s * 1.2), c.h * s, c.w * Math.min(1, s * 1.2))); mesh.setMatrixAt(i, M);
      life.setX(i, (q < .06 ? .35 : 0) + (c.e - t < .05 ? .4 : 0)); });   // flash when rising and just before breaking
    mesh.instanceMatrix.needsUpdate = life.needsUpdate = true;
    U.front.value = lerp(.1, 1.8, clamp(t / (RUN + .05))); U.fade.value = clamp((t - HOLD - .04) / .34); B.update(t);
  };
}
