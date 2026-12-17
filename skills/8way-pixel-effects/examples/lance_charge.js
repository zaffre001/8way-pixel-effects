import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Lance charge: a lance drives forward behind a blunt bow wave of air, with streams peeling off its rim along the sides.
export const info = { title: 'Lance charge', place: 'caster', cell: 128, frames: 8, fps: 18, loop: false, center: [1.55, .95, 0], time: i => .02 + i * .055 };
const C = { A: rgb(.10, .12, .32), B: rgb(.40, .50, .84), C: rgb(.78, .86, 1.), D: rgb(1., 1., 1.) };
const VS = `varying vec3 lp; varying float e; void main(){ lp = (modelMatrix * vec4(position, 1.)).xyz; e = abs(normalize((modelViewMatrix * vec4(normal, 0.)).xyz).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FS = `uniform vec3 A, B, C, D; uniform float heat, fade, band; varying vec3 lp; varying float e;
  void main(){ float n = fbm(lp.xy * 3. + lp.z * 2.4 + 3.); if (n < fade * .95 - .12) discard; if (band > 0. && e > .8 - fade * .2) discard;
    float h = band > 0. ? heat * (.28 + .75 * pow(1. - e, .6)) : heat * (.25 + .8 * pow(e, .7)); if (band > 0. && fract(lp.x * 2.6 - band) < .3) h -= .3;
    gl_FragColor = vec4(ramp(A, B, C, D, clamp(h - fade * .25, 0., 1.)), 1.); }`;
export function create(root) {
  const mk = (geo, heat) => { const U = { ...C, heat: { value: heat }, fade: { value: 0 }, band: { value: 0 } };
    const m = new THREE.Mesh(geo, layer(U, VS, FS, { blendEquation: THREE.MaxEquation, depthTest: false })); m.frustumCulled = false; root.add(m); m.U = U; return m; };
  const lance = mk(new THREE.CylinderGeometry(.07, .26, 2.4, 10).rotateZ(-Math.PI / 2).translate(1.2, 0, 0), .7);
  const pts = []; for (let i = 0; i <= 12; i++) { const r = .02 + i / 12 * .86; pts.push(new THREE.Vector2(r, -1.5 * r * r)); }
  const wave = mk(new THREE.LatheGeometry(pts, 24).rotateZ(-Math.PI / 2), .95);
  const R = rng(7), V = (...a) => new THREE.Vector3(...a);
  const bits = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.28 + R() * .3, b = .04 + R() * .16, sp = 4 + 2 * R();
    return t => { const q = t - b, n = q / .2; if (q < 0 || n > 1) return null; const r = .8 + q * 1.2;
      return { p: V(2.55 - .9 - sp * q * .6, .95 + Math.cos(a) * r, Math.sin(a) * r), v: V(-1, Math.cos(a) * .25, Math.sin(a) * .25), s: .1 * (1 - n * .4), len: .45 * (1 - n * .5), heat: .9 - n * .5 }; }; });
  const B = new Bits(root, bits, C, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => { const g = easeOut(t / .1, 2), fade = clamp((t - .18) / .25), x = .1 + .45 * g;
    lance.position.set(x, .95, 0); lance.U.fade.value = fade;
    const s = .5 + .5 * g; wave.position.set(x + 2.45, .95, 0); wave.scale.set(1.1 - .2 * g, s, s); wave.U.band.value = t * 14; wave.U.fade.value = fade; wave.U.heat.value = .98 - fade * .2;
    B.update(t); };
}
