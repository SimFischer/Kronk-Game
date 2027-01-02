// Besondere Oberflächen für die Figuren. Jede entsteht im Grafikchip aus Ort und Richtung der Oberfläche,
// deshalb braucht es keine Bilder, und einige bewegen sich. p: Ort, n: Richtung, v: Richtung zur Kamera, t: Zeit
import * as THREE from './vendor/three.module.js';

export const hautzeit = { value: 0 };
const WERKZEUG = `
uniform float hautzeit; varying vec3 vHaut; varying vec3 vHautN;
vec3 tHash(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float tRausch(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(tHash(i).x, tHash(i + vec3(1, 0, 0)).x, f.x), mix(tHash(i + vec3(0, 1, 0)).x, tHash(i + vec3(1, 1, 0)).x, f.x), f.y), mix(mix(tHash(i + vec3(0, 0, 1)).x, tHash(i + vec3(1, 0, 1)).x, f.x), mix(tHash(i + vec3(0, 1, 1)).x, tHash(i + vec3(1, 1, 1)).x, f.x), f.y), f.z); }
float tWolke(vec3 p) { return tRausch(p) * .55 + tRausch(p * 2.1 + 7.) * .3 + tRausch(p * 4.3 + 3.) * .15; }
// x: Abstand zum Rand der Zelle, y: Zufallszahl der Zelle
vec2 tZellen(vec3 p) { vec3 i = floor(p), f = fract(p); float a = 9., b = 9., k = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), h = tHash(i + g); float d = length(g + h - f); if (d < a) { b = a; a = d; k = h.z; } else if (d < b) b = d; } return vec2(b - a, k); }
// Flache Koordinaten auf dem Körper, je nachdem, wohin die Fläche zeigt
vec2 tFlach(vec3 p, vec3 n) { return vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y); }
`;
const ARTEN = {
  tiger: `float w = tRausch(p * 3.) * 4.5 + abs(p.x) * 5., s = sin(p.y * 21. + w) + tRausch(p * 6. + 9.) * .7; farbe = mix(vec3(1., .2, .012), vec3(1., .42, .06), tRausch(p * 2.)); farbe = mix(farbe, vec3(.012, .008, .01), smoothstep(.72, .84, s)); rau = .6;`,
  lava: `vec3 q = p + .1 * vec3(tRausch(p * 3.), tRausch(p * 3. + 5.), tRausch(p * 3. + 9.)); float r = tZellen(q * 4.6).x, puls = .55 + .45 * sin(t * 1.7 + tRausch(p * 2.) * 9.); farbe = vec3(.022, .012, .012) * (.7 + tRausch(p * 14.)); float glut = 1. - smoothstep(.02, .17, r); leuchten = mix(vec3(.9, .05, 0.), vec3(1., .5, .05), 1. - smoothstep(0., .07, r)) * glut * (.55 + 1. * puls); rau = .85;`,
  eis: `vec2 z = tZellen(p * 4.2); float k = pow(1. - max(0., dot(n, v)), 2.5); farbe = mix(vec3(.01, .16, .58), vec3(.2, .68, .95), z.y); farbe = mix(vec3(.95, 1., 1.), farbe, smoothstep(.015, .06, z.x)); float blitz = pow(max(0., sin(z.y * 60. + t * 1.3 + dot(n, v) * 7.)), 18.); leuchten = vec3(.3, .7, 1.) * k * .3 + vec3(.9, 1., 1.) * blitz * .45; rau = .16;`,
  drache: `vec2 u = tFlach(p, vHautN) / vec2(.13, .1); float best = 9., zahl = 0.; for (int j = 0; j < 2; j++) { float r = floor(u.y) + float(j), x = u.x + mod(r, 2.) * .5; vec2 d = vec2(fract(x) - .5, (u.y - r) * .62); float l = length(d * vec2(1., 1.)); if (l < .62 && best > 8.) { best = l; zahl = tHash(vec3(floor(x), r, 1.)).x; } } farbe = mix(vec3(.01, .3, .14), vec3(.02, .62, .3), zahl) * (1.25 - best); farbe = mix(farbe, vec3(1., .56, .06), smoothstep(.43, .5, best)); rau = .28;`,
  chamaeleon: `float h = dot(n, v) * 1.05 + tRausch(p * 1.6) * .35 + p.y * .3 + t * .05; vec3 f = .5 + .5 * cos(6.2832 * (h + vec3(0., .36, .68))); farbe = f * f * .75; leuchten = f * f * .22 + pow(1. - max(0., dot(n, v)), 3.) * .25; rau = .18;`,
  galaxie: `float a = tWolke(p * 2. + vec3(t * .06, 0., t * .04)), b = tWolke(p * 3. - vec3(0., t * .05, 5.)); vec3 f = mix(vec3(.012, .006, .06), vec3(.3, .03, .5), smoothstep(.42, .72, a)); f = mix(f, vec3(.9, .1, .45), smoothstep(.56, .8, b) * .75); f = mix(f, vec3(.05, .35, .95), smoothstep(.55, .78, tWolke(p * 2.4 + 30.)) * .8); float s = 0.; for (int j = 0; j < 2; j++) { vec3 q = p * (11. + 8. * float(j)), i = floor(q), h = tHash(i + 3.); float d = length(fract(q) - .25 - .5 * h); s += step(.5, h.x) * smoothstep(.24, .05, d) * (.6 + .45 * sin(t * 3. + h.y * 40.)); } farbe = f * .5; leuchten = f * .5 + vec3(1., .96, .9) * s; rau = .35;`,
  neon: `vec2 u = tFlach(p, vHautN) / .17, i = floor(u), f = fract(u) - .5; float z = tHash(vec3(i, 4.)).x; if (z > .5) f.x = -f.x; float d = min(abs(length(f - .5) - .5), abs(length(f + .5) - .5)), lauf = .5 + .5 * sin(p.y * 7. - t * 3.); vec3 c = mix(vec3(0., .85, 1.), vec3(1., .04, .6), lauf); farbe = vec3(.008, .01, .03); leuchten = c * (smoothstep(.1, .03, d) * 1.1 + smoothstep(.34, .0, d) * .12); rau = .3;`
};
export function besondereHaut(art) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide }); m.userData.besonders = art; m.customProgramCacheKey = () => 'haut-' + art;
  m.onBeforeCompile = s => {
    s.uniforms.hautzeit = hautzeit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHaut; varying vec3 vHautN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHaut = position; vHautN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WERKZEUG).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 p = vHaut, n = normal, v = normalize(vViewPosition), farbe = vec3(1.), leuchten = vec3(0.); float t = hautzeit, rau = .5; ${ARTEN[art]} diffuseColor.rgb = farbe; totalEmissiveRadiance += leuchten; roughnessFactor = rau; }`);
  };
  return m;
}
