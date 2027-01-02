// Kronk, das Schulmaskottchen, als 3D-Figur. Nachgebaut nach den Zeichnungen in bilder/. Er steckt im selben Gerüst wie die anderen Figuren und macht deshalb jede Bewegung mit.
import * as THREE from './vendor/three.module.js';

const SCHWARZ = 0x2b2a31, ROT = 0xd5342c, P = Math.PI;
const mat = (f, rau = 0.5) => new THREE.MeshStandardMaterial({ color: f, roughness: rau, side: THREE.DoubleSide });
const fest = n => { const x = Math.sin(n * 91.7 + 1.3) * 43758.5; return x - Math.floor(x); };
const profil = (punkte, fein = 30, rund = 36) => new THREE.LatheGeometry(new THREE.SplineCurve(punkte.map(p => new THREE.Vector2(...p))).getPoints(fein), rund);
// Viele kleine Teile zu einem Netz zusammenlegen, damit das iPad nur einmal zeichnet
function verbinde(teile) {
  const pos = [], nor = []; teile.forEach(t => { const g = t.index ? t.toNonIndexed() : t; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
const LEIB = [[0.001, 0.3], [0.26, 0.33], [0.46, 0.46], [0.57, 0.7], [0.56, 0.92], [0.49, 1.12], [0.47, 1.3], [0.45, 1.5], [0.35, 1.7], [0.18, 1.8], [0.001, 1.83]];
const breite = y => { for (let i = 1; i < LEIB.length; i++) if (y <= LEIB[i][1]) { const [a, b] = [LEIB[i - 1], LEIB[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 0; };
// Eine Feder: flacher Kegel, dessen Spitze in die angegebene Richtung zeigt
function feder(ort, richtung, r, l) { const g = new THREE.ConeGeometry(r, l, 6); g.scale(1, 1, 0.55); g.translate(0, l * 0.3, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...richtung).normalize())); g.translate(...ort); return g; }

let vorrat = null;
function baue() {
  const leib = profil(LEIB), p = leib.attributes.position, uv = leib.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - 0.3) / 1.53);
  // Weißer Bauch mit zackigem Federrand
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const k = c.getContext('2d'); k.fillStyle = '#2b2a31'; k.fillRect(0, 0, 1024, 512); k.fillStyle = '#ffffff'; k.beginPath();
  for (let i = 0; i < 44; i++) { const w = i / 44 * P * 2, oben = Math.sin(w) < 0, q = i % 2 ? 1 : oben ? 0.84 : 0.93; k.lineTo(512 + Math.cos(w) * 335 * q, 368 + Math.sin(w) * 150 * q); } k.closePath(); k.fill();
  const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4;
  // Struppiges Gefieder an Rücken und Seiten
  const ruecken = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const y = 0.78 + r * 0.17, w = P + (i - 3 + (r % 2) / 2) * (0.27 + r * 0.05), b = breite(y); ruecken.push(feder([Math.sin(w) * b, y, -Math.cos(w) * b], [Math.sin(w) * 0.75, -0.8, -Math.cos(w) * 0.75], 0.1, 0.2 + fest(r * 9 + i) * 0.07)); }
  const schopf = []; for (let i = 0; i < 9; i++) { const w = -0.55 + i * 0.3, x = (fest(i) - 0.5) * 0.16; schopf.push(feder([x, 1.4 + Math.cos(w) * 0.4, Math.sin(w) * 0.43], [x * 2, Math.cos(w) + 0.15, Math.sin(w) + 0.55], 0.09, 0.24)); }
  const schwanz = [-1, 1].map(s => { const g = new THREE.CapsuleGeometry(0.14, 0.5, 5, 12); g.scale(1, 1, 0.45); g.rotateX(P / 2 - 0.25); g.rotateY(s * 0.24); g.translate(s * 0.12, 0.62, 0.72); return g; });
  const fluegel = new THREE.SphereGeometry(0.2, 16, 12); { const q = fluegel.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / 0.2; q.setXYZ(i, q.getX(i) * 0.5, y * 0.36 - 0.27, q.getZ(i) * (1.25 + y * 0.35)); } fluegel.computeVertexNormals(); }
  const spitzen = [-0.1, 0.02, 0.13].map((z, i) => feder([0, -0.5 + i * 0.05, z], [0, -1, 0.35], 0.075, 0.24));
  const bein = new THREE.CylinderGeometry(0.055, 0.06, 0.34, 10); bein.translate(0, -0.22, 0);
  const zehen = [-0.5, 0, 0.5].map(w => { const g = new THREE.CapsuleGeometry(0.055, 0.2, 4, 10); g.scale(1, 1, 0.75); g.rotateX(P / 2); g.translate(0, 0, -0.13); g.rotateY(-w); g.translate(0, -0.415, 0); return g; }), ferse = new THREE.CapsuleGeometry(0.05, 0.07, 4, 8); ferse.rotateX(P / 2); ferse.translate(0, -0.415, 0.07);
  const schnabel = l => { const g = profil([[0.13, 0], [0.115, l * 0.2], [0.078, l * 0.55], [0.05, l * 0.9], [0.03, l * 0.98], [0.001, l]], 18, 16); g.rotateX(-P / 2); g.scale(0.78, 1, 1); return g; };
  return { leib, haut: new THREE.MeshStandardMaterial({ map: bild, roughness: 0.55 }), schwarz: mat(SCHWARZ, 0.55), rot: mat(ROT, 0.38), weiss: mat(0xffffff, 0.4), pupille: mat(0x0c0c0e, 0.25), federn: verbinde(ruecken), schopf: verbinde(schopf), schwanz: verbinde(schwanz), fluegel: verbinde([fluegel, ...spitzen]), bein: verbinde([bein, ferse, ...zehen]), oben: schnabel(0.84), unten: schnabel(0.78), auge: new THREE.SphereGeometry(0.2, 20, 16), punkt: new THREE.SphereGeometry(0.09, 14, 12) };
}

// Setzt Kronks Teile in eine Figur ein. Alle Kronks teilen sich Formen und Farben
export function baueKronk(v) {
  const t = vorrat ||= baue(), rumpf = new THREE.Group(), lose = [rumpf];
  const netz = (geo, m, g = rumpf, schatten = true) => { const n = new THREE.Mesh(geo, m); n.castShadow = schatten; g.add(n); return n; };
  netz(t.leib, t.haut); netz(t.federn, t.schwarz, rumpf, false); const schopf = netz(t.schopf, t.schwarz), schwanz = netz(t.schwanz, t.schwarz);
  [-1, 1].forEach(s => { const a = netz(t.auge, t.weiss, rumpf, false); a.position.set(s * 0.19, 1.4, -0.37); a.scale.set(1, 1.1, 0.6); a.rotation.y = -s * 0.42; const q = netz(t.punkt, t.pupille, rumpf, false); q.position.set(s * 0.165, 1.39, -0.475); q.scale.set(1, 1.25, 0.45); q.rotation.y = -s * 0.3; });
  const oben = netz(t.oben, t.rot), unten = netz(t.unten, t.rot); oben.position.set(0, 1.17, -0.4); unten.position.set(0, 1.11, -0.4); unten.scale.set(0.9, 0.72, 1);
  const [aL, aR, bL, bR] = v.glieder.map(m => m.parent); v.koerper.add(rumpf);
  [aL, aR].forEach(a => lose.push(netz(t.fluegel, t.schwarz, a))); [bL, bR].forEach((b, i) => { const n = netz(t.bein, t.rot, b); n.position.x = i ? -0.05 : 0.05; lose.push(n); });
  return { zeige: an => lose.forEach(o => { o.visible = an; }), schopf, schwanz, schnabel: w => { const a = Math.max(0.1, Math.min(0.42, 0.06 + w * 0.15)); oben.rotation.x = a; unten.rotation.x = -a * 0.9; } };
}
