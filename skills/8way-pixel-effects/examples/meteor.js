import { THREE, Bits, layer, rgb, rng, clamp, easeOut, lerp } from '8way-pixel-effects';
// Meteor: a burning rock drops in at a slant trailing fire, slams into the ground, blasts a scorched crater and throws rock chunks.
export const info = { title: 'Meteor', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [-.2, 1.0, 0], time: i => .02 + i * .037 };
const HIT = .2, P0 = [-1.3, 1.7, -.15], NT = 16, NB = 9;
export function create(root) {
  const R = rng(71), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const RC = { A: rgb(.13, .06, .07), B: rgb(.34, .18, .15), C: rgb(.62, .34, .20), D: rgb(1, .72, .32) };
  const U = { A: rgb(.48, .10, .03), B: rgb(.95, .38, .06), C: rgb(1, .74, .20), D: rgb(1, .98, .78) };
  const rg = new THREE.DodecahedronGeometry(.66, 0); rg.scale(1.15, .9, 1); const rock = solid(root, rg, RC);
  rock.k.value = .1; const F = flame(root, NT + 7, U, 1);
  // scorched crater on the ground
  const G = { ...U, fade: { value: 0 }, r: { value: 0 } };
  const crater = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), layer(G, `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float fade, r; varying vec2 q;
    void main(){ float d = length(q * vec2(1., 1.1)), n = fbm(q * 2.5 + 2.); float rim = 1. - abs(d - r * .85) / (.24 + .12 * n);
      float pit = step(d, r * .85) * (1. - fade * 1.4 + n * .6); if (r <= 0. || (rim < .2 && pit < .5) || n < fade * 1.1 - .1) discard;
      vec3 c = rim > .2 ? ramp(A, B, C, D, clamp(rim * .5 + n * .4 - fade * .5, 0., .85)) : A * .55; gl_FragColor = vec4(c, 1.); }`));
  crater.renderOrder = 0; root.add(crater);
  const trail = Array.from({ length: NT }, (_, i) => ({ f: i / NT, s: .8 + .4 * R(), a: R() * 6.3 }));
  const burst = Array.from({ length: 7 }, (_, i) => ({ a: i / 7 * 6.283 + R() * .3, s: .8 + .4 * R(), up: R() }));
  const deb = Array.from({ length: NB }, (_, i) => { const a = i / NB * 6.283 + RR(-.2, .2), sp = RR(1.0, 1.8), v = V(Math.cos(a) * sp + .4, RR(1.8, 3.0), Math.sin(a) * sp * .8), s = RR(.14, .2), L = RR(.4, .55);
    return t => { const q = t - HIT, n = q / L; if (q < 0 || n > 1) return null; const p = V(0, .15, 0).addScaledVector(v, q); p.y -= 7 * q * q; const down = p.y < .1; if (down) p.y = .1;
      return { p, v: V(v.x, v.y - 14 * q, v.z), s: s * (1 - n * .6), len: down ? s : s * 2, heat: .6 - n * .45 }; }; });
  const B = new Bits(root, deb, RC);
  const path = f => V(lerp(P0[0], 0, f), lerp(P0[1], .3, f), lerp(P0[2], 0, f));
  return t => {
    const f = clamp(t / HIT); rock.visible = t < HIT; rock.position.copy(path(f)); rock.rotation.set(t * 9, t * 6, t * 4);
    trail.forEach((p, i) => { const g = f - p.f * .8 - .07, life = clamp((t - HIT) / .12);
      const sz = g > -.15 && t < HIT + .12 ? .55 * p.s * (1 - p.f) ** .6 * (1 - life) : 0; const q = path(Math.max(g, -.15));
      F.put(i, q.add(V(0, Math.sin(p.a) * .05 * p.f, Math.cos(p.a) * .05 * p.f)), [sz * 1.3, sz, sz], .95 - .55 * p.f); });
    burst.forEach((b, i) => { const q = (t - HIT) / .35, e = easeOut(q * 1.4, 2), sz = q < 0 || q > 1 ? 0 : (.62 - .4 * q) * b.s * (1 - q) ** .4;
      F.put(NT + i, V(Math.cos(b.a) * e * 1.25, .25 + e * (.4 + b.up * .6), Math.sin(b.a) * e * 1.25), [sz, sz * 1.1, sz], 1 - .7 * q); });
    G.r.value = t < HIT ? 0 : easeOut((t - HIT) / .08) * 1.1; G.fade.value = clamp((t - .42) / .3) * .8;
    F.done(); B.update(t);
  };
}

// Overlapping flame balls blended with MAX, so the hottest wins and they melt into one mass.
function flame(root, N, U, order = 5) {
  const geo = new THREE.IcosahedronGeometry(1, 2), heat = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('iHeat', heat);
  const mesh = new THREE.InstancedMesh(geo, layer(U, `attribute float iHeat; varying float h, e; void main(){ h = iHeat; e = normalize((modelViewMatrix * instanceMatrix * vec4(normal, 0.)).xyz).z; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float h, e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h * (.05 + 1.0 * pow(e, .7)), 0., 1.)), 1.); }`,
    { blendEquation: THREE.MaxEquation, depthTest: false }), N);
  mesh.frustumCulled = false; mesh.renderOrder = order; root.add(mesh);
  const M = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), S = new THREE.Vector3();
  return { put(i, p, s, h, q = Q0) { if (!(s[0] > .035)) { M.makeScale(0, 0, 0); } else M.compose(p, q, S.set(...s)); mesh.setMatrixAt(i, M); heat.setX(i, h); },
    done() { mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; } };
}

// A solid lit one tone per face, with a dark back face one dot thicker behind it as the outline.
function solid(parent, geo, C, grow = .036) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.Mesh(geo, layer({ ...C, k: { value: 0 } }, `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float k; varying vec3 v;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .50)));
      float h = l < .1 ? .12 : l < .45 ? .38 : l < .8 ? .62 : .82; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * ${grow}, 1.); }`,
    `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; g.add(o, m); g.k = m.material.uniforms.k; return g;
}
