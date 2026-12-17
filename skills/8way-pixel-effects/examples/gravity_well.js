import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Gravity well: a grid of rings and spokes sags into a pit and flows inward while stones float and circle above it.
export const info = { title: 'Gravity well', place: 'target', cell: 128, frames: 16, fps: 16, loop: true, center: [0, .35, 0], time: i => i / 16 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const LIT = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .12 : l < .45 ? .36 : l < .80 ? .64 : .92; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize((modelViewMatrix * vec4(normal, 0.)).xyz) * .036; gl_Position = projectionMatrix * m; }`;
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.10, .03, .20), B: rgb(.38, .14, .68), C: rgb(.70, .44, .98), D: rgb(.96, .86, 1.) };
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(4, 4, 80, 80).rotateX(-Math.PI / 2), layer(U,
    `varying vec2 q; void main(){ q = position.xz; float r = length(q); vec3 p = position; p.y = .02 - .75 * exp(-r * r * 1.1); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, /* glsl */`
    uniform float T; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float r = length(q), a = atan(q.y, q.x);
      float edge = 1.9 + (fbm(q * 3.) - .5) * .4; if (r > edge) discard;
      float ring = fract(r * 2.6 + T * 2.); float sp = abs(fract(a * 12. / 6.2832 + .5) - .5) * 6.2832 / 12. * r;
      bool line = ring < .3 || sp < .055; if (r < .28) { gl_FragColor = vec4(A * .7, 1.); return; }
      if (!line) discard;
      float h = .30 + .62 * exp(-r * r * .9) + (ring < .3 ? .08 : 0.) - smoothstep(1.4, 1.9, r) * .25;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  grid.frustumCulled = false; grid.renderOrder = 1; root.add(grid);
  const S = { A: rgb(.09, .07, .14), B: rgb(.32, .27, .40), C: rgb(.56, .50, .66), D: rgb(.85, .80, .94) };
  const R = rng(7), stones = [];
  for (let i = 0; i < 6; i++) { const r = .14 + .09 * R(), geo = new THREE.DodecahedronGeometry(r, 0).toNonIndexed(); geo.computeVertexNormals();
    const g = new THREE.Group(), m = new THREE.Mesh(geo, layer(S, VS, LIT, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: S.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    m.renderOrder = 4; o.renderOrder = 3; m.frustumCulled = o.frustumCulled = false; g.add(o, m); root.add(g);
    stones.push({ g, a: i * 1.047 + R() * .4, d: 1.0 + .55 * R(), y: .55 + .55 * R(), b: R() * 6.28, sp: R() * 6.28 }); }
  return t => { U.T.value = t;
    stones.forEach(s => { const a = s.a + t * 6.2832; s.g.position.set(Math.cos(a) * s.d, s.y + .12 * Math.sin(t * 12.566 + s.b), Math.sin(a) * s.d);
      s.g.rotation.set(s.sp + t * 6.2832, s.sp * 2 + t * 6.2832, 0); }); };
}
