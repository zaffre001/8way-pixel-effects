import { THREE, Bits, layer, rgb, clamp, easeOut, rng, lerp } from '8way-pixel-effects';
// Water cannon: three braided strands of water twist forward in a widening cone, burst into a flat torn splash fan at the far end, and shed drops backwards as the stream cuts off.
export const info = { title: 'Water cannon', place: 'caster', cell: 128, frames: 16, fps: 20, loop: false, center: [1.75, .7, 0], time: i => .02 + i * .034 };
const X0 = .3, LEN = 2.2, Y = .95;
export function create(root) {
  const U = { T: { value: 0 }, back: { value: 0 }, tip: { value: 0 }, A: rgb(.02, .14, .32), B: rgb(.07, .44, .80), C: rgb(.38, .80, .98), D: rgb(.90, 1., 1.) };
  // Strand j: a tube twisting round the axis; both the twist radius and the tube grow toward the tip
  const strandVS = (j, o) => /* glsl */`uniform float T, back, tip; varying vec3 v, w; void main(){ vec3 p = position; float u = p.x, x = mix(back, tip, u), g = (x - ${X0.toFixed(2)}) / ${LEN.toFixed(2)};
    float th = ${(j * 2.094).toFixed(3)} + g * 7.5 - T * 40., off = .05 + .36 * g, rt = .085 + .1 * g + ${o};
    vec2 c = off * vec2(cos(th), sin(th)); p.yz = c + p.yz * rt; p.x = x; w = p; vec4 m = modelViewMatrix * vec4(p, 1.); v = m.xyz; gl_Position = projectionMatrix * m; }`;
  const FS = /* glsl */`uniform float T; uniform vec3 A, B, C, D; varying vec3 v, w;
    void main(){ vec3 n = normalize(cross(dFdx(v), dFdy(v))); if (n.z < 0.) n = -n; float l = dot(n, normalize(vec3(-.55, .62, .5)));
      float h = l < .1 ? .14 : l < .45 ? .4 : l < .8 ? .64 : .88; h += step(.7, fbm(vec2(w.x * 3. - T * 14., atan(w.y, w.z)))) * .2;
      gl_FragColor = vec4(ramp(A, B, C, D, clamp(h, 0., 1.)), 1.); }`;
  const LINE = `uniform vec3 A; void main(){ gl_FragColor = vec4(A * .6, 1.); }`;
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 40, true).rotateZ(-Math.PI / 2).translate(.5, 0, 0);
  const stream = new THREE.Group(); stream.position.y = Y; root.add(stream);
  for (let j = 0; j < 3; j++) stream.add(new THREE.Mesh(cyl, layer(U, strandVS(j, '0.'), FS, { depthWrite: true })), new THREE.Mesh(cyl, layer(U, strandVS(j, '.035'), LINE, { depthWrite: true, side: THREE.BackSide })));
  // Splash fan: a flat sector lying almost level, opening forward from the tip, torn into fingers as it spreads
  const FU = { ...U, open: { value: 0 }, tear: { value: 0 } };
  const fan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 48), layer(FU, /* glsl */`uniform float open; varying vec2 q; void main(){ q = uv; float r = mix(.1, 1.15, uv.x) * open, a = (uv.y - .5) * 2.7;
      vec3 p = vec3(cos(a) * r, .12 * r * sin(a * 3.), sin(a) * r * 1.1); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, /* glsl */`
    uniform float tear; uniform vec3 A, B, C, D; varying vec2 q;
    void main(){ float n = vn(vec2(q.y * 15., 0.), vec2(512.)), m = vn(vec2(q.y * 15., q.x * 3.), vec2(512.));
      float f = n * 1.4 + m * .3 - .55 - q.x * (.15 + tear * .9) - tear * .4; if (f < .1) discard;
      gl_FragColor = vec4(ramp(A, B, C, D, f < .18 ? .12 : q.x > .7 || m > .62 ? .92 : n > .55 ? .66 : .42), 1.); }`, { depthWrite: true }));
  root.add(fan);
  // Drops peeling off the strands and flying back toward the caster
  const R = rng(7), V = (...a) => new THREE.Vector3(...a), RR = (a, b) => a + (b - a) * R();
  const drops = Array.from({ length: 12 }, (_, i) => { const g = RR(.25, .95), a = RR(0, 6.28), b = .06 + i * .026, v = V(RR(-1.6, -.8), RR(.4, 1.2), Math.cos(a) * RR(.6, 1.1)), s = RR(.07, .1);
    return t => { const q = t - b, n = q / .26, x = X0 + LEN * g; if (q < 0 || n > 1 || x > U.tip.value || x < U.back.value) return null; const off = .2 + .45 * g;
      const p = V(x, Y + Math.sin(a) * off, Math.cos(a) * off).addScaledVector(v, q); p.y -= 4 * q * q; return { p, v: V(v.x, v.y - 8 * q, v.z), s: s * (1 - n * .4), len: s * (1.8 - n * .6), heat: .8 - n * .4 }; }; });
  // Fan fingers flung outward when it tears
  for (let i = 0; i < 6; i++) { const a = RR(-1.4, 1.4), k = RR(.6, 1.1), v = V(Math.cos(a) * k, RR(.1, .8), Math.sin(a) * k * 1.1), s = RR(.08, .13), b = .29 + RR(0, .05);
    drops.push(t => { const q = t - b, n = q / .26; if (q < 0 || n > 1) return null; const p = fan.position.clone().add(V(Math.cos(a) * .8 * k, 0, Math.sin(a) * .9 * k)).addScaledVector(v, q); p.y -= 4 * q * q;
      return { p, v: V(v.x, v.y - 8 * q, v.z), s: s * (1 - n * .4), len: s * 2.4, heat: .9 - n * .4 }; }); }
  const B = new Bits(root, drops, U, new THREE.IcosahedronGeometry(1, 1));
  root.traverse(o => { o.frustumCulled = false; if (o.isMesh) o.renderOrder = 3; });
  return t => { U.T.value = t;
    const g = easeOut(t / .14, 2), cut = clamp((t - .27) / .14), tip = X0 + LEN * g;
    U.tip.value = tip; U.back.value = X0 + LEN * easeOut(cut, 1.5); stream.visible = cut < .96;
    const f = t - .09; fan.visible = f > 0 && t < .4; fan.position.set(X0 + LEN - .05, Y, 0); FU.open.value = lerp(.35, 1., easeOut(f / .14, 2)) * (1 + clamp(f - .2) * 1.2); FU.tear.value = clamp((t - .26) / .2);
    B.update(t); };
}
