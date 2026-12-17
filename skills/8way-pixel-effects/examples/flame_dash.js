import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Flame dash: running forward leaves a line of footprint-shaped fires, left and right in turn, each flaring up, scorching the ground and breaking into embers.
export const info = { title: 'Flame dash', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.2, .5, 0], time: i => .02 + i * .05 };
const STEPS = 7, GAP = .07, LIFE = .55;
export function create(root) {
  const U = { A: rgb(.40, .04, .08), B: rgb(.95, .27, .10), C: rgb(1., .62, .18), D: rgb(1., .93, .62) };
  const R = rng(31), V = (...a) => new THREE.Vector3(...a);
  const steps = Array.from({ length: STEPS }, (_, i) => ({ p: V(-.05 + i * .42, 0, (i % 2 ? 1 : -1) * .4), b: i * GAP, h: .75 + .35 * R() + i * .03, seed: R() * 9 }));
  // Scorched prints on the ground, one tone per print ring, cut by noise as they cool
  steps.forEach((s, i) => { const u = { ...U, k: { value: 0 }, sd: { value: s.seed } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .46).rotateX(-Math.PI / 2), layer(u, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float k; uniform float sd; varying vec2 q;
      void main(){ vec2 c = q / vec2(.34, .19); float toe = length((q - vec2(.26, 0.)) / vec2(.12, .16)); float r = min(length(c * vec2(1.2, 1.)), toe);
        float n = fbm(q * 9. + sd); float f = 1. - r + (n - .5) * .5 - k * 1.1; if (f < 0. || k <= 0.) discard;
        gl_FragColor = vec4(ramp(A, B, C, D, clamp(.18 + .6 * (1. - k) + f * .3, 0., .85)), 1.); }`));
    m.position.copy(s.p).setY(.01); m.renderOrder = 1; root.add(m); s.u = u; });
  // Flames: balls stacked into one tongue per print, the hotter one wins
  const PER = 6, N = STEPS * PER, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.06 + pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; mesh.renderOrder = 5; root.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    steps.forEach((s, i) => { const q = t - s.b, n = q / LIFE, grow = easeOut(q / .07, 2);
      s.u.k.value = q < 0 ? 0 : clamp(.02 + (q - .35) / .5);
      for (let j = 0; j < PER; j++) { const f = j / (PER - 1), idx = i * PER + j;
        if (q < 0 || n > 1) { M.makeScale(0, 0, 0); mesh.setMatrixAt(idx, M); continue; }
        // late in life the tongue splits: upper balls drift up and shrink as separate chunks
        const split = clamp((n - .5) / .5), y = (.12 + f * s.h * grow) * (1 + split * f * .6) + split * f * .25, lean = -f * f * .35 * grow;
        const sz = (.27 - f * .16) * grow * (1 - split * (.55 + f * .3)) * (1 + .1 * Math.sin(q * 40 + j));
        M.compose(V(s.p.x + lean, y, s.p.z + Math.sin(q * 25 + j * 2 + s.seed) * .05 * f), Q, V(sz, sz * 1.2, sz)); if (sz < .06) M.makeScale(0, 0, 0);
        mesh.setMatrixAt(idx, M); heat.setX(idx, (1.05 - f * .4) * (1 - split * .45)); } });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
