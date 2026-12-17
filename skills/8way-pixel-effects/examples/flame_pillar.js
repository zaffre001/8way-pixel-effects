import { THREE, layer, rgb, clamp, easeOut } from '8way-pixel-effects';
// Flame pillar: one broad column of fire shoots up from a flared base, splits into five pointed tongues that twist round it, roars, then burns away from the top.
export const info = { title: 'Flame pillar', place: 'target', cell: 128, frames: 16, fps: 20, loop: false, center: [0, 1.25, 0], time: i => .02 + i * .051 };
const END = .5, NT = 5;
// The column surface: a flared base narrowing upward, ridged by five lobes that twist with height and time
const SURF = /* glsl */`uniform float T, Hgt, grow, fade; varying float y, L, e; varying vec2 w;
  vec4 col(float out_){ y = position.y; float a = atan(position.z, position.x), tw = a - y * 2.6 - T * 9.;
    L = pow(.5 + .5 * cos(${NT}. * tw), 1.6);
    float R = (.66 * (1. - .4 * y) + .16 * exp(-y * 12.)) * (1. - fade * .35), d = smoothstep(.18, .5, y), r = R * mix(.84 + .22 * L, .16 + 1.0 * L, d) + out_;
    vec3 p = vec3(cos(a) * r, y * Hgt * grow, sin(a) * r); vec4 m = modelViewMatrix * vec4(p, 1.);
    e = normalize(mat3(modelViewMatrix) * vec3(cos(a), .35, sin(a))).z; w = m.xy; return projectionMatrix * m; }`;
const CUT = /* glsl */`uniform float fade; varying float y, L, e; varying vec2 w; float cut(float lift){ float top = min(.4 + .6 * pow(L, 2.) + lift, 1.06 - fade * 1.15 + (fbm(w * 1.8) - .5) * .5); return y - top; }`;
export function create(root) {
  const U = { A: rgb(.36, .03, .04), B: rgb(.84, .14, .05), C: rgb(1, .52, .10), D: rgb(1, .92, .55), T: { value: 0 }, Hgt: { value: 3 }, grow: { value: 0 }, fade: { value: 0 } };
  const geo = new THREE.CylinderGeometry(1, 1, 1, 60, 30, true).translate(0, .5, 0);
  const body = new THREE.Mesh(geo, layer(U, SURF + `void main(){ gl_Position = col(0.); }`, CUT + /* glsl */`
    uniform vec3 A, B, C, D;
    void main(){ if (cut(0.) > 0.) discard;
      float g = gl_FrontFacing ? .92 - y * .6 + L * .12 - (1. - max(e, 0.)) * .7 : .4 - y * .1;
      gl_FragColor = vec4(g > .72 ? D : g > .45 ? C : g > .2 ? B : A, 1.); }`, { depthWrite: true }));
  // Solid dark red edge: a slightly fatter back-facing copy behind
  const edge = new THREE.Mesh(geo, layer(U, SURF + `void main(){ gl_Position = col(.08); }`, CUT + `uniform vec3 A; void main(){ if (cut(.035) > 0.) discard; gl_FragColor = vec4(A, 1.); }`, { depthWrite: true, side: THREE.BackSide }));
  body.renderOrder = 3; edge.renderOrder = 2; body.frustumCulled = edge.frustumCulled = false; root.add(edge, body);
  return t => {
    U.T.value = t; U.grow.value = easeOut((t - .02) / .2, 2) * (1 + .05 * Math.sin(t * 40));
    U.Hgt.value = 3.0 - clamp((t - END) / .3) * .6; U.fade.value = clamp((t - END) / .28) * .95;
  };
}
