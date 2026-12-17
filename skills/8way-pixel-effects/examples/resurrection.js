import { THREE, layer, rgb, clamp, lerp, easeOut, rng } from '8way-pixel-effects';
// A pale light column drops on the fallen, a glowing body-tall figure rises inside it, and wings of light burst open behind it.
export const info = { title: 'Resurrection', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.4, 0], time: i => .03 + i * .057 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .3 : l < .45 ? .5 : l < .8 ? .72 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
export function create(root) {
  const R = rng(3), C = { A: rgb(.10, .30, .40), B: rgb(.38, .78, .82), C: rgb(.78, .98, .94), D: rgb(1., 1., .96) };
  // Column: an open cylinder with vertical streaks, cut from the top down when it ends
  const U = { ...C, T: { value: 0 }, drop: { value: 0 }, fade: { value: 0 } };
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 3.1, 32, 1, true).translate(0, 1.55, 0), layer(U, `varying vec2 q; void main(){ q = vec2(atan(position.z, position.x), position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float drop, fade; varying vec2 q;
    void main(){ float n = vn(vec2(q.x * 3.82, q.y * 1.1), vec2(24., 99.)); if (q.y < 3.1 - drop * 3.3 || n < .7 + fade * .5) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(.35 + n * .5 - fade * .2, 0., 1.)), 1.); }`));
  col.renderOrder = 1; root.add(col);
  // Ground disc under the column
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.95, 32).rotateX(-Math.PI / 2), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
    uniform vec3 A, B, C, D; uniform float drop, fade; varying vec2 q; void main(){ float d = length(q), n = fbm(q * 3.); if (d > drop * .95 || n < fade * 1.1) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.15 + (1. - d) * .5, 0., 1.)), 1.); }`));
  disc.position.y = .01; disc.renderOrder = 0; root.add(disc);
  // Rising figure: head, torso and legs as solid pieces, plus 8 wing blades (4 per side)
  const parts = [[0, 1.62, 0, .2, .2, .2, 0, 0], [0, 1.08, 0, .3, .42, .22, 0, 0], [0, .42, -.11, .11, .4, .11, 0, 0], [0, .42, .11, .11, .4, .11, 0, 0]];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) parts.push([-.18, 1.3, s * .15, .2, .16, .66 - i * .08, s, i]);
  const geo = new THREE.OctahedronGeometry(1, 1), K = { ...C, k: { value: 0 } };
  const mesh = new THREE.InstancedMesh(geo, layer(K, VS, FS, { depthWrite: true, side: THREE.FrontSide }), parts.length);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A }, `void main(){ vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.xyz += normalize(mat3(modelViewMatrix * instanceMatrix) * normal) * .04; gl_Position = projectionMatrix * m; }`, `uniform vec3 A; void main(){ gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }), parts.length);
  line.instanceMatrix = mesh.instanceMatrix; [mesh, line].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 3 - i; root.add(m); });
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return t => {
    U.drop.value = easeOut(t / .15, 2); U.fade.value = clamp((t - .35) / .3); K.k.value = t > .45 && t < .52 ? .25 : 0;
    const rise = easeOut((t - .12) / .3, 2), wing = easeOut((t - .42) / .12, 3), brk = clamp((t - .72) / .24);
    parts.forEach((p, i) => { const [x, y, z, sx, sy, sz, s, j] = p; const piece = (i * .37) % 1;
      const gone = brk > piece * .8 + .2; if (t < .12 || gone) { mesh.setMatrixAt(i, Z); return; }
      let pos, sc = 1 - brk * .5;
      if (!s) { pos = V(x, y - .9 * (1 - rise), z); E.set(0, 0, 0); sc *= rise; }
      else { const a = lerp(.1, 1.2 - j * .32, wing); pos = V(x - .25 - j * .05, y + .1 + j * .04, z + s * (.1 + .45 * wing)); E.set(s * (Math.PI / 2 - a), 0, -.6 - j * .15); sc *= wing; }
      pos.y += brk * (1 + piece) * .8; Q.setFromEuler(E);
      if (s) { pos.z += s * Math.cos(a2(wing, j)) * .32 * wing; pos.y += Math.sin(a2(wing, j)) * .45 * wing; }
      M.compose(pos, Q, V(sx * sc, sy * sc, sz * sc)); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
const a2 = (w, j) => lerp(0, 1.15 - j * .3, w);
