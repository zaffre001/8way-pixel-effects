import { THREE, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Coin burst: gold coins spin up out of the target, bounce on the ground, settle flat and pop away.
export const info = { title: 'Coin burst', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [.1, .8, 0], time: i => .02 + i * .056 };
// Solid with one tone per face and a dark back face behind it. bill: always faces the camera, L places it, yaw turns it to show its thickness.
function solid(parent, geo, P, grow, bill) {
  const U = { ...P, k: { value: 0 }, L: { value: new THREE.Matrix4() }, yaw: { value: 0 } };
  const vs = g => bill ? `uniform mat4 L; uniform float yaw; varying vec3 v; void main(){ vec3 c = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz; float s = length(modelViewMatrix[0].xyz);
    vec3 q = (L * vec4(position * ${g}, 1.)).xyz; float a = cos(yaw), b = sin(yaw); v = c + s * vec3(a * q.x + b * q.z, q.y, a * q.z - b * q.x); gl_Position = projectionMatrix * vec4(v, 1.); }`
    : `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position * ${g}, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const m = new THREE.Mesh(geo, layer(U, vs('1.'), `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .50))), h = l < .12 ? .12 : l < .45 ? .38 : l < .80 ? .66 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer(U, vs(grow.toFixed(3)), `uniform vec3 A; varying vec3 v; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false;
  const g = new THREE.Group(); g.add(o, m); parent.add(g); g.U = U; return g;
}
const pal = (a, b, c, d) => ({ A: rgb(...a), B: rgb(...b), C: rgb(...c), D: rgb(...d) });
export function create(root) {
  const R = rng(9), geo = new THREE.CylinderGeometry(.42, .42, .16, 10), P = pal([.38, .18, .02], [.86, .58, .10], [1, .84, .30], [1, 1, .80]);
  const G = 16, coins = Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + R() * .4, sp = .85 + R() * .4, vy = 5.4 + R() * 1.0, w = 13 + R() * 8;
    return { g: solid(root, geo, P, 1.12), dx: Math.cos(a) * sp + .25, dz: Math.sin(a) * sp, vy, w, d: R() * .06, y0: .4 + R() * .3 }; });
  return t => coins.forEach(c => {
    let q = Math.max(0, t - c.d), y, h = 0, v = c.vy, y0 = c.y0, ang = 0, T = (v + Math.sqrt(v * v + 2 * G * (y0 - .1))) / G;
    if (q < T) { y = y0 + v * q - G * q * q / 2; h = q; ang = c.w * q; }
    else { const v2 = v * .38, T2 = 2 * v2 / G, q2 = Math.min(q - T, T2); y = .1 + v2 * q2 - G * q2 * q2 / 2; h = T + q2 * .5; ang = Math.round(c.w * T / Math.PI) * Math.PI + (q2 < T2 ? c.w * .5 * (q2 - T2) : 0); }
    c.g.position.set(c.dx * h, y, c.dz * h); c.g.rotation.set(ang, Math.atan2(c.dz, c.dx), 0, 'YXZ');
    c.g.scale.setScalar(clamp(t / .05) * (1 - clamp((t - .8) / .1) * .35)); c.g.U.k.value = Math.sin(ang * 2) > .8 ? .15 : 0;
  });
}
