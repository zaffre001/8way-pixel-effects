import { THREE, Bits, layer, rgb, clamp, easeOut, lerp, rng } from '8way-pixel-effects';
// Summoning circle: two rings and a triangle draw themselves on the ground, a horned shadow figure rises out of it to the waist with its arms raised, then it breaks apart.
export const info = { title: 'Summoning circle', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, .9, 0], time: i => .02 + i * .056 };
export function create(root) {
  const U = { T: { value: 0 }, dr: { value: 0 }, brk: { value: 0 }, gb: { value: 0 }, A: rgb(.26, .03, .10), B: rgb(.76, .12, .22), C: rgb(1., .52, .34), D: rgb(1., .93, .76) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2).translate(0, .02, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform float dr, gb; uniform vec3 A, B, C, D; varying vec2 q;
    float tri(vec2 p){ float d = -1e3; for (int i = 0; i < 3; i++){ float a = float(i) * 2.0944 + 1.5708; d = max(d, dot(p, vec2(cos(a), sin(a)))); } return d; }
    void main(){ float r = length(q), a = fract(atan(q.y, q.x) / 6.2832 + .25), n = fbm(q * 3. + 9.);
      if (n - gb * 1.3 < -.05) discard;
      float h = -1.;
      if (abs(r - 1.55) < .1 && a < dr * 1.4) h = .7;
      if (abs(r - 1.22) < .075 && 1. - a < dr * 1.4 - .25) h = .5;
      if (abs(tri(q) - .61) < .08 && r < 1.24 && a < dr * 1.3 - .3) h = .85;
      if (h < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, h + (n - .5) * .3), 1.); }`));
  ground.frustumCulled = false; ground.renderOrder = 1; root.add(ground);
  // Shadow figure: dark flat-lit parts with a glowing crimson rim, cut off at the floor, eaten by holes as it breaks
  const S = { A: rgb(.04, .02, .07), B: rgb(.13, .07, .20), C: rgb(.24, .14, .33), D: rgb(.36, .24, .46) };
  const F = { ...S, brk: U.brk, rim: U.B };
  const VS = o => `varying vec3 v, w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); vec4 m = viewMatrix * q; m.xyz += normalize(mat3(viewMatrix) * mat3(modelMatrix) * normal) * ${o}; w = q.xyz; v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const CUT = `if (w.y < .03 || fbm(w.xy * 2.6 + w.z) < brk * 1.25 - .15 + (1.9 - w.y) * brk * .2) discard;`;
  const body = layer(F, VS('0.'), /* glsl */`uniform vec3 A, B, C, D; uniform float brk; varying vec3 v, w;
    void main(){ ${CUT} vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .12 ? .1 : l < .45 ? .36 : l < .8 ? .62 : .88), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const rim = layer(F, VS('.05'), `uniform vec3 rim; uniform float brk; varying vec3 v, w; void main(){ ${CUT} gl_FragColor = vec4(rim, 1.); }`, { depthWrite: true, side: THREE.BackSide });
  const fig = new THREE.Group(), turn = new THREE.Group(); turn.add(fig); root.add(turn);
  const Y = new THREE.Vector3(0, 1, 0), V = (...a) => new THREE.Vector3(...a);
  const part = (geo, p, q = new THREE.Quaternion(), s = V(1, 1, 1)) => { for (const [m, o] of [[body, 3], [rim, 2]]) { const x = new THREE.Mesh(geo, m); x.position.copy(p); x.quaternion.copy(q); x.scale.copy(s); x.renderOrder = o; fig.add(x); } };
  const limb = (a, b, r1, r2) => { const d = b.clone().sub(a); part(new THREE.CylinderGeometry(r2, r1, d.length(), 6), a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); };
  limb(V(0, -.8, 0), V(0, 1.0, 0), .3, .44);                                              // torso, widening to the chest
  part(new THREE.BoxGeometry(1.25, .3, .42), V(0, 1.02, 0), new THREE.Quaternion(), V(1, 1, 1));   // shoulders
  part(new THREE.IcosahedronGeometry(.27, 0), V(0, 1.42, .04), new THREE.Quaternion(), V(1, 1.2, 1));  // head
  for (const sx of [-1, 1]) {
    limb(V(.14 * sx, 1.55, 0), V(.42 * sx, 1.8, 0), .085, .065); limb(V(.42 * sx, 1.8, 0), V(.5 * sx, 2.12, 0), .065, .01);      // horn sweeping out then up
    limb(V(.58 * sx, 1.0, 0), V(1.0 * sx, 1.18, .12), .15, .12); limb(V(1.0 * sx, 1.18, .12), V(1.1 * sx, 1.72, .2), .12, .1);   // upper arm, forearm raised
    for (const k of [-1, 0, 1]) limb(V(1.1 * sx, 1.72, .2), V((1.1 + .1 * k) * sx, 1.98, .2 + .08 * k), .05, .01);              // claws
  }
  // Eyes
  const eyes = new THREE.Mesh(new THREE.BoxGeometry(.3, .07, .05), layer({ C: U.D, brk: U.brk }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 C; void main(){ gl_FragColor = vec4(C, 1.); }`, { depthWrite: true }));
  eyes.position.set(0, 1.46, .27); eyes.renderOrder = 4; fig.add(eyes);
  // Shards torn off as it breaks
  const R = rng(13), RR = (a, b) => a + (b - a) * R();
  const bits = Array.from({ length: 10 }, (_, i) => { const p0 = V(RR(-1, 1), RR(.4, 1.9), RR(-.2, .2)), v = V(p0.x * RR(.6, 1.2), RR(.6, 1.4), RR(-.5, .5)), b = .68 + RR(0, .1), s = RR(.08, .12);
    return t => { const q = t - b, n = q / .2; if (q < 0 || n > 1) return null; const p = p0.clone().addScaledVector(v, q).applyAxisAngle(Y, turn.rotation.y); return { p, v, s: s * (1 - n * .5), len: s * 1.8, heat: .5 - n * .3 }; }; });
  const B = new Bits(root, bits, S);
  // The figure turns to face the viewer in every direction, slightly three-quarter
  turn.rotation.y = -root.rotation.y + .35;
  root.traverse(o => { o.frustumCulled = false; });
  return t => { U.T.value = t; U.dr.value = clamp(t / .36);
    const rise = easeOut((t - .34) / .22, 2); turn.visible = rise > .02 && t < .84; fig.position.y = lerp(-2.2, 0, rise) + .04 * Math.sin(t * 20) * rise;
    eyes.visible = t > .5 && t < .7;
    U.brk.value = clamp((t - .66) / .2); U.gb.value = clamp((t - .7) / .26); B.update(t); };
}
