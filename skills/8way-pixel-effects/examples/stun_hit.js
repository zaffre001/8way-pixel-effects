import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Stun hit: a fat impact star bursts at the head, then three solid yellow stars circle overhead, wobbling, and pop away one by one.
export const info = { title: 'Stun hit', place: 'target', split: 2.0, cell: 128, frames: 16, fps: 18, loop: false, center: [0, 1.55, 0], time: i => .01 + i * .05 };
export function create(root) {
  const C = { A: rgb(.38, .16, .02), B: rgb(.95, .66, .08), C: rgb(1., .90, .36), D: rgb(1., 1., .88) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(2);
  // A five-point star with thickness
  const sh = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? .42 : 1; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: true, bevelThickness: .18, bevelSize: .12, bevelSegments: 1 }).translate(0, 0, -.175);
  geo.computeVertexNormals();
  const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const FS = `uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .12 ? .18 : l < .45 ? .42 : l < .8 ? .66 : .94; gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`;
  const OV = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .045; gl_Position = projectionMatrix * m; }`;
  const mat = layer(C, VS, FS, { depthWrite: true, side: THREE.FrontSide }), omat = layer({ A: C.A }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  const star = () => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat), o = new THREE.Mesh(geo, omat); m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; g.add(o, m); root.add(g); return g; };
  const stars = [0, 1, 2].map(star), HEAD = V(-.15, 1.65, 0);
  // Impact: thick rays that snap out from the head toward the attacker
  const rays = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.28 + .2, d = V(-.45, Math.sin(a), Math.cos(a)).normalize(), L = i % 2 ? .5 : .8;
    return t => { const n = t / .22; if (n > 1) return null; return { p: HEAD.clone().addScaledVector(d, .25 + .55 * easeOut(n)), v: d, s: .13 * (1 - n * .5), len: L * (1 - n * .8), heat: 1 - n * .6 }; }; });
  rays.push(t => { const n = t / .14; if (n > 1) return null; return { p: HEAD, v: V(0, 1, 0), s: .34 * (1 - n * .5), len: .36 * (1 - n * .5), heat: 1 }; });
  const B = new Bits(root, rays, C, undefined, { blendEquation: THREE.MaxEquation, depthTest: false });
  return t => {
    stars.forEach((g, i) => { const b = .12 + i * .04, q = t - b, die = .62 + i * .08, a = t * 9 + i * 2.094;
      const s = q < 0 ? 0 : easeOut(q / .1) * (1 - clamp((t - die) / .08)) * .36; g.visible = s > .08;
      g.position.set(Math.cos(a) * .72, 2.12 + Math.sin(a * 2 + i) * .06, Math.sin(a) * .72); g.rotation.set(.35, -a + Math.PI / 2, Math.sin(t * 14 + i) * .4); g.scale.setScalar(s); });
    B.update(t);
  };
}
