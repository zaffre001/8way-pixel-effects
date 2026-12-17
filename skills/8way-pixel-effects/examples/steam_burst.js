import { THREE, layer, rgb, clamp, easeOut, rng } from '8way-pixel-effects';
// Steam burst: dense round puffs of steam blast forward, swell and rise, then split into smaller puffs that shrink away.
export const info = { title: 'Steam burst', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.2, 1.0, 0], time: i => .05 + i * .044 };
export function create(root) {
  const U = { A: rgb(.34, .40, .50), B: rgb(.68, .74, .82), C: rgb(.88, .92, .96), D: rgb(1., 1., 1.) };
  const R = rng(17), V = (...a) => new THREE.Vector3(...a), P = 9, S = 3;
  const geo = new THREE.IcosahedronGeometry(1, 3), heat = new THREE.InstancedBufferAttribute(new Float32Array(P * S), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; vec3 n = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz); e = dot(n, normalize(vec3(-.55, .62, .5))) * .5 + .5; if (n.z < 0.) e = -1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.15 + .95 * e), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), P * S);
  mesh.frustumCulled = false; root.add(mesh);
  const puffs = Array.from({ length: P }, (_, i) => ({ b: i * .03, d: 1.2 + 1.5 * R(), z: (R() - .5) * 1.1, rise: .4 + .7 * R(), r: .28 + .16 * R(), br: .45 + R() * .15,
    sub: Array.from({ length: S }, (_, k) => V((R() - .5) * 1.2, .3 + R() * .8, (R() - .5) * 1.2).add(V(Math.cos(k * 2.1), 0, Math.sin(k * 2.1)).multiplyScalar(.5))) }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  return t => {
    puffs.forEach((f, i) => { const q = Math.max(0, t - f.b), go = easeOut(q / .45, 3), c = V(.35 + f.d * go, .9 + f.rise * go * go, f.z * go), br = Math.max(0, q - f.br + f.b * 2);
      const grow = q <= 0 ? 0 : clamp(q / .08) * (.6 + .6 * go) * f.r;
      f.sub.forEach((o, k) => { const j = i * S + k, s = br > 0 ? grow * .62 * Math.max(0, 1 - br / .28) : grow * (k ? .75 : 1);
        M.compose(c.clone().addScaledVector(o, br > 0 ? br * 1.4 + .1 : .25 * grow), Q, V(s, s, s)); mesh.setMatrixAt(j, M); heat.setX(j, .9 - go * .15 - br); }); });
    mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
