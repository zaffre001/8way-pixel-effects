import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Cross burst: a glowing cross shoots out along the ground in four arms, crystal blades of light rise at its centre and tips, then it all breaks apart.
export const info = { title: 'Cross burst', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .85, 0], time: i => .02 + i * .039 };
const C = { A: rgb(.24, .07, .40), B: rgb(.60, .40, .95), C: rgb(.88, .80, 1.), D: rgb(1., 1., 1.) };
const VS = `varying vec3 v, lp; void main(){ lp = position; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const CUT = `if (fade > 0. && fbm(lp.xy * 4. + lp.z * 3. + 5.) < fade) discard;`;
const FS = `uniform vec3 A, B, C, D; uniform float k, fade; varying vec3 v, lp; void main(){ ${CUT}
  vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
  float h = l < .12 ? .1 : l < .45 ? .36 : l < .8 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
// A lit solid with one tone per face and a dark back face one dot larger behind it.
function solid(parent, geo, C) {
  geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()), s = geo.boundingBox.getSize(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z);
  const U = { ...C, k: { value: 0 }, fade: { value: 0 } }, g = new THREE.Group(); g.position.copy(c);
  const m = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer(U, VS, `uniform vec3 A; uniform float fade; varying vec3 v, lp; void main(){ ${CUT} gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  o.scale.set(1 + .07 / Math.max(s.x, .05), 1 + .07 / Math.max(s.y, .05), 1 + .07 / Math.max(s.z, .05)); m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false;
  g.add(m, o); parent.add(g); g.U = U; return g;
}
export function create(root) {
  const U = { ...C, L: { value: 0 }, fade: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float L, fade; varying vec2 q;
    void main(){ float a = max(abs(q.x), abs(q.y)), b = min(abs(q.x), abs(q.y)), n = fbm(q * 1.4 + 4.);
      float w = mix(.32, .19, clamp(a / 1.7, 0., 1.)), seg = fract(a * 1.6);
      float f = min(1. - b / w, (L - a) * 6.); if (abs(q.x) + abs(q.y) < .42) f = max(f, 1.);
      f -= fade * (1.5 - n) * 1.6;
      if (f < .05 || L < .05) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.3 + f * .35 + smoothstep(.25, 0., L - a) * .4 * (1. - fade), 0., 1.)), 1.); }`));
  floor.renderOrder = 1; floor.frustumCulled = false; root.add(floor);
  const P = [{ x: 0, z: 0, h: 2.1, w: .42, b: .02 }];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P.push({ x: Math.cos(a) * 1.5, z: Math.sin(a) * 1.5, h: 1.2, w: .3, b: .13 }); }
  P.forEach(p => { p.g = solid(root, new THREE.OctahedronGeometry(1, 0).scale(p.w, p.h / 2, p.w), C); });
  return t => { U.L.value = 1.7 * easeOut(t / .15, 2); U.fade.value = clamp((t - .45) / .3);
    P.forEach(p => { const q = t - p.b, up = q < 0 ? 0 : easeOut(q / .08, 2), gone = clamp((t - .42) / .3);
      p.g.scale.set(Math.max(1e-4, up * (1 - gone * .5)), Math.max(1e-4, up * (1 - gone)), Math.max(1e-4, up * (1 - gone * .5)));
      p.g.position.set(p.x, p.h / 2 * up * (1 - gone) + .02, p.z); p.g.rotation.y = .4 + t * 2;
      p.g.U.k.value = q > 0 && q < .1 ? .3 : .08; p.g.U.fade.value = gone * .7; }); };
}
