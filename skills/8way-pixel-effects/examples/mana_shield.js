import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// A dome of hexagon tiles flashes into being outward from the point where a blow lands, glows as a hollow grid, then drops out tile by tile.
export const info = { title: 'Mana shield', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, split: .9, center: [0, .75, 0], time: i => .02 + i * .038 };
const R = 1.2;
export function create(root) {
  const C = { A: rgb(.03, .14, .36), B: rgb(.10, .46, .88), C: rgb(.42, .84, 1.), D: rgb(.92, 1., 1.) };
  // Tile centres: vertices of a geodesic sphere, so the cells between them are hexagons
  const ico = new THREE.IcosahedronGeometry(1, 2).attributes.position, seen = new Set(), P = [];
  for (let i = 0; i < ico.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ico, i), k = v.toArray().map(x => x.toFixed(3)).join();
    if (!seen.has(k) && v.y > -.2) { seen.add(k); P.push(v); } }
  const H = new THREE.Vector3(1, .55, 0).normalize();
  const U = { ...C, P: { value: P }, H: { value: H }, wave: { value: 0 }, fade: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), layer(U,
    `varying vec3 w; varying float e; void main(){ w = normalize(position); e = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D, H, P[${P.length}]; uniform float wave, fade; varying vec3 w; varying float e;
    void main(){ float d1 = 9., d2 = 9.; int i1 = 0, i2 = 0;
      for (int i = 0; i < ${P.length}; i++){ float d = distance(w, P[i]); if (d < d1){ d2 = d1; i2 = i1; d1 = d; i1 = i; } else if (d < d2){ d2 = d; i2 = i; } }
      vec3 c1 = P[i1], c2 = P[i2]; float b = (d2 * d2 - d1 * d1) / (2. * distance(c1, c2)) * ${R.toFixed(2)};   // distance to the tile border
      float g = acos(clamp(dot(c1, H), -1., 1.)), lead = wave - g, id = h21(c1.xz * 17. + c1.y * 3.);
      if (lead < 0. || b < .035 || id < fade * 1.15 - .15) discard;
      float hot = exp(-lead * 3.5), fill = step(.25, hot);
      if (b > .12 && fill < .5) discard;                       // cold tiles are hollow frames, freshly hit ones are filled
      float h = .30 + .18 * id + .45 * hot + .12 * e - fade * .2; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true }));
  dome.frustumCulled = false; root.add(dome);
  const Rn = rng(12), V = (...a) => new THREE.Vector3(...a), HP = H.clone().multiplyScalar(R + .05);
  const sp = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.28, v = H.clone().multiplyScalar(2.2).add(V(0, Math.sin(a) * 1.8, Math.cos(a) * 2.2)), s = .06 + .03 * Rn();
    return t => { const n = t / .22; if (n > 1) return null; return { p: HP.clone().addScaledVector(v, (1 - Math.exp(-6 * t)) / 6 * 1.4), v, s: s * (1 - n * .5), len: s * 3 * (1 - n * .5), heat: 1 - n * .5 }; }; });
  const B = new Bits(root, sp, C);
  return t => { U.wave.value = t * 14; U.fade.value = clamp((t - .34) / .28); B.update(t); };
}
