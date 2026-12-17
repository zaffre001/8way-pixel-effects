import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Bubble pop: a big thin water shell around the target bursts; six curved pieces of film fly out and curl, stopping while they are still large.
export const info = { title: 'Bubble pop', place: 'target', cell: 64, frames: 8, fps: 20, loop: false, center: [0, .75, 0], time: i => .02 + i * .03 };
export function create(root) {
  const U = { open: { value: 0 }, A: rgb(.16, .14, .42), B: rgb(.36, .52, .90), C: rgb(.62, .90, .98), D: rgb(1., .98, 1.) };
  const mat = layer(U, `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float open; uniform vec3 A, B, C, D; varying vec3 n;
    void main(){ vec3 m = gl_FrontFacing ? n : -n; float rim = 1. - abs(m.z), hi = dot(m, normalize(vec3(-.5, .55, .67)));
      if (rim < .32 * (1. - open) && hi < .88) discard;               // whole bubble: thick rim; pieces: solid film
      float h = hi > .88 ? 1. : rim > .85 ? .0 : rim > .5 ? .4 : .66; if (!gl_FrontFacing) h = min(h, .3);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`);
  // Shell made of 3 x 2 curved patches; each becomes a flying piece
  const R = rng(8), pieces = [], grp = new THREE.Group(); grp.position.y = .75; root.add(grp);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const ps = i * Math.PI * 2 / 3, ts = j * Math.PI / 2, g = new THREE.SphereGeometry(.56, 12, 8, ps + .25, Math.PI * 2 / 3 - .5, ts + .18, Math.PI / 2 - .36);
    const mid = new THREE.Vector3().setFromSphericalCoords(1, ts + Math.PI / 4, ps + Math.PI / 3);
    g.translate(-mid.x * .5, -mid.y * .5, -mid.z * .5);              // pivot near the piece
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 3; grp.add(m);
    pieces.push({ m, mid, sp: .32 + R() * .1, spin: new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), late: R() * .03 }); }
  const whole = new THREE.Mesh(new THREE.SphereGeometry(.56, 24, 16), mat); whole.frustumCulled = false; whole.renderOrder = 3; grp.add(whole);
  const V = (...a) => new THREE.Vector3(...a), Q = new THREE.Quaternion();
  const drops = Array.from({ length: 4 }, (_, i) => { const a = i / 4 * 6.28 + .8, d = V(Math.cos(a), .5, Math.sin(a)).normalize();
    return t => { const q = t - .05; if (q < 0 || q > .2) return null; const p = d.clone().multiplyScalar(.5 + 1.3 * q); p.y -= 3 * q * q; return { p, v: d, s: .08, len: .14, heat: .8 - q * 2 }; }; });
  const B = new Bits(grp, drops, U);
  return t => { const b = clamp((t - .04) / .26); U.open.value = clamp((t - .03) / .03); whole.visible = t < .035; pieces.forEach(p => p.m.visible = !whole.visible);
    pieces.forEach(p => { const k = clamp(b - p.late), d = easeOut(k, 2) * p.sp;
      p.m.position.copy(p.mid).multiplyScalar(.5 + d); if (p.mid.y < 0) p.m.position.y = p.mid.y * .5 + d * .2; p.m.quaternion.copy(Q.setFromAxisAngle(p.spin, k * 1.8));
      p.m.scale.setScalar(1 - k * .3); });
    B.update(t); };
}
