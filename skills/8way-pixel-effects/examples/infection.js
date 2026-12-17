import { THREE, Bits, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Infection: eight big outlined pustules swell one after another from the feet to the head over a green puddle, then each bursts into a small star of spatter.
export const info = { title: 'Infection', place: 'target', cell: 128, frames: 16, fps: 16, loop: false, split: .9, center: [0, .9, 0], time: i => .04 + i * .048 };
const NP = 8, RAD = .55;
export function create(root) {
  const R = rng(41), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const pus = { A: rgb(.10, .20, .06), B: rgb(.36, .56, .14), C: rgb(.60, .80, .22), D: rgb(.97, 1, .72), H: rgb(1, .86, .30) };
  const pool = { A: rgb(.05, .14, .06), B: rgb(.18, .40, .12), C: rgb(.34, .60, .16) };
  // Pustules: spiral up the body, feet first
  const P = Array.from({ length: NP }, (_, i) => { const a = i * 2.4 + .6, y = .2 + i * .22, n = V(Math.cos(a), .15, Math.sin(a)).normalize();
    return { n, p: V(Math.cos(a) * RAD, y, Math.sin(a) * RAD), r: RR(.3, .36), b: .02 + i * .05, pop: .30 + i * .05 + RR(-.01, .01), w: R() * 6 }; });
  const geo = new THREE.IcosahedronGeometry(1, 2), k = new THREE.InstancedBufferAttribute(new Float32Array(NP), 1); geo.setAttribute('iK', k);
  // Lit dome with banded tones and a yellow head ringed in dark at its outward tip; k brightens it just before it bursts
  const mesh = new THREE.InstancedMesh(geo, layer(pus, `attribute float iK; varying vec3 n; varying float k, y; void main(){ k = iK; y = position.y; n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D, H; varying vec3 n; varying float k, y; void main(){ vec3 m = normalize(n); float l = dot(m, normalize(vec3(-.55, .62, .5))) + k;
      vec3 c = l > .9 ? D : l > .3 ? C : l > -.3 ? B : A; if (y > .72) c = l > .5 ? D : H; else if (y > .62) c = A;
      gl_FragColor = vec4(c, 1.); }`, { depthWrite: true, side: THREE.FrontSide }), NP);
  const line = new THREE.InstancedMesh(geo, layer({ A: pus.A }, `void main(){ vec3 p = position * (1. + .05 / max(length(instanceMatrix[0].xyz), .01)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }), NP);
  line.instanceMatrix = mesh.instanceMatrix; mesh.frustumCulled = line.frustumCulled = false; mesh.renderOrder = 3; line.renderOrder = 2; root.add(line, mesh);
  // Puddle: a flat blob on the ground with a wobbly edge, a dark rim and a paler middle; it dries up in pieces
  const U = { ...pool, grow: { value: 0 }, dry: { value: 0 } };
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C; uniform float grow, dry; varying vec2 q;
    void main(){ float a = atan(q.y, q.x), r = length(q) / (grow * (.9 + .12 * sin(a * 5. + 1.) + .07 * sin(a * 9.))), n = fbm(q * 3.);
      if (r > 1. || n < dry) discard; gl_FragColor = vec4(r > .84 ? A : r > .5 ? B : C, 1.); }`));
  puddle.renderOrder = 1; puddle.frustumCulled = false; root.add(puddle);
  // Star spatter: five short rays fanned round each pustule's outward normal, plus a hot centre
  const bits = []; P.forEach(c => { const t1 = V(-c.n.z, 0, c.n.x).normalize(), t2 = c.n.clone().cross(t1);
    for (let j = 0; j < 5; j++) { const a = j * 1.2566 + c.w, d = t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).addScaledVector(c.n, .35).normalize();
      bits.push(t => { const q = t - c.pop, n = q / .16; if (q < 0 || n > 1) return null; return { p: c.p.clone().addScaledVector(c.n, .12).addScaledVector(d, .12 + 2.6 * q * (1 - n * .4)), v: d, s: .085 * (1 - n * .3), len: .19 * (1 - n * .5), heat: .9 - n * .4 }; }); }
    bits.push(t => { const q = t - c.pop, n = q / .08; if (q < 0 || n > 1) return null; return { p: c.p.clone().addScaledVector(c.n, .12), v: c.n, s: .13 * (1 - n * .5), len: .13 * (1 - n * .5), heat: 1 }; }); });
  const B = new Bits(root, bits, pus), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0);
  return t => {
    const dry = clamp((t - .58) / .18); U.grow.value = (.1 + .9 * easeOut(t / .25, 2)) * (1 - dry * .35); U.dry.value = dry * .68;
    P.forEach((c, i) => { const q = t - c.b, g = q < 0 ? 0 : easeOut(q / .12, 2) * (1 + .08 * Math.sin(q * 34)), pre = clamp((t - c.pop + .07) / .07);
      let s = t >= c.pop ? 0 : c.r * g * (1 + .3 * pre); if (s < .08) s = 0; Q.setFromUnitVectors(Y, c.n); M.compose(c.p, Q, V(s, s * (.8 + .2 * pre), s)); mesh.setMatrixAt(i, M); k.setX(i, pre * .35); });
    mesh.instanceMatrix.needsUpdate = k.needsUpdate = true; B.update(t);
  };
}
