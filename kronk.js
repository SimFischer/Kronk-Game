// Kronk, das Schulmaskottchen: die Körperform aller Figuren im Spiel. Nachgebaut nach den Zeichnungen eines Kollegen, mit seiner Erlaubnis. Farben und Kleidung stehen in figur.js.
import * as THREE from './vendor/three.module.js';

const PI = Math.PI;
export const KRONKFARBEN = { rot: 0xd5342c, weiss: 0xffffff, pupille: 0x0d0d10 };
// ---- Umriss: großer Kopf, schmaler Hals, schlanker Bauch. [Radius, Höhe] ----
const UMRISS = new THREE.SplineCurve([[0.001, 0.34], [0.17, 0.37], [0.31, 0.49], [0.385, 0.68], [0.375, 0.86], [0.305, 1.03], [0.26, 1.17], [0.3, 1.32], [0.345, 1.47], [0.325, 1.63], [0.22, 1.77], [0.1, 1.825], [0.001, 1.84]].map(p => new THREE.Vector2(...p))).getPoints(90);
export const UNTEN = 0.34, HOCH = 1.5, AUGE = 1.5;
export const umfang = y => { for (let i = 1; i < UMRISS.length; i++) if (y <= UMRISS[i].y) { const a = UMRISS[i - 1], b = UMRISS[i]; return Math.max(0, a.x + (b.x - a.x) * Math.max(0, y - a.y) / (b.y - a.y || 1)); } return 0; };
// Der Rumpf ist nach hinten gestreckt, der Kopf sitzt vorn darüber
const rumpf = y => { const t = Math.max(0, Math.min(1, (1.25 - y) / 0.45)); return t * t * (3 - 2 * t); };
// Punkt auf der Haut: w = 0 zeigt nach vorn ins Gesicht, positiv nach rechts
export const aufHaut = (w, y, ab = 0) => { const r = umfang(y) + ab, t = rumpf(y); return [Math.sin(w) * r, y, -Math.cos(w) * r * (1 + 0.2 * t) + 0.07 * t]; };
// Eine gewölbte Scheibe, die sich an den Körper schmiegt
export function anschmiegen(b, h, y0, ab, wulst, { R = 10, W = 40, zacken = 0 } = {}) {
  const pos = [], idx = [], hoch = s => Math.sign(s) * Math.abs(s) ** 0.9;
  for (let r = 0; r <= R; r++) for (let i = 0; i < W; i++) { const a = i / W * PI * 2, q = r / R * (1 - zacken * (i % 2)); pos.push(...aufHaut(hoch(Math.cos(a)) * b * q, y0 + hoch(Math.sin(a)) * h * q, ab + wulst * Math.sqrt(Math.max(0, 1 - (r / R) ** 5)) - (r === R ? 0.03 : 0))); }
  for (let r = 0; r < R; r++) for (let i = 0; i < W; i++) { const a = r * W + i, b2 = r * W + (i + 1) % W, c = a + W, d = b2 + W; idx.push(a, b2, c, b2, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const fest = n => { const x = Math.sin(n * 91.7 + 1.3) * 43758.5; return x - Math.floor(x); };
// Viele kleine Teile zu einem Netz zusammenlegen, damit das iPad nur einmal zeichnet
function verbinde(teile) {
  const pos = [], nor = []; teile.forEach(t => { const g = t.index ? t.toNonIndexed() : t; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// Eine Feder: flacher Kegel, dessen Spitze in die angegebene Richtung zeigt
function feder(ort, richtung, r, l, n) { const g = new THREE.ConeGeometry(r, l, n); g.scale(1, 1, 0.5); g.translate(0, l * 0.3, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...richtung).normalize())); g.translate(...ort); return g; }

// Alle Formen in drei Feinheiten: 0 eigene Figur, 1 Gegner, 2 Publikum
const vorrat = [];
export function kronkform(stufe = 0) {
  if (vorrat[stufe]) return vorrat[stufe];
  const [hoehe, rund, R, W, kugel, ecken] = [[40, 36, 10, 44, 18, 6], [20, 18, 5, 26, 10, 4], [8, 8, 2, 12, 5, 3]][stufe];
  const leib = new THREE.LatheGeometry(Array.from({ length: hoehe + 1 }, (_, i) => { const y = UNTEN + HOCH * (1 - Math.cos(PI * i / hoehe)) / 2; return new THREE.Vector2(Math.max(0.0001, umfang(y)), y); }), rund), p = leib.attributes.position, uv = leib.attributes.uv;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = rumpf(y); uv.setY(i, (y - UNTEN) / HOCH); p.setZ(i, p.getZ(i) * (1 + 0.2 * t) + 0.07 * t); } leib.computeVertexNormals();
  const bauch = anschmiegen(1.5, 0.33, 0.73, 0.01, 0.018, { R, W, zacken: 0.1 });
  // Federn liegen an, nur die Spitzen stehen etwas ab: struppig, aber nicht stachelig
  const federn = []; if (!stufe) [[1.22, 5, 0.5], [1.04, 6, 0.42], [0.86, 6, 0.36]].forEach(([y, n, b], r) => { for (let i = 0; i < n; i++) { const w = PI + (i - (n - 1) / 2) * b, [x, , z] = aufHaut(w, y, -0.015); federn.push(feder([x, y, z], [Math.sin(w) * 0.34, -1, -Math.cos(w) * 0.34], 0.085, 0.2 + fest(r * 9 + i) * 0.05, ecken)); } });
  const schopf = []; for (let i = 0; i < (stufe ? 4 : 7); i++) { const w = -0.25 + i * (stufe ? 0.5 : 0.27), x = (fest(i + 2) - 0.5) * 0.14; schopf.push(feder([x, 1.5 + Math.cos(w) * 0.31, Math.sin(w) * 0.32], [x * 2, Math.cos(w) * 0.8 + 0.1, Math.sin(w) + 0.6], 0.07, 0.19, ecken)); }
  const schwanz = [-1, 1].map(s => { const g = new THREE.CapsuleGeometry(0.1, 0.42, 3, Math.max(6, kugel / 2)); g.scale(1, 1, 0.42); g.rotateX(PI / 2 - 0.3); g.rotateY(s * 0.2); g.translate(s * 0.09, 0.72, 0.66); return g; });
  const kugelform = (r, x, y, z, sx, sy, sz, dreh) => { const g = new THREE.SphereGeometry(r, kugel, Math.ceil(kugel * 0.7)); g.scale(sx, sy, sz); g.rotateY(dreh); g.translate(x, y, z); return g; };
  const { augen, pupillen } = gesicht(stufe, 'normal');
  const fluegel = new THREE.SphereGeometry(0.2, kugel, Math.ceil(kugel * 0.7)); { const q = fluegel.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / 0.2; q.setXYZ(i, q.getX(i) * 0.36, y * 0.29 - 0.2, q.getZ(i) * (0.95 + y * 0.3) + 0.04 - y * 0.04); } fluegel.computeVertexNormals(); }
  const spitzen = stufe > 1 ? [] : [-0.04, 0.05, 0.14].map((z, i) => feder([0, -0.36 + i * 0.05, z], [0, -1, 0.4], 0.055, 0.2, ecken));
  const bein = new THREE.CylinderGeometry(0.042, 0.046, 0.34, Math.max(5, kugel / 2)); bein.translate(0, -0.24, 0);
  const zeh = (l, w, z) => { const g = new THREE.CapsuleGeometry(0.046, l, 2, Math.max(5, kugel / 2)); g.scale(1, 1, 0.75); g.rotateX(PI / 2); g.translate(0, 0, z); g.rotateY(w); g.translate(0, -0.422, 0); return g; };
  const glied = (oben, lang) => { const g = new THREE.CylinderGeometry(0.044, 0.044, lang, Math.max(5, kugel / 2)); g.translate(0, oben - lang / 2, 0); return g; }, gelenkkugel = new THREE.SphereGeometry(0.046, 10, 8);
  const schnabel = l => { const g = new THREE.LatheGeometry([[0.11, 0], [0.1, 0.18], [0.072, 0.52], [0.05, 0.86], [0.032, 0.97], [0.001, 1]].map(([r, y]) => new THREE.Vector2(r, y * l)), Math.max(6, kugel)); g.rotateX(-PI / 2); g.scale(0.74, 1, 1); return g; };
  return vorrat[stufe] = { leib, bauch, federn: federn.length ? verbinde(federn) : null, schopf: verbinde(schopf), schwanz: verbinde(schwanz), augen, pupillen, fluegel: verbinde([fluegel, ...spitzen]), bein: stufe > 1 ? new THREE.BoxGeometry(0.1, 0.46, 0.1).translate(0, -0.23, 0) : verbinde([bein, zeh(0.06, 0, 0.06), ...[-0.5, 0, 0.5].map(w => zeh(0.17, w, -0.11))]), ober: verbinde([glied(0, KNIE)]), unter: verbinde([gelenkkugel, glied(0, KNOECHEL)]), fuss: verbinde([zeh(0.06, 0, 0.06), ...[-0.5, 0, 0.5].map(w => zeh(0.17, w, -0.11))]).translate(0, 0.422, 0), oben: schnabel(0.74), unten: schnabel(0.68) };
}
// Augen für drei Stimmungen: normal, weit (erschrocken: viel Weiß, kleine Pupillen) und froh (zwei lachende Bögen)
const blicke = {};
export function gesicht(stufe, blick) {
  return blicke[stufe + blick] ||= (() => {
    const fein = [18, 10, 5][stufe], [gross, klein] = blick === 'weit' ? [1.3, 0.62] : [1, 1], augen = [], pupillen = [], kugelform = (r, x, y, z, sy, sz, dreh) => { const g = new THREE.SphereGeometry(r, fein, Math.ceil(fein * 0.7)); g.scale(1, sy, sz); g.rotateY(dreh); g.translate(x, y, z); return g; };
    [-1, 1].forEach(s => {
      const [x, , z] = aufHaut(s * 0.5, AUGE, -0.02), [u, , v] = aufHaut(s * 0.44, AUGE, blick === 'weit' ? 0.062 : 0.048); pupillen.push(kugelform(0.068 * klein, u, AUGE - 0.01, v, 1.25, 0.4, -s * 0.44));
      if (blick === 'froh') { const [a, , b] = aufHaut(s * 0.48, AUGE, 0.02), g = new THREE.TorusGeometry(0.105, 0.034, 8, 16, PI); g.rotateY(-s * 0.48); g.translate(a, AUGE - 0.05, b); augen.push(g); } else augen.push(kugelform(0.155 * gross, x, AUGE, z, 1.12, 0.5, -s * 0.5));
    });
    return { augen: verbinde(augen), pupillen: verbinde(pupillen) };
  })();
}
export const KNIE = 0.235, KNOECHEL = 0.187; // Länge von Ober- und Unterschenkel
export const SCHNABEL = { oben: [0, 1.4, -0.27], unten: [0, 1.345, -0.265] };
export const klappe = w => Math.max(0.09, Math.min(0.4, 0.05 + w * 0.15));
export const SCHULTER = [0.315, 1.02, 0.05], HUEFTE = [0.15, 0.46, 0.05];
// Ruhig liegen die Flügel an, erst beim Jubeln gehen sie ganz auf
export const schwinge = w => Math.max(0, w * 1.08 - 0.2);
