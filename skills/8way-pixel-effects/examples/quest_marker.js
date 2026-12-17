import { THREE, layer, rgb, clamp } from '8way-pixel-effects';
// Quest marker: a solid green arrow turns and bobs over the target, pointing down at a dashed floor ring that sends out a wave; loops.
export const info = { title: 'Quest marker', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [0, 1.0, 0], time: i => i / 16 };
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
  const P = pal([.06, .26, .08], [.30, .78, .22], [.70, 1, .45], [.96, 1, .88]), arrow = new THREE.Group(); root.add(arrow);
  const sh = new THREE.Shape(); [[0, -.55], [.55, 0], [.2, 0], [.2, .6], [-.2, .6], [-.2, 0], [-.55, 0]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  const head = solid(arrow, new THREE.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 1 }).translate(0, 0, -.13), P, 1.08, true), shaft = head;
  const U = { ...P, T: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.RingGeometry(.5, 1.75, 64, 2).rotateX(-Math.PI / 2).translate(0, .02, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float T; varying vec2 q; void main(){ float r = length(q), a = atan(q.y, q.x) / 6.2832;
      float base = step(abs(r - .85), .13) * step(.3, fract(a * 6. - T)), wr = .95 + T * .8, ww = .13 * (1. - T), wave = step(abs(r - wr), ww) * step(.045, ww) * step(.4, fract(a * 10. + T * 2.));
      if (base + wave < .5) discard; gl_FragColor = vec4(ramp(A, B, C, D, base > .5 ? .62 - (r - .85) * 2. : .4), 1.); }`));
  ring.frustumCulled = false; ring.renderOrder = 1; root.add(ring);
  return t => { const w = Math.PI * 2 * t; arrow.position.y = 2.45 + .2 * Math.sin(w); head.U.yaw.value = .75 * Math.sin(w * 2); U.T.value = t;
    head.U.k.value = Math.sin(w) < -.7 ? .12 : 0; };
}
