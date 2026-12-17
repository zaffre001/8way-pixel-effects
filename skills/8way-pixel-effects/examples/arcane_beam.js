import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Arcane beam: a pointed star flare at the hand feeds a narrow beam that splits into flickering jagged forks at the far end, while three diamond pulses run along it. Loops.
export const info = { title: 'Arcane beam', place: 'caster', cell: 128, frames: 8, fps: 16, loop: true, center: [1.95, .95, 0], time: i => i / 8 };
const X0 = .35, X1 = 3.3, L = X1 - X0, Y = 1.0;
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.12, .05, .36), B: rgb(.38, .22, .92), C: rgb(.70, .62, 1.), D: rgb(.98, .96, 1.) };
  const MX = { blendEquation: THREE.MaxEquation, depthTest: false };
  // Beam: a narrow tube, light violet at its core, tapering a little toward the far end
  const geo = new THREE.CylinderGeometry(1, 1, L, 16, 60, true).rotateZ(-Math.PI / 2).translate(X0 + L / 2, Y, 0);
  const beam = new THREE.Mesh(geo, layer(U, /* glsl */`uniform float T; varying float e, s;
    void main(){ vec3 p = position; s = (p.x - ${X0.toFixed(2)}) / ${L.toFixed(2)}; vec2 rz = p.yz - vec2(${Y.toFixed(2)}, 0.);
      float r = mix(.2, .14, s) * (1. + .12 * sin(s * 30. - T * 50.27)); p.yz = vec2(${Y.toFixed(2)}, 0.) + rz * r;
      e = normalize((modelViewMatrix * vec4(0., rz, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    `uniform vec3 A, B, C, D; varying float e, s; void main(){ if (e < 0.) discard; float h = .08 + .72 * pow(e, .7); gl_FragColor = vec4(ramp(A, B, C, D, h < .3 ? .2 : h < .55 ? .45 : .72), 1.); }`, MX));
  beam.frustumCulled = false; root.add(beam);
  const R = rng(3), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), list = [];
  const beat = t => 1 + .16 * Math.sin(t * Math.PI * 4);
  // Lens flare at the hand: long thin points on all three axes, so it reads as a star from every side
  [[V(0, 1, 0), .8], [V(0, 0, 1), .62], [V(1, 0, 0), .42]].forEach(([d, l]) => list.push(t => ({ p: V(X0, Y, 0), v: d, s: .115, len: l * beat(t), heat: .9 })));
  list.push(t => ({ p: V(X0, Y, 0), v: V(1, 1, 0), s: .2 * beat(t), len: .2 * beat(t), heat: 1 }));
  // Three diamond pulses running from hand to tip
  for (let k = 0; k < 3; k++) list.push(t => { const n = (k / 3 + t) % 1; return { p: V(X0 + .3 + n * (L - .3), Y, 0), v: V(1, 0, 0), s: .19 + .03 * Math.sin(n * 3.14), len: .38, heat: 1 }; });
  // Forked far end: four jagged branches of three segments, three variants that flicker frame to frame
  const forks = Array.from({ length: 3 }, (_, vi) => Array.from({ length: 4 }, (_, b) => { const a = b / 4 * 6.28 + vi * .8 + RR(-.4, .4), pts = [V(X1 - .05, Y, 0)];
    for (let j = 1; j <= 3; j++) { const f = j / 3, sp = .55 * f + RR(-.08, .08); pts.push(V(X1 + j * .2 + RR(-.04, .06), Y + Math.sin(a) * sp * .9 + RR(-.1, .1), Math.cos(a) * sp + RR(-.1, .1))); }
    return pts; }));
  for (let b = 0; b < 4; b++) for (let j = 0; j < 3; j++) list.push(t => { const vi = Math.floor(t * 8 + .001) % 3, P = forks[vi][b], a = P[j], c = P[j + 1], v = c.clone().sub(a);
    return { p: a.clone().add(c).multiplyScalar(.5), v, s: .09 * (1 - j * .15), len: v.length() * .62, heat: .82 - j * .14 }; });
  // Sparks streaming off the forks
  for (let i = 0; i < 6; i++) { const ph = i / 6, a = RR(0, 6.28), w = RR(.5, .8);
    list.push(t => { const n = (ph + t) % 1; return { p: V(X1 + .1 + n * .5, Y + Math.sin(a) * w * n, Math.cos(a) * w * n), v: V(1, Math.sin(a), Math.cos(a)), s: .055, len: .1, heat: .75 - n * .35 }; }); }
  const B = new Bits(root, list, U, undefined, MX);
  return t => { U.T.value = t; B.update(t); };
}
