import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Dash trail: sharp diamond wedges shoot out behind the caster at different heights, stretch, then snap into chunks and vanish.
export const info = { title: 'Dash trail', place: 'caster', cell: 128, frames: 8, fps: 20, loop: false, center: [-1.25, .95, 0], time: i => .02 + i * .036 };
export function create(root) {
  const R = rng(17), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.16, .14, .42), B: rgb(.44, .52, .92), C: rgb(.78, .86, 1.), D: rgb(1., .98, .92) };
  const W = [[1.45, .28, -.6, 3.0], [.85, .3, .45, 2.7], [.3, .24, -.2, 2.2], [1.9, .2, .55, 1.9]]
    .map(([y, th, z, L], i) => ({ y, th, z, L, x: RR(-.1, .2), b: i * .012 }));
  const geo = new THREE.ConeGeometry(1, 1, 4, 6).translate(0, .5, 0).rotateZ(Math.PI / 2).toNonIndexed();
  const fade = { value: 0 }, n = W.length;
  const mesh = new THREE.InstancedMesh(geo, layer({ ...C, fade }, `varying vec3 v; varying float x, s; void main(){ x = -position.x; s = float(gl_InstanceID); vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float fade; varying vec3 v; varying float x, s;
    void main(){ if (fract(x * 2. + s * .37) < fade * .5 + x * fade * .25) discard;
      vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float h = (l < .2 ? .14 : l < .5 ? .36 : l < .75 ? .6 : .9) + (1. - x) * .12 - fade * .15;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), n);
  mesh.frustumCulled = false; mesh.renderOrder = 3; root.add(mesh);
  const line = new THREE.InstancedMesh(geo, layer({ A: C.A, fade }, `varying float x, s; void main(){ x = -position.x; s = float(gl_InstanceID); vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position + normal * .036 / max(sc, vec3(.01)), 1.); }`, `uniform vec3 A; uniform float fade; varying float x, s; void main(){ if (fract(x * 2. + s * .37) < fade * .5 + x * fade * .25) discard; gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), n);
  line.instanceMatrix = mesh.instanceMatrix; line.frustumCulled = false; line.renderOrder = 2; root.add(line);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  return t => { fade.value = clamp((t - .13) / .12);
    W.forEach((w, i) => { const q = t - w.b, g = easeOut(q / .09, 2), slide = clamp(t - .1) * 1.4, th = w.th * (1 - fade.value * .45);
      Q.setFromAxisAngle(X, i % 2 ? .6 : -.6); M.compose(V(w.x - slide, w.y, w.z), Q, q < 0 ? V(0, 0, 0) : V(w.L * g * (1 - fade.value * .35), th * .8, th * 1.6)); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true; };
}
