import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Tidal wave: a tall wall of water with a big hollow barrel under its curling lip rises and rolls forward, then breaks into five heavy foam chunks.
export const info = { title: 'Tidal wave', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [.9, .85, 0], time: i => .02 + i * .04 };
const S = 1.5, DEPTH = 2.5;
export function create(root) {
  const U = { T: { value: 0 }, fade: { value: 0 }, A: rgb(.02, .13, .27), B: rgb(.05, .40, .60), C: rgb(.30, .74, .86), D: rgb(.93, 1., .97) };
  // Cross-section: back slope, crest curling forward over a wide hollow, front face down to the ground
  const sh = new THREE.Shape(), c = [.22, .95];
  sh.moveTo(-.95, 0); sh.lineTo(-.6, .4); sh.lineTo(-.3, .9);
  for (let i = 0; i <= 16; i++) { const f = i / 16, a = lerp(150, -95, f) * Math.PI / 180, r = lerp(.5, .42, f); sh.lineTo(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); }
  for (let i = 0; i <= 10; i++) { const f = i / 10, a = lerp(-95, 175, f) * Math.PI / 180, r = lerp(.22, .3, f); sh.lineTo(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); }
  sh.lineTo(-.12, .62); sh.lineTo(-.08, .3); sh.lineTo(.12, 0); sh.lineTo(-.95, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: DEPTH, steps: 12, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -DEPTH / 2).scale(S, S, 1);
  const mesh = new THREE.Mesh(g, layer(U, /* glsl */`varying vec3 w, v; varying float cap; void main(){ vec3 p = position; float e = p.z / ${(DEPTH / 2).toFixed(2)};
      float k = 1. - .12 * e * e; p.xy *= k; p.x += .3 * e * e;          // slightly lower and lagging at the ends
      cap = abs(normal.z);
      w = position; vec4 m = modelViewMatrix * vec4(p, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform float T, fade; uniform vec3 A, B, C, D; varying vec3 w, v; varying float cap;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
      float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float h = l < .1 ? .1 : l < .45 ? .36 : l < .8 ? .55 : .7;
      float nz = fbm(vec2(w.z * 1.3 + T, w.y * 1.6 - w.x));
      if (nz + w.y * .15 < fade * 1.6 - .15) discard;                  // breaks apart in big holes
      float foam = smoothstep(1.95, 2.02, w.y + (nz - .5) * .5 + w.x * .25);
      h = mix(h + (nz - .5) * .2, .9 + nz * .1, foam);
      if (cap > .9 && foam < .5) h = .3 + (nz - .5) * .15;                // the cut end shows the curl profile
      if (length(w.xy - vec2(${(.22 * S).toFixed(3)}, ${(.95 * S).toFixed(3)})) < .48) h = .04;   // inside of the barrel stays dark
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true }));
  mesh.frustumCulled = false; mesh.renderOrder = 3; const wave = new THREE.Group(); wave.add(mesh); root.add(wave);
  // Five heavy foam chunks thrown off the crest as it breaks
  const R = rng(9), V = (...a) => new THREE.Vector3(...a);
  const chunks = Array.from({ length: 5 }, (_, i) => { const z = lerp(-.9, .9, i / 4) + (R() - .5) * .2, born = .4 + R() * .06, sp = 1. + R() * .6, up = .5 + R() * .6, s = .15 + R() * .05;
    return t => { const q = t - born; if (q < 0) return null; const x0 = wave.position.x + .5 * S;
      const p = V(x0 + sp * q, 1.35 * S * (1 - .35 * (z / 1.25) ** 2) + up * q - 6 * q * q, z); return { p, v: V(sp, up - 12 * q, 0), s: s * (1 - q * 1.5), len: s * 1.8, heat: .95 - q }; }; });
  const B = new Bits(root, chunks, U);
  return t => { U.T.value = t;
    const rise = easeOut(t / .2, 2); wave.position.x = lerp(-.1, .9, easeOut(t / .6, 1.6));
    wave.scale.set(lerp(.6, 1, rise), Math.max(rise, .01), 1);
    U.fade.value = clamp((t - .42) / .3); B.update(t); };
}
