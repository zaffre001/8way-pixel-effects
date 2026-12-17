import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Spear thrust: a long golden cone stabs forward, two pressure rings burst along it, then the cone breaks into chunks.
export const info = { title: 'Spear thrust', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [1.8, .95, 0], time: i => .02 + i * .05 };
const C = { A: rgb(.32, .13, .03), B: rgb(.86, .52, .10), C: rgb(1., .84, .34), D: rgb(1., 1., .86) };
const VS = `varying vec3 lp; varying float e; void main(){ lp = (modelMatrix * vec4(position, 1.)).xyz; e = abs(normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; uniform float heat, fade; varying vec3 lp; varying float e;
  void main(){ float n = fbm(lp.xy * 3.1 + lp.z * 2.3 + 5.); if (n < fade * .95 - .12) discard;
    gl_FragColor = vec4(ramp(A, B, C, D, clamp(heat * (.22 + .85 * pow(e, .7)) - fade * .25, 0., 1.)), 1.); }`;
export function create(root) {
  const mk = (geo, heat) => { const U = { ...C, heat: { value: heat }, fade: { value: 0 } };
    const m = new THREE.Mesh(geo, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false })); m.frustumCulled = false; root.add(m); m.U = U; return m; };
  const cone = new THREE.CylinderGeometry(0, 1, 1, 20, 6).rotateZ(-Math.PI / 2).translate(.5, 0, 0);
  const outer = mk(cone, .62), core = mk(cone, 1.);
  const rings = [1.3, 2.25].map((x, i) => Object.assign(mk(new THREE.TorusGeometry(1, .1, 8, 28).rotateY(Math.PI / 2), .85), { x0: x, b: .03 + i * .035 }));
  return t => {
    const g = easeOut(t / .08, 2), fade = clamp((t - .14) / .28);
    outer.position.set(.25, .95, 0); outer.scale.set(3.1 * g, .34, .34);
    core.position.set(.25, .95, 0); core.scale.set(3.0 * g, .15, .15);
    [outer, core].forEach(m => m.U.fade.value = fade);
    rings.forEach(r => { const q = t - r.b, k = easeOut(q / .14, 2); r.visible = q > 0;
      const rad = (.3 + .32 * k) * (1 - .25 * (r.x0 > 2 ? 1 : 0)); r.position.set(r.x0 + .3 * k, .95, 0); r.scale.set(rad, rad, rad);
      r.U.heat.value = .95 - .3 * k; r.U.fade.value = clamp((q - .1) / .2); });
  };
}
