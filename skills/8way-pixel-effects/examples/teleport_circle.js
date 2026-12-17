import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// A bright ring rises from the feet to above the head, leaving a curtain of vertical light that wipes the body away below it, then splits into arcs.
export const info = { title: 'Teleport circle', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, split: .95, center: [0, 1.05, 0], time: i => .02 + i * .033 };
const RAD = .95, RISE0 = .06, RISE1 = .36, TOP = 2.15, END = .62;
export function create(root) {
  const C = { A: rgb(.02, .22, .26), B: rgb(.08, .62, .62), C: rgb(.42, .95, .85), D: rgb(.92, 1., .96) };
  const MX = { blendEquation: THREE.MaxEquation, depthTest: false };
  const U = { ...C, brk: { value: 0 }, grow: { value: 0 } };
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RAD, .15, 8, 64).rotateX(Math.PI / 2), layer(U,
    `varying float e, a; void main(){ a = atan(position.z, position.x); e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float brk; varying float e, a; void main(){ if (e < 0.) discard; float s = fract(a / 1.0472 + .25);
      if (abs(s - .5) > .5 - brk * .22) discard;                 // splits into six arcs
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((1. - brk * .35) * (.25 + .8 * pow(e, .6)), 0., 1.)), 1.); }`, MX));
  ring.renderOrder = 5; root.add(ring);
  // Curtain of light stripes below the ring
  const W = { ...C, y0: { value: 0 }, y1: { value: 0 } };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RAD - .1, RAD - .1, TOP, 40, 1, true).translate(0, TOP / 2, 0), layer(W,
    `varying vec2 q; varying float y, e; void main(){ q = uv; y = position.y; e = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float y0, y1; varying vec2 q; varying float y, e;
    void main(){ float n = vn(vec2(q.x * 14., y * .3), vec2(14., 512.)), k = (y - y0) / max(y1 - y0, .01);
      if (k < 0. || k > 1. || n < .42 - k * .3) discard;          // stripes are long near the ring and break up towards the bottom
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.2 + k * .55 + (n - .5) * .4 + e * .15, 0., 1.)), 1.); }`, MX));
  wall.renderOrder = 4; root.add(wall);
  // Circle on the ground where it started
  const G = { ...C, f: { value: 0 } };
  const disc = new THREE.Mesh(new THREE.RingGeometry(RAD - .14, RAD + .14, 64).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(G,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float f; varying vec2 q; void main(){ if (fbm(q * 4.) < f) discard; gl_FragColor = vec4(ramp(A, B, C, D, .55 - f * .3), 1.); }`));
  disc.renderOrder = 1; root.add(disc);
  return t => {
    const u = clamp((t - RISE0) / (RISE1 - RISE0)), y = .06 + (TOP - .06) * (u * u * (3 - 2 * u)), b = clamp((t - RISE1) / (END - RISE1));
    ring.position.y = y + b * .25; const s = (t < RISE0 ? .6 + .4 * t / RISE0 : 1) * (1 - b * .3); ring.scale.set(s, 1 + b * 1.2, s); U.brk.value = b; ring.visible = b < 1.01;
    W.y1.value = y - .05; W.y0.value = Math.max(0, y - 1.3) + b * 2.2;
    G.f.value = clamp(t / .28) * 1.1 - .1;
  };
}
