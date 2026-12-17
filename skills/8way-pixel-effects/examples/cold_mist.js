import { THREE, layer, rgb, rng } from '8way-pixel-effects';
// Cold mist: six low tongues of frost fog push out from the feet along the ground, each led by a fat swelling bulb that breaks into lumps at the rim. Loops seamlessly.
export const info = { title: 'Cold mist', place: 'caster', cell: 128, frames: 16, fps: 12, loop: true, center: [0, .2, 0], time: i => i / 16 };
export function create(root) {
  const U = { A: rgb(.16, .20, .38), B: rgb(.42, .55, .78), C: rgb(.72, .86, .96), D: rgb(.93, .99, 1.) };
  const R = rng(17), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  // Each tongue is a chain of clumps on one spoke; clumps grow as they travel, so the fat end always points outward.
  const cl = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + RR(-.2, .2), o = RR(0, 1);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) cl.push({ a, side: j ? 1 : -1, ph: (k / 4 + j * .12 + o) % 1, dr: RR(-.06, .06), up: RR(0, .05), s: RR(.9, 1.1), hot: k % 3 === 0 ? .15 : 0 }); }
  const N = cl.length, geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  // Overlapping balls merge with MAX blending: the brighter wins, so the clumps read as one mass.
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; float l = e < .35 ? .05 : e < .7 ? .45 : .8; gl_FragColor = vec4(ramp(A, B, C, D, clamp(l * h + .08, 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; root.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    cl.forEach((c, i) => { const n = (c.ph + t) % 1, r = .4 + n * 1.25 + c.dr, sz = (.1 + .24 * n) * c.s * Math.min(1, n * 6) * (n > .82 ? 1 - (n - .82) / .18 : 1);
      const a = c.a + n * .25 + c.side * (.03 + n * .1); 
      M.compose(V(Math.cos(a) * r, sz * .3 + c.up, Math.sin(a) * r), Q, sz < .04 ? V(0, 0, 0) : V(sz * 1.3, sz * .6, sz * 1.3)); mesh.setMatrixAt(i, M); heat.setX(i, 1.1 - n * .3 + c.hot); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
