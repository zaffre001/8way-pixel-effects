import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Knockback: three curved walls of pressure, each two stacked bands, shove forward from the impact one after another, widening, then split into chunks.
export const info = { title: 'Knockback', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [.95, .9, 0], time: i => .01 + i * .028 };
export function create(root) {
  const C = { A: rgb(.16, .10, .38), B: rgb(.44, .46, .90), C: rgb(.74, .86, 1.), D: rgb(1., 1., 1.) };
  const R = rng(6), V = (...a) => new THREE.Vector3(...a);
  // One band: a thick curved strip (part of a ring) bulging forward, painted with flat tones by facing
  const VS = `varying vec3 v; varying vec2 q; void main(){ q = uv; vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const FS = `uniform vec3 A, B, C, D; uniform float k, f; varying vec3 v; varying vec2 q; void main(){
    float gap = abs(fract(q.x * 3.) - .5); if (gap > .5 - f * .5) discard;            // splits into three chunks as it fades
    vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
    float h = l < .2 ? .2 : l < .6 ? .45 : .7; h += k * .3 - f * .25; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`;
  const OV = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .04; gl_Position = projectionMatrix * m; }`;
  const waves = [];
  for (let w = 0; w < 3; w++) { const g = new THREE.Group(), U = { ...C, k: { value: 0 }, f: { value: 0 } }; root.add(g);
    for (let s = 0; s < 2; s++) { const geo = new THREE.TorusGeometry(1, .14 + s * .02, 6, 20, 2.6).rotateZ(-1.3).rotateX(Math.PI / 2).scale(1, 3.2, 1);
      geo.translate(0, .55 + s * .62 - w * .05, 0);
      const m = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.FrontSide })), o = new THREE.Mesh(geo, layer({ A: C.A, k: U.k, f: U.f }, `varying vec2 q; ${OV.replace('void main(){', 'void main(){ q = uv;')}`,
        `uniform vec3 A; uniform float f; varying vec2 q; void main(){ if (abs(fract(q.x * 3.) - .5) > .5 - f * .5) discard; gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
      m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; g.add(o, m); }
    waves.push({ g, U, b: w * .07 }); }
  // Dust kicked forward along the ground
  const dust = Array.from({ length: 8 }, (_, i) => { const z = (i / 7 - .5) * 1.6, v = V(3 + R() * 1.5, .3 + R() * .5, z * 1.2), s = .06 + R() * .03;
    return t => { const q = t - .04, n = q / .3; if (q < 0 || n > 1) return null; return { p: V(.2, .06, z * .4).addScaledVector(v, q * (1 - n * .5)), v, s: s * (1 - n * .5), len: .2 * (1 - n) + .06, heat: .6 - n * .4 }; }; });
  const B = new Bits(root, dust, C);
  return t => {
    waves.forEach(w => { const q = t - w.b, on = q > 0 && q < .42; w.g.visible = on; if (!on) return; const n = q / .42, e = easeOut(n, 2.5);
      w.g.position.x = -.6 + e * 1.8; const sc = .45 + e * .75; w.g.scale.set(sc * .8, 1 - n * .25, sc); w.U.k.value = n < .1 ? 1 : 0; w.U.f.value = clamp((n - .45) / .55); });
    B.update(t);
  };
}
