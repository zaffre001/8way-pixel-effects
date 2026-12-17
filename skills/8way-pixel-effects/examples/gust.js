import { THREE, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Gust: long wavy streamlines race forward, curl into hooks at their ends, then the tails pull in and the hooks break apart.
export const info = { title: 'Gust', place: 'caster', cell: 128, frames: 16, fps: 18, loop: false, center: [1.05, .95, 0], time: i => .02 + i * .04 };
const RAD = .135;
export function create(root) {
  const R = rng(3), V = (...a) => new THREE.Vector3(...a);
  const C = { A: rgb(.10, .22, .46), B: rgb(.36, .64, .92), C: rgb(.74, .92, 1.), D: rgb(1., 1., 1.) };
  const lines = [[.4, -.6, .7, 0], [1.2, .15, -.7, .05], [.8, .75, .8, .09], [1.7, -.3, -.8, .13]];
  const ups = [];
  lines.forEach(([y0, z0, tw, delay], li) => {
    const pts = [], L = 2.3 - li * .1, amp = .14 + .06 * R();
    for (let i = 0; i <= 14; i++) { const f = i / 14; pts.push(V(-.45 + f * L, y0 + Math.sin(f * 5 + li) * amp, z0 + Math.cos(f * 4 + li) * amp * .8)); }
    const e = pts[pts.length - 1], cy = Math.cos(tw), cz = Math.sin(tw);
    for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI * 1.6, r = .5 * (1 - i / 16 * .4);
      pts.push(V(e.x + Math.sin(a) * r, e.y + (1 - Math.cos(a)) * r * cy, e.z + (1 - Math.cos(a)) * r * cz)); }
    const U = { ...C, head: { value: 0 }, tail: { value: 0 }, fade: { value: 0 }, seed: { value: li * 3.7 } };
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, RAD, 6), layer(U, /* glsl */`
      uniform float head, tail; varying vec2 q; varying float w, l;
      void main(){ q = uv; float u = uv.x; w = clamp((u - tail) / max(head - tail, .001), 0., 1.); w = (u > head || u < tail) ? 0. : .45 + .55 * w;
        vec3 p = position - normal * ${RAD} * (1. - w); vec4 mv = modelViewMatrix * vec4(p, 1.);
        l = dot(normalize(mat3(modelViewMatrix) * normal), normalize(vec3(-.55, .62, .5))); gl_Position = projectionMatrix * mv; }`, /* glsl */`
      uniform vec3 A, B, C, D; uniform float head, fade, seed; varying vec2 q; varying float w, l;
      void main(){ if (w < .5) discard; float n = vn(vec2(q.x * 26. + seed, seed), vec2(512.));
        if (n < fade * 1.1 - (1. - q.x) * .0 - .05 && fade > 0.) discard;
        float h = (l < 0. ? .12 : l < .45 ? .4 : .7) + smoothstep(head - .12, head, q.x) * .3;
        gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`, { depthWrite: true, side: THREE.FrontSide }));
    m.frustumCulled = false; root.add(m);
    ups.push(t => { const q = t - delay; m.visible = q > 0; U.head.value = easeOut(q / .32, 2) * 1.02; U.tail.value = lerp(0, .6, clamp((q - .18) / .3)) ** 1; U.fade.value = clamp((q - .36) / .24); });
  });
  return t => ups.forEach(u => u(t));
}
