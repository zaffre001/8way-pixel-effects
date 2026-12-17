import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Burn out: a jagged band of flame climbs a shell around the target from feet to head, the charred shell below it crumbles into holes, and ash flakes fall away.
export const info = { title: 'Burn out', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.15, 0], time: i => .02 + i * .052 };
const TOP = 2.05, CLIMB = .6, RAD = .7;
export function create(root) {
  const U = { A: rgb(.40, .06, .04), B: rgb(.90, .34, .06), C: rgb(1., .70, .20), D: rgb(1., .96, .70) };
  const ASH = { A: rgb(.10, .09, .10), B: rgb(.30, .28, .29), C: rgb(.55, .52, .50), D: rgb(.80, .77, .72) };
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const front = t => TOP * easeOut(t / CLIMB, 1.4);
  // The shell: flame tongues above the front, charred crust below it that opens into holes
  const S = { ...U, G: ASH.A, H: ASH.B, F: { value: 0 }, T: { value: 0 }, fo: { value: 0 } };
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD * 1.08, TOP + .6, 40, 1, true).translate(0, (TOP + .6) / 2, 0), layer(S,
    `varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D, G, H; uniform float F, T, fo; varying vec3 w;
    void main(){ vec2 c = normalize(w.xz); float y = w.y;
      float top = F + (.15 + .9 * pow(fbm(c * 3.2 + vec2(T, T * .7)), 1.6)) * (1. - fo * .8);
      if (y > top) discard;
      float band = .6 * (1. - fo * .5), d = top - y; vec3 col;
      if (d < band) { float h = d / band; col = ramp(A, B, C, D, clamp(.25 + h * .85, 0., 1.)); if (!gl_FrontFacing) col = ramp(A, B, C, D, clamp(.3 + h * .4, 0., .7)); }
      else { float n = fbm(vec2(atan(c.y, c.x) * 1.3, y * 2.2) + 7.), gone = (d - band) * 1.6 + fo * .6; if (n < gone - .15) discard;
        col = n < gone ? B * .9 : (gl_FrontFacing ? H : mix(G, H, .5)); }
      gl_FragColor = vec4(col, 1.); }`, { depthWrite: true, side: THREE.DoubleSide }));
  shell.frustumCulled = false; shell.renderOrder = 4; root.add(shell);
  // Ash flakes: flat chips shed where the flame has passed, drifting down and outward
  const flakes = Array.from({ length: 14 }, (_, i) => { const y0 = RR(.3, TOP), born = CLIMB * Math.pow(y0 / TOP, 1 / 1.4) * .7 + .1, a = R() * 6.28, r = RAD * RR(.9, 1.1), sw = RR(.15, .3), sp = RR(1.2, 2), s = RR(.1, .14);
    return t => { const q = t - born; if (q < 0) return null; const y = y0 - sp * q * q * 1.6 - q * .4; if (y < .03) return null;
      const p = V(Math.cos(a) * (r + q * .5), y, Math.sin(a) * (r + q * .5) + Math.sin(q * 9 + a) * sw); return { p, v: V(Math.cos(q * 8 + a), .4 * Math.sin(q * 11), Math.sin(q * 8 + a)), s, len: s * 2, heat: .25 + (i % 3) * .2 }; }; });
  const B = new Bits(root, flakes, ASH, new THREE.BoxGeometry(1, .35, 1));
  return t => {
    S.F.value = front(t) - .25; S.T.value = Math.floor(t * 20) * .37; S.fo.value = clamp((t - CLIMB) / .22);
    B.update(t);
  };
}
