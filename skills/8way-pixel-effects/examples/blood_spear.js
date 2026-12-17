import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Blood spear: red drops rush together above the caster into a barbed spear, which then shoots forward and bursts into chunks.
export const info = { title: 'Blood spear', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [.8, .95, 0], time: i => .02 + i * .045 };
const GATHER = .28, FIRE = .40, HIT = .56;
export function create(root) {
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const C = { A: rgb(.22, .02, .06), B: rgb(.58, .05, .10), C: rgb(.88, .20, .20), D: rgb(1, .72, .62) };
  const lit = (o = {}) => layer({ ...C, k: { value: 0 } }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < .1 ? .14 : l < .45 ? .40 : l < .8 ? .64 : .92) + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide, ...o });
  // Spear along +X: shaft, head and two barbs
  const parts = [new THREE.CylinderGeometry(.085, .065, 1.4, 6).rotateZ(-Math.PI / 2).translate(-.35, 0, 0),
    new THREE.OctahedronGeometry(1, 0).scale(.40, .19, .19).translate(.66, 0, 0),
    new THREE.ConeGeometry(.09, .36, 4).rotateZ(Math.PI / 2 + .5).translate(.28, .12, 0), new THREE.ConeGeometry(.09, .36, 4).rotateZ(Math.PI / 2 - .5).translate(.28, -.12, 0)];
  const spear = new THREE.Group(); root.add(spear); const mats = [];
  parts.forEach(g => { const m = new THREE.Mesh(g, lit()); mats.push(m.material); m.renderOrder = 3;
    const back = g.clone(); back.computeVertexNormals(); const pa = back.attributes.position, na = back.attributes.normal;
    for (let i = 0; i < pa.count; i++) pa.setXYZ(i, pa.getX(i) + na.getX(i) * .036, pa.getY(i) + na.getY(i) * .036, pa.getZ(i) + na.getZ(i) * .036);
    const b = new THREE.Mesh(back, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
    b.renderOrder = 2; spear.add(m, b); });
  const P = V(.15, 1.15, 0);
  // Drops pulled in from all around
  const bits = Array.from({ length: 16 }, () => { const a = RR(0, 6.28), d = RR(.7, 1.15), o = V(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d * .7, RR(-.9, .9)), e = V(P.x + RR(-.6, .7), P.y, 0), b = RR(0, .1), L = RR(.12, .18), s = RR(.06, .1);
    return t => { const n = (t - b) / L; if (n < 0 || n > 1) return null; const p = o.clone().lerp(e, n * n); return { p, v: e.clone().sub(o), s: s * (1 - n * .4), len: s * 2 + n * .25, heat: .4 + n * .4 }; }; });
  // Chunks when it bursts at the end of its flight
  bits.push(...Array.from({ length: 7 }, (_, i) => { const v = V(RR(-.5, 1.8), RR(.2, 2), RR(-1.6, 1.6)), s = RR(.12, .18);
    return t => { const q = t - HIT, n = q / .22; if (q < 0 || n > 1) return null; const p = V(P.x + 1.3 + RR0[i], P.y + v.y * q - 5 * q * q, v.z * q).addScaledVector(V(v.x, 0, 0), q);
      return { p, v: V(v.x, v.y - 10 * q, v.z), s: s * (1 - n * .5), len: s * 1.8, heat: .6 - n * .3 }; }; }));
  const RR0 = Array.from({ length: 7 }, () => RR(-.6, .3));
  const B = new Bits(root, bits, C);
  return t => { const g = easeOut(clamp((t - .06) / (GATHER - .06)), 2), fly = easeOut(clamp((t - FIRE) / (HIT - FIRE)), 2);
    spear.visible = t > .08 && t < HIT; spear.scale.set(lerp(.3, 1.15, g), lerp(.5, 1.9, g), lerp(.5, 1.9, g));
    spear.position.set(P.x - .15 * clamp((t - GATHER) / .1) + 1.2 * fly, P.y - .1 * fly, 0); spear.rotation.z = -.08 * fly;
    mats.forEach(m => m.uniforms.k.value = (t < GATHER + .04 && t > GATHER - .02) || fly > .9 ? .3 : 0); B.update(t); };
}
