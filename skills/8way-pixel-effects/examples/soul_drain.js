import { THREE, layer, rgb, clamp, rng } from '8way-pixel-effects';
// Soul drain: three little wailing ghosts are torn out of the target ahead and dragged along curving paths back into the caster.
export const info = { title: 'Soul drain', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.25, .95, 0], time: i => .07 + i * .04 };
export function create(root) {
  const C = { A: rgb(.04, .20, .24), B: rgb(.22, .62, .58), C: rgb(.58, .95, .84), D: rgb(.95, 1, .94) };
  const V = (...a) => new THREE.Vector3(...a), R = rng(6), TL = 9;
  const P0 = V(2.45, 1.0, 0), P2 = V(.3, 1.25, 0);
  const ghosts = [[-1.7, 2.1, 0], [.3, 2.7, .07], [1.7, -.3, .14]].map(([z, y, b]) => ({ P1: V(1.4, y, z), b, a: R() * 6 }));
  const at = (g, u) => { u = clamp(u); const w = 1 - u; return V(0, 0, 0).addScaledVector(P0, w * w).addScaledVector(g.P1, 2 * w * u).addScaledVector(P2, u * u).add(V(0, Math.sin(u * 9 + g.a) * .08, 0)); };
  // heads: shaded by view normal, face always toward the screen
  const headM = layer(C, `varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying vec3 n;
    void main(){ vec2 f = n.xy; float l = dot(n, normalize(vec3(-.55, .62, .5))), h = l < .2 ? .35 : l < .65 ? .66 : .92;
      if (length((vec2(abs(f.x), f.y) - vec2(.32, .16)) * vec2(1., .7)) < .17 || length((f - vec2(.02, -.32)) * vec2(1.2, .8)) < .17) h = 0.;
      gl_FragColor = vec4(ramp(A, B, C, D, h), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const hg = new THREE.IcosahedronGeometry(.5, 2), heads = ghosts.map(() => { const m = new THREE.Mesh(hg, headM); m.renderOrder = 6; root.add(m); return m; });
  const N = ghosts.length * TL, geo = new THREE.IcosahedronGeometry(1, 1), heat = new THREE.InstancedBufferAttribute(new Float32Array(N + 1), 1); geo.setAttribute('iHeat', heat);
  const tails = new THREE.InstancedMesh(geo, layer(C, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.3 + .7 * e), 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }), N + 1);
  tails.frustumCulled = false; tails.renderOrder = 2; root.add(tails);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0), D = .5;
  return t => {
    ghosts.forEach((g, i) => { const u = (t - .04 - g.b) / D, live = u > 0 && u < 1.04, sh = 1 - clamp((u - .85) / .19);
      const p = at(g, Math.max(u, 0)); heads[i].position.copy(p); heads[i].scale.setScalar(live ? sh * Math.min(1, u * 6 + .3) + .001 : .001);
      for (let k = 0; k < TL; k++) { const uk = u - (k + 1) * .05, s = .22 * (1 - k / TL) ** .8 * sh;
        if (!live || uk < 0 || s < .06) M.copy(Z); else M.compose(at(g, uk).add(V(0, -.04 * k, Math.sin(k * 1.3 + t * 20) * .03 * k)), Q, V(s, s, s));
        tails.setMatrixAt(i * TL + k, M); heat.setX(i * TL + k, .7 - k * .04); } });
    const pulse = clamp((t - .5) / .1) * (1 - clamp((t - .76) / .1)); M.compose(P2, Q, V(1, 1, 1).multiplyScalar(.55 * pulse + .001)); tails.setMatrixAt(N, M); heat.setX(N, .95);
    tails.instanceMatrix.needsUpdate = heat.needsUpdate = true;
  };
}
