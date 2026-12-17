import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// A golden clock face opens on the ground, its solid hands whirl, snap to a halt with a jolt, then the face cracks into segments that sink away.
export const info = { title: 'Time stop', place: 'target', cell: 128, frames: 16, fps: 18, loop: false, center: [0, .25, 0], time: i => .02 + i * .05 };
const SNAP = .34, BREAK = .56, END = .78;
export function create(root) {
  const C = { A: rgb(.30, .16, .04), B: rgb(.76, .52, .12), C: rgb(1., .84, .38), D: rgb(1., .98, .84) };
  const U = { ...C, open: { value: 0 }, brk: { value: 0 }, flash: { value: 0 } };
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2).translate(0, .01, 0), layer(U,
    `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, /* glsl */`
    uniform vec3 A, B, C, D; uniform float open, brk, flash; varying vec2 q;
    void main(){ float a = atan(q.y, q.x) + 3.1416, seg = floor(a / .7854), sa = fract(a / .7854);
      float r = length(q) / max(open, .01) + brk * (.25 + .3 * h21(vec2(seg, 2.)));       // segments drift apart as it breaks
      float ring = step(1.42, r) * step(r, 1.56) + step(.98, r) * step(r, 1.05);
      float tick = fract(a / .5236 + .5), big = step(abs(mod(a / .5236 + .5, 3.) - 1.5), .5);
      float tk = step(abs(tick - .5), mix(.05, .085, big)) * step(mix(1.18, 1.06, big), r) * step(r, 1.36);
      float on = max(ring, tk); if (on < .5) discard;
      float gap = brk * .35; if (sa < gap || sa > 1. - gap * .3 || h21(vec2(seg, 5.)) < brk * 1.4 - .4) discard;   // cracks grow, segments drop out one by one
      float h = .35 + .25 * ring * step(1.42, r) + .2 * tk * big + flash - brk * .2; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`));
  face.renderOrder = 1; root.add(face);
  const SV = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const SF = `uniform vec3 A, B, C, D; uniform float flash; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
    float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .14 : l < .45 ? .4 : l < .80 ? .64 : .88; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + flash, 0., 1.)), 1.); }`;
  const OV = `uniform vec3 G; void main(){ vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (1. + .036 / max(s * G, vec3(.005))), 1.); }`;
  const solid = (geo, G, parent) => { const g = new THREE.Group();
    const f = new THREE.Mesh(geo, layer(U, SV, SF, { depthWrite: true, side: THREE.FrontSide })); f.renderOrder = 3;
    const o = new THREE.Mesh(geo, layer({ A: C.A, G: { value: G } }, OV, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide })); o.renderOrder = 2;
    g.add(f, o); parent.add(g); return g; };
  const G = new THREE.Vector3(.5, .5, .5), box = () => new THREE.BoxGeometry(1, 1, 1).translate(.5, 0, 0);   // pivot at one end
  const pivot = new THREE.Group(); pivot.position.y = .1; root.add(pivot);
  const minute = solid(box(), G, new THREE.Group()), hour = solid(box(), G, new THREE.Group());
  pivot.add(minute.parent, hour.parent); minute.scale.set(1.3, .1, .15); hour.scale.set(.85, .14, .22); hour.position.y = .05;
  const hub = solid(new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.Vector3(1, .5, 1), pivot); hub.scale.set(.17, .24, .17); hub.position.y = .06;
  return t => {
    U.open.value = .55 + .45 * easeOut(t / .1, 2);
    const q = t - SNAP, mEnd = -26 * SNAP, jolt = q > 0 ? .35 * Math.exp(-q * 24) * Math.sin(q * 70) : 0;
    minute.parent.rotation.y = q < 0 ? -26 * t : mEnd + jolt; hour.parent.rotation.y = q < 0 ? -7 * t + 1.2 : -7 * SNAP + 1.2 + jolt * .6;
    U.flash.value = q >= 0 && q < .05 ? .35 : 0;
    const b = clamp((t - BREAK) / (END - BREAK)); U.brk.value = b;
    const hs = 1 - b * b; pivot.scale.set(hs, hs, hs); pivot.position.y = .1 - b * .1; pivot.visible = hs > .25;
  };
}
