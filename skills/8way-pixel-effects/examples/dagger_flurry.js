import { THREE, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Seven short straight cuts flick out one per frame in a forward fan, each flashing and snapping apart as the next appears.
export const info = { title: 'Dagger flurry', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [.95, .95, 0], time: i => .03 + i * .05 };
export function create(root) {
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), N = 7, W = .27, up = V(0, 1, 0);
  const p = [], uv = [], cu = [], ix = [], NS = 16; let base = 0;
  for (let c = 0; c < N; c++) { const yaw = [0, -.55, .5, -.95, .9, -.25, .3][c] + (R() - .5) * .15, dist = 1.3 + R() * .3, mid = V(Math.cos(yaw) * dist, .75 + R() * .5, Math.sin(yaw) * dist);
    const roll = (c % 2 ? 1 : -1) * (.8 + R() * .5), dir = V(-Math.sin(yaw) + .35, roll, Math.cos(yaw)).normalize().multiplyScalar(2.6), P0 = mid.clone().addScaledVector(dir, -.5);
    const w1 = dir.clone().cross(up).normalize(), w2 = dir.clone().cross(w1).normalize();
    for (const w of [w1, w2]) { for (let i = 0; i <= NS; i++) for (const s of [-1, 1]) { const u = i / NS, q = P0.clone().addScaledVector(dir, u).addScaledVector(w, s * W); p.push(q.x, q.y, q.z); uv.push(u, s); cu.push(c); }
      for (let i = 0; i < NS; i++) { const a = base + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } base += (NS + 1) * 2; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cut', new THREE.Float32BufferAttribute(cu, 1)); g.setIndex(ix);
  const U = { T: { value: 0 }, A: rgb(.18, .06, .30), B: rgb(.62, .44, .86), C: rgb(.86, .82, 1.), D: rgb(1., 1., 1.) };
  const m = new THREE.Mesh(g, layer(U, `attribute float cut; varying vec3 q; void main(){ q = vec3(uv, cut); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec3 q;
    void main(){ float age = T - q.z * .05, head = clamp(age / .03, 0., 1.), fade = clamp((age - .03) / .34, 0., 1.), u = q.x;
      if (age < 0. || u > head) discard;
      float n = vn(vec2(u * 4. + q.z * 3.1, 2.), vec2(512.)), w = pow(sin(3.1416 * u), .5) * (1. - fade * .45), x = abs(q.y) / max(w, .001);
      float body = 1. - x - smoothstep(0., .5, fade * 1.3 - n * .9) * 2.;
      if (body < 0. || w < .3) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.2 + (1. - x) * .35 + (1. - fade) * .3 * smoothstep(.15, 0., head - u + age * .5) + (1. - fade) * .15 - fade * .2, 0., 1.)), 1.); }`));
  m.frustumCulled = false; root.add(m);
  return t => { U.T.value = t; };
}
