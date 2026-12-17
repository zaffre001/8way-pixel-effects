import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Acid pool: a churning irregular pool on the ground where glossy bubbles swell, pop into rings and fling up drops. Loops.
export const info = { title: 'Acid pool', place: 'target', cell: 128, frames: 16, fps: 12, loop: true, center: [0, .25, 0], time: i => i / 16 };
const L = 'normalize(vec3(-.55, .62, .50))';
export function create(root) {
  const U = { T: { value: 0 }, A: rgb(.03, .15, .13), B: rgb(.09, .52, .40), C: rgb(.38, .88, .55), D: rgb(.90, 1., .80) };
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float T; varying vec2 q;
    void main(){ float n = fbm(q * 1.3 + 3.), f = 1. - length(q * vec2(1., 1.12)) / (1.05 + .6 * n);
      if (f < 0.) discard;
      vec2 o = vec2(cos(6.2832 * T), sin(6.2832 * T)) * .45;
      float sw = vn(q * 2.4 + o + 20., vec2(512.));
      float h = f < .09 ? .08 : f < .16 ? .30 : .38 + .26 * step(.56, sw) + .3 * step(.74, sw);
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`));
  pool.renderOrder = 0; root.add(pool);
  const R = rng(17), V = (...a) => new THREE.Vector3(...a);
  const bub = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + R(), d = .2 + .7 * Math.sqrt(R()); return { p: V(Math.cos(a) * d, 0, Math.sin(a) * d * .9), r: .2 + .13 * R(), ph: i / 7, k: i % 3 ? 1 : 2 }; });
  const geo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = new THREE.InstancedMesh(geo, layer(U, `varying vec3 n; void main(){ n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying vec3 n; void main(){ float l = dot(normalize(n), ${L}); gl_FragColor = vec4(ramp(A, B, C, D, l < .05 ? .30 : l < .55 ? .55 : l < .85 ? .74 : 1.), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), bub.length);
  const line = new THREE.InstancedMesh(geo, layer(U, `void main(){ mat4 mv = modelViewMatrix * instanceMatrix; if (length(instanceMatrix[0].xyz) < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
      vec4 m = mv * vec4(position, 1.); m.xyz += normalize(mat3(mv) * normal) * .036; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), bub.length);
  line.instanceMatrix = dome.instanceMatrix; dome.frustumCulled = line.frustumCulled = false; dome.renderOrder = 3; line.renderOrder = 2; root.add(line, dome);
  // Pop rings on the surface
  const rings = bub.map(b => { const u = { C: U.C, A: U.A, rad: { value: 0 }, w: { value: 0 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), layer(u, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      `uniform vec3 A, C; uniform float rad, w; varying vec2 q; void main(){ float d = length(q) - rad; if (abs(d) > w) discard; gl_FragColor = vec4(d > w * .2 ? mix(A, C, .5) : C, 1.); }`));
    m.position.copy(b.p).setY(.02); m.renderOrder = 1; root.add(m); return u; });
  const drops = []; bub.forEach(b => { for (let j = 0; j < 3; j++) { const a = j * 2.1 + R(), v = V(Math.cos(a) * .7, 1.9 + .6 * R(), Math.sin(a) * .7);
    drops.push(t => { const n = (b.ph + b.k * t) % 1, q = (n - .72) / b.k; if (q < 0) return null; const p = V().copy(v).multiplyScalar(q).add(b.p); p.y += b.r * .7 - 6 * q * q; if (p.y < .02) return null;
      return { p, v: V(v.x, v.y - 12 * q, v.z), s: .05, len: .08, heat: .8 }; }); } });
  const B = new Bits(root, drops, U), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => { U.T.value = t;
    bub.forEach((b, i) => { const n = (b.ph + b.k * t) % 1, s = n < .72 ? b.r * easeOut(n / .72, 1.6) : 0, m = clamp((n - .72) / .28);
      M.compose(b.p, Q, V(s, s * .85, s)); dome.setMatrixAt(i, M);
      rings[i].rad.value = b.r * (1 + m * 1.1); rings[i].w.value = n < .72 ? 0 : .055 * (1 - m * .5); });
    dome.instanceMatrix.needsUpdate = true; B.update(t); };
}
