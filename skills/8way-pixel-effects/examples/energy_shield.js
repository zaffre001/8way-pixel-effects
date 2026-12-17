import { THREE, Bits, layer, rgb, rng } from '8way-pixel-effects';
// Energy shield: a curved honeycomb panel leans back over the front of the caster with a bright rim, while scan bands climb across it. Loops.
export const info = { title: 'Energy shield', place: 'caster', cell: 128, frames: 8, fps: 12, loop: true, center: [.55, .95, 0], time: i => i / 8 };
const RAD = 1.3, AZ = 58, E0 = -36, E1 = 52, rad = Math.PI / 180;
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.30, .15, .02), B: rgb(.86, .55, .10), C: rgb(1., .84, .34), D: rgb(1., 1., .86) };
  const NU = 40, NV = 30, p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = i / NU * 2 - 1, v = j / NV, az = u * AZ * rad, el = (E0 + (E1 - E0) * v) * rad;
    p.push(Math.cos(el) * Math.cos(az) * RAD, Math.sin(el) * RAD, Math.cos(el) * Math.sin(az) * RAD); uv.push(u, v);
    if (i < NU && j < NV) { const q = i * (NV + 1) + j, b = q + NV + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const panel = new THREE.Mesh(g, layer(U, `varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    vec2 hx(vec2 p){ vec2 r = vec2(1., 1.732), h = r * .5, a = mod(p, r) - h, b = mod(p - h, r) - h; return dot(a, a) < dot(b, b) ? a : b; }
    void main(){
      vec2 s = vec2(q.x * 3.6, q.y * 5.2), g = hx(s), ga = abs(g); vec2 id = floor((s - g) * 2. + .5);
      float hd = max(dot(ga, vec2(.5, .866)), ga.x);
      float rim = 1. - max(abs(q.x), abs(q.y * 2. - 1.));
      float scan = fract(q.y * 1.5 - T * 2.), band = smoothstep(.0, .06, scan) * smoothstep(.2, .12, scan);
      float lit = step(h21(id + floor(T * 4.) * 7.), .18);
      float h;
      if (rim < .05) h = .96; else if (rim < .1) h = .34;
      else if (hd > .39) h = .42 + band * .45 + (1. - rim) * .08;
      else if (band > .5) h = .7; else if (lit > .5) h = .55; else discard;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  panel.material.side = THREE.DoubleSide; panel.renderOrder = 2;
  const tilt = new THREE.Group(); tilt.position.set(-.35, .7, 0); tilt.rotation.z = .7; tilt.add(panel); root.add(tilt);
  // Sparks crawling up the rim
  const R = rng(4), V = (...a) => new THREE.Vector3(...a);
  const sp = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, side = i % 2 ? 1 : -1;
    return t => { const n = (ph + t) % 1, el = (E0 + (E1 - E0) * n) * rad, az = side * AZ * rad * .98;
      const p = V(Math.cos(el) * Math.cos(az) * RAD, Math.sin(el) * RAD, Math.cos(el) * Math.sin(az) * RAD); return { p, v: V(0, 1, 0), s: .06, len: .16, heat: 1 }; }; });
  const B = new Bits(tilt, sp, U);
  return t => { U.T.value = t; B.update(t); };
}
