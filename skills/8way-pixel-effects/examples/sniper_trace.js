import { THREE, layer, rgb, clamp } from '8way-pixel-effects';
// Sniper trace: a very long straight line snaps out from the barrel and breaks into shrinking dashes, while rings pulse out from the muzzle.
export const info = { title: 'Sniper trace', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [1.95, .95, 0], time: i => .01 + i * .045 };
const X0 = .5, L = 3.3;
export function create(root) {
  const U = { head: { value: 0 }, fade: { value: 0 }, A: rgb(.07, .14, .38), B: rgb(.22, .55, .92), C: rgb(.62, .90, 1.), D: rgb(.97, 1., 1.) };
  const g = new THREE.CylinderGeometry(.15, .15, L, 6, 1, true).rotateZ(-Math.PI / 2).translate(X0 + L / 2, 1.0, 0);
  const tr = new THREE.Mesh(g, layer(U, `varying float u, e; uniform float fade; void main(){ u = uv.y; e = abs(normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z);
    vec3 p = position; p.yz = (p.yz - vec2(1., 0.)) * (1. - fade * .2) + vec2(1., 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, /* glsl */`
    uniform float head, fade; uniform vec3 A, B, C, D; varying float u, e;
    void main(){ if (u > head) discard;
      float d = fract(u * 4.), k = clamp(fade * 1.5 - (1. - u) * .5, 0., 1.);
      if (k > 0. && abs(d - .5) > .5 - k * .2) discard;
      float h = .30 + .45 * (1. - fade) + e * .25 + smoothstep(.15, 0., head - u) * .3 - abs(d - .5) * k * .4;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  tr.frustumCulled = false; tr.renderOrder = 4; root.add(tr);
  const rings = [[.0, .36, .13], [.05, .24, .11]].map(([dl, r, w], k) => {
    const R = { r: { value: 0 }, f: { value: 0 }, A: U.A, B: U.B, C: U.C, D: U.D };
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, w, 5, 28).rotateY(Math.PI / 2), layer(R, `uniform float r; varying vec2 q; void main(){ q = uv; vec3 p = position; p.yz *= r; p.yz += normalize(p.yz) * ${w} * (1. - r); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      `uniform float f; uniform vec3 A, B, C, D; varying vec2 q; void main(){ float d = fract(q.x * 6.); if (abs(d - .5) > .5 - f * .4) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.85 - f * .6 - abs(d - .5) * .4, 0., 1.)), 1.); }`));
    m.position.set(X0 + .1 + k * .35, 1.0, 0); m.frustumCulled = false; m.renderOrder = 5; root.add(m); return { m, R, dl, r, k }; });
  return t => {
    U.head.value = clamp(t / .035); U.fade.value = clamp((t - .07) / .26);
    rings.forEach(({ m, R, dl, r, k }) => { const q = clamp((t - dl) / .3); R.r.value = r + q * (.42 - k * .1); R.f.value = q > .99 ? 1.01 : q * q; m.position.x = X0 + .1 + k * .35 + q * .25; m.visible = t >= dl && q < 1; });
  };
}
