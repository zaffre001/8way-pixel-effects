import { THREE, layer, rgb, clamp, easeOut, lerp } from '8way-pixel-effects';
// Venom spit: seven separate amber drops are spat forward in a high arc and land one after another, each leaving a splat that eats away.
export const info = { title: 'Venom spit', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.75, .75, 0], time: i => .02 + i * .064 };
const L = 'normalize(vec3(-.55, .62, .50))', N = 7;
export function create(root) {
  const U = { A: rgb(.22, .09, .02), B: rgb(.72, .44, .05), C: rgb(.96, .76, .20), D: rgb(1., .97, .72) };
  const V = (...a) => new THREE.Vector3(...a), P0 = V(.35, 1.3, 0);
  const drops = Array.from({ length: N }, (_, i) => ({ b: i * .05, F: .2 + .03 * i, L: V(.65 + .4 * i, 0, (i % 2 ? 1 : -1) * (.18 + .08 * i)), H: .6 + .08 * i, r: .25 - .01 * i }));
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `varying vec3 n; void main(){ n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying vec3 n; void main(){ float l = dot(normalize(n), ${L}); gl_FragColor = vec4(ramp(A, B, C, D, l < -.15 ? .22 : l < .4 ? .45 : l < .82 ? .70 : 1.), 1.); }`, { depthWrite: true, side: THREE.FrontSide }), N);
  const line = new THREE.InstancedMesh(geo, layer(U, `void main(){ mat4 mv = modelViewMatrix * instanceMatrix; if (length(instanceMatrix[0].xyz) < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
      vec4 m = mv * vec4(position, 1.); m.xyz += normalize(mat3(mv) * normal) * .036; gl_Position = projectionMatrix * m; }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), N);
  line.instanceMatrix = mesh.instanceMatrix; mesh.frustumCulled = line.frustumCulled = false; mesh.renderOrder = 3; line.renderOrder = 2; root.add(line, mesh);
  // A splat on the ground where each drop lands
  const splats = drops.map((d, i) => { const u = { ...U, g: { value: 0 }, br: { value: 0 }, seed: { value: i * 3.7 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), layer(u, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float g, br, seed; varying vec2 q;
      void main(){ float a = atan(q.y, q.x), n = fbm(q * 7. + seed), petal = .75 + .3 * sin(a * 5. + seed);
        float r = length(q) / max(g * petal, .001); if (r > 1.) discard;
        if (n + .25 - br * 1.2 < (1. - r) * .2) discard;
        gl_FragColor = vec4(ramp(A, B, C, D, r > .78 ? .15 : r < .3 ? .8 : .45 + .2 * step(.55, n)), 1.); }`));
    m.position.copy(d.L).setY(.01).x += .08; m.renderOrder = 1; root.add(m); return u; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = V(1, 0, 0);
  return t => {
    drops.forEach((d, i) => { const u = (t - d.b) / d.F;
      if (u < 0 || u > 1) M.makeScale(0, 0, 0);
      else { const p = V().lerpVectors(P0, d.L, u); p.y += d.H * 4 * u * (1 - u); p.y = Math.max(p.y, d.r * .6);
        const v = V().subVectors(d.L, P0); v.y += d.H * 4 * (1 - 2 * u); Q.setFromUnitVectors(X, v.normalize());
        const st = 1.25 + .5 * Math.sin(Math.PI * u), s = d.r * (u < .1 ? easeOut(u / .1) : 1); M.compose(p, Q, V(s * st, s / Math.sqrt(st), s / Math.sqrt(st))); }
      mesh.setMatrixAt(i, M);
      const q = t - d.b - d.F; splats[i].g.value = q < 0 ? 0 : lerp(.2, .5, easeOut(q / .08)) + d.r; splats[i].br.value = clamp((q - .12) / .26); });
    mesh.instanceMatrix.needsUpdate = true; };
}
