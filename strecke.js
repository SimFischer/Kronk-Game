// Live-Strecke fürs Smartboard: Alle Figuren der Klasse laufen von links nach rechts durch die Runden der Show.
import * as THREE from './vendor/three.module.js';
import { juble } from './figur.js?v=37';

const SCHRIFT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif';
const klemme = (x, a, b) => Math.max(a, Math.min(b, x)), Y = 16; // hoch über der Lagune, damit keine Insel im Weg steht
const FELDER = [0x8d5fe8, 0x2f9df0, 0xff6fa3, 0x35c987, 0xff8a2b, 0x1fb8c9];

// Name auf weißem Schild. vorn: goldenes Schild für die Führung
function zettel(text, hoch, farbe) { // farbe: Streifen in der Teamfarbe
  const extra = farbe ? 26 : 0;
  const bild = gold => { const c = document.createElement('canvas'), k = c.getContext('2d'), f = `900 46px ${SCHRIFT}`; k.font = f; const b = Math.ceil(k.measureText(text).width) + 36 + extra; c.width = b; c.height = 64; k.font = f; k.fillStyle = '#17182e'; k.beginPath(); k.roundRect(0, 0, b, 64, 18); k.fill(); k.fillStyle = gold ? '#ffd02e' : '#ffffff'; k.beginPath(); k.roundRect(4, 4, b - 8, 56, 14); k.fill(); if (farbe) { k.save(); k.clip(); k.fillStyle = '#' + farbe.toString(16).padStart(6, '0'); k.fillRect(b - 4 - extra, 4, extra, 56); k.restore(); } k.fillStyle = '#17182e'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, (b - extra) / 2, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const weiss = bild(false), gold = bild(true), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: weiss, depthTest: false, toneMapped: false, fog: false })); s.center.set(1, 0.5); s.renderOrder = 6; s.scale.set(hoch * weiss.image.width / 64, hoch, 1);
  s.fuehrt = an => { s.material.map = an ? gold : weiss; s.renderOrder = an ? 7 : 6; }; s.weg = () => { weiss.dispose(); gold.dispose(); s.material.dispose(); }; return s;
}

// Platznummer, liegt am Anfang der Bahn auf dem Boden
const ziffern = [];
function platznummer(nr) {
  if (!ziffern[nr]) { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = 128; k.fillStyle = '#17182e'; k.beginPath(); k.arc(64, 64, 60, 0, 7); k.fill(); k.fillStyle = nr ? '#ffffff' : '#ffd02e'; k.font = `900 84px ${SCHRIFT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(nr + 1, 64, 70); const t = ziffern[nr] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
  return new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ziffern[nr], transparent: true, toneMapped: false, fog: false }));
}

export function erstelleStrecke(welt) {
  const { lage, sammler, netz } = welt, kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t); let laeufer = [], zuletzt = 0, runden = 1, vorn = null, zeigt = Infinity, rang = new Map(), bahnZ = null, links = -17, lang = 38, tafel = false; // tafel: Bei höchstens fünf Bahnen stehen die Namen links am Start, die Figuren laufen ohne Schild
  // bahnZ: Platz -> Bahn, wenn nur die Vordersten laufen
  const ort = weit => links + lang * klemme(weit / runden, 0, 1);
  // spieler: [{ id, name, stil, weit, patzer, fertig }], namen der Spiele als Schilder am Rand
  // nur: So viele Bahnen gibt es. Dann gehört jede Bahn zu einem Platz, und wer überholt, wechselt die Bahn
  function baue(spieler, spiele, nur = Infinity) {
    laeufer.forEach(l => l.zettel.weg()); runden = Math.max(1, spiele.length); vorn = null; zuletzt = 0; zeigt = nur; rang = new Map();
    const g = welt.buehne(), n = Math.max(1, Math.min(nur, spieler.length)), wenige = tafel = n <= 5, start = wenige ? 13 : 6.4, abst = klemme(20 / n, 0.66, wenige ? 3.6 : 2.3), tief = Math.max(7, n * abst + 1), gr = klemme(abst * 0.95, 0.95, wenige ? 2.4 : 1.65), s = sammler(), feld = (wenige ? 31.5 : 38) / runden; links = wenige ? -10.5 : -17; lang = feld * runden;
    welt.figur.visible = false; welt.figur.position.set(0, Y, 0);
    s.form(kasten(start, 0.6, tief), 0xffc81f, lage(links - start / 2, Y - 0.3, 0)); s.form(kasten(5, 0.6, tief), 0xffc81f, lage(links + lang + 2.5, Y - 0.3, 0)); // Start und Ziel
    for (let i = 0; i < runden; i++) {
      const x = links + feld * (i + 0.5); s.form(kasten(feld, 0.6, tief), FELDER[i % 6], lage(x, Y - 0.3, 0)); s.form(kasten(0.16, 0.04, tief), 0xffffff, lage(x - feld / 2, Y + 0.01, 0));
      const eng = runden > 7, hoch = eng && i % 2; // Bei vielen Runden stehen die Schilder in zwei Reihen
      const sch = welt.schild(Math.min(eng ? feld * 2 - 0.4 : feld - 0.4, 6.6), 1.5); sch.position.set(x, Y + 0.95 + (hoch ? 0.75 : 0), -tief / 2 - 0.3 - (hoch ? 1.55 : 0)); sch.rotation.x = -0.55; sch.setze(spiele[i]); g.add(sch);
    }
    for (let j = 0; j < Math.floor(tief / 0.7); j++) for (let k = 0; k < 2; k++) s.form(kasten(0.6, 0.05, 0.7), (j + k) % 2 ? 0x17182e : 0xffffff, lage(links + lang + 0.3 + k * 0.6, Y + 0.01, -tief / 2 + 0.35 + j * 0.7)); // Ziellinie
    [-1, 1].forEach(r => s.form(new THREE.CapsuleGeometry(0.28, lang + start + 4.6, 4, 10).rotateZ(Math.PI / 2), 0xffffff, lage(links + (lang - start + 5) / 2, Y, r * tief / 2)));
    for (let i = 1; i < n; i++) s.form(kasten(lang, 0.02, 0.05), 0xffffff, lage(links + lang / 2, Y + 0.005, (i - n / 2) * abst));
    g.add(s.netz()); bahnZ = spieler.length > nur ? i => (Math.min(i, n - 1) - (n - 1) / 2) * abst : null;
    if (bahnZ) for (let i = 0; i < n; i++) { const m = platznummer(i); m.position.set(links - 11.6, Y + 0.03, bahnZ(i)); g.add(m); }
    const schatten = new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), dunkel = new THREE.MeshBasicMaterial({ color: 0x17182e, transparent: true, opacity: 0.28, depthWrite: false }), loch = new THREE.MeshBasicMaterial({ color: 0x0d3f7a });
    laeufer = [...spieler].sort((a, b) => (a.team || 0) - (b.team || 0) || (a.id < b.id ? -1 : 1)).map((p, i) => { // Teams laufen nebeneinander
      const m = welt.kollege(p.stil), fleck = new THREE.Mesh(schatten, dunkel), grube = new THREE.Mesh(schatten, loch), z = bahnZ ? 0 : (i - (n - 1) / 2) * abst, x = ort(p.weit), zt = zettel(p.name, klemme(abst * 0.95, 0.74, wenige ? 1.35 : 1.05), p.farbe); if (wenige) { zt.scale.multiplyScalar(Math.min(1, 8.2 / zt.scale.x)); zt.center.x = 0; }
      m.scale.setScalar(gr); fleck.scale.setScalar(gr * 1.1); grube.scale.setScalar(gr * 1.7); grube.visible = false; g.add(m, fleck, grube, zt);
      return { id: p.id, m, fleck, grube, zettel: zt, z, zSoll: z, gross: null, x, soll: x, gr, weit: p.weit, patzer: p.patzer, fertig: p.fertig, sturz: 0, jubel: p.stil[5] || 0, takt: i * 0.37, vx: 0 };
    });
    welt.setzeKamera(() => { const d = Math.max(welt.weite(28.5, 20), (tief + 5) * 1.28); return [0.5, Y + d * 0.84, d * 0.56 - 0.2, 0.5, Y, -0.2]; }); welt.zeigeMenue(false); stand(spieler, zeigt);
  }
  // Neuer Stand. Liefert, was sich Spannendes getan hat. nur: so viele der Vordersten sind zu sehen
  function stand(spieler, nur = Infinity) {
    const neu = { ziel: [], fuehrt: null }, plaetze = [...spieler].sort((a, b) => b.fertig - a.fertig || (a.fertig ? a.zeit - b.zeit : b.weit - a.weit) || (rang.get(a.id) ?? 99) - (rang.get(b.id) ?? 99)), lage_ = new Map(plaetze.map((p, i) => [p.id, i])); zeigt = nur; rang = lage_; // bei Gleichstand bleibt vorn, wer schon vorn war
    for (const p of spieler) {
      const l = laeufer.find(x => x.id === p.id); if (!l) continue; if (p.patzer > l.patzer && l.sturz <= 0 && !p.fertig) l.sturz = 1.3; if (p.fertig && !l.fertig) neu.ziel.push(p);
      Object.assign(l, { patzer: p.patzer, fertig: p.fertig, weit: p.weit, soll: ort(p.fertig ? runden : Math.min(p.weit, runden - 0.03)) + (p.fertig ? 2.4 : 0), da: lage_.get(p.id) < nur }); if (bahnZ && l.da) l.zSoll = bahnZ(lage_.get(p.id)); l.gross ??= l.da ? 1 : 0;
    }
    const erster = plaetze[0]; if (erster && erster.weit > 0.15 && erster.id !== vorn && !(plaetze.find(p => p.id === vorn)?.weit >= erster.weit && !erster.fertig)) { neu.fuehrt = erster; vorn = erster.id; laeufer.forEach(l => l.zettel.fuehrt(l.id === vorn)); }
    return neu;
  }
  function takt(t) {
    const dt = Math.min(0.1, zuletzt ? t - zuletzt : 0); zuletzt = t;
    for (const l of laeufer) {
      const u = l.m.userData, k = u.koerper, q = l.takt + t, neu = l.da && l.gross <= 0;
      if (neu && l.gross === 0) { l.gross = -0.5; l.x = l.soll; l.z = l.zSoll; l.sturz = 0; } // neu unter den Vordersten: erscheint, sobald der Vorgänger weg ist
      l.gross = l.da ? Math.min(1, l.gross + dt * 2.5) : Math.max(0, l.gross - dt * 5); l.z += (l.zSoll - l.z) * (1 - Math.exp(-dt * 4));
      const da = l.gross > 0; l.m.visible = l.fleck.visible = da; l.zettel.visible = tafel ? l.da : l.gross > 0.5; if (tafel) l.zettel.position.set(links - 10.2, Y + 0.3, l.zSoll); l.grube.visible = false; if (!da) { if (!l.da) l.x = l.soll; continue; } l.m.scale.setScalar(l.gr * l.gross);
      let hoch = 0; k.scale.set(1, 1, 1); k.position.set(0, 0, 0); k.rotation.set(0, 0, 0, 'XYZ');
      if (l.sturz > 0) { // Falltür: hochspringen, durchfallen, wieder auftauchen
        const vorher = l.sturz; l.sturz -= dt; const p = 1 - Math.max(0, l.sturz) / 1.3; l.grube.visible = p < 0.9; u.arme(2.5 + Math.sin(t * 38) * 0.4); u.beine(Math.sin(t * 30)); hoch = p < 0.3 ? Math.sin(p / 0.3 * Math.PI) * 1.1 : p < 0.55 ? -((p - 0.3) / 0.25) * 3.2 : p < 0.72 ? -3.2 : -3.2 + 3.2 * (1 - (1 - (p - 0.72) / 0.28) ** 2);
        l.fleck.visible = false; l.m.visible = hoch > -2.6; if (vorher > 0.65 && l.sturz <= 0.65) welt.streue(l.x, Y, l.z, 12, 'wasser');
      } else {
        const weg = l.soll - l.x, v = Math.abs(weg) < 0.02 ? 0 : klemme(weg * 1.1, -3, 7); l.x += v * dt; const lauf = Math.min(1, Math.abs(v) / 1.2);
        if (l.fertig && !lauf) { const z = q % 3.4; l.m.rotation.y = Math.PI + 0.35; juble(l.m, l.jubel, Math.min(1, z / 2), 0); hoch = l.m.position.y; } else { u.beine(Math.sin(q * 15) * 0.9 * lauf); u.arme(0.4 + Math.abs(Math.sin(q * 15)) * 0.4 * lauf); hoch = lauf ? Math.abs(Math.sin(q * 15)) * 0.16 : Math.max(0, Math.sin(q * 2.6)) ** 8 * 0.12; k.rotation.z = Math.sin(q * 15) * 0.07 * lauf; l.m.rotation.y = -Math.PI / 2 - 0.75; }
      }
      l.m.position.set(l.x, Y + hoch * l.gr, l.z); l.fleck.position.set(l.x, Y + 0.03, l.z); l.grube.position.set(l.x, Y + 0.02, l.z); if (!tafel) l.zettel.position.set(l.x - 0.75 * l.gr, Y + 0.35, l.z);
    }
  }
  return { baue, stand, takt, hat: ids => laeufer.length === ids.length && ids.every(i => laeufer.some(l => l.id === i)) };
}
