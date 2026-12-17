import { THREE, layer, rgb, rng, clamp, easeOut } from '8way-pixel-effects';
// Fire wall: seven pointed flame tongues ignite in turn along a slanted line in front of the caster, lick and curl, then sink and break apart.
export const info = { title: 'Fire wall', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.15, .75, 0], time: i => .08 + i * .054 };
const NF = 7, ANG = .52, LEN = 3.1;
export function create(root) {
  const U = { A: rgb(.40, .04, .08), B: rgb(.90, .20, .08), C: rgb(1, .58, .14), D: rgb(1, .94, .62) };
  const R = rng(43), V = (...a) => new THREE.Vector3(...a);
  // Tongue: a broad flat-bottomed base narrowing to a sharp tip, curled sideways in view space so the curl shows from every direction
  const P = [[0, 0], [.96, 0], [1, .08], [.92, .24], [.72, .44], [.45, .66], [.2, .86], [0, 1]];
  const geo = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const H = new THREE.InstancedBufferAttribute(new Float32Array(NF), 1), K = new THREE.InstancedBufferAttribute(new Float32Array(NF), 1), O = new THREE.InstancedBufferAttribute(new Float32Array(NF), 1);
  geo.setAttribute('iHeat', H); geo.setAttribute('iCurl', K); geo.setAttribute('iHole', O);
  const mesh = new THREE.InstancedMesh(geo, layer(U, /* glsl */`
    attribute float iHeat, iCurl, iHole; varying float h, e, y, o; varying vec2 w;
    void main(){ h = iHeat; o = iHole; y = position.y;
      vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      e = normalize(mat3(modelViewMatrix * instanceMatrix) * (normal / (s * s))).z;
      vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); m.x += iCurl * s.y * y * y; w = m.xy; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; varying float h, e, y, o; varying vec2 w;
    void main(){ if (e < 0. || fbm(w * 3.2) < o) discard;
      float g = h * (.05 + .95 * pow(e, 1.3)) - y * .5;
      g = g < .3 ? .12 : g < .55 ? .42 : g < .8 ? .68 : .97;     // four flat tones
      gl_FragColor = vec4(ramp(A, B, C, D, g), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), NF);
  mesh.frustumCulled = false; mesh.renderOrder = 5; root.add(mesh);
  const hs = [1.25, 1.75, 1.0, 1.95, 1.4, 1.65, 1.05];
  const fl = Array.from({ length: NF }, (_, i) => { const f = i / (NF - 1) - .5;
    return { p: V(1.15 + Math.sin(ANG) * f * LEN, 0, Math.cos(ANG) * f * LEN), h: hs[i], w: .36 + .06 * R(), c: (i % 2 ? 1 : -1) * (.22 + .12 * R()), b: .0 + i * .035, e: .52 + i * .03, ph: R() * 6.3 }; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    fl.forEach((g, i) => { const on = easeOut((t - g.b) / .12, 2), d = clamp((t - g.e) / .28);
      const lick = 1 + .14 * Math.sin(t * 26 + g.ph), hh = g.h * on * lick * (1 - d * .55), ww = g.w * Math.min(1, on * 1.6) * (1 - d * .25);
      M.compose(g.p, Q, on > 0 ? V(ww, hh, ww) : V(0, 0, 0)); mesh.setMatrixAt(i, M);
      H.setX(i, 1.12 - d * .35 + (t - g.b < .08 ? .15 : 0)); K.setX(i, g.c * (.7 + .5 * Math.sin(t * 17 + g.ph))); O.setX(i, d * .8); });
    mesh.instanceMatrix.needsUpdate = H.needsUpdate = K.needsUpdate = O.needsUpdate = true;
  };
}
