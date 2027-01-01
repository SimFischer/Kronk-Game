// Kleiderschrank: Accessoires, Nicknames und die kleine gezeichnete Figur für Listen. Ein Stil ist eine Liste aus sechs Nummern.
import * as THREE from './vendor/three.module.js';

// [Name, Sterne, Farbe oder Kennung]. Neue Teile nur hinten anhängen, sonst wechseln gespeicherte Figuren ihr Aussehen
export const SCHRANK = [
  ['Farbe', [['Orange', 0, 0xff7a1a], ['Pink', 0, 0xff5d9a], ['Türkis', 0, 0x1fc4bd], ['Grün', 0, 0x35c987], ['Lila', 10, 0x7a4ad8], ['Rot', 25, 0xe0304f], ['Himmelblau', 45, 0x2f9df0], ['Nachtblau', 110, 0x2b3264]]],
  ['Muster', [['Ohne', 0], ['Punkte', 6], ['Streifen', 30], ['Sterne', 70]]],
  ['Hut', [['Kamm', 0], ['Kappe', 3], ['Partyhut', 15], ['Zylinder', 40], ['Zauberhut', 65], ['Pilzhut', 90], ['Krone', 130], ['Goldener Zylinder', Infinity]]],
  ['Brille', [['Ohne', 0], ['Runde Brille', 8], ['Sonnenbrille', 35], ['Sternbrille', 80]]],
  ['Umhang', [['Ohne', 0], ['Roter Umhang', 20], ['Blauer Umhang', 55], ['Regenbogen', 150]]],
  ['Jubel', [['Drehung', 0], ['Salto', 12], ['Hampelmann', 50], ['Rakete', 100]]]
];
export const GOLDHUT = 7;
export const offen = (art, nr, ich) => art === 2 && nr === GOLDHUT ? !!ich.gold : ich.sterne >= SCHRANK[art][1][nr][1];
// Alles, was Sterne kostet, in der Reihenfolge des Freischaltens
export const LEISTE = SCHRANK.flatMap(([, teile], art) => teile.map(([name, ab], nr) => ({ art, nr, name: art === 0 ? `Farbe ${name}` : art === 1 ? `Muster ${name}` : art === 5 ? `Jubel ${name}` : name, ab }))).filter(x => x.ab > 0 && x.ab < Infinity).sort((a, b) => a.ab - b.ab);
export const pruefeStil = s => SCHRANK.map(([, teile], i) => Number.isInteger(s?.[i]) && teile[s[i]] ? s[i] : 0);

// Nicknames aus zwei Wortlisten: kein freier Text, also keine echten Namen und keine Beleidigungen
const VORN = ['Blitz', 'Turbo', 'Wirbel', 'Donner', 'Sonnen', 'Mond', 'Sternen', 'Wolken', 'Feuer', 'Eis', 'Gold', 'Silber', 'Pixel', 'Zauber', 'Rätsel', 'Sprint', 'Konfetti', 'Nebel', 'Gipfel', 'Wellen', 'Funken', 'Sturm', 'Raketen', 'Dschungel'];
const HINTEN = ['Otter', 'Fuchs', 'Panda', 'Dachs', 'Luchs', 'Igel', 'Falke', 'Hai', 'Koala', 'Pinguin', 'Tiger', 'Biber', 'Delfin', 'Eule', 'Gecko', 'Krake', 'Lama', 'Marder', 'Puma', 'Rabe', 'Waschbär', 'Hamster', 'Yeti', 'Drache'];
export const WORTE = [VORN, HINTEN];
export const nickname = s => `${VORN[s.a] || VORN[0]}-${HINTEN[s.b] || HINTEN[0]}`;
export const wuerfle = () => ({ a: Math.floor(Math.random() * VORN.length), b: Math.floor(Math.random() * HINTEN.length) });

// ---- 3D ----
const REGENBOGEN = [0xe0304f, 0xff8a2b, 0xffc81f, 0x35c987, 0x2f9df0, 0x7a4ad8];
const sternform = (r, dick) => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; f[i ? 'lineTo' : 'moveTo'](Math.sin(w) * q, Math.cos(w) * q); } return new THREE.ExtrudeGeometry(f, { depth: dick, bevelEnabled: false }); };
// Kleidet eine Figur aus baueFigur ein. Mehrfacher Aufruf tauscht die alten Teile aus
export function zieheAn(figur, stil) {
  const v = figur.userData, [farbe, muster, hut, brille, umhang] = pruefeStil(stil);
  v.haut.color.setHex(SCHRANK[0][1][farbe][2]); v.kamm.forEach(k => { k.visible = hut === 0; });
  if (v.kleidung) { v.koerper.remove(v.kleidung); v.kleidung.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  const g = v.kleidung = new THREE.Group(); v.koerper.add(g);
  const teil = (geo, f, x, y, z, eltern = g, rau = 0.5) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: f, roughness: rau, side: THREE.DoubleSide })); m.position.set(x, y, z); m.castShadow = true; eltern.add(m); return m; };
  // Muster sitzt auf Rücken und Seiten, das Gesicht bleibt frei. w = 0 zeigt nach hinten
  const aufHaut = (w, y, fn) => { const m = fn(); m.position.set(Math.sin(w) * 0.515, y, Math.cos(w) * 0.515); m.rotation.y = w; return m; };
  if (muster === 1) [[0, 1.3], [0.9, 1.3], [-0.9, 1.3], [0.45, 1.04], [-0.45, 1.04], [1.35, 1.04], [-1.35, 1.04]].forEach(([w, y]) => aufHaut(w, y, () => teil(new THREE.SphereGeometry(0.11, 12, 8), 0xffffff, 0, 0, 0)).scale.set(1, 1, 0.3));
  if (muster === 2) [1.02, 1.2, 1.38].forEach(y => { const m = teil(new THREE.TorusGeometry(0.5, 0.05, 8, 24, Math.PI), 0xffffff, 0, y, 0); m.rotation.x = Math.PI / 2; });
  if (muster === 3) [[0, 1.28, 0.17], [0.95, 1.2, 0.12], [-0.95, 1.2, 0.12], [0.5, 1, 0.09], [-0.5, 1, 0.09]].forEach(([w, y, r]) => aufHaut(w, y, () => teil(sternform(r, 0.04), 0xffd02e, 0, 0, 0)));
  const h = new THREE.Group(); h.position.set(0, 1.74, 0.03); h.rotation.x = 0.1; g.add(h); // Hüte sitzen auf dem Kopf
  if (hut === 1) { const k = teil(new THREE.SphereGeometry(0.47, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xe0304f, 0, -0.06, 0, h); k.scale.y = 0.72; const s = teil(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 20), 0xffffff, 0, -0.02, -0.42, h); s.scale.z = 0.9; teil(new THREE.SphereGeometry(0.06, 8, 6), 0xffffff, 0, 0.29, 0, h); }
  if (hut === 2) { teil(new THREE.ConeGeometry(0.34, 0.8, 20), 0xff3d9a, 0, 0.4, 0, h); [0.2, 0.42].forEach((y, i) => { const r = teil(new THREE.TorusGeometry(0.3 - i * 0.1, 0.035, 6, 20), 0xffd02e, 0, y, 0, h); r.rotation.x = Math.PI / 2; }); teil(new THREE.SphereGeometry(0.11, 10, 8), 0xffd02e, 0, 0.83, 0, h); }
  if (hut === 3 || hut === GOLDHUT) { const gold = hut === GOLDHUT, f = gold ? 0xffc81f : 0x23264a; teil(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 26), f, 0, 0.06, 0, h, gold ? 0.25 : 0.5); teil(new THREE.CylinderGeometry(0.4, 0.36, 0.62, 24), f, 0, 0.38, 0, h, gold ? 0.25 : 0.5); teil(new THREE.CylinderGeometry(0.385, 0.375, 0.14, 24), gold ? 0xe6127a : 0xe0304f, 0, 0.16, 0, h); }
  if (hut === 4) { teil(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 26), 0x5b3cc4, 0, 0.05, 0, h); teil(new THREE.ConeGeometry(0.4, 0.62, 20), 0x5b3cc4, 0, 0.36, 0, h); const s = teil(new THREE.ConeGeometry(0.19, 0.5, 16), 0x5b3cc4, 0, 0.72, 0.1, h); s.rotation.x = 0.5; [0, 2.1, 4.2].forEach(w => { const a = teil(sternform(0.1, 0.03), 0xffd02e, Math.sin(w) * 0.3, 0.24, Math.cos(w) * 0.3, h); a.rotation.y = w; }); }
  if (hut === 5) { const k = teil(new THREE.SphereGeometry(0.66, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xe0304f, 0, -0.02, 0, h); k.scale.y = 0.75; teil(new THREE.CircleGeometry(0.66, 24), 0xfff0cf, 0, -0.02, 0, h).rotation.x = Math.PI / 2; [[0, 0.1], [0.9, 0.8], [0.9, 2.4], [0.9, 4], [0.9, 5.5]].forEach(([n, w]) => teil(new THREE.SphereGeometry(0.13, 10, 8), 0xffffff, Math.sin(w) * Math.sin(n) * 0.62, Math.cos(n) * 0.46, Math.cos(w) * Math.sin(n) * 0.62, h).scale.setScalar(0.9)); }
  if (hut === 6) { teil(new THREE.CylinderGeometry(0.42, 0.38, 0.2, 24, 1, true), 0xffc81f, 0, 0.12, 0, h, 0.25); for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; teil(new THREE.ConeGeometry(0.13, 0.3, 8), 0xffc81f, Math.sin(w) * 0.36, 0.34, Math.cos(w) * 0.36, h, 0.25); teil(new THREE.SphereGeometry(0.055, 8, 6), i % 2 ? 0x2f9df0 : 0xe6127a, Math.sin(w) * 0.43, 0.13, Math.cos(w) * 0.43, h, 0.2); } }
  if (brille) [-1, 1].forEach(s => {
    const x = s * 0.17, y = 1.42, z = -0.66;
    if (brille === 1) teil(new THREE.TorusGeometry(0.14, 0.03, 8, 22), 0x1c2350, x, y, z);
    if (brille === 2) { const m = teil(new THREE.SphereGeometry(0.17, 16, 10), 0x15172c, x, y, z + 0.03, g, 0.15); m.scale.set(1, 0.8, 0.35); }
    if (brille === 3) { const m = teil(sternform(0.2, 0.04), 0xff3d9a, x, y, z - 0.02); m.rotation.z = s * 0.15; teil(new THREE.CircleGeometry(0.08, 14), 0x15172c, x, y, z - 0.03); }
    const b = teil(new THREE.BoxGeometry(0.035, 0.035, 0.5), brille === 3 ? 0xff3d9a : 0x1c2350, s * 0.4, y, -0.42); b.rotation.y = s * 0.42;
  });
  if (brille) teil(new THREE.BoxGeometry(0.1, 0.035, 0.035), brille === 3 ? 0xff3d9a : 0x1c2350, 0, 1.42, -0.67);
  if (umhang) { // Tuch am Rücken, unten weiter als oben
    const bahn = (von, bis, f) => { const m = teil(new THREE.CylinderGeometry(0.56, 0.84, 1.02, 10, 1, true, von, bis - von), f, 0, 0.78, 0.02); return m; };
    if (umhang === 3) REGENBOGEN.forEach((f, i) => bahn(-1.2 + i * 0.4, -0.8 + i * 0.4, f)); else bahn(-1.2, 1.2, umhang === 1 ? 0xe0304f : 0x1b5fd9);
    const kragen = teil(new THREE.TorusGeometry(0.53, 0.06, 8, 24, Math.PI), 0xffd02e, 0, 1.28, 0); kragen.rotation.x = Math.PI / 2;
  }
}
// Jubelpose: p läuft von 0 bis 1, y ist der Boden
export function juble(figur, nr, p, y) {
  const u = figur.userData, k = u.koerper, huepf = Math.abs(Math.sin(p * Math.PI * 3)); k.rotation.set(0, 0, 0); k.position.set(0, 0, 0); u.arme(2.6); u.beine(0);
  if (nr === 1) { const w = p < 1 ? (p * 2 % 1) * Math.PI * 2 : 0; figur.position.y = y + Math.abs(Math.sin(p * Math.PI * 2)) * 1.5; k.rotation.x = -w; k.position.set(0, 1 - Math.cos(w), Math.sin(w)); u.beine(Math.sin(w) * 0.6); }
  else if (nr === 2) { const s = Math.abs(Math.sin(p * Math.PI * 5)); figur.position.y = y + s * 0.5; u.arme(0.3 + s * 2.5); u.beine(Math.sin(p * Math.PI * 10) * 0.6); }
  else if (nr === 3) { figur.position.y = y + Math.sin(p * Math.PI) * 3.4; k.rotation.y = p < 1 ? p * Math.PI * 10 : 0; u.arme(p < 0.5 ? 0.1 : 2.6); }
  else { figur.position.y = y + huepf * 0.9; k.rotation.y = p < 1 ? p * Math.PI * 2 : 0; }
}

// ---- Kleine gezeichnete Figur: fester Text, nur Nummern von außen ----
const hex = f => '#' + f.toString(16).padStart(6, '0');
const S = 'stroke="#1c2350" stroke-width="2.5" stroke-linejoin="round"', stern = (x, y, r, f) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const w = i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; return `${(x + Math.sin(w) * q).toFixed(1)} ${(y - Math.cos(w) * q).toFixed(1)}`; }).join('L')}z" fill="${f}"/>`;
const zylinder = (f, band) => `<path d="M21 4h22l-2 16H23z" fill="${f}" ${S}/><path d="M22.500 13h19l-.8 6H23.300z" fill="${band}"/><rect x="13" y="18" width="38" height="5" rx="2.500" fill="${f}" ${S}/>`;
const HUETE = [
  '<g fill="#ffc531" stroke="#1c2350" stroke-width="2"><circle cx="25" cy="19" r="4"/><circle cx="39" cy="19" r="4"/><circle cx="32" cy="17" r="5.500"/></g>',
  `<path d="M15 24c0-18 34-18 34 0z" fill="#e0304f" ${S}/><rect x="16" y="21" width="32" height="5" rx="2.500" fill="#fff" ${S}/>`,
  `<path d="M32 2 44 23H20z" fill="#ff3d9a" ${S}/><path d="m27 12 11 1m-14 5 17 1" stroke="#ffd02e" stroke-width="3"/><circle cx="32" cy="3" r="3" fill="#ffd02e"/>`,
  zylinder('#23264a', '#e0304f'),
  `<path d="M36 1 44 20H20z" fill="#5b3cc4" ${S}/><rect x="11" y="18" width="42" height="5" rx="2.500" fill="#5b3cc4" ${S}/>${stern(33, 14, 4, '#ffd02e')}`,
  `<path d="M10 24C10 0 54 0 54 24z" fill="#e0304f" ${S}/><circle cx="32" cy="11" r="4" fill="#fff"/><circle cx="20" cy="18" r="3.500" fill="#fff"/><circle cx="44" cy="18" r="3.500" fill="#fff"/>`,
  `<path d="M18 23 16 7l8 7 8-10 8 10 8-7-2 16z" fill="#ffc81f" ${S}/><circle cx="32" cy="18" r="2.500" fill="#e6127a"/>`,
  zylinder('#ffc81f', '#e6127a')
];
const BRILLEN = ['', '<g fill="none" stroke="#1c2350" stroke-width="2.500"><circle cx="26" cy="35" r="6"/><circle cx="38" cy="35" r="6"/></g>', '<path d="M18 31h28v4c0 7-12 7-14 1-2 6-14 6-14-1z" fill="#15172c"/>', stern(25, 35, 8, '#ff3d9a') + stern(39, 35, 8, '#ff3d9a') + '<circle cx="25" cy="35" r="2.500" fill="#15172c"/><circle cx="39" cy="35" r="2.500" fill="#15172c"/>'];
export function bildchen(stil) {
  const [farbe, muster, hut, brille, umhang] = pruefeStil(stil), e = document.createElement('span'); e.className = 'bildchen';
  const tuch = umhang ? `<path d="M17 42 7 68h50L47 42z" fill="${['', '#e0304f', '#1b5fd9', 'url(#kronkbogen)'][umhang]}" ${S}/>` : '';
  const m = ['', '<g fill="#fff"><circle cx="21" cy="50" r="2.500"/><circle cx="43" cy="50" r="2.500"/><circle cx="32" cy="51" r="2.500"/></g>', '<path d="M17 47h30M17 52h30" stroke="#fff" stroke-width="2.500"/>', stern(22, 51, 3.500, '#ffd02e') + stern(42, 51, 3.500, '#ffd02e') + stern(32, 52, 3, '#ffd02e')][muster];
  e.innerHTML = `<svg viewBox="0 0 64 72" aria-hidden="true">${umhang === 3 ? '<defs><linearGradient id="kronkbogen"><stop offset="0" stop-color="#e0304f"/><stop offset=".3" stop-color="#ffc81f"/><stop offset=".6" stop-color="#35c987"/><stop offset="1" stop-color="#7a4ad8"/></linearGradient></defs>' : ''}${tuch}<rect x="16" y="17" width="32" height="48" rx="16" fill="${hex(SCHRANK[0][1][farbe][2])}" ${S}/><ellipse cx="32" cy="35" rx="13" ry="9" fill="#fff"/><ellipse cx="27" cy="35" rx="2.300" ry="3.800" fill="#1c2350"/><ellipse cx="37" cy="35" rx="2.300" ry="3.800" fill="#1c2350"/>${m}<path d="M16.500 57h31" stroke="#fff" stroke-width="4"/>${HUETE[hut]}${BRILLEN[brille]}</svg>`;
  return e;
}
