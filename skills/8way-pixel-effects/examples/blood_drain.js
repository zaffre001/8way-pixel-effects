import { THREE, layer, rgb, clamp, easeOut, lerp } from '8way-pixel-effects';
// Blood drain: beaded red strands pull out of the target ahead, arc through the air and pour into a swelling orb at the caster's chest.
export const info = { title: 'Blood drain', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.2, .85, 0], time: i => .02 + i * .05 };
const TX = 2.35;
// A tube along f(u), with the radial direction kept as the normal so the shader can swell it
function tube(f, r, N = 40, S = 7) { const p = [], nr = [], uu = [], ix = [], T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) { const u = i / N, c = f(u); T.subVectors(f(Math.min(1, u + .01)), f(Math.max(0, u - .01))).normalize(); A.crossVectors(T, Y).normalize(); B.crossVectors(T, A);
    for (let j = 0; j <= S; j++) { const a = j / S * 6.2832, n = A.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); p.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nr.push(n.x, n.y, n.z); uu.push(u);
      if (i < N && j < S) { const q = i * (S + 1) + j, b = q + S + 1; ix.push(q, b, q + 1, b, b + 1, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(uu, 1)); g.setIndex(ix); return g; }
export function create(root) {
  const U = { T: { value: 0 }, head: { value: 0 }, tail: { value: 0 }, A: rgb(.20, .02, .08), B: rgb(.58, .04, .12), C: rgb(.92, .16, .22), D: rgb(1, .70, .66) };
  const mat = layer(U, `attribute float u; uniform float T, head, tail; varying float k, h; varying vec3 n;
    void main(){ float bead = pow(.5 + .5 * sin(u * 26. + T * 30.), 3.), end = clamp((head - u) / .06, 0., 1.) * clamp((u - tail) / .06, 0., 1.);
      float w = (1. + bead * .8) * end; k = end; h = bead; n = normalize(normalMatrix * normal);
      vec3 c = position - normal * .13; gl_Position = projectionMatrix * modelViewMatrix * vec4(c + normal * .13 * w, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; varying float k, h; varying vec3 n;
    void main(){ if (k < .05) discard; float l = dot(normalize(n), normalize(vec3(-.55, .62, .5)));
      gl_FragColor = vec4(ramp(A, B, C, D, clamp((l < 0. ? .2 : l < .6 ? .45 : .72) + h * .25, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide });
  const bends = [[.75, 0, .2], [.15, .2, -.75], [-.35, .1, .65], [.45, -.3, -.15]];
  bends.forEach(([y, y2, z], i) => { const f = u => new THREE.Vector3(lerp(TX, .25, u), lerp(1.0 + i * .08 - .12, 1.05, u) + Math.sin(u * Math.PI) * y + Math.sin(u * Math.PI * 2) * y2, Math.sin(u * Math.PI) * z);
    const m = new THREE.Mesh(tube(f, .13), mat); m.frustumCulled = false; m.renderOrder = 3; root.add(m); });
  // Orb at the caster and wound at the target, both clumped with MAX
  const O = { s: { value: 0 }, A: U.A, B: U.B, C: U.C, D: U.D };
  const ball = (x, y, sc) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), layer({ ...O, z: { value: sc } }, `varying float e; void main(){ e = normalize(normalMatrix * normal).z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    `uniform vec3 A, B, C, D; varying float e; void main(){ if (e < 0.) discard; gl_FragColor = vec4(ramp(A, B, C, D, clamp(.25 + .8 * e, 0., 1.)), 1.); }`, { blendEquation: THREE.MaxEquation, depthTest: false }));
    m.position.set(x, y, 0); m.renderOrder = 5; root.add(m); return m; };
  const orb = ball(.25, 1.05), wound = ball(TX, .95);
  return t => { U.T.value = t; U.head.value = easeOut(t / .32, 2) * 1.08; U.tail.value = clamp((t - .42) / .3) * 1.1 - .06;
    const s = .1 + .36 * easeOut(clamp((t - .18) / .4)) * (t > .68 ? Math.max(0, 1 - (t - .68) / .1) : 1) * (1 + .1 * Math.sin(t * 40));
    orb.scale.setScalar(s); orb.visible = s > .06;
    const w = .36 * Math.max(0, 1 - Math.abs(t - .2) / .3); wound.scale.setScalar(w); wound.visible = w > .06; };
}
