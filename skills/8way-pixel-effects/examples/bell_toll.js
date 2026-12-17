import { THREE, layer, rgb, clamp, lerp, easeOut } from '8way-pixel-effects';
// A golden bell appears overhead, swings and strikes twice, each strike sending out a thick ring of sound.
export const info = { title: 'Bell toll', place: 'caster', cell: 128, frames: 16, fps: 16, loop: false, center: [0, 1.75, 0], time: i => .03 + i * .06 };
const VS = `varying vec3 v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
const FS = `uniform vec3 A, B, C, D; uniform float k; varying vec3 v; void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n;
  float l = dot(n, normalize(vec3(-.55, .62, .50))); float h = l < .12 ? .18 : l < .45 ? .42 : l < .8 ? .66 : .92; gl_FragColor = vec4(ramp(A, B, C, D, clamp(h + k, 0., 1.)), 1.); }`;
const OVS = `void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); m.xyz += normalize(normalMatrix * normal) * .045; gl_Position = projectionMatrix * m; }`;
export function create(root) {
  const U = { A: rgb(.34, .16, .04), B: rgb(.82, .55, .13), C: rgb(1., .82, .33), D: rgb(1., .97, .78), k: { value: 0 } };
  const pts = [[0, 1.05], [.16, 1.02], [.26, .92], [.31, .75], [.34, .5], [.42, .25], [.58, .08], [.62, 0], [.52, .02], [0, .12]].map(([x, y]) => new THREE.Vector2(x, y - 1.05));
  const geo = new THREE.LatheGeometry(pts, 10); geo.computeVertexNormals();
  const pivot = new THREE.Group(); pivot.position.y = 3.0; root.add(pivot);
  const bell = new THREE.Mesh(geo, layer(U, VS, FS, { depthWrite: true, side: THREE.DoubleSide })); bell.renderOrder = 3;
  const line = new THREE.Mesh(geo, layer({ A: U.A }, OVS, `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`, { depthWrite: true, side: THREE.BackSide })); line.renderOrder = 2;
  const clap = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), bell.material); clap.position.y = -1.0; clap.renderOrder = 3;
  pivot.add(bell, line, clap);
  // Two sound rings: horizontal bands that expand from the bell's mouth and break into arcs
  const rings = [.22, .52].map((b, i) => { const R = { ...U, r: { value: 0 }, fade: { value: 0 }, w: { value: .2 } };
    const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64, 1).rotateX(-Math.PI / 2), layer(R, `varying vec2 q; void main(){ q = vec2(atan(position.z, position.x), (length(position.xz) - .93) * 3.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, `
      uniform vec3 A, B, C, D; uniform float fade; varying vec2 q;
      void main(){ float n = vn(vec2(q.x * 1.9, 3.), vec2(12., 99.)); if (n < fade * 1.1) discard; float e = abs(q.y) * 2.;
        gl_FragColor = vec4(ramp(A, B, C, D, clamp(.85 - e * .5 - fade * .4, 0., 1.)), 1.); }`));
    m.renderOrder = 4; m.frustumCulled = false; root.add(m); return { m, R, b }; });
  return t => {
    const app = easeOut(t / .12, 2), sw = Math.sin((t - .1) * 12.5) * .5 * clamp((t - .05) * 8) * (1 - clamp((t - .7) / .3));
    pivot.scale.setScalar(1.35 * Math.max(.01, app * (1 - clamp((t - .85) / .1)))); pivot.rotation.x = sw; pivot.rotation.z = sw * .35;
    U.k.value = Math.max(...rings.map(o => clamp(1 - Math.abs(t - o.b) / .06))) * .3;
    rings.forEach(o => { const q = t - o.b; if (q < 0) { o.m.visible = false; return; } o.m.visible = true; const e = easeOut(q / .45, 2);
      const r = lerp(.7, 1.85, e); o.m.position.y = 1.75 - e * .45; o.m.scale.set(r, 1, r); o.R.fade.value = clamp((q - .15) / .3); if (q > .45) o.m.visible = false; });
  };
}
