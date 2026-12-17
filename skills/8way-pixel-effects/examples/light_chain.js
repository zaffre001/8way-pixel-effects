import { THREE, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// Four golden chains shoot up from glowing ground marks, wrap the target's body, hold tight, then snap into falling links.
export const info = { title: 'Light chain', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.0, 0], time: i => .02 + i * .06 };
const NC = 4, NL = 9;
export function create(root) {
  const R = rng(29), V = (...a) => new THREE.Vector3(...a), N = NC * NL;
  const C = { A: rgb(.40, .20, .03), B: rgb(.90, .62, .14), C: rgb(1., .86, .40), D: rgb(1., 1., .82) };
  const geo = new THREE.TorusGeometry(.13, .05, 5, 10); geo.scale(1.45, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, layer(C, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, `
    uniform vec3 A, B, C, D; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      gl_FragColor = vec4(ramp(A, B, C, D, l < .1 ? .3 : l < .5 ? .5 : l < .8 ? .72 : .96), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .035; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; [mesh, line].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 3 - i; root.add(m); });
  // Each chain is a curve from a ground anchor to a point wrapped around the body
  const ch = Array.from({ length: NC }, (_, i) => { const a = (i + .5) / NC * 6.28, b = a + 1.9, h = lerp(.7, 1.35, i / (NC - 1));
    const c = new THREE.CatmullRomCurve3([V(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75), V(Math.cos(a) * 1.1, h * .7, Math.sin(a) * 1.1), V(Math.cos(a + .9) * .55, h, Math.sin(a + .9) * .55), V(Math.cos(b) * .5, h + .05, Math.sin(b) * .5)]);
    return { c, b: i * .04, a, v: Array.from({ length: NL }, () => V(R() - .5, R() * .8, R() - .5)) }; });
  // Glowing marks where chains leave the ground
  const U = { ...C, k: { value: 0 } };
  const marks = ch.map(o => { const m = new THREE.Mesh(new THREE.RingGeometry(.12, .27, 8).rotateX(-Math.PI / 2), layer(U, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `uniform vec3 A, B, C, D; uniform float k; void main(){ gl_FragColor = vec4(ramp(A, B, C, D, .55 + k * .4), 1.); }`));
    m.position.copy(o.c.getPoint(0)).setY(.01); m.renderOrder = 1; root.add(m); return m; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), X = V(1, 0, 0), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return t => {
    const brk = t - .62;
    ch.forEach((o, i) => { const grow = easeOut((t - o.b) / .2, 2);
      for (let j = 0; j < NL; j++) { const f = (j + .5) / NL, k = i * NL + j; if (f > grow) { mesh.setMatrixAt(k, Z); continue; }
        const p = o.c.getPointAt(f), tan = o.c.getTangentAt(f); Q.setFromUnitVectors(X, tan); Q2.setFromAxisAngle(X, j % 2 ? Math.PI / 2 : 0); Q.multiply(Q2);
        let s = 1; if (brk > 0) { const n = brk / .3; p.addScaledVector(o.v[j], brk * 2.5); p.y -= 5 * brk * brk; s = 1 - n * (.5 + (j % 3) * .25); if (s < .3) { mesh.setMatrixAt(k, Z); continue; } }
        M.compose(p, Q, V(s, s, s)); mesh.setMatrixAt(k, M); } });
    mesh.instanceMatrix.needsUpdate = true; U.k.value = clamp(1 - Math.abs(t - .55) / .08);
    marks.forEach(m => { m.visible = t < .75; m.scale.setScalar(easeOut(t / .1)); });
  };
}
