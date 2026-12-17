import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Mud splash: heavy brown blobs burst from the target trailing thick strings, arc down and flatten into puddles that break apart.
export const info = { title: 'Mud splash', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .55, 0], time: i => .02 + i * .042 };
export function create(root) {
  const U = { A: rgb(.17, .09, .04), B: rgb(.40, .24, .11), C: rgb(.60, .42, .22), D: rgb(.82, .68, .44) };
  const R = rng(23), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R(), N = 9, G = 18;
  const bl = Array.from({ length: N }, (_, i) => { const a = i / N * 6.28 + RR(-.25, .25), sp = RR(2.0, 2.8); return { d: V(Math.cos(a), 0, Math.sin(a)), sp, up: RR(3.0, 4.0), r: RR(.22, .3), seed: R() }; });
  // Shaded balls merged with MAX so overlapping mud reads as one mass
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N * 2 + 1), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h; varying vec3 n; void main(){ h = iHeat; n = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h; varying vec3 n; void main(){ float l = dot(normalize(n), normalize(vec3(-.55, .62, .50))); if (n.z < .05) discard;
      float k = n.z < .35 ? 0. : l < .2 ? .34 : l < .7 ? .5 : .74; gl_FragColor = vec4(ramp(A, B, C, D, clamp(k * h, 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N * 2 + 1);
  mesh.frustumCulled = false; mesh.renderOrder = 4; root.add(mesh);
  // Puddles on the ground, cut by noise as they dry out
  const PU = { ...U, fade: { value: 0 } };
  const pud = Array.from({ length: N }, (_, i) => { const b = bl[i], land = b.up / G * 2, m = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), layer({ ...PU, s: { value: b.seed * 10 } }, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; uniform float fade, s; varying vec2 q; void main(){ float n = fbm(q * 2.2 + s), f = 1. - length(q) + (n - .5) * .7 - fade * 1.3; if (f < .05) discard; gl_FragColor = vec4(ramp(A, B, C, D, f < .2 ? .12 : .36 + n * .25), 1.); }`));
    m.frustumCulled = false; m.renderOrder = 1; root.add(m); return { m, land, b }; });
  // Strings of mud between the centre and each blob
  const pos = (b, t) => { const T = Math.min(t, b.up / G * 2), p = V().addScaledVector(b.d, b.sp * T); p.y = Math.max(0, .55 + b.up * T - G * T * T / 2); return p; };
  const str = bl.map(b => t => { const n = t / .34; if (n > 1 || t < .03) return null; const e = pos(b, t), o = V(0, .55, 0), v = e.clone().sub(o);
    return { p: o.clone().add(e).multiplyScalar(.5), v, s: .09 * (1 - n * .45), len: v.length() * .45, heat: .45 }; });
  const B = new Bits(root, str, U); const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    bl.forEach((b, i) => { const land = b.up / G * 2, T = Math.min(t, land), air = t < land, p = V().addScaledVector(b.d, b.sp * T); p.y = Math.max(0, .55 + b.up * T - G * T * T / 2);
      const v = V(b.d.x * b.sp, b.up - G * T, b.d.z * b.sp), st = air ? 1 + Math.min(.8, v.length() * .12) : 0, r = b.r;
      Q.setFromUnitVectors(V(1, 0, 0), v.clone().normalize()); M.compose(p, Q, V(r * st, r / Math.sqrt(st || 1), r / Math.sqrt(st || 1)).multiplyScalar(air ? 1 : 0)); mesh.setMatrixAt(i, M); heat.setX(i, 1);
      const tr = Math.max(0, T - .06); const p2 = V().addScaledVector(b.d, b.sp * tr); p2.y = Math.max(0, .55 + b.up * tr - G * tr * tr / 2); Q.identity(); M.compose(p2, Q, V(r, r, r).multiplyScalar(air && t > .04 ? .7 : 0)); mesh.setMatrixAt(N + i, M); heat.setX(N + i, .9);
      const pq = t - land, sz = pq < 0 ? 0 : easeOut(pq / .1, 2); pud[i].m.position.copy(p).setY(.01); pud[i].m.scale.set(b.r * 2.4 * sz, 1, b.r * 1.8 * sz); pud[i].m.material.uniforms.fade.value = clamp((t - land - .1) / .3); pud[i].m.visible = pq >= 0; });
    const c = clamp(1 - t / .16); M.compose(V(0, .55, 0), Q.identity(), V(.62, .55, .62).multiplyScalar(c)); mesh.setMatrixAt(N * 2, M); heat.setX(N * 2, 1);
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; B.update(t);
  };
}
