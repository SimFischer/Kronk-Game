// Spielfigur, Kleidung und Jubelposen. Alles entsteht im Code, es gibt keine Modelldateien dafür.
import * as THREE from './vendor/three.module.js';
import { SCHRANK, GOLDHUT, pruefeStil } from './stil.js?v=35';
import { besondereHaut } from './oberflaechen.js?v=35';
import { erweitere } from './zubehoer.js?v=35';
import { KNIE, KNOECHEL, kronkform, KRONKFARBEN, SCHNABEL, SCHULTER, HUEFTE, AUGE, umfang, aufHaut, anschmiegen, klappe, schwinge } from './kronk.js?v=35';

const TINTE = 0x1c2350, GOLD = 0xffc81f, css = f => '#' + f.toString(16).padStart(6, '0');
// ---- Werkzeuge ----
const leinwand = (b, h, male) => { const c = document.createElement('canvas'); c.width = b; c.height = h; male(c.getContext('2d'), b, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// Glanzbilder (Matcaps): Metall und Glas, ohne teure Spiegelungen zu rechnen
const glanzbilder = {};
const GLANZ = { gold: ['#fff6c8', '#ffcf3a', '#d98a08', '#7a4300'], silber: ['#ffffff', '#dde2e9', '#8a929f', '#2f3440'], glas: ['#8fa4d8', '#2b3157', '#12142a', '#05060f'], rubin: ['#ffd0dc', '#ff3d6e', '#b00b3c', '#4d001a'], saphir: ['#d5efff', '#3aa9ee', '#0d55b0', '#04214f'], smaragd: ['#d8ffe9', '#35d987', '#0b8a4a', '#02401f'] };
function glanz(art) {
  return glanzbilder[art] ||= leinwand(256, 256, (k, b) => {
    const f = GLANZ[art], g = k.createRadialGradient(96, 76, 6, 128, 128, 132); f.forEach((c, i) => g.addColorStop([0, 0.38, 0.76, 1][i], c)); k.fillStyle = g; k.fillRect(0, 0, b, b);
    const u = k.createLinearGradient(0, 150, 0, 235); u.addColorStop(0, 'rgb(255 255 255 / 0)'); u.addColorStop(0.55, `rgb(255 255 255 / ${art === 'glas' ? 0.12 : 0.42})`); u.addColorStop(1, 'rgb(255 255 255 / 0)'); k.fillStyle = u; k.fillRect(0, 0, b, b); // Widerschein von unten
    k.fillStyle = 'rgb(255 255 255 / .9)'; k.beginPath(); k.ellipse(88, 62, 24, 13, -0.6, 0, 7); k.fill();
  });
}
const metall = art => new THREE.MeshMatcapMaterial({ matcap: glanz(art), side: THREE.DoubleSide });
const lack = (farbe, rau = 0.42, map = null) => new THREE.MeshStandardMaterial({ color: map ? 0xffffff : farbe, map, roughness: rau, side: THREE.DoubleSide });
const stoffart = f => f?.isMaterial ? f : typeof f === 'string' ? metall(f) : lack(f);
function teil(g, geo, f, x = 0, y = 0, z = 0, schatten = false) { const m = new THREE.Mesh(geo, stoffart(f)); m.position.set(x, y, z); m.castShadow = schatten; g.add(m); return m; }
// Drehkörper mit weichem Profil aus wenigen Punkten [Radius, Höhe]
const dreh = (punkte, fein = 28, rund = 36) => new THREE.LatheGeometry(new THREE.SplineCurve(punkte.map(p => new THREE.Vector2(...p))).getPoints(fein), rund);
const kugel = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b), ring = (r, d, bogen = Math.PI * 2) => new THREE.TorusGeometry(r, d, 10, 40, bogen);
const dick = (form, tiefe, rand = 0.018) => { const g = new THREE.ExtrudeGeometry(form, { depth: tiefe, bevelEnabled: true, bevelThickness: rand, bevelSize: rand, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -tiefe / 2); return g; };
function sternform(r, innen = 0.52) { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5, q = i % 2 ? r * innen : r; f[i ? 'lineTo' : 'moveTo'](Math.sin(w) * q, Math.cos(w) * q); } f.closePath(); return f; }
function herzform(r) { const f = new THREE.Shape(); f.moveTo(0, -r); f.bezierCurveTo(-r * 0.5, -r * 0.5, -r * 1.15, -r * 0.1, -r * 1.05, r * 0.42); f.bezierCurveTo(-r * 0.95, r * 0.95, -r * 0.2, r * 0.95, 0, r * 0.42); f.bezierCurveTo(r * 0.2, r * 0.95, r * 0.95, r * 0.95, r * 1.05, r * 0.42); f.bezierCurveTo(r * 1.15, -r * 0.1, r * 0.5, -r * 0.5, 0, -r); return f; }
const rohr = (punkte, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map(p => new THREE.Vector3(...p))), n, r, 10);

// ---- Kronk: die Formen kommen aus kronk.js, hier bekommt er Gelenke und Farben ----
const fuelle = (f, rau = 0.5) => new THREE.MeshStandardMaterial({ color: f, roughness: rau, side: THREE.DoubleSide });
const rotstoff = fuelle(KRONKFARBEN.rot, 0.38), weiss = fuelle(KRONKFARBEN.weiss), pupille = fuelle(KRONKFARBEN.pupille, 0.25);
export function baueFigur(farbe, fein = 0) {
  const t = kronkform(fein), aussen = new THREE.Group(), seele = new THREE.Group(), g = new THREE.Group(), haut = fuelle(farbe); aussen.add(seele); seele.add(g); // seele: hier setzen die Gefühle an (gefuehl.js)
  const netz = (geo, mat, [x, y, z] = [0, 0, 0], e = g, schatten = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = schatten; e.add(m); return m; };
  const leib = netz(t.leib, haut), bauch = netz(t.bauch, weiss, undefined, g, false), schopf = netz(t.schopf, haut), schwanz = netz(t.schwanz, haut), federn = t.federn ? netz(t.federn, haut, undefined, g, false) : new THREE.Mesh(); const augen = netz(t.augen, weiss, undefined, g, false), pupillen = netz(t.pupillen, pupille, undefined, g, false);
  const oben = netz(t.oben, rotstoff, SCHNABEL.oben), unten = netz(t.unten, rotstoff, SCHNABEL.unten); unten.scale.set(0.9, 0.7, 1);
  const gelenk = ([x, y, z], s) => { const o = new THREE.Group(); o.position.set(s * x, y, z); g.add(o); return o; };
  const arme = [-1, 1].map(s => { const o = gelenk(SCHULTER, s); o.userData.s = s; return o; }), fluegel = arme.map(o => netz(t.fluegel, haut, undefined, o)), beine = [-1, 1].map(s => gelenk(HUEFTE, s));
  // Nur die eigene Figur hat Knie und Füße zum Beugen, allen anderen genügt ein Bein aus einem Stück
  const knie = [], fuesse = []; beine.forEach((o, i) => { if (fein) return netz(t.bein, rotstoff, undefined, o); netz(t.ober, rotstoff, undefined, o); const u = knie[i] = new THREE.Group(), f = fuesse[i] = new THREE.Group(); u.position.y = -KNIE; o.add(u); netz(t.unter, rotstoff, undefined, u); f.position.y = -KNOECHEL; u.add(f); netz(t.fuss, rotstoff, undefined, f); });
  const bein = (i, huefte, beuge = 0, fuss = 0) => { beine[i].rotation.x = huefte; if (fein) return; knie[i].rotation.x = beuge; fuesse[i].rotation.x = fuss; };
  aussen.userData = { koerper: g, seele, augen, pupillen, stufe: fein, haut, leib, bauch, schopf, schwanz, beweglich: [oben, unten, ...arme, ...beine], gefieder: [schopf, schwanz, federn, ...fluegel], arme: w => { arme.forEach(a => { a.rotation.set(0, 0, a.userData.s * schwinge(w)); }); const k = klappe(w); oben.rotation.x = k; unten.rotation.x = -k * 0.9; }, beine: w => { bein(0, w, Math.min(0, w)); bein(1, -w, Math.min(0, -w)); }, bein, gelenkig: !fein, schwingen: arme }; // beim Laufen beugt sich das hintere Knie
  aussen.userData.arme(0.3); return aussen;
}

// ---- Muster: auf ein Bild gemalt, das einmal um den Körper reicht. Mitte = vorn ----
const B = 1024, H = 512;
function stern2(k, x, y, r, dreh = 0) { k.beginPath(); for (let i = 0; i < 10; i++) { const w = dreh + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; k[i ? 'lineTo' : 'moveTo'](x + Math.sin(w) * q, y - Math.cos(w) * q); } k.closePath(); k.fill(); }
const fest = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }; // immer dieselbe Streuung
const MALE = [null,
  (k, a) => { k.fillStyle = a; for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { k.beginPath(); k.ellipse((i + (r % 2) / 2) * B / 8, 42 + r * 86, 27, 25, 0, 0, 7); k.fill(); } },
  (k, a) => { k.fillStyle = a; for (let r = 0; r < 5; r++) k.fillRect(0, 34 + r * 98, B, 44); },
  (k, a) => { k.fillStyle = a; for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) stern2(k, (i + (r % 2) / 2) * B / 7, 56 + r * 100, r % 2 ? 26 : 36, r * 0.3); },
  (k, a) => { k.fillStyle = a; k.beginPath(); k.ellipse(B / 2, H * 0.78, 150, 190, 0, 0, 7); k.fill(); },
  (k, a) => { k.strokeStyle = a; k.lineWidth = 26; k.lineJoin = 'round'; for (let r = 0; r < 4; r++) { k.beginPath(); for (let i = -1; i <= 25; i++) k.lineTo(i * B / 24, 70 + r * 122 + (i % 2 ? 26 : -26)); k.stroke(); } },
  (k, a) => { k.fillStyle = a; k.globalAlpha = 0.55; for (let i = 0; i < 12; i += 2) k.fillRect(i * B / 12, 0, B / 12, H); for (let i = 0; i < 6; i += 2) k.fillRect(0, i * H / 6, B, H / 6); k.globalAlpha = 1; },
  (k, a) => { const g = k.createLinearGradient(0, 40, 0, H - 60); g.addColorStop(0, 'rgb(0 0 0 / 0)'); k.fillStyle = a; k.globalCompositeOperation = 'source-over'; for (let y = 0; y < H; y += 2) { const t = Math.max(0, Math.min(1, (y - 110) / 300)); k.globalAlpha = t * t * (3 - 2 * t); k.fillRect(0, y, B, 2); } k.globalAlpha = 1; },
  (k, a) => { k.fillStyle = a; for (let n = 0; n < 21; n++) { const r = Math.floor(n / 7), x = (n % 7 + (r % 2) / 2 + fest(n * 13) * 0.4) * B / 7, y = 80 + r * 165 + fest(n * 5) * 60; [x, x - B, x + B].forEach(m => { for (let j = 0; j < 4; j++) { k.beginPath(); k.ellipse(m + (fest(n * 9 + j) - 0.5) * 66, y + (fest(n * 7 + j) - 0.5) * 46, 26 + fest(n + j) * 20, 20 + fest(n * 3 + j) * 16, fest(j) * 3, 0, 7); k.fill(); } }); } },
  k => { const g = k.createLinearGradient(0, 0, 0, H); [[0, '#1a1146'], [0.35, '#4a2aa8'], [0.62, '#c03aa8'], [1, '#1d4fc0']].forEach(x => g.addColorStop(...x)); k.fillStyle = g; k.fillRect(0, 0, B, H); for (let n = 0; n < 130; n++) { k.globalAlpha = 0.5 + fest(n) * 0.5; k.fillStyle = n % 5 ? '#fff' : '#ffe38a'; const r = 2 + fest(n * 5) * 4; k.beginPath(); k.arc(fest(n * 3) * B, fest(n * 11) * H, r, 0, 7); k.fill(); } k.globalAlpha = 1; k.fillStyle = '#fff3b0'; for (let n = 0; n < 9; n++) stern2(k, (n + 0.5) * B / 9, 60 + fest(n * 17) * 400, 15 + fest(n) * 9); },
  k => { ['#e8344e', '#ff8a2b', '#ffd02e', '#35c987', '#2f9df0', '#8a4fe0'].forEach((f, i) => { k.fillStyle = f; k.fillRect(0, i * H / 6, B, H / 6 + 1); }); }
];

const HUTGROSS = 0.73; // die Hüte sind für Kopfradius 0.5 gezeichnet
// ---- Hüte: y = 0 liegt auf der Stirn, der Kopf ragt bis 0.3 hinein ----
const REGENBOGEN = [0xe8344e, 0xff8a2b, 0xffd02e, 0x35c987, 0x2f9df0, 0x8a4fe0];
function zylinder(h, stoff, band, schnalle) {
  teil(h, dreh([[0.44, 0.1], [0.56, 0.07], [0.68, 0.11], [0.71, 0.17], [0.69, 0.18], [0.57, 0.12], [0.43, 0.14]], 30), stoff(), 0, 0, 0, true);
  teil(h, dreh([[0.42, 0.1], [0.4, 0.3], [0.42, 0.6], [0.47, 0.8], [0.46, 0.84], [0.4, 0.85], [0.2, 0.835], [0.001, 0.83]], 40), stoff(), 0, 0, 0, true);
  teil(h, dreh([[0.428, 0.13], [0.432, 0.16], [0.42, 0.24], [0.415, 0.3], [0.405, 0.3]], 14), band); const s = teil(h, dick(new THREE.Shape([[-0.1, -0.08], [0.1, -0.08], [0.1, 0.08], [-0.1, 0.08]].map(p => new THREE.Vector2(...p))), 0.02), schnalle, 0, 0.215, -0.43); s.rotation.x = 0.03; return s;
}
const fell = (g, x, y, z, r, innen, s) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.z = -s * 0.42; g.add(o); const f = new THREE.Shape(); f.moveTo(-r, 0); f.quadraticCurveTo(-r * 0.75, r * 1.5, 0, r * 2.05); f.quadraticCurveTo(r * 0.75, r * 1.5, r, 0); f.quadraticCurveTo(0, -r * 0.35, -r, 0); return { o, f, innen }; };
const HUETE = {
  1(h) { // Kappe mit Schirm
    teil(h, dreh([[0.515, -0.02], [0.53, 0.06], [0.49, 0.22], [0.36, 0.36], [0.18, 0.42], [0.001, 0.435]], 26), 0xe0304f, 0, 0, 0, true);
    const f = new THREE.Shape(); f.moveTo(-0.45, 0); f.bezierCurveTo(-0.46, 0.5, 0.46, 0.5, 0.45, 0); f.quadraticCurveTo(0, 0.17, -0.45, 0); const s = dick(f, 0.03, 0.02), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * 0.6); s.computeVertexNormals(); const m = teil(h, s, 0xffffff, 0, 0.015, -0.3, true); m.rotation.x = -Math.PI / 2 - 0.06; m.position.y = 0.06;
    teil(h, kugel(0.06), 0xffffff, 0, 0.44, 0); for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3 + 0.52; teil(h, rohr([[0.525, 0.05], [0.49, 0.225], [0.36, 0.365], [0.18, 0.425], [0.02, 0.44]].map(([r, y]) => [Math.sin(w) * r, y, Math.cos(w) * r]), 0.01, 12), 0xb41f3b); }
    const e = teil(h, dick(sternform(0.13), 0.02), GOLD, 0, 0.2, -0.51); e.rotation.x = 0.42;
  },
  2(h) { // Partyhut mit Spirale
    const bild = leinwand(512, 256, (k, b, t) => { k.fillStyle = '#ff3d9a'; k.fillRect(0, 0, b, t); k.strokeStyle = '#ffe14d'; k.lineWidth = 26; for (let i = -2; i < 6; i++) { k.beginPath(); k.moveTo(0, i * 64 + 128); k.lineTo(b, i * 64); k.stroke(); } k.fillStyle = '#7ff0ff'; for (let n = 0; n < 26; n++) { k.beginPath(); k.arc(fest(n) * b, fest(n * 3) * t, 7, 0, 7); k.fill(); } });
    const c = new THREE.Group(); c.position.set(0, 0.13, 0); c.rotation.z = -0.12; h.add(c); teil(c, new THREE.ConeGeometry(0.4, 0.95, 36, 1, true), lack(0, 0.45, bild), 0, 0.475, 0, true); for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8; teil(c, kugel(0.062, 10, 8), 0xffffff, Math.sin(w) * 0.4, 0.01, Math.cos(w) * 0.4); }
    for (let i = 0; i < 14; i++) { const p = new THREE.Vector3(fest(i) - 0.5, fest(i * 3) - 0.3, fest(i * 7) - 0.5).normalize().multiplyScalar(0.1); teil(c, kugel(0.065, 8, 6), i % 2 ? 0xffe14d : 0x7ff0ff, p.x, 0.97 + p.y, p.z); }
  },
  3(h) { zylinder(h, () => lack(0x252848, 0.36), 0xe0304f, 'gold'); },
  4(h) { // Zauberhut mit geknickter Spitze
    const bild = leinwand(512, 512, (k, b) => { const g = k.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#8a5cf0'); g.addColorStop(1, '#3c1f9a'); k.fillStyle = g; k.fillRect(0, 0, b, b); k.fillStyle = '#ffd94a'; for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) stern2(k, (i + 0.25 + (r % 2) / 2) * b / 5, 470 - r * 95, 22 - r * 2, r); });
    const k = dreh([[0.47, 0.06], [0.44, 0.18], [0.34, 0.42], [0.24, 0.68], [0.14, 0.94], [0.06, 1.14], [0.001, 1.22]], 34), p = k.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, y - 0.45); p.setX(i, p.getX(i) + t * t * 0.55); p.setY(i, y - t * t * 0.38); p.setZ(i, p.getZ(i) + t * t * 0.25); } k.computeVertexNormals(); teil(h, k, lack(0, 0.55, bild), 0, 0, 0, true);
    const r = dreh([[0.44, 0.08], [0.6, 0.05], [0.78, 0.07], [0.86, 0.12], [0.85, 0.14], [0.76, 0.1], [0.6, 0.085], [0.44, 0.12]], 30, 48), q = r.attributes.position; for (let i = 0; i < q.count; i++) { const d = Math.hypot(q.getX(i), q.getZ(i)), w = Math.atan2(q.getX(i), q.getZ(i)); q.setY(i, q.getY(i) + Math.max(0, d - 0.5) * Math.sin(w * 3) * 0.2); } r.computeVertexNormals(); teil(h, r, lack(0x5b34c8, 0.55), 0, 0, 0, true);
    teil(h, dreh([[0.475, 0.07], [0.48, 0.1], [0.46, 0.17], [0.44, 0.2]], 10), 0xffc81f); const s = teil(h, dick(sternform(0.12), 0.03), 'gold', 0, 0.15, -0.49); s.rotation.x = 0.1;
  },
  5(h) { // Pilzhut
    const bild = leinwand(1024, 256, (k, b, t) => { const g = k.createLinearGradient(0, 0, 0, t); g.addColorStop(0, '#ff4a5c'); g.addColorStop(1, '#c81638'); k.fillStyle = g; k.fillRect(0, 0, b, t); k.fillStyle = '#fff6e6'; [[0.06, 130, 62], [0.3, 150, 52], [0.5, 120, 66], [0.72, 155, 50], [0.9, 145, 46], [0.18, 200, 28], [0.4, 212, 24], [0.62, 205, 30], [0.82, 214, 24]].forEach(([x, y, r]) => { k.beginPath(); k.ellipse(x * b, y, r, r * 0.55, 0, 0, 7); k.fill(); }); k.fillRect(0, 0, b, 14); });
    teil(h, dreh([[0.5, 0], [0.7, -0.03], [0.81, 0.05], [0.8, 0.2], [0.65, 0.42], [0.4, 0.56], [0.18, 0.6], [0.001, 0.61]], 36, 44), lack(0, 0.35, bild), 0, 0, 0, true);
    teil(h, dreh([[0.42, 0.06], [0.55, 0.02], [0.72, -0.01]], 8), 0xffe9c4); for (let i = 0; i < 24; i++) { const w = i * Math.PI / 12, l = teil(h, new THREE.BoxGeometry(0.012, 0.035, 0.24), 0xe2c08e, Math.sin(w) * 0.6, -0.005, Math.cos(w) * 0.6); l.rotation.y = w; }
  },
  6(h) { // Krone mit Samt und Edelsteinen
    teil(h, dreh([[0.4, 0.12], [0.42, 0.3], [0.3, 0.44], [0.12, 0.47], [0.001, 0.46]], 18), 0xb5123f, 0, 0, 0, true);
    const n = 8, m = 160, pos = [], idx = []; for (let i = 0; i <= m; i++) { const w = i / m * Math.PI * 2, z = Math.abs((i / m * n) % 1 - 0.5) * 2, o = 0.24 + 0.34 * z ** 1.5; [[0.475, 0.02], [0.5 + o * 0.12, o], [0.47 + o * 0.12, o], [0.445, 0.02]].forEach(([r, y]) => pos.push(Math.sin(w) * r, y, -Math.cos(w) * r)); if (i < m) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); teil(h, g, 'gold', 0, 0, 0, true); [0.04, 0.2].forEach(y => { teil(h, ring(0.485 + y * 0.06, 0.026), 'gold', 0, y, 0).rotation.x = Math.PI / 2; });
    for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; teil(h, kugel(0.055), 'gold', Math.sin(w) * 0.555, 0.61, -Math.cos(w) * 0.555); const e = teil(h, new THREE.OctahedronGeometry(0.062, 1), ['rubin', 'saphir', 'smaragd', 'saphir'][i % 4], Math.sin(w) * 0.5, 0.12, -Math.cos(w) * 0.5); e.scale.y = 1.2; }
  },
  [GOLDHUT](h) { zylinder(h, () => metall('gold'), 0xe6127a, 'silber'); const s = teil(h, dick(sternform(0.13), 0.03), 'silber', 0, 0.55, -0.46); s.rotation.x = -0.12; },
  8(h, { akzent }) { [-1, 1].forEach(s => { const e = fell(h, s * 0.33, 0.12, 0, 0.19, 0, s); teil(e.o, dick(e.f, 0.05, 0.03), h.haut, 0, 0, 0, true); const i = teil(e.o, dick(e.f, 0.01, 0.005), 0xffa9c8, 0, 0.045, -0.06); i.scale.setScalar(0.62); }); },
  9(h, { akzent }) { // Kopfhörer
    teil(h, rohr(Array.from({ length: 13 }, (_, i) => { const w = -1.62 + i * 0.27; return [Math.sin(w) * 0.6, -0.17 + Math.cos(w) * 0.58, 0]; }), 0.05, 40), 0x2b2f55, 0, 0, 0, true); teil(h, rohr(Array.from({ length: 7 }, (_, i) => { const w = -0.7 + i * 0.233; return [Math.sin(w) * 0.56, -0.17 + Math.cos(w) * 0.555, 0]; }), 0.065), akzent);
    [-1, 1].forEach(s => { const o = new THREE.Group(); o.position.set(s * 0.55, -0.24, 0); o.rotation.z = -s * Math.PI / 2; h.add(o); teil(o, dreh([[0.001, 0.14], [0.14, 0.135], [0.2, 0.09], [0.21, 0], [0.18, -0.04]], 18), akzent, 0, 0, 0, true); teil(o, ring(0.17, 0.06), 0x2b2f55, 0, -0.03, 0).rotation.x = Math.PI / 2; teil(o, ring(0.11, 0.016), 'silber', 0, 0.138, 0).rotation.x = Math.PI / 2; });
  },
  10(h) { // Kochmütze
    teil(h, dreh([[0.47, 0], [0.49, 0.06], [0.47, 0.3], [0.46, 0.34]], 12), 0xffffff, 0, 0, 0, true); const g = dreh([[0.45, 0.32], [0.62, 0.4], [0.7, 0.56], [0.62, 0.74], [0.38, 0.84], [0.15, 0.83], [0.001, 0.8]], 32, 72), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), f = 1 + Math.cos(Math.atan2(x, z) * 9) * 0.06 * Math.min(1, d * 1.6); p.setX(i, x * f); p.setZ(i, z * f); } g.computeVertexNormals(); teil(h, g, lack(0xffffff, 0.8), 0, 0, 0, true); teil(h, ring(0.485, 0.03), 0xe8edf7, 0, 0.05, 0).rotation.x = Math.PI / 2;
  },
  11(h) { // Propellermütze
    const bild = leinwand(512, 64, (k, b, t) => REGENBOGEN.forEach((f, i) => { k.fillStyle = css(f); k.fillRect(i * b / 6, 0, b / 6 + 1, t); }));
    teil(h, dreh([[0.515, -0.02], [0.53, 0.06], [0.48, 0.23], [0.34, 0.36], [0.16, 0.41], [0.001, 0.42]], 26), lack(0, 0.4, bild), 0, 0, 0, true); teil(h, ring(0.52, 0.035), 0xffffff, 0, 0.01, 0).rotation.x = Math.PI / 2; teil(h, new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), 'silber', 0, 0.5, 0);
    const p = new THREE.Group(); p.position.y = 0.6; h.add(p); [0, Math.PI].forEach((w, i) => { const o = new THREE.Group(); o.rotation.y = w; p.add(o); const b = teil(o, kugel(0.34, 18, 10), i ? 0xffd02e : 0xe8344e, 0.34, 0, 0, true); b.scale.set(1, 0.1, 0.34); b.rotation.x = 0.35; }); teil(p, kugel(0.07), 'gold'); p.children[0].children[0].onBeforeRender = () => { p.rotation.y = performance.now() * 0.011 % 6.283; };
  },
  12(h) { // Wikingerhelm
    teil(h, dreh([[0.52, -0.02], [0.535, 0.08], [0.48, 0.26], [0.33, 0.4], [0.15, 0.47], [0.001, 0.49]], 26), 'silber', 0, 0, 0, true); teil(h, dreh([[0.53, -0.05], [0.565, -0.03], [0.565, 0.1], [0.53, 0.12]], 12), 'gold'); teil(h, rohr([[0, 0.08, -0.56], [0, 0.3, -0.47], [0, 0.48, -0.2], [0, 0.51, 0], [0, 0.48, 0.2], [0, 0.3, 0.47], [0, 0.08, 0.56]], 0.035), 'gold');
    for (let i = 0; i < 10; i++) { const w = (i + 0.5) * Math.PI / 5; teil(h, kugel(0.035, 10, 8), 'silber', Math.sin(w) * 0.57, 0.035, Math.cos(w) * 0.57); }
    [-1, 1].forEach(s => { const k = new THREE.CatmullRomCurve3([[0.48, 0.12], [0.72, 0.16], [0.88, 0.34], [0.86, 0.62]].map(([x, y]) => new THREE.Vector3(s * x, y, 0))), g = new THREE.TubeGeometry(k, 20, 0.12, 14), p = g.attributes.position; for (let i = 0; i <= 20; i++) { const m = k.getPointAt(i / 20), f = Math.max(0.03, 1 - (i / 20) ** 1.3); for (let j = 0; j <= 14; j++) { const n = i * 15 + j, v = new THREE.Vector3().fromBufferAttribute(p, n).sub(m).multiplyScalar(f).add(m); p.setXYZ(n, v.x, v.y, v.z); } } g.computeVertexNormals(); teil(h, g, 0xfff0cf, 0, 0, 0, true); const r = teil(h, ring(0.12, 0.035), 'gold', s * 0.52, 0.125, 0); r.rotation.y = Math.PI / 2; });
  },
  13(h) { // Einhorn
    const bild = leinwand(256, 256, (k, b) => { k.fillStyle = '#fff2c4'; k.fillRect(0, 0, b, b); k.lineWidth = 16; for (let i = -1; i < 6; i++) { k.strokeStyle = ['#ff8ac0', '#ffc94a', '#8fd8ff'][(i + 3) % 3]; k.beginPath(); k.moveTo(0, i * 48 + 96); k.lineTo(b, i * 48); k.stroke(); } });
    const o = teil(h, new THREE.ConeGeometry(0.115, 0.62, 24, 1), lack(0, 0.25, bild), 0, 0.42, -0.3, true); o.rotation.x = -0.5; [-1, 1].forEach(s => { const e = fell(h, s * 0.3, 0.14, 0, 0.13, 0, s * 0.6); teil(e.o, dick(e.f, 0.05, 0.03), 0xffffff, 0, 0, 0, true); const i = teil(e.o, dick(e.f, 0.01, 0.005), 0xffa9c8, 0, 0.03, -0.06); i.scale.setScalar(0.6); });
    [0xff8ac0, 0xc79bff, 0x8fd8ff, 0xa6f0c6, 0xffe38a].forEach((f, i) => { const w = -0.25 + i * 0.42, s = teil(h, kugel(0.17, 14, 10), f, (i % 2 ? 0.05 : -0.05), -0.18 + Math.cos(w) * 0.56, Math.sin(w) * 0.5, true); s.scale.set(0.75, 1, 1); });
  },
  14(h) { // Blumenkranz
    teil(h, ring(0.5, 0.045), 0x2f9d4f, 0, 0.06, 0, true).rotation.x = Math.PI / 2; for (let i = 0; i < 9; i++) { const w = i * Math.PI * 2 / 9, o = new THREE.Group(); o.position.set(Math.sin(w) * 0.54, 0.07, -Math.cos(w) * 0.54); o.rotation.set(0, Math.PI - w, 0); h.add(o); const f = [0xff6fa8, 0xffffff, 0xffb02e, 0xb58cff][i % 4], r = i % 2 ? 0.085 : 0.105; for (let j = 0; j < 5; j++) { const a = j * Math.PI * 2 / 5, b = teil(o, kugel(r * 0.72, 10, 8), f, Math.sin(a) * r, Math.cos(a) * r, 0, true); b.scale.z = 0.45; } teil(o, kugel(r * 0.6, 10, 8), f === 0xffb02e ? 0x8a4a12 : 0xffd02e, 0, 0, 0.035); }
    for (let i = 0; i < 9; i++) { const w = (i + 0.5) * Math.PI * 2 / 9, b = teil(h, kugel(0.1, 10, 8), 0x49b85c, Math.sin(w) * 0.54, 0.09 + (i % 2) * 0.05, -Math.cos(w) * 0.54); b.scale.set(0.5, 1, 0.3); b.rotation.y = -w; b.rotation.z = (i % 2 ? 1 : -1) * 0.7; }
  }
};

// ---- Brillen: jedes Glas folgt der Kopfrundung ----
const linse = (g, s, ab = 0.085, w = 0.5) => { const o = new THREE.Group(); o.scale.setScalar(1.06); o.position.set(...aufHaut(s * w, AUGE, ab)); o.rotation.y = -s * w; g.add(o); return o; };
function buegel(g, f, w0 = 0.92) { [-1, 1].forEach(s => teil(g, rohr([w0, 1.12, 1.4, 1.7].map((w, i) => { const [x, , z] = aufHaut(s * w, AUGE, [0.085, 0.045, 0.03, 0.005][i]); return [x, AUGE + 0.03, z]; }), 0.022), f)); }
const steg = (g, f, y = 0.02, d = 0.024) => teil(g, rohr([-0.15, 0, 0.15].map((w, i) => { const [x, , z] = aufHaut(w, AUGE, i === 1 ? 0.1 : 0.09); return [x, AUGE + y + (i === 1 ? 0.02 : 0), z]; }), d), f);
const abgerundet = (b, h, r) => { const f = new THREE.Shape(), x = -b / 2, y = -h / 2; f.moveTo(x + r, y); f.lineTo(x + b - r, y); f.quadraticCurveTo(x + b, y, x + b, y + r); f.lineTo(x + b, y + h - r); f.quadraticCurveTo(x + b, y + h, x + b - r, y + h); f.lineTo(x + r, y + h); f.quadraticCurveTo(x, y + h, x, y + h - r); f.lineTo(x, y + r); f.quadraticCurveTo(x, y, x + r, y); return f; };
const BRILLEN = {
  1(g) { [-1, 1].forEach(s => { const o = linse(g, s, 0.075); teil(o, ring(0.145, 0.026), 'gold'); const l = teil(o, new THREE.CircleGeometry(0.14, 28), new THREE.MeshStandardMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.28, roughness: 0.1, side: THREE.DoubleSide })); }); steg(g, 'gold', 0.03, 0.02); buegel(g, 'gold'); },
  2(g) { [-1, 1].forEach(s => { const o = linse(g, s), f = new THREE.Shape(); f.moveTo(-0.165, 0.1); f.quadraticCurveTo(0, 0.135, 0.165, 0.1); f.quadraticCurveTo(0.19, -0.03, 0.1, -0.12); f.quadraticCurveTo(0, -0.15, -0.1, -0.12); f.quadraticCurveTo(-0.19, -0.03, -0.165, 0.1); teil(o, dick(f, 0.03, 0.025), 0x1b1d38); const l = teil(o, kugel(0.15, 20, 14), 'glas', 0, -0.005, -0.03); l.scale.set(0.98, 0.72, 0.16); }); steg(g, 0x1b1d38, 0.06, 0.03); buegel(g, 0x1b1d38); },
  3(g) { [-1, 1].forEach(s => { const o = linse(g, s); o.rotation.z = s * 0.15; teil(o, dick(sternform(0.215, 0.56), 0.025, 0.025), 0xff3d9a); const l = teil(o, dick(sternform(0.14, 0.56), 0.02, 0.012), 'glas', 0, 0, -0.035); }); steg(g, 0xff3d9a, 0.02); buegel(g, 0xff3d9a); },
  4(g) { [-1, 1].forEach(s => { const o = linse(g, s); teil(o, dick(herzform(0.165), 0.025, 0.028), 0xe0304f); teil(o, dick(herzform(0.125), 0.02, 0.012), 'rubin', 0, 0.002, -0.035); }); steg(g, 0xe0304f, 0.03); buegel(g, 0xe0304f); },
  5(g) { // Pixelbrille
    const m = lack(0x14162b, 0.5), w = lack(0xffffff, 0.5); [-1, 1].forEach(s => { const o = linse(g, s, 0.09); [[0, 0.06, 0.36, 0.06], [0, 0, 0.3, 0.06], [0, -0.06, 0.18, 0.06]].forEach(([x, y, b, h]) => teil(o, new THREE.BoxGeometry(b, h + 0.002, 0.05), m, x, y, 0)); [[-0.09, 0.03], [-0.03, 0], [-0.03, 0.03], [0.03, -0.03]].forEach(([x, y]) => teil(o, new THREE.BoxGeometry(0.04, 0.03, 0.052), w, x, y, -0.002)); }); steg(g, 0x14162b, 0.05, 0.03); buegel(g, 0x14162b);
  },
  6(g) { // Skibrille
    const bild = leinwand(256, 128, (k, b, t) => { const v = k.createLinearGradient(0, 0, b, t); ['#ff8a2b', '#ff3d9a', '#8a4fe0', '#27b4f0'].forEach((f, i) => v.addColorStop(i / 3, f)); k.fillStyle = v; k.fillRect(0, 0, b, t); k.fillStyle = 'rgb(255 255 255 / .5)'; k.beginPath(); k.moveTo(40, 0); k.lineTo(74, 0); k.lineTo(34, t); k.lineTo(0, t); k.fill(); k.beginPath(); k.moveTo(86, 0); k.lineTo(98, 0); k.lineTo(58, t); k.lineTo(46, t); k.fill(); });
    teil(g, anschmiegen(0.98, 0.19, AUGE, 0.05, 0.08), 0xffffff, 0, 0, 0, true); const s = anschmiegen(0.84, 0.14, AUGE, 0.1, 0.06), p = s.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(0.5 - p.getX(i) / 0.72, 0.5 + (p.getY(i) - AUGE) / 0.3); s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); teil(g, s, lack(0, 0.12, bild));
    const b = new THREE.CylinderGeometry(umfang(AUGE + 0.06) + 0.02, umfang(AUGE - 0.06) + 0.02, 0.12, 40, 1, true, Math.PI + 0.55, Math.PI * 2 - 1.1); teil(g, b, 0x2b2f55, 0, AUGE, 0);
  }
};

// ---- Rücken: Umhänge aus Stoff, der weht und sich beim Laufen hebt ----
const zeit = { value: 0 };
function tuch(g, { bild, farbe, breite = 1.25, lang = 0.98, weit = 0.3, saum, hoch = 1.16 }) {
  const X = 30, Y = 16, pos = [], uv = [], idx = [];
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const u = i / X * 2 - 1, v = j / Y, y = hoch - v * lang, w = u * (breite + v * 0.12), falten = Math.cos(u * 11) * 0.045 * v ** 0.8, r = Math.max(umfang(Math.max(0.75, y)), 0.3 + 0.1 * Math.min(1, v * 4)) + 0.05 + weit * v ** 1.4 + falten; pos.push(Math.sin(w) * r, y + (v > 0.9 ? Math.cos(u * 11) * 0.015 : 0), Math.cos(w) * r + 0.08 * Math.min(1, v * 3)); uv.push(i / X, 1 - v); }
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i; idx.push(a, a + X + 1, a + 1, a + 1, a + X + 1, a + X + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = lack(farbe, 0.62, bild), schwung = { value: 0 }; mat.customProgramCacheKey = () => 'tuch';
  mat.onBeforeCompile = s => { s.uniforms.zeit = zeit; s.uniforms.schwung = schwung; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float zeit; uniform float schwung;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tief = 1.0 - uv.y; tief *= tief; float flattern = sin(zeit * (4.0 + schwung * 5.0) + position.x * 5.0 + uv.y * 5.0);\ntransformed.z += tief * (flattern * (0.035 + schwung * 0.07) + schwung * 0.55); transformed.y += tief * schwung * 0.34;'); };
  const m = teil(g, geo, mat, 0, 0, 0, true), alt = new THREE.Vector3(), neu = new THREE.Vector3(); let t0 = 0;
  m.onBeforeRender = () => { const t = performance.now() / 1000, dt = t - t0; if (dt < 0.004) return; t0 = t; zeit.value = t % 1000; m.getWorldPosition(neu); const v = dt > 0.3 ? 0 : Math.min(1, neu.distanceTo(alt) / dt / 9); alt.copy(neu); schwung.value += (v - schwung.value) * Math.min(1, dt * 5); };
  return m;
}
function kragen(g, f, stein) { teil(g, rohr(Array.from({ length: 13 }, (_, i) => { const w = -1.95 + i * 0.325, [x, y, z] = aufHaut(Math.PI - w, 1.09 + Math.cos(w) * 0.07, 0.03); return [x, y, z]; }), 0.055, 40), f, 0, 0, 0, true); [-1, 1].forEach(s => teil(g, kugel(0.085), stein, ...aufHaut(s * 1.17, 1.06, 0.04)).scale.z = 0.7); }
const verlauf = (a, b, mehr) => leinwand(512, 512, (k, n) => { const g = k.createLinearGradient(0, 0, 0, n); g.addColorStop(0, a); g.addColorStop(1, b); k.fillStyle = g; k.fillRect(0, 0, n, n); mehr?.(k, n); });
function fluegel(g, form, mat, { x = 0.1, y = 1.02, schlag = 0.3, grund = 0.45, tempo = 0.006, gross = 1 }) { [-1, 1].forEach(s => { const o = new THREE.Group(); o.position.set(s * x, y, 0.44); g.add(o); const m = teil(o, form, mat, 0, 0, 0, true); m.scale.set(s * gross, gross, gross); m.onBeforeRender = () => { o.rotation.y = -s * (grund + Math.sin(performance.now() * tempo) * schlag); }; o.rotation.y = -s * grund; }); }
const mitUv = (g, b, h) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / b, (p.getY(i) + h / 2) / h); return g; };
// Tragegurte über die Schultern, dicht auf der Haut
function gurte(g, d) { const weg = [[2.6, 1.12], [2, 1.17], [1.4, 1.15], [0.95, 1.06], [0.9, 0.93], [1.25, 0.84], [2.3, 0.8]]; [-1, 1].forEach(s => teil(g, rohr(weg.slice(1).flatMap(([w, y], i) => [0, 0.25, 0.5, 0.75].map(t => aufHaut(s * (weg[i][0] + (w - weg[i][0]) * t), weg[i][1] + (y - weg[i][1]) * t, 0.015))), d, 60), 0x2b2f55)); }
const huckepack = (g, kurz = 0) => { const o = new THREE.Group(); o.position.set(0, 0.13 - kurz, -0.05); o.scale.setScalar(0.84); g.add(o); return o; };
const RUECKEN = {
  1(g) { tuch(g, { bild: verlauf('#f0405c', '#b3102f', (k, n) => { k.fillStyle = '#ffd02e'; k.fillRect(0, n - 26, n, 14); stern2(k, n / 2, n * 0.45, 74); }) }); kragen(g, 0xd81f40, 'gold'); },
  2(g) { tuch(g, { bild: verlauf('#3f86f5', '#123a9c', (k, n) => { k.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { k.globalAlpha = 0.6 + fest(i) * 0.4; stern2(k, fest(i * 3) * n, 40 + fest(i * 7) * (n - 90), 8 + fest(i) * 13, i); } k.globalAlpha = 1; k.fillRect(0, n - 24, n, 12); }) }); kragen(g, 0x1b5fd9, 'silber'); },
  3(g) { tuch(g, { weit: 0.36, bild: leinwand(512, 64, (k, b, t) => REGENBOGEN.forEach((f, i) => { k.fillStyle = css(f); k.fillRect(i * b / 6, 0, b / 6 + 1, t); })) }); kragen(g, 0xffffff, 'gold'); },
  4(g) { // Königsmantel mit Hermelin
    const hermelin = (k, x, y) => { k.fillStyle = '#23264a'; k.beginPath(); k.ellipse(x, y, 7, 14, 0, 0, 7); k.fill(); }; tuch(g, { breite: 1.4, lang: 1.04, weit: 0.42, bild: verlauf('#a3154a', '#6d0a35', (k, n) => { k.strokeStyle = '#e8b93a'; k.lineWidth = 4; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { k.fillStyle = '#e8b93a'; stern2(k, 70 + (i + (r % 2) / 2) * 72, 60 + r * 96, 11); } k.fillStyle = '#fffaf0'; k.fillRect(0, n - 84, n, 84); k.fillRect(0, 0, 46, n); k.fillRect(n - 46, 0, 46, n); for (let i = 0; i < 12; i++) hermelin(k, 22 + i * 43, n - (i % 2 ? 56 : 28)); for (let i = 0; i < 7; i++) { hermelin(k, 23, 30 + i * 58); hermelin(k, n - 23, 30 + i * 58); } }) });
    for (let i = 0; i < 17; i++) { const w = -1.95 + i * 0.244; teil(g, kugel(0.125, 12, 10), lack(0xfffaf0, 0.9), ...aufHaut(Math.PI - w, 1.09 + Math.cos(w) * 0.07, 0.03), true); } teil(g, kugel(0.09), 'rubin', ...aufHaut(0, 0.98, 0.03)); teil(g, rohr([-1.2, -0.6, 0, 0.6, 1.2].map((w, i) => aufHaut(w, [1.06, 1, 0.98, 1, 1.06][i], 0.02)), 0.025), 'gold');
  },
  5(g) { // Schmetterlingsflügel
    const f = new THREE.Shape(); f.moveTo(0, 0.02); f.bezierCurveTo(0.25, 0.75, 0.95, 0.95, 1.05, 0.55); f.bezierCurveTo(1.1, 0.25, 0.8, 0.05, 0.55, 0); f.bezierCurveTo(0.95, -0.1, 0.85, -0.62, 0.55, -0.62); f.bezierCurveTo(0.3, -0.62, 0.1, -0.3, 0, -0.1);
    const bild = leinwand(512, 512, (k, n) => { const v = k.createRadialGradient(0, n / 2, 20, 0, n / 2, n); v.addColorStop(0, '#ffe14d'); v.addColorStop(0.45, '#ff7a2b'); v.addColorStop(0.8, '#e6127a'); v.addColorStop(1, '#5b1a8a'); k.fillStyle = v; k.fillRect(0, 0, n, n); k.fillStyle = '#fff'; [[400, 130, 26], [440, 200, 18], [340, 100, 16], [320, 420, 24], [370, 370, 15]].forEach(([x, y, r]) => { k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); }); k.fillStyle = '#27c4f0'; [[260, 170, 46], [220, 380, 34]].forEach(([x, y, r]) => { k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); k.fillStyle = '#1c2350'; k.beginPath(); k.arc(x, y, r * 0.5, 0, 7); k.fill(); k.fillStyle = '#27c4f0'; }); });
    fluegel(g, mitUv(dick(f, 0.02, 0.02), 1.1, 1.7), lack(0, 0.4, bild), { schlag: 0.38, grund: 0.35, tempo: 0.007 }); teil(g, new THREE.CapsuleGeometry(0.06, 0.34, 6, 12), 0x3a1a5c, 0, 1, 0.45);
  },
  6(g, { akzent }) { // Schulranzen
    gurte(g, 0.035); g = huckepack(g);
    teil(g, dick(abgerundet(0.66, 0.68, 0.16), 0.26, 0.05), akzent, 0, 0.98, 0.68, true); teil(g, dick(abgerundet(0.5, 0.28, 0.08), 0.1, 0.03), 0x2b2f55, 0, 0.82, 0.88, true); teil(g, dick(abgerundet(0.68, 0.3, 0.13), 0.06, 0.04), 0xffffff, 0, 1.2, 0.85, true); [-0.17, 0.17].forEach(x => teil(g, dick(abgerundet(0.07, 0.14, 0.02), 0.03, 0.01), 'gold', x, 1.04, 0.93)); teil(g, rohr([[-0.1, 1.34, 0.68], [-0.08, 1.46, 0.68], [0.08, 1.46, 0.68], [0.1, 1.34, 0.68]], 0.025), 0x2b2f55);
    teil(g, dick(sternform(0.1), 0.02), 'gold', 0, 0.82, 0.97);
  },
  7(g) { // Raketenrucksack mit Flamme
    gurte(g, 0.035); g = huckepack(g);
    teil(g, dick(abgerundet(0.34, 0.5, 0.08), 0.12, 0.03), 0x2b2f55, 0, 1.0, 0.62); [-1, 1].forEach(s => { const o = new THREE.Group(); o.position.set(s * 0.23, 0.98, 0.74); g.add(o); teil(o, dreh([[0.001, 0.5], [0.07, 0.44], [0.15, 0.28], [0.17, 0.1], [0.17, -0.2], [0.14, -0.3]], 24), 0xffffff, 0, 0, 0, true); teil(o, dreh([[0.001, 0.51], [0.075, 0.445], [0.152, 0.285]], 10), 0xe8344e); teil(o, ring(0.17, 0.025), 'gold', 0, 0.02, 0).rotation.x = Math.PI / 2; teil(o, dreh([[0.1, -0.28], [0.12, -0.33], [0.17, -0.42]], 8), 'silber'); const f = teil(o, dreh([[0.13, 0], [0.12, -0.12], [0.05, -0.32], [0.001, -0.42]], 14, 16), new THREE.MeshBasicMaterial({ color: 0xffa31f, toneMapped: false }), 0, -0.4, 0), k = teil(o, dreh([[0.075, 0], [0.06, -0.1], [0.001, -0.24]], 10, 14), new THREE.MeshBasicMaterial({ color: 0xfff3a0, toneMapped: false }), 0, -0.395, 0); f.onBeforeRender = () => { const t = performance.now() * 0.02 + s; f.scale.y = 0.85 + Math.sin(t) * 0.18 + Math.sin(t * 2.3) * 0.1; }; });
  },
  8(g) { // Drachenflügel
    const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(0.2, 0.55, 0.62, 0.72); f.quadraticCurveTo(1.02, 0.66, 1.2, 0.2); f.quadraticCurveTo(0.98, 0.3, 0.86, -0.06); f.quadraticCurveTo(0.68, 0.1, 0.52, -0.24); f.quadraticCurveTo(0.36, 0, 0, -0.28);
    const bild = leinwand(256, 256, (k, n) => { const v = k.createLinearGradient(0, 0, n, n); v.addColorStop(0, '#39d98a'); v.addColorStop(1, '#0d7a5a'); k.fillStyle = v; k.fillRect(0, 0, n, n); k.strokeStyle = '#0a5a48'; k.lineWidth = 7; [[[0, 128], [130, 22], [250, 96]], [[130, 22], [180, 140]], [[130, 22], [110, 170]]].forEach(l => { k.beginPath(); l.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.stroke(); }); });
    fluegel(g, mitUv(dick(f, 0.02, 0.018), 1.2, 1.5), lack(0, 0.45, bild), { schlag: 0.25, grund: 0.3, tempo: 0.005 }); for (let i = 0; i < 4; i++) { const y = 1.42 - i * 0.24, [x, , z] = aufHaut(Math.PI, y, 0.06), s = teil(g, new THREE.ConeGeometry(0.09, 0.2, 4), 0xffd02e, x, y, z); s.rotation.x = 1.9; s.scale.x = 0.5; }
  }
};

erweitere({ HUETE, BRILLEN, RUECKEN }, { THREE, teil, dreh, kugel, ring, dick, rohr, leinwand, verlauf, lack, sternform, stern2, fest, abgerundet, linse, buegel, steg, aufHaut, anschmiegen, umfang, AUGE, tuch, kragen, fluegel, mitUv, gurte, huckepack });

// Kleidet eine Figur ein. Mehrfacher Aufruf tauscht die alten Teile aus
export function zieheAn(figur, stil) {
  const v = figur.userData, [farbe, muster, hut, brille, ruecken] = pruefeStil(stil), [, , ton, akzent] = SCHRANK[0][1][farbe], metallen = ton === 'gold' || ton === 'silber', besonders = String(ton).startsWith('haut:') && ton.slice(5);
  if (v.kleidung) { v.koerper.remove(v.kleidung); v.kleidung.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); if (o.material !== v.haut) o.material?.dispose(); }); }
  v.eigen?.forEach(m => { m.map?.dispose(); m.dispose(); });
  const male = !besonders && MALE[muster], // Besondere Farben bringen ihr eigenes Muster mit
    bild = male && leinwand(B, H, k => { k.fillStyle = metallen ? '#ffffff' : css(ton); k.fillRect(0, 0, B, H); male(k, ton === 'gold' ? '#c98a10' : css(akzent)); });
  const haut = besonders ? besondereHaut(besonders) : metallen ? metall(ton) : fuelle(muster === 9 ? 0x4a2aa8 : ton), leib = !bild ? haut : metallen ? new THREE.MeshMatcapMaterial({ matcap: glanz(ton), map: bild }) : new THREE.MeshStandardMaterial({ map: bild, roughness: 0.5 });
  const bauch = muster === 4 ? fuelle(akzent) : ton === 0xf4f7ff ? fuelle(0xcfe3ff) : weiss; v.bauch.material = bauch; // Auf Schneeweiß bleibt der Bauch hellblau erkennbar
  v.haut = haut; v.eigen = [...new Set([haut, leib, ...(bauch === weiss ? [] : [bauch])])]; v.leib.material = leib; v.gefieder.forEach(m => { m.material = haut; });
  const g = v.kleidung = new THREE.Group(); v.koerper.add(g); v.schopf.visible = hut === 0; v.schwanz.visible = ![1, 2, 3, 4, 11, 14, 15, 16, 17, 18, 19, 20].includes(ruecken); // unter Umhängen und großem Gepäck wäre der Schwanz im Weg
  const h = new THREE.Group(); h.haut = haut; h.position.set(0, 1.635, 0.02); h.rotation.x = 0.13; h.scale.setScalar(HUTGROSS); g.add(h); HUETE[hut]?.(h, { akzent }); BRILLEN[brille]?.(g, { akzent }); RUECKEN[ruecken]?.(g, { akzent });
  v.mehr = ([0, 0, 0.55, 0.15, 0.4, 0, 0, 0.15, 0, 0, 0.15, 0, 0, 0.1, 0, 0.3, 0.2, 0, 0.1, 0.45, 0.3][hut] || 0) * HUTGROSS; // so viel höher sitzt das Namensschild
}

const klemm = x => Math.max(0, Math.min(1, x)), ROBOTER = [[1.6, 0, 0, 0, 0], [1.6, 0, 0.6, 0, 0.3], [0.4, 0, 0.6, 0.18, 0], [2.6, 0, -0.6, -0.18, -0.3], [1.6, -0.35, 0, 0, 0], [0.4, 0, -0.6, 0.18, 0.3], [2.6, 0, 0.6, -0.18, -0.3], [2.6, 0, 0, 0, 0]]; // Flügel, Nicken, Drehen, Kippen, Beine
// Füße am Boden, Hüfte um tief gesenkt, Oberkörper um beuge nach vorn geneigt. vor: wie weit jeder Fuß vor der Hüfte steht
function hocke(u, tief, beuge = 0, vor = [0, 0], gier = 0) {
  const [, hy, hz] = HUEFTE, c = Math.cos(beuge), s = Math.sin(beuge), z = hz - (hz * c - hy * s), k = u.koerper; if (!u.gelenkig) tief = 0;
  k.rotation.order = 'YXZ'; k.rotation.set(-beuge, gier, 0); k.position.set(z * Math.sin(gier), hy - tief - (hy * c + hz * s), z * Math.cos(gier));
  vor.forEach((f, i) => {
    const h = KNIE + KNOECHEL - tief, d = Math.min(KNIE + KNOECHEL - 0.001, Math.hypot(h, f)), w = Math.atan2(f, h); if (!u.gelenkig) return u.bein(i, w + beuge);
    const oben = w + Math.acos(Math.min(1, (KNIE ** 2 + d * d - KNOECHEL ** 2) / (2 * KNIE * d))), unten = w - Math.acos(Math.min(1, (KNOECHEL ** 2 + d * d - KNIE ** 2) / (2 * KNOECHEL * d))); u.bein(i, oben + beuge, unten - oben, -unten);
  });
}
// Jubelpose: p läuft von 0 bis 1, y ist der Boden
export function juble(figur, nr, p, y) {
  const u = figur.userData, k = u.koerper, P = Math.PI, ende = p >= 1; k.rotation.set(0, 0, 0, 'XYZ'); k.position.set(0, 0, 0); k.scale.set(1, 1, 1); u.arme(2.6); u.beine(0); figur.position.y = y;
  const sanft = x => x * x * (3 - 2 * x), t = ende ? 0 : sanft(Math.min(1, p * 6, (1 - p) * 6)), sin = n => Math.sin(p * P * n); // t blendet jede Pose ein und wieder aus
  const rolle = w => { k.rotation.x = -w; k.position.set(0, 1 - Math.cos(w), Math.sin(w)); };
  if (nr === 1) { const w = ende ? 0 : (p * 2 % 1) * P * 2; figur.position.y = y + Math.abs(Math.sin(p * P * 2)) * 1.5; rolle(w); u.beine(Math.sin(w) * 0.6); }
  else if (nr === 2) { const s = Math.abs(Math.sin(p * P * 5)); figur.position.y = y + s * 0.5; u.beine(Math.sin(p * P * 10) * 0.6); if (!ende && s < 0.4) hocke(u, 0.14 * (1 - s / 0.4)); u.arme(0.3 + s * 2.5); }
  else if (nr === 3) { figur.position.y = y + Math.sin(p * P) * 3.4; k.rotation.y = ende ? 0 : p * P * 10; u.arme(p < 0.5 ? 0.1 : 2.6); }
  else if (nr === 4) { const t = Math.min(1, p * 5, (1 - p) * 5); k.rotation.order = 'YXZ'; k.position.y = 1 - Math.cos(t * P) + Math.sin(t * P) * 0.4; k.rotation.x = -t * P; k.rotation.y = ende ? 0 : p * P * 12; u.arme(1.5); u.beine(Math.sin(p * P * 12) * 0.9); } // Kopfkreisel
  else if (nr === 5) { const s = Math.sin(p * P * 8); k.rotation.z = s * 0.28; k.rotation.y = Math.sin(p * P * 4) * 0.7; figur.position.y = y + Math.abs(s) * 0.22; u.arme(1.6 + s * 1.1); u.beine(s * 0.5); } // Tanz
  else if (nr === 6) { const n = p < 0.5 ? 0 : 1, q = p * 2 % 1, b = ende ? 0 : sanft(klemm(Math.min(q / 0.32, (1 - q) / 0.28))), s = n ? 1 : -1, vor = n ? [0.12, -0.2] : [-0.2, 0.12]; hocke(u, 0.045 * b, 0.8 * b, vor.map(v => v * b), s * 0.5 * b); // Ein Fuß geht zurück, das vordere Knie beugt sich
    u.arme(2.6 - b * 1.9); u.schwingen.forEach((a, i) => { if (i === n) a.rotation.set(1.25 * b, 0, a.rotation.z * (1 - b) - a.userData.s * 0.75 * b); else a.rotation.set(-0.5 * b, 0, a.rotation.z * (1 - b) + a.userData.s * 1.5 * b); }); } // Verbeugung: ein Flügel vor den Bauch, der andere schwungvoll zur Seite, erst links, dann rechts
  else if (nr === 7) { figur.position.y = y + t * (1.5 + sin(6) * 0.25); k.position.x = sin(4) * 0.75 * t; k.rotation.z = -Math.cos(p * P * 4) * 0.3 * t; k.rotation.x = -0.25 * t; u.arme(ende ? 2.6 : 1.5 + sin(26) * 1.1); u.beine(sin(13) * 0.25 * t); } // Flatterflug
  else if (nr === 8) { const w = ende ? 0 : sin(12) * 0.34 * (1 - p * 0.75) * t; k.scale.set(1 - w * 0.6, 1 + w, 1 - w * 0.6); k.rotation.z = sin(9) * 0.14 * t; u.arme(1.4 + w * 3.5 + (1 - t) * 1.2); } // Wackelpudding
  else if (nr === 9) { const um = sanft(klemm((p - 0.45) * 10)), x = p < 0.5 ? p * 2 : 2 - p * 2; k.rotation.y = (P / 2 - P * um) * t; k.position.x = 0.85 * sanft(x); k.rotation.z = 0; u.beine(sin(14) * 0.75 * t); u.arme(0.4 + (1 - t) * 2.2); } // Moonwalk: vorwärts laufen, rückwärts gleiten
  else if (nr === 10) { const n = Math.floor(p * 8), r = klemm((p * 8 % 1) * 5), von = ROBOTER[n ? n - 1 : 7], nach = ROBOTER[n % 8], m = i => von[i] + (nach[i] - von[i]) * r; if (!ende) { k.rotation.set(m(1), m(2), m(3)); u.arme(m(0)); u.beine(m(4)); } } // Roboter: ruckt von Haltung zu Haltung
  else if (nr === 11) { // Bauchrutscher wie ein Pinguin: in die Knie, Hechtsprung, auf dem Bauch eine Runde gleiten, aufspringen. Der Kopf bleibt oben, deshalb berührt der Schnabel den Boden nicht
    if (!ende && p < 0.1) { hocke(u, 0.17 * Math.sin(p / 0.1 * P), 0.25 * Math.sin(p / 0.1 * P)); u.arme(2.6 - p * 18); }
    else if (!ende) {
      const l = sanft(klemm(Math.min((p - 0.1) / 0.14, (1 - p) / 0.14))), w = sanft(klemm((p - 0.14) / 0.76)) * P * 2, hoch = Math.sin(klemm((p - 0.1) / 0.16) * P) * 0.55 + Math.sin(klemm((p - 0.84) / 0.16) * P) * 0.4, sx = -Math.sin(w), sz = -Math.cos(w);
      k.rotation.order = 'YXZ'; k.rotation.set(-0.84 * l, w, 0); k.position.set((Math.cos(w) * 0.85 - sx * 0.6) * l, hoch - 0.2 * l, (-Math.sin(w) * 0.85 - sz * 0.6) * l);
      [0, 1].forEach(i => u.bein(i, (-0.75 + Math.sin(p * 46 + i * P) * 0.22) * l, -0.35 * l, -0.7 * l)); u.arme(0.8 + (1 - l) * 1.8 + Math.sin(p * 40) * 0.12 * l); u.schwingen.forEach(a => { a.rotation.x = -0.9 * l; });
    } }
  else if (nr === 12) { const a = ende ? 0 : p * P * 8; k.rotation.order = 'YXZ'; k.rotation.x = P / 2 * t; k.rotation.y = a; k.position.set(-Math.sin(a) * t, 0.55 * t, -Math.cos(a) * t); u.arme(1.6 + (1 - t)); u.beine(sin(12) * 1.1 * t); } // Breakdance auf dem Rücken
  else if (nr === 13) { const g = 1 + t * 0.85, s = Math.abs(sin(6)); k.scale.setScalar(g); figur.position.y = y + s * 0.35 * t; k.rotation.z = sin(6) * 0.12 * t; u.beine(sin(6) * 0.6 * t); u.arme(0.9 + s * 1.7); } // Riesenkronk stampft
  else if (nr === 14) { const d = sanft(klemm(Math.min(p, 1 - p) * 8)), w = sanft(klemm((p - 0.14) / 0.72)) * P * 2, R = 1.55; k.rotation.order = 'YXZ'; k.rotation.y = P / 2 * d; k.rotation.x = ende ? 0 : w; k.position.set(-Math.sin(w) * R, R - Math.cos(w) * R, 0); u.arme(1.5 + sin(20) * 0.5 * d + (1 - d)); } // Looping
  else { const s = Math.abs(Math.sin(p * P * 3)); if (!ende && s < 0.35) hocke(u, 0.15 * (1 - s / 0.35) * t); figur.position.y = y + s * 0.9; k.rotation.y = ende ? 0 : p * P * 2; }
}
