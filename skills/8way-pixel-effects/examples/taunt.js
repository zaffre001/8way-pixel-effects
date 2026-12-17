import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Taunt: a red anger mark over the head throbs three times, each throb firing a ring of jagged yellow burst lines, then its four pieces fly apart.
export const info = { title: 'Taunt', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 2.35, 0], time: i => .02 + i * .06 };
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
  const mark = new THREE.Group(); mark.position.y = 2.4; root.add(mark);
  const s = new THREE.Shape(); [[.07, .07], [.62, .1], [.6, .28], [.27, .26], [.28, .6], [.1, .62]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const pg = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false }).translate(-.34, -.34, -.1);
  const red = pal([.30, .02, .04], [.86, .12, .10], [1, .46, .30], [1, .87, .72]);
  const pieces = [0, 1, 2, 3].map(() => solid(mark, pg, red, 1.12, true));
  const z = new THREE.Shape(); [[0, -.15], [.42, -.04], [.36, -.17], [.82, 0], [.38, .17], [.44, .06], [0, .15]].forEach(([x, y], i) => i ? z.lineTo(x, y) : z.moveTo(x, y));
  const zg = new THREE.ExtrudeGeometry(z, { depth: .14, bevelEnabled: false }).translate(0, 0, -.07), yel = pal([.42, .18, .02], [.98, .70, .12], [1, .94, .48], [1, 1, .95]);
  const spikes = Array.from({ length: 8 }, () => solid(mark, zg, yel, 1.08, true));
  const M = () => new THREE.Matrix4();
  return t => {
    let env = 0; for (const p of [0, .28, .56]) if (t >= p) env = Math.max(env, Math.exp(-(t - p) * 9));
    const brk = clamp((t - .78) / .2), sc = (1 + .35 * env) * (1 + brk * .15);
    pieces.forEach((g, i) => { const a = i * Math.PI / 2, d = .5 + brk * .55;
      g.U.L.value.makeRotationZ(a + brk * (i % 2 ? .9 : -.9)).multiply(M().makeTranslation(d, d, 0)).multiply(M().makeScale(sc, sc, sc)); g.U.yaw.value = .35 + .12 * Math.sin(t * 50) * env; g.U.k.value = env > .6 ? .2 : 0; });
    spikes.forEach((g, j) => { const on = env > .3 && t < .78, a = j * Math.PI / 4 + .38 + (j % 2) * .1, r = .95 + (1 - env) * .3, l = on ? (.55 + .5 * env) * (j % 2 ? .8 : 1) : 0;
      g.visible = on; g.U.L.value.makeRotationZ(a).multiply(M().makeTranslation(r, 0, 0)).multiply(M().makeScale(l, Math.max(l, .8), 1)); g.U.yaw.value = .3; g.U.k.value = env > .7 ? .1 : 0; });
  };
}
