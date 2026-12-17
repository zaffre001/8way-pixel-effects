import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Chest open: a wooden chest rattles, its lid swings open, a fan of golden light rays shoots up and gems hop out, then it all pops away.
export const info = { title: 'Treasure chest', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .9, 0], time: i => .02 + i * .0625 };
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
  const chest = new THREE.Group(); root.add(chest);
  const wood = pal([.20, .08, .03], [.52, .28, .10], [.76, .48, .20], [.95, .75, .45]), gold = pal([.38, .20, .02], [.88, .62, .12], [1, .88, .38], [1, 1, .85]);
  const body = solid(chest, new THREE.BoxGeometry(.85, .6, 1.3), wood, 1.07); body.position.y = .3;
  [-.42, .42].forEach(z => { const b = solid(chest, new THREE.BoxGeometry(.89, .62, .13), gold, 1.08); b.position.set(0, .3, z); });
  const lock = solid(chest, new THREE.BoxGeometry(.12, .22, .22), gold, 1.3); lock.position.set(.46, .48, 0);
  const hinge = new THREE.Group(); hinge.position.set(-.425, .6, 0); chest.add(hinge);
  const lid = solid(hinge, new THREE.CylinderGeometry(.425, .425, 1.3, 6, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), wood, 1.06); lid.position.x = .425;
  [-.42, .42].forEach(z => { const b = solid(hinge, new THREE.CylinderGeometry(.44, .44, .13, 6, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), gold, 1.08); b.position.set(.425, 0, z); });
  const U = { ...pal([.55, .32, .04], [1, .78, .25], [1, .95, .60], [1, 1, .95]), T: { value: 0 }, f: { value: 0 }, g: { value: 0 } };
  const rays = new THREE.Mesh(new THREE.CylinderGeometry(1.0, .36, 1.9, 24, 1, true).translate(0, 1.55, 0), layer(U, `varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float T, f, g; varying vec3 p; void main(){ float a = atan(p.z, p.x) / 6.2832 * 7. + T * .8, y = (p.y - .6) / 1.9; if (fract(a) < .5 || y > g) discard;
      float n = vn(vec2(a * 2., p.y * 4.), vec2(512.)); if (n - f * 1.4 + .25 < 0. || y > g - .25 * n) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(1. - y * .8 + (n - .5) * .4, 0., 1.)), 1.); }`, { depthWrite: true }));
  rays.frustumCulled = false; rays.renderOrder = 4; chest.add(rays);
  const R = rng(7), og = new THREE.OctahedronGeometry(.24, 0).scale(1, 1.35, 1), cols = [[.9, .1, .15], [.15, .85, .3], [.2, .45, 1], [.7, .25, .95], [.2, .9, .9]];
  const gems = cols.map((c, i) => { const g = solid(chest, og, pal(c.map(x => x * .3), c, c.map(x => .5 + x * .5), [1, 1, 1]), 1.25), a = i * 1.26 + R() * .4, sp = .5 + R() * .6;
    return { g, b: .3 + i * .035, vx: Math.cos(a) * sp + .2, vz: Math.sin(a) * sp, vy: 4.4 + R() * 1.0, w: 6 + R() * 6 }; });
  return t => {
    const shake = t < .16 ? Math.sin(t * 120) * .05 : 0; chest.rotation.set(shake, -.75, 0);
    const o = clamp((t - .16) / .14); hinge.rotation.z = (shake * 4 + easeOut(o, 3) * 2.0 + (o >= 1 ? Math.sin((t - .3) * 30) * .12 * Math.exp(-(t - .3) * 10) : 0));
    U.T.value = t; U.g.value = easeOut((t - .24) / .12, 2); U.f.value = clamp((t - .55) / .3); rays.visible = t > .24 && t < .86;
    gems.forEach(e => { const q = clamp(t - e.b, 0, 9), ty = (e.vy + Math.sqrt(e.vy * e.vy + 2 * 12 * .45)) / 12, qq = Math.min(q, ty), y = .6 + e.vy * qq - 6 * qq * qq;
      e.g.position.set(e.vx * qq, Math.max(.2, y), e.vz * qq); e.g.rotation.y = e.w * qq; e.g.visible = t > e.b; e.g.scale.setScalar(clamp((t - e.b) / .05)); });
    chest.scale.setScalar(1 - .45 * clamp((t - .9) / .08));
  };
}
