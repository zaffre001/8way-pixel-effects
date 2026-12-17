import { THREE, Bits, layer, rgb, clamp, rng } from '8way-pixel-effects';
// A large round boulder rolls forward along the ground, kicking up dust and pebbles behind it. Loops; the game moves it.
export const info = { title: 'Rolling boulder', place: 'projectile', cell: 128, frames: 8, fps: 14, loop: true, center: [-.45, .9, 0], time: i => i / 8 };
const SV = `varying vec3 v; varying float wy; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wy = w.y; vec4 m = viewMatrix * w; v = m.xyz; gl_Position = projectionMatrix * m; }`;
const SF = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; varying float wy; void main(){ if (wy < 0.) discard; vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))), h = l < .12 ? .10 : l < .45 ? .36 : l < .80 ? .66 : .95; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
// A lit solid with one tone per face, plus a dark back face one dot thicker behind it
function solid(parent, geo, C, cy = 0) {
  const k = { value: 0 }, m = new THREE.Mesh(geo, layer({ ...C, k }, SV, SF, { depthWrite: true, side: THREE.FrontSide }));
  const o = new THREE.Mesh(geo, layer({ A: C.A }, `varying float wy; void main(){ vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vec3 p = position + normalize(position - vec3(0., ${cy.toFixed(2)}, 0.) + 1e-4) * .036 / max(s, vec3(.01)); vec4 w = modelMatrix * vec4(p, 1.); wy = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `uniform vec3 A; varying float wy; void main(){ if (wy < 0.) discard; gl_FragColor = vec4(A * .62, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  m.renderOrder = 3; o.renderOrder = 2; m.frustumCulled = o.frustumCulled = false; m.add(o); parent.add(m); m.userData.k = k; return m;
}
export function create(root) {
  const R = rng(3), RR = (a, b) => a + (b - a) * R(), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.13, .12, .11), B: rgb(.40, .37, .33), C: rgb(.62, .58, .50), D: rgb(.88, .85, .76) };
  const D = { A: rgb(.30, .22, .14), B: rgb(.56, .44, .30), C: rgb(.76, .65, .48), D: rgb(.93, .86, .70) };
  const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position, key = new Map();
  for (let i = 0; i < pos.count; i++) { const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(x => x.toFixed(3)).join(); if (!key.has(k)) key.set(k, RR(.86, 1.08)); const f = key.get(k); pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f); }
  const rock = solid(root, geo, C); const RAD = 1.12; rock.scale.setScalar(RAD); rock.position.y = RAD;
  const dust = Array.from({ length: 12 }, (_, i) => { const ph = i / 12, side = i % 2 ? 1 : -1, w = RR(.25, .55), s0 = RR(.13, .18);
    return t => { const n = (ph + t) % 1; return { p: V(-.55 - n * 1.25, .12 + n * .45, side * (w + n * .35)), v: V(-1, .3, side * .3), s: s0 * (1 - n * .7), len: s0 * 1.8 * (1 - n * .6), heat: .6 - n * .45 }; }; });
  const peb = Array.from({ length: 6 }, (_, i) => { const ph = i / 6, side = i % 2 ? 1 : -1, vz = RR(.4, 1.1) * side, vy = RR(1.6, 2.4), s = RR(.06, .08);
    return t => { const n = (ph + t * 2) % 1, q = n * .5; const y = .08 + vy * q - 7 * q * q; if (y < .04) return null; return { p: V(-.35 - q * 2.2, y, side * .45 + vz * q), v: V(-1, vy - 14 * q, vz), s, len: s * 1.6, heat: .4 }; }; });
  const B = new Bits(root, dust, D), P = new Bits(root, peb, C);
  return t => { rock.rotation.z = -t * Math.PI * 2; rock.position.y = RAD + .03 * Math.abs(Math.sin(t * Math.PI * 4)); B.update(t); P.update(t); };
}
