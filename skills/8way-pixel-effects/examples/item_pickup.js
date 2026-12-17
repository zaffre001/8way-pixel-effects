import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Item pickup: a dashed ring on the ground closes in on the caster, then a column of four-point twinkles pops up, spins and shrinks.
export const info = { title: 'Item pickup', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .9, 0], time: i => .02 + i * .06 };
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
  const U = { ...pal([.04, .24, .22], [.15, .72, .55], [.55, 1, .75], [.95, 1, .9]), T: { value: 0 }, r: { value: 1 } };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .26, 48, 1, true).translate(0, .13, 0), layer(U, `varying vec3 p; uniform float r; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(r, 1., r), 1.); }`,
    `uniform vec3 A, B, C, D; uniform float T, r; varying vec3 p; void main(){ float a = atan(p.z, p.x) / 6.2832 * 8. + T * 3.; if (fract(a) < .28) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, gl_FrontFacing ? .45 + p.y * 1.5 : .2 + p.y * .8 + (1.4 - r) * .3), 1.); }`));
  wall.frustumCulled = false; wall.renderOrder = 1; root.add(wall);
  const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 2, q = i % 2 ? .15 : .5; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const sg = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }).translate(0, 0, -.07), P = pal([.42, .30, .04], [.98, .82, .25], [1, .97, .62], [1, 1, 1]);
  const stars = [[.45, 1.7, -.35], [1.15, 1.4, .4], [1.8, 1.15, -.15]].map(([y, z, x], i) => { const g = solid(root, sg, P, 1.12, true); g.position.set(x, y, 0); return { g, z, b: .3 + i * .06 }; });
  return t => {
    const c = clamp(t / .3); U.T.value = t; U.r.value = 1.75 - 1.35 * c * c; wall.visible = c < 1;
    stars.forEach((s, i) => { const q = t - s.b, up = q < 0 ? 0 : easeOut(q / .08, 2) * (1 + .25 * Math.exp(-q * 12) * Math.sin(q * 30)), out = 1 - clamp((t - .66 - (2 - i) * .05) / .22) * .55;
      s.g.scale.setScalar(Math.max(0, up) * s.z * out); s.g.visible = up * out > .05; s.g.U.L.value.makeRotationZ(q * 2.5); s.g.U.yaw.value = .35; s.g.U.k.value = q > 0 && q < .08 ? .2 : 0; });
  };
}
