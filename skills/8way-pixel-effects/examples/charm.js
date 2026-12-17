import { THREE, layer, rgb, clamp } from '8way-pixel-effects';
// Charm: thick pink hearts rise in a spiral around the target, rocking to show their depth, and shrink away at the top; loops.
export const info = { title: 'Charm', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, split: 1.0, center: [0, .8, 0], time: i => i / 16 };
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
  const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.25, -.28, -.56, -.05, -.5, .2); s.bezierCurveTo(-.44, .5, -.08, .52, 0, .24);
  s.bezierCurveTo(.08, .52, .44, .5, .5, .2); s.bezierCurveTo(.56, -.05, .25, -.28, 0, -.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 1, curveSegments: 5 }); geo.center();
  const P = pal([.34, .03, .17], [.88, .20, .48], [1, .56, .70], [1, .93, .95]), N = 5;
  const H = Array.from({ length: N }, () => solid(root, geo, P, 1.09, true));
  return t => H.forEach((g, i) => {
    const n = (i / N + t) % 1, a = n * Math.PI * 2 + 1.2;
    g.position.set(Math.cos(a) * .95, .2 + n * 1.95, Math.sin(a) * .95);
    const beat = 1 + .1 * Math.max(0, Math.sin((t * 4 + i * .5) * Math.PI * 2));
    g.scale.setScalar(.72 * beat * clamp(n / .1) * (n > .7 ? 1 - .7 * (n - .7) / .3 : 1));
    g.U.yaw.value = Math.sin(n * Math.PI * 4 + i) * .7; g.U.k.value = n < .12 ? .15 : 0;
  });
}
