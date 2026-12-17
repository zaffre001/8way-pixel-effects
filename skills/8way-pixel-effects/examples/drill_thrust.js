import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Drill thrust: three twisted strands wind into a spinning cone that bores forward, then unravel into pieces.
export const info = { title: 'Drill thrust', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.75, .95, 0], time: i => .02 + i * .03 };
const C = { A: rgb(.30, .06, .03), B: rgb(.82, .30, .08), C: rgb(1., .64, .22), D: rgb(1., .95, .70) };
const VS = `varying vec3 lp; varying float e; void main(){ lp = position; e = abs(normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; uniform float heat, fade; varying vec3 lp; varying float e;
  void main(){ float n = fbm(vec2(lp.x * 3.2, atan(lp.y, lp.z) * 1.3) + 4.); if (n < fade * .95 - .12) discard;
    gl_FragColor = vec4(ramp(A, B, C, D, clamp(heat * (.22 + .85 * pow(e, .7)) - fade * .25, 0., 1.)), 1.); }`;
export function create(root) {
  const grp = new THREE.Group(); grp.position.set(.3, .95, 0); root.add(grp); const ms = [];
  const mk = (geo, heat) => { const U = { ...C, heat: { value: heat }, fade: { value: 0 } };
    const m = new THREE.Mesh(geo, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false })); m.frustumCulled = false; grp.add(m); ms.push(U); return m; };
  mk(new THREE.CylinderGeometry(0, .42, 2.9, 16, 6).rotateZ(-Math.PI / 2).translate(1.45, 0, 0), .5);
  for (let k = 0; k < 3; k++) { const p = []; for (let i = 0; i <= 60; i++) { const u = i / 60, r = .6 * (1 - u) + .02, a = u * 9.4 + k * 2.094; p.push(new THREE.Vector3(u * 3.05, Math.cos(a) * r, Math.sin(a) * r)); }
    mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 90, .085, 6), 1.); }
  return t => { const g = easeOut(t / .12, 2), fade = clamp((t - .28) / .22);
    grp.scale.set(Math.max(g, .01), .7 + .3 * g, .7 + .3 * g); grp.position.x = .3 + .3 * g; grp.rotation.x = -t * 22;
    ms.forEach(U => U.fade.value = fade); };
}
