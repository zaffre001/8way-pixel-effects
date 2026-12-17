import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Jump dust: ten lumpy puffs of uneven size burst outward in a flat ring, taller at the sides, while two low wedges of dust kick out left and right, then the pieces shrink away.
export const info = { title: 'Jump dust', place: 'caster', cell: 128, frames: 8, fps: 18, loop: false, center: [0, .25, 0], time: i => .02 + i * .05 };
export function create(root) {
  const R = rng(31), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.30, .19, .12), B: rgb(.62, .47, .32), C: rgb(.84, .73, .55), D: rgb(.97, .93, .82) };
  const P = [];   // each item: t => [position, scale, heat] or null
  // Ring: ten puffs, each a main lump with two satellites. Puffs at the left and right stack higher.
  for (let i = 0; i < 10; i++) {
    const a = (i + RR(-.2, .2)) / 10 * Math.PI * 2, side = Math.abs(Math.sin(a)), s = RR(.15, .30), d = RR(.24, .34), sp = RR(.72, .9);
    const lumps = [[0, 0, 0, 1], [RR(-.5, .5), .9 + 1.1 * side, RR(-.6, .6), .62 + .2 * side], [RR(-.9, .9), .2, RR(-.9, .9), .6]];
    lumps.forEach(([dx, dy, dz, k], j) => P.push(t => {
      const g = easeOut(t / .2, 3), f = clamp((t - .12 - j * .03) / d), r = .3 + sp * g + .2 * f, u = s * k * (.45 + .55 * g) * (1 - f) ** 1.2;
      if (u < .075) return null;
      return [V(Math.cos(a) * r + dx * s, u * .8 + dy * s * g, Math.sin(a) * r + dz * s), V(u * 1.25, u * (.9 + .3 * side), u * 1.25), .9 - .3 * f - .15 * j]; }));
  }
  // Kicks: two low wedges, narrow near the feet and fanning wide as they skid outward
  for (const side of [-1, 1]) for (let j = 2; j < 8; j++) {
    const f = j / 7, n = 1 + Math.floor(f * 2.6);
    for (let m = 0; m < n; m++) {
      const x = n > 1 ? (m / (n - 1) - .5) * .8 * f : 0, s = (.09 + .17 * f) * RR(.85, 1.15), life = RR(.26, .34);
      P.push(t => {
        const g = easeOut((t - .01) / .17, 2.4), k = clamp((t - .14 - f * .05) / life);
        if (g <= 0) return null; const r = .35 + 1.38 * f * g + .12 * k, u = s * Math.min(1, g * 2) * (1 - k) ** 1.3;
        if (u < .075) return null;
        return [V(x * g + x * k * .6, u * .7 + .22 * f * g, side * r), V(u * 1.3, u * .95, u * 1.1), .95 - .4 * f * k - .2 * (1 - f)]; });
    }
  }
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(P.length), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying float h, e, l; void main(){ h = iHeat; vec3 n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); e = n.z; l = dot(n, normalize(vec3(-.55, .62, .5))); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e, l; void main(){ if (e < 0.) discard; float k = e < .3 ? .05 : l < .1 ? .35 : l < .55 ? .62 : .9; gl_FragColor = vec4(ramp(A, B, C, D, clamp(k * h, 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), P.length);
  mesh.frustumCulled = false; root.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return t => { P.forEach((f, i) => { const r = f(t); if (r) M.compose(r[0], Q, r[1]); mesh.setMatrixAt(i, r ? M : Z); heat.setX(i, r ? r[2] : 0); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; };
}
