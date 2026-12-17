import { THREE, layer, rgb } from '8way-pixel-effects';
// Water prison: one solid ball of water holds the target, a swirl band slowly turns across it and three bubbles rise inside. Loops.
export const info = { title: 'Water prison', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [0, .98, 0], time: i => i / 16 };
const RAD = .95, CY = .98;
export function create(root) {
  const U = { t: { value: 0 }, A: rgb(.03, .10, .32), B: rgb(.11, .40, .78), C: rgb(.38, .74, .97), D: rgb(.90, .99, 1.) };
  // The ball: tones from the view-space normal so the rim, shade and highlight never turn with the direction
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RAD, 48, 32), layer(U, `
    uniform float t; varying vec3 n, p; void main(){ p = position; n = normalize(normalMatrix * normal);
      vec3 q = position * vec3(1. + .025 * sin(t * 12.566), 1. - .03 * sin(t * 12.566), 1. + .025 * sin(t * 12.566));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`, /* glsl */`
    uniform float t; uniform vec3 A, B, C, D; varying vec3 n, p;
    void main(){ vec3 m = normalize(n); float r = length(m.xy), ang = atan(m.y, m.x);
      float h = .42;
      if (dot(m.xy, normalize(vec2(.55, -.8))) > .42 && r > .5) h = .26;                       // shaded lower right
      float s = sin(atan(p.z, p.x) * 2. + p.y * 3.4 - t * 6.2832);                              // slow swirl band in object space
      if (s > .5 && r < .86) h = .62;
      float da = abs(ang - 2.25), w = .15 * (1. - da / .9);                                     // large curved highlight, top left
      if (w > 0. && abs(r - .68) < w) h = .97;
      if (abs(ang - 2.4) < .22 && abs(r - .42) < .07) h = .97;
      if (r > .9) h = .08;                                                                      // dark rim
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { side: THREE.FrontSide, depthWrite: true }));
  ball.position.y = CY; ball.frustumCulled = false; ball.renderOrder = 1; root.add(ball);
  // Bubbles: hollow rings with a bright rim, rising through the ball and drawn over it
  const geo = new THREE.SphereGeometry(1, 16, 12), bub = [];
  const mat = layer(U, `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; varying vec3 n; void main(){ float r = length(n.xy); float h = r > .55 ? .82 : .5; if (n.x < -.15 && n.y > .15 && r < .55 && r > .22) h = 1.; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthTest: false });
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; m.frustumCulled = false; root.add(m); bub.push({ m, ph: i / 3, a: i * 2.1 + .4, s: [.2, .15, .17][i] }); }
  return t => { U.t.value = t;
    bub.forEach(b => { const f = (b.ph + t) % 1, y = CY - .62 + f * 1.24, rr = Math.sqrt(Math.max(0, RAD * RAD - (y - CY) ** 2)) * .45, sw = Math.sin((f + b.ph) * 6.2832) * .12;
      b.m.position.set(Math.cos(b.a) * rr + sw, y, Math.sin(b.a) * rr); b.m.scale.setScalar(b.s * Math.min(1, f * 6, (1 - f) * 6)); b.m.visible = b.m.scale.x > .05; });
  };
}
