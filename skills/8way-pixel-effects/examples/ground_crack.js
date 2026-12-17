import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Ground crack: a branching dark fissure tears forward across the ground, its broken lips heave up beside it, then it all settles and closes.
export const info = { title: 'Ground crack', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.4, .25, 0], time: i => .02 + i * .05 };
// Flat-toned solid pieces with a dark back face one dot thicker, so overlapping pieces stay apart.
const M = new THREE.Matrix4();
function solid(root, geo, n, C, grow = 'normalize(position + 1e-4)', order = 4) {
  const tone = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('iTone', tone);
  const mesh = new THREE.InstancedMesh(geo, layer({ ...C }, `attribute float iTone; varying vec3 v; varying float k; void main(){ k = iTone; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A, B, C, D; varying vec3 v; varying float k; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
      float l = dot(n, normalize(vec3(-.55, .62, .50))), h = l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .62 : .88;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), n);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vec3 p = position + ${grow} * .04 / max(s, vec3(.01)) * step(.002, min(s.x, min(s.y, s.z))); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), n);
  line.instanceMatrix = mesh.instanceMatrix;
  for (const m of [mesh, line]) { m.frustumCulled = false; root.add(m); } mesh.renderOrder = order; line.renderOrder = order - 1;
  return { set(i, p, q, s, k = 0) { M.compose(p, q, s); mesh.setMatrixAt(i, M); tone.setX(i, k); }, done() { mesh.instanceMatrix.needsUpdate = tone.needsUpdate = true; } };
}
// Jittered low-poly rock, centred on the origin
const rockGeo = (seed, d = 0) => { const R = rng(seed), g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, key = {};
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(3)).join(); key[k] ??= .78 + .3 * R(); p.setXYZ(i, p.getX(i) * key[k], p.getY(i) * key[k], p.getZ(i) * key[k]); }
  return g; };
export function create(root) {
  const C = { A: rgb(.10, .06, .05), B: rgb(.40, .27, .18), C: rgb(.60, .45, .30), D: rgb(.86, .72, .50) };
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  // Fissure segments: [x0, z0, x1, z1, width, start]
  const seg = [], pts = [[.2, 0]]; for (let i = 1; i <= 5; i++) pts.push([.2 + i * .55, (i % 2 ? 1 : -1) * RR(.12, .25)]);
  for (let i = 0; i < 5; i++) seg.push([...pts[i], ...pts[i + 1], lerp(.24, .12, i / 4), i / 5 * .2]);
  [[1, 1], [2, -1], [3, 1], [4, -1]].forEach(([k, s]) => { const [x, z] = pts[k], a = s * RR(.7, 1.1); seg.push([x, z, x + Math.cos(a) * .6, z + Math.sin(a) * .7, .13, k / 5 * .2 + .04]); });
  const U = { ...C, E: rgb(.95, .55, .2), S: { value: seg.map(s => new THREE.Vector4(...s.slice(0, 4))) }, W: { value: seg.map(s => new THREE.Vector2(s[4], s[5])) }, T: { value: 0 }, fade: { value: 0 } };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.6).rotateX(-Math.PI / 2).translate(1.6, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform vec4 S[${seg.length}]; uniform vec2 W[${seg.length}]; uniform float T, fade; varying vec2 q;
    void main(){ float best = -1., rim = -1.; float n = fbm(q * 4.);
      for (int i = 0; i < ${seg.length}; i++) { vec2 a = S[i].xy, b = S[i].zw, ab = b - a; float g = clamp((T - W[i].y) / .09, 0., 1.); if (g <= 0.) continue;
        float h = clamp(dot(q - a, ab) / dot(ab, ab), 0., g), d = length(q - a - ab * h), w = W[i].x * (1. - h * .5) * (1. - fade * .5);
        best = max(best, 1. - d / max(w, .001)); rim = max(rim, 1. - d / max(w * 2.4 + .06, .001)); }
      best += (n - .5) * .5 - fade * fade * 1.6; rim += (n - .5) * .6 - fade * 1.2;
      if (best > 0.) { gl_FragColor = vec4(A * (best > .5 ? .5 : 1.), 1.); return; }
      if (rim < .05) discard; gl_FragColor = vec4(ramp(A, B, C, D, rim > .5 ? .3 : .55), 1.); }`));
  plane.frustumCulled = false; plane.renderOrder = 1; root.add(plane);
  // Lifted lips: tilted slabs along both sides of the main fissure
  const lips = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const [x0, z0, x1, z1, w, b] = seg[i], a = Math.atan2(z1 - z0, x1 - x0);
    lips.push({ p: V((x0 + x1) / 2, 0, (z0 + z1) / 2 + s * (w + .2)), a, s, L: Math.hypot(x1 - x0, z1 - z0) * .9, b: b + .05, h: lerp(.26, .16, i / 4) }); }
  const slabs = solid(root, new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), lips.length, C, 'sign(position)');
  const Q = new THREE.Quaternion(), E = new THREE.Euler();
  return t => { U.T.value = t; U.fade.value = clamp((t - .4) / .45);
    lips.forEach((l, i) => { const q = t - l.b, up = q < 0 ? 0 : easeOut(q / .08, 3) * clamp(1 - (t - .42) / .3), s = up > .05 ? 1 : 0;
      E.set(-l.s * .7 * up, -l.a, 0, 'YXZ'); Q.setFromEuler(E); slabs.set(i, V(l.p.x, .05 + up * .08, l.p.z), Q, V(l.L * s, .1 * s, l.h * up * s + .001), .05); });
    slabs.done(); };
}
