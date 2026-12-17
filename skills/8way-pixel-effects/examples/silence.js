import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Silence: a speech bubble pops up over the target, a red X is drawn across it, then both crack into chunks that fall.
export const info = { title: 'Silence', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, 2.25, 0], time: i => .02 + i * .055 };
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
  const W = .8, Hh = .52, r = .26, s = new THREE.Shape();
  s.moveTo(-W + r, -Hh); s.lineTo(-.48, -Hh); s.lineTo(-.6, -Hh - .38); s.lineTo(-.12, -Hh); s.lineTo(W - r, -Hh); s.quadraticCurveTo(W, -Hh, W, -Hh + r);
  s.lineTo(W, Hh - r); s.quadraticCurveTo(W, Hh, W - r, Hh); s.lineTo(-W + r, Hh); s.quadraticCurveTo(-W, Hh, -W, Hh - r); s.lineTo(-W, -Hh + r); s.quadraticCurveTo(-W, -Hh, -W + r, -Hh);
  const sign = new THREE.Group(); sign.position.y = 2.45; root.add(sign);
  const bub = solid(sign, new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -.11), pal([.16, .18, .32], [.70, .74, .86], [.92, .94, 1], [1, 1, 1]), 1.06, true);
  const dotG = new THREE.BoxGeometry(.17, .17, .1), dots = [-.38, 0, .38].map(x => { const d = solid(sign, dotG, pal([.08, .08, .16], [.25, .27, .40], [.40, .42, .58], [.6, .6, .75]), 1.2, true); d.U.L.value.makeTranslation(x, 0, .16); return d; });
  const red = pal([.34, .02, .05], [.86, .10, .12], [1, .45, .30], [1, .9, .8]), barG = new THREE.BoxGeometry(1.7, .3, .22).translate(.85, 0, 0);
  const bars = [0, 1].map(() => solid(sign, barG, red, 1.08, true));
  const R = rng(4), V = (...a) => new THREE.Vector3(...a), chunks = [];
  for (let i = 0; i < 8; i++) { const red_ = i > 4, o = V((R() - .5) * 1.4, 2.45 + (R() - .5) * .7, (R() - .5) * 1.4), v = V(o.x * 2.2, .8 + R() * 1.2, o.z * 2.2), sz = .3 + R() * .12;
    chunks.push([red_, t => { const q = t - .6, n = q / .3; if (q < 0 || n > 1) return null; const p = o.clone().addScaledVector(v, q); p.y -= 6 * q * q; return { p, v: V(v.x, v.y - 12 * q, v.z), s: sz * (1 - n * .45), len: sz * 1.4 * (1 - n * .4), heat: .9 - n * .5 }; }]); }
  const geo = () => new THREE.BoxGeometry(1, 1, 1);
  const BW = new Bits(root, chunks.filter(c => !c[0]).map(c => c[1]), pal([.16, .18, .32], [.70, .74, .86], [.92, .94, 1], [1, 1, 1]), geo());
  const BR = new Bits(root, chunks.filter(c => c[0]).map(c => c[1]), red, geo());
  return t => {
    const pop = t < .6 ? easeOut(t / .12, 2) * (1 + .15 * Math.exp(-t * 14) * Math.sin(t * 40)) : 0;
    sign.scale.setScalar(Math.max(0, pop) * 1.35); const hit = t - .3, sh = hit > 0 && hit < .12 ? Math.sin(hit * 90) * .12 * (1 - hit / .12) : 0;
    sign.position.x = 0; [bub, ...dots, ...bars].forEach(g => { g.U.yaw.value = .35 + sh; });
    bars.forEach((b, j) => { const f = easeOut((t - .18 - j * .07) / .08, 2), a = j ? -.6 : .6, sx = j ? 1 : -1;
      b.U.L.value.makeRotationZ(a).premultiply(new THREE.Matrix4().makeTranslation(0, 0, .22)).multiply(new THREE.Matrix4().makeTranslation(-.85 * sx * 0 - .85, 0, 0)).multiply(new THREE.Matrix4().makeScale(Math.max(.001, f), 1, 1));
      b.U.k.value = hit > 0 && hit < .1 ? .3 : 0; b.visible = f > .02; });
    BW.update(t); BR.update(t);
  };
}
