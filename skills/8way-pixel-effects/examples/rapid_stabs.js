import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Rapid stabs: five icy needles jab forward one after another at scattered heights, each breaking apart as the next lands.
export const info = { title: 'Rapid stabs', place: 'caster', cell: 128, frames: 16, fps: 22, loop: false, center: [1.6, 1.15, 0], time: i => .02 + i * .027 };
const C = { A: rgb(.05, .16, .30), B: rgb(.20, .56, .78), C: rgb(.62, .92, .98), D: rgb(.97, 1., 1.) };
const VS = `varying vec3 lp; varying float e; void main(){ lp = (modelMatrix * vec4(position, 1.)).xyz; e = abs(normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; uniform float heat, fade; varying vec3 lp; varying float e;
  void main(){ float n = fbm(lp.xy * 3.4 + lp.z * 2.6 + 9.); if (n < fade * .95 - .12) discard;
    gl_FragColor = vec4(ramp(A, B, C, D, clamp(heat * (.38 + .7 * pow(e, .7)) - fade * .25, 0., 1.)), 1.); }`;
const N = [[1.6, -.35, 2.6], [.25, .35, 2.2], [2.05, .05, 2.3], [.70, -.2, 2.1], [1.15, .2, 2.8]];
export function create(root) {
  const cone = new THREE.CylinderGeometry(0, 1, 1, 12, 4).rotateZ(-Math.PI / 2).translate(.5, 0, 0);
  const ns = N.map(([y, z, L], i) => { const U = { ...C, heat: { value: 1 }, fade: { value: 0 } };
    const m = new THREE.Mesh(cone, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false })); m.frustumCulled = false; root.add(m);
    return { m, U, y, z, L, b: i * .045 }; });
  return t => ns.forEach(n => { const q = t - n.b, g = easeOut(q / .045, 2); n.m.visible = q > 0;
    n.m.position.set(.3 + .25 * g, n.y, n.z); n.m.scale.set(n.L * Math.max(g, .01), .24, .24);
    n.U.heat.value = q < .05 ? 1.05 : .92; n.U.fade.value = clamp((q - .16) / .12); });
}
