import { THREE, layer, rgb, rng, clamp, easeOut, lerp } from '8way-pixel-effects';
// Fire ring: a ring of flame bursts out from the caster's feet and runs outward over the ground, its flames dropping and parting as it goes.
export const info = { title: 'Fire ring', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [0, .35, 0], time: i => .02 + i * .04 };
const NC = 22;
export function create(root) {
  const U = { A: rgb(.46, .14, .02), B: rgb(.95, .55, .08), C: rgb(1, .84, .30), D: rgb(1, 1, .82) };
  const R = rng(53), V = (...a) => new THREE.Vector3(...a), F = flame(root, NC * 2, U);
  const cl = Array.from({ length: NC }, (_, i) => ({ a: (i + R() * .4) / NC * 6.283, s: .85 + .3 * R(), k: R(), ph: R() * 6.3 }));
  return t => {
    const e = easeOut(t / .42, 2), r = lerp(.55, 1.72, e), fade = clamp((t - .36) / .3), tall = lerp(.75, .3, e);
    cl.forEach((c, i) => { const gone = fade * 1.3 > c.k + .15, ca = Math.cos(c.a), sa = Math.sin(c.a), fl = Math.sin(t * 28 + c.ph) * .05;
      const sz = gone ? 0 : .25 * c.s * (1 - fade * .45) * clamp(t / .03);
      F.put(i * 2, V(ca * r, .12, sa * r), [sz * 1.3, sz, sz * 1.3], .48 - fade * .15);
      F.put(i * 2 + 1, V(ca * (r - .05), .2 + tall * c.s * .6 + fl, sa * (r - .05)), [sz * .8, sz * (1.2 + tall), sz * .8], .78 - fade * .25); });
    F.done();
  };
}

// Overlapping flame balls blended with MAX, so the hottest wins and they melt into one mass.
function flame(root, N, U, order = 5) {
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1.0 * pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; mesh.renderOrder = order; root.add(mesh);
  const M = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), S = new THREE.Vector3();
  return { put(i, p, s, h, q = Q0) { if (!(s[0] > .035)) { M.makeScale(0, 0, 0); } else M.compose(p, q, S.set(...s)); mesh.setMatrixAt(i, M); heat.setX(i, h); },
    done() { mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; } };
}
