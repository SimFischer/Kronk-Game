// Glasbrücke, Dünnes Eis und Sprungturm. Die übrigen Spiele stehen in spiele-mehr.js, wissen.js, wissen-mehr.js, eierjagd.js, rennen.js und kronenturm.js. Jedes liefert dieselben Bausteine, den Ablauf steuert spiel.js:
//   treffer      antippbare Flächen der aktuellen Aufgabe
//   zeige(i, o)  Aufgabe i mit den Antworten o anzeigen (null = gesperrter Platz)
//   gut / schlecht  Bewegung nach der Wahl; zurueck(i) stellt danach auf und nennt die nächste Aufgabe
//   takt(dt, q)  läuft mit, solange gewählt wird; q ist die restliche Frist von 1 bis 0
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=38';
import { zieheAn, juble } from './figur.js?v=38';
import { kommasprung } from './kommasprung.js?v=38';
import { mehrSpiele } from './spiele-mehr.js?v=38';
import { erstelleStrecke } from './strecke.js?v=38';
import { eierjagd, GEGNER } from './eierjagd.js?v=38';
import { rennSpiele } from './rennen.js?v=38';
import { kronenturm } from './kronenturm.js?v=38';
import { wissensSpiele } from './wissen.js?v=38';
import { mehrWissen } from './wissen-mehr.js?v=38';

export function erstelleSpiele({ welt, bewege, warte, melde }) {
  const f = welt.figur, u = f.userData, WY = welt.WASSER_Y, { lage, sammler, netz } = welt;
  const mitte = (a, b, p) => a + (b - a) * p, wuerfel = (a, b) => a + Math.random() * (b - a);
  // Drei Gegner lösen dieselbe Zahl Aufgaben in eigenem Tempo. ort(bot, von, nach, p) setzt ihre Figur, pech(bot, p) zeigt einen Fehler
  function wettlauf(g, n, { ort, pech, tempo = [4, 7], flug = 0.8, pechZeit = 0.9, arbeite, schild = 1.45, bange = 0, nass = true, ab = 0.4 }) {
    const bots = GEGNER.map(([name, farbe], nr) => { const b = welt.gegner(nr, name, farbe, 0.85, schild); g.add(b.m); return { ...b, nr, patzer: b.k?.patzer || 0, wert: 0, rest: wuerfel(...tempo), dauer: 6, art: 'denkt', t: 0, platz: 0 }; }); let ich = 0, fertige = 0;
    bots.forEach(b => { b.dauer = b.rest; ort(b, 0, 0, 1); }); welt.zeigeDu(true);
    return { bots, setzeIch(i) { ich = i; }, rang: () => ({ platz: 1 + bots.filter(b => b.platz || b.wert > ich).length, von: 4 }),
      immer(dt) { for (const b of bots) {
        const vorher = b.art; if (b.art === 'denkt' && !b.platz && bange) welt.aengstige(b.m, bange);
        if (b.platz) { b.t += dt; b.m.userData.arme(2.2 + Math.sin(b.t * 8) * 0.3); continue; }
        const a = welt.anteil(b.k); // Mitschüler: Die Figur folgt dem echten Stand
        if (b.art === 'denkt' && a !== null) { const patzt = b.k.patzer > b.patzer, weiter = Math.floor(a * n + 0.01) > b.wert; b.rest = weiter || patzt ? Math.min(b.rest, 1.2) - dt : Math.max(0.6, b.rest - dt); b.m.userData.koerper.rotation.z = Math.sin((b.uhr = (b.uhr || b.nr) + dt) * 3) * 0.05; arbeite?.(b, 1 - b.rest / b.dauer); if (b.rest > 0) continue; b.t = 0; b.art = patzt ? 'pech' : 'springt'; b.patzer = b.k.patzer; }
        if (b.art === 'denkt') { b.rest -= dt * (b.wert > ich + 1 ? 0.45 : b.wert < ich - 1 ? 1.6 : 1); b.m.userData.koerper.rotation.z = Math.sin(b.rest * 3) * 0.05; arbeite?.(b, 1 - Math.max(0, b.rest) / b.dauer); if (b.rest > 0) continue; b.t = 0; b.art = Math.random() < 0.8 ? 'springt' : 'pech'; }
        if (vorher === 'denkt' && b.art === 'pech') welt.fuehle(b.m, 'schreck', pechZeit, { ab });
        b.t += dt; const pechvogel = b.art === 'pech', p = Math.min(1, b.t / (pechvogel ? pechZeit : flug));
        if (pechvogel) pech(b, p); else { ort(b, b.wert, b.wert + 1, p); b.m.userData.arme(0.3 + 2.1 * Math.sin(Math.PI * p)); b.m.userData.beine(0.8 * Math.sin(Math.PI * p)); }
        if (p === 1) { b.m.visible = true; b.m.userData.koerper.rotation.set(0, 0, 0); if (!pechvogel) b.wert++; else ort(b, b.wert, b.wert, 1); b.art = 'denkt'; if (pechvogel) welt.fuehle(b.m, nass ? 'nass' : 'benommen', 1.1); else if (Math.random() < 0.5) welt.fuehle(b.m, 'froh', 0.9); b.rest = b.dauer = wuerfel(...tempo); if (b.wert >= n) { b.platz = ++fertige; melde(`${b.name} ist im Ziel!`, 1.6); } }
      } } };
  }

  // ---- Figur ----
  function stelle(x, y, z) {
    u.krone?.removeFromParent(); u.krone = null; // Gewinn aus dem Kronenturm
    f.position.set(x, y, z); f.rotation.set(0, 0, 0); f.visible = true;
    u.koerper.rotation.set(0, 0, 0); u.koerper.scale.set(1, 1, 1); u.koerper.position.set(0, 0, 0); u.arme(0.3); u.beine(0); welt.trockne(f);
  }
  async function springe(x, y, z, hoehe = 1.9, dauer = 0.46, drehung = 0) {
    const a = f.position.clone();
    await bewege(dauer, p => {
      f.position.set(mitte(a.x, x, p), mitte(a.y, y, p) + hoehe * 4 * p * (1 - p), mitte(a.z, z, p));
      f.rotation.y = drehung ? p * drehung : Math.atan2(a.x - x, a.z - z) * Math.sin(Math.PI * p) * 0.8;
      u.arme(0.3 + 2.1 * Math.sin(Math.PI * p)); u.beine(0.9 * Math.sin(Math.PI * p));
    });
    f.rotation.y = 0; welt.staub(x, z, y);
    await bewege(0.12, p => { const s = Math.sin(Math.PI * p) * 0.2; u.koerper.scale.set(1 + s, 1 - s, 1 + s); });
  }
  let schritt = 0;
  function trabe(dt, tempo) { schritt += dt * tempo; u.beine(Math.sin(schritt) * 0.9); u.arme(0.5 + Math.sin(schritt) * 0.35); f.position.y = Math.abs(Math.sin(schritt)) * 0.13; }
  async function renne(x, z, tempo = 14) {
    const a = f.position.clone(), dauer = Math.max(0.05, Math.hypot(x - a.x, z - a.z) / tempo); let vor = 0;
    await bewege(dauer, p => { f.position.x = mitte(a.x, x, p); f.position.z = mitte(a.z, z, p); f.rotation.y = Math.atan2(a.x - x, a.z - z) * (1 - p); trabe((p - vor) * dauer, 22); vor = p; });
    f.position.y = 0;
  }
  async function falle(x, z, y0, tief, dauer) {
    // Vier Arten zu fallen, alle gleich lang: kippen, erst in der Luft weiterlaufen, Bauchklatscher, Schraube
    const art = Math.floor(Math.random() * 4); welt.fuehle(f, 'schreck', dauer + 0.1, { nass: true });
    await bewege(dauer, p => { const q = art === 1 ? Math.max(0, (p - 0.3) / 0.7) : p; f.position.y = y0 + (tief - y0) * q * q + (art === 1 ? Math.sin(p * 40) * 0.04 * (1 - p) : 0); if (art === 0) u.koerper.rotation.z = p * 1.6; if (art === 2) u.koerper.rotation.x = -1.4 * Math.min(1, p * 1.6); if (art === 3) u.koerper.rotation.y = p * p * 9; });
    f.visible = false; welt.platsch(x, z); await warte(0.6);
  }
  const flaeche = (b, h, t, x, y, z, eltern) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), welt.unsichtbar); m.position.set(x, y, z); eltern.add(m); return { treffer: m }; };

  // ---- 1. Glasbrücke: nur die richtige Platte trägt ----
  function bruecke(n) {
    const abschnitte = []; for (let r = n; r > 0; r -= 4) abschnitte.push(Math.min(4, r));
    const b = welt.baueBruecke(abschnitte); stelle(0, 0, 0.4);
    // Die Gegner hüpfen links und rechts auf eigenen Glasscheiben mit
    const g = welt.gruppe(), bahn = [-5.5, 5.5, 7.3], zOrt = w => w <= 0 ? 0.2 : w > n - 1 && w >= n ? b.inseln.at(-1) + 1 : b.reihen[Math.min(n, w) - 1].z, scheibe = new THREE.CylinderGeometry(0.85, 0.85, 0.16, 20), glas = welt.stoff(0xc9f0fa, 0.2), randS = new THREE.TorusGeometry(0.85, 0.11, 8, 22).rotateX(Math.PI / 2);
    const scheiben = bahn.map((x, k) => Array.from({ length: n + 1 }, (_, w) => { const s = new THREE.Group(); netz(scheibe, glas, 0, -0.1, 0, s); netz(randS, welt.stoff(GEGNER[k][1]), 0, -0.05, 0, s).castShadow = false; s.position.set(x, 0, zOrt(w)); g.add(s); return s; }));
    const W = wettlauf(g, n, { schild: 1, bange: 0.5, ort: (bot, a, c, p) => bot.m.position.set(c >= n && p > 0.99 ? bahn[bot.nr] * 0.55 : bahn[bot.nr], Math.sin(Math.PI * p) * 1.5, mitte(zOrt(a), zOrt(c), p)), pech: (bot, p) => { const s = scheiben[bot.nr][bot.wert + 1]; if (p < 0.4) bot.m.position.set(bahn[bot.nr], Math.sin(Math.PI * p / 0.4) * 1.3, mitte(zOrt(bot.wert), zOrt(bot.wert + 1), p / 0.4)); else { const q = (p - 0.4) / 0.6; if (s.visible) { s.visible = false; welt.streue(bahn[bot.nr], 0, zOrt(bot.wert + 1), 10, 'glas'); } bot.m.position.y = -9 * q * q; bot.m.userData.arme(2.5); } if (p === 1) s.visible = true; }, pechZeit: 1.5 });
    return {
      treffer: [], ziel: { y: 0, z: b.inseln.at(-1) }, immer: W.immer, rang: W.rang,
      zeige(i, o) { W.setzeIch(i); this.treffer = b.reihen[i].platten; this.treffer.forEach((p, k) => welt.beschrifte(p, o[k].text)); },
      async gut(i, k, text, sage) {
        const r = b.reihen[i], p = r.platten[k], danach = b.reihen[i + 1];
        await springe(p.x, 0, p.z + 1); welt.federn(p); welt.beschrifte(p, text); welt.faerbe(p, true); welt.belohne(p); sage();
        if (danach?.abschnitt !== r.abschnitt) { await warte(0.35); await springe(0, 0, b.inseln[r.abschnitt + 1] + 0.4); if (danach) melde('Checkpoint erreicht'); }
      },
      async schlecht(i, k, g, text) {
        const r = b.reihen[i], p = r.platten[k], gut = r.platten[g];
        await springe(p.x, 0, p.z + 1);
        welt.scherben(p); welt.beschrifte(gut, text); welt.faerbe(gut, true);
        await bewege(0.22, x => u.arme(0.3 + 2.4 * x)); await falle(p.x, p.z + 1, 0, WY - 1, 0.85);
      },
      zurueck(i) {
        const a = b.reihen[i].abschnitt; b.reihen.filter(r => r.abschnitt === a).forEach(r => r.platten.forEach(welt.setzeGanz));
        stelle(0, 0, b.inseln[a] + 0.4); return b.reihen.findIndex(r => r.abschnitt === a);
      }
    };
  }

  // ---- 3. Dünnes Eis: frei herumlaufen, nur Schollen mit richtigen Antworten halten ----
  function inseln(n) {
    const g = welt.buehne(), Y = WY + 1.6, R = 1.85, B = Math.sqrt(3) * R, quer = welt.seite() > 1, RAND = quer ? 3 : 2, zielZ = -RAND * R * 1.5 - 8; g.position.y = Y;
    welt.wasserfarbe(0xe8568f, 0xff86b0, 0xffe1ec, 0xffc4d8);
    // Schollen
    const s0 = sammler(); s0.form(new THREE.CylinderGeometry(R * 0.9, R * 0.97, 0.16, 6), 0x8fe0fb, lage(0, -0.08, 0)); s0.form(new THREE.CylinderGeometry(R * 0.97, R * 0.95, 0.42, 6), 0x38aeea, lage(0, -0.37, 0)); s0.form(new THREE.CylinderGeometry(R * 0.93, R * 0.8, 0.5, 6), 0x1f74c9, lage(0, -0.83, 0));
    const scholle = s0.netz(), rissBild = document.createElement('canvas'); rissBild.width = rissBild.height = 256;
    { const k = rissBild.getContext('2d'); k.strokeStyle = '#1767b3'; k.lineCap = 'round';
      for (let a = 0; a < 7; a++) { let x = 128, y = 128, w = a * 0.9 + 0.3; k.lineWidth = 7; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 5; j++) { w += Math.sin(a * 5 + j * 3) * 0.6; x += Math.cos(w) * 24; y += Math.sin(w) * 24; k.lineTo(x, y); } k.stroke(); } }
    const rissStoff = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(rissBild), transparent: true, depthWrite: false }), rissForm = new THREE.CircleGeometry(R * 0.85, 24).rotateX(-Math.PI / 2), pfosten = new THREE.CylinderGeometry(0.1, 0.1, 1.3, 8);
    const zellen = [];
    for (let r = -RAND; r <= RAND; r++) for (let q = -RAND; q <= RAND; q++) if (Math.abs(q + r) <= RAND) {
      const z = { q, r, x: (q + r / 2) * B, z: r * R * 1.5, da: true, weg: false, innen: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 2, k: -1, risse: 0, grenze: 0 };
      z.g = new THREE.Group(); z.g.position.set(z.x, 0, z.z); g.add(z.g); const m = scholle.clone(); m.castShadow = m.receiveShadow = true; z.g.add(m);
      z.riss = new THREE.Mesh(rissForm, rissStoff); z.riss.position.y = 0.02; z.riss.rotation.y = q * 2 + r; z.riss.visible = false; z.g.add(z.riss);
      Object.assign(z, flaeche(B * 0.96, 0.7, R * 1.5, 0, 0, 0, z.g)); zellen.push(z);
    }
    const nachbarn = z => zellen.filter(a => a !== z && Math.max(Math.abs(a.q - z.q), Math.abs(a.r - z.r), Math.abs(a.q + a.r - z.q - z.r)) === 1);
    // Die Wörter stehen direkt auf dem Eis, vorn am Rand der Scholle, damit keine Figur sie verdeckt
    const tafeln = Array.from({ length: 6 }, () => { const t = new THREE.Group(), sch = welt.aufschrift(B - 0.5, 1.6); t.visible = false; sch.rotation.x = -Math.PI / 2; sch.position.set(0, 0.035, 0.42); t.add(sch); return { t, sch }; });
    // Banden mit Schnee, Eiszapfen und Tannen
    const deko = sammler(), ecke = (RAND + 1) * B + 2.2, punkte = [200, 250, 290, 340].map(w => [Math.cos(w * Math.PI / 180) * ecke * 1.1, Math.sin(w * Math.PI / 180) * ecke * 0.92 - 0.5]); punkte.unshift([-ecke * 1.12, ecke * 0.45]); punkte.push([ecke * 1.12, ecke * 0.45]);
    punkte.forEach(([x, z], i) => {
      for (let j = 0; j < 4; j++) deko.form(new THREE.CylinderGeometry(0.75, 0.75, 1, 18), j % 2 ? 0xffffff : 0x7a4ad8, lage(x, -1.3 + j, z));
      deko.form(new THREE.CylinderGeometry(1.15, 0.95, 0.6, 18), 0x35c9d8, lage(x, 2.5, z)); deko.form(new THREE.SphereGeometry(1.1, 18, 8, 0, 6.3, 0, 1.57), 0xffffff, lage(x, 2.75, z, 0, 1, 0.45, 1)); deko.modell('tree_pineRoundC', x, 3, z, i, 2.6);
      const nach = punkte[i + 1]; if (!nach) return; const dx = nach[0] - x, dz = nach[1] - z, l = Math.hypot(dx, dz), w = Math.atan2(-dz, dx), cx = x + dx / 2, cz = z + dz / 2;
      deko.form(new THREE.BoxGeometry(l, 0.55, 0.7), 0x35c9d8, lage(cx, 2.1, cz, w)); deko.form(new THREE.CapsuleGeometry(0.42, l - 0.6, 4, 10).rotateZ(Math.PI / 2), 0xffffff, lage(cx, 2.45, cz, w, 1, 0.6, 1));
      for (let j = 1; j < l / 1.1; j++) { const p = j * 1.1 / l, h = 0.5 + (j * 7 % 5) * 0.16; deko.form(new THREE.ConeGeometry(0.16, h, 6).rotateX(Math.PI), 0xc9f3ff, lage(x + dx * p, 1.85 - h / 2, z + dz * p)); }
    });
    const d0 = deko.netz(); d0.castShadow = true; g.add(d0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, 0.12, 6, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), new THREE.MeshBasicMaterial({ color: 0xffc531 })); g.add(ring); // leuchtender Rand der Scholle, auf der du stehst
    // Mitspieler hüpfen herum und entscheiden sich erst spät, manchmal falsch
    const gegner = GEGNER.map(([name, farbe], i) => { const b = welt.gegner(i, name, farbe, 0.72, 0); g.add(b.m); return { ...b, zelle: null, von: null, p: 1, zeit: 1 + i * 0.5, raus: false, wert: 0, wahl: null, ab: 0 }; }); let stufe = 0; welt.zeigeDu(true);
    welt.plattform(zielZ, 'ziel');
    let hier = zellen.find(z => !z.q && !z.r), weg = [], halt = 0, antwort = [], aktiv = false;
    stelle(hier.x, Y, hier.z + 0.35);
    welt.setzeKamera(() => { const d = welt.weite(quer ? 10.6 : 8.5, 16.5); return [f.position.x * 0.12, Y + d * 0.96, 0.8 + d * 0.42, f.position.x * 0.06, Y, quer ? 0.2 : -0.2]; });
    const brich = (z, warteZeit = 0) => {
      if (!z.da) return; z.da = false; z.riss.visible = true; const dreh = Math.sin(z.q * 3 + z.r);
      bewege(0.75 + warteZeit, p => { const t = Math.max(0, p * (0.75 + warteZeit) - warteZeit) / 0.75; z.g.position.y = t ? -5 * t * t : Math.sin(p * 60) * 0.04; z.g.rotation.set(dreh * t * 0.7, 0, t * 0.5 * dreh); if (p === 1) z.g.visible = false; });
      gegner.filter(b => b.zelle === z && !b.raus).forEach(b => { b.raus = b.nass = true; welt.fuehle(b.m, 'schreck', 0.75 + warteZeit, { nass: true, ab: warteZeit / (0.75 + warteZeit) }); bewege(0.7 + warteZeit, p => { const t = Math.max(0, p * (0.7 + warteZeit) - warteZeit) / 0.7; b.m.position.y = -4 * t * t; b.m.userData.arme(2.4); if (p === 1) { b.m.visible = false; welt.platsch(z.x, z.z); } }); });
    };
    // Rundenende: Wer noch unterwegs war, rettet sich mit einem Satz auf die gewählte Scholle. Wer richtig steht, kommt weiter
    function beende(b) { const z = b.wahl; if (!z?.da) return; const a = b.m.position.clone(); b.zelle = z; b.p = 1; bewege(0.35, p => { b.m.position.set(mitte(a.x, z.x + 0.5, p), Math.sin(Math.PI * p) * 1.2, mitte(a.z, z.z - 0.4, p)); }); if (antwort[z.k]?.gut) b.wert++; }
    function gehe(z) {
      if (!aktiv || !z || (z === hier && !weg.length)) return;
      const von = weg[0] || hier, vor = new Map([[von, null]]), liste = [von]; // Weg über Schollen, die noch da sind
      while (liste.length && !vor.has(z)) { const a = liste.shift(); nachbarn(a).filter(b => b.da && !vor.has(b)).forEach(b => { vor.set(b, a); liste.push(b); }); }
      const pfad = []; if (vor.has(z)) for (let a = z; a && a !== von; a = vor.get(a)) pfad.unshift(a); else if (z.da) pfad.push(z);
      weg = weg.length ? [weg[0], ...pfad] : pfad; halt = 0;
    }
    return {
      treffer: [], ziel: { y: Y, z: zielZ }, felder: 6, rang: () => ({ platz: 1 + gegner.filter(b => b.wert > stufe).length, von: 4 }),
      zeige(i, o) {
        antwort = o; weg = []; halt = 0; ring.visible = true; aktiv = true; stufe = i;
        // Die Karte wird kleiner: nach jeder Aufgabe frieren weniger Randschollen wieder an
        const rand = zellen.filter(z => !z.innen && !z.weg); if (i) for (let j = 0; j < Math.ceil(18 / Math.max(3, n - 1)) && rand.length; j++) rand.splice(Math.floor(Math.random() * rand.length), 1)[0].weg = true;
        const mal = a => a[Math.floor(Math.random() * a.length)], paare = { 2: [[-1, 1]], 1: [[-1.5, 0.5], [-0.5, 1.5], [-1.5, 1.5]], 0: [[-2, 0], [0, 2], [-1, 1], [-2, 1], [-1, 2]] }; let orte;
        do { orte = [-mal([1, 2]), 0, mal([1, 2])].flatMap(r => mal(paare[Math.abs(r)]).map(x => zellen.find(z => z.r === r && Math.abs(z.x - x * B) < 0.1))); } while (orte.includes(hier));
        tafeln.forEach((t, k) => { t.sch.setze(''); orte[k].g.add(t.t); t.t.visible = true; }); welt.gleich(tafeln.map((t, k) => [t.sch, o[k].text]));
        const aussen = zellen.filter(z => !orte.includes(z) && z !== hier).sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));
        zellen.forEach(z => { const neu = !z.da; z.k = orte.indexOf(z); z.risse = 0; z.riss.visible = false; z.da = !z.weg; z.grenze = 0; z.g.rotation.set(0, 0, 0); z.g.visible = z.da;
          if (neu && z.da) { const v = 0.1 + Math.random() * 0.25; bewege(0.45 + v, p => { if (!z.da) return; const t = Math.max(0, p * (0.45 + v) - v) / 0.45; z.g.position.y = -2.5 * (1 - t) ** 2; }); } else z.g.position.y = 0; });
        aussen.forEach((z, j) => { z.grenze = 0.72 - 0.66 * j / aussen.length; }); // außen bricht das Eis zuerst
        const frei = zellen.filter(z => z.da && z.k < 0 && z !== hier);
        gegner.forEach(b => { if (b.raus || !b.zelle?.da) { b.zelle = mal(frei); b.raus = false; b.p = 1; welt.trockne(b.m); } else if (b.zelle.k >= 0) { b.von = b.zelle; b.zelle = mal(frei); b.p = 0; } b.m.visible = true; b.zeit = 0.5 + Math.random(); b.ab = 0.2 + Math.random() * 0.4; const a = welt.anteil(b.k), sicher = a === null ? Math.random() < 0.72 : a * n + 0.01 > b.wert; b.wahl = mal(zellen.filter(z => z.k >= 0 && !!o[z.k].gut === sicher)); });
        this.treffer = zellen;
      },
      tippe(k) { const t = this.treffer[k]; gehe(t?.zelle || t); },
      pfeil(dx, dz) { const von = weg.at(-1) || hier, z = nachbarn(von).filter(a => a.da).map(a => [a, ((a.x - von.x) * dx + (a.z - von.z) * dz)]).sort((a, b) => b[1] - a[1])[0]; if (z?.[1] > 1) gehe(z[0]); },
      laufe(k) { gehe(zellen.find(z => z.k === k)); },
      stand() { return hier.da && !weg.length ? hier.k : -1; },
      takt(dt, q, entscheide) {
        zellen.forEach(z => { if (!z.da || !z.grenze) return; if (q < z.grenze + 0.1) { z.riss.visible = true; z.g.position.y = Math.sin(q * 400 + z.x) * 0.03; } if (q < z.grenze) brich(z); });
        // Mitspieler
        gegner.forEach(b => {
          if (b.raus) return; b.zeit -= dt;
          if (b.p < 1) { b.p = Math.min(1, b.p + dt * 2.6); b.m.userData.beine(Math.sin(b.p * 9) * 0.8); } else if (b.zeit < 0 && q < b.ab) { // jetzt gilt es: auf dem kürzesten Weg zur gewählten Scholle
            b.zeit = 0.12; if (b.zelle !== b.wahl) { const z = nachbarn(b.zelle).filter(z => z.da).sort((a, c) => Math.hypot(a.x - b.wahl.x, a.z - b.wahl.z) - Math.hypot(c.x - b.wahl.x, c.z - b.wahl.z))[0]; if (z) { b.von = b.zelle; b.zelle = z; b.p = 0; } }
          } else if (b.zeit < 0) { const ziele = nachbarn(b.zelle).filter(z => z.da && z.k < 0 && z !== hier && !gegner.some(a => a.zelle === z)); b.zeit = 0.5 + Math.random() * 1.4; if (ziele.length) { b.von = b.zelle; b.zelle = ziele[Math.floor(Math.random() * ziele.length)]; b.p = 0; } }
          const a = b.von || b.zelle, z = b.zelle; b.m.position.set(mitte(a.x, z.x, b.p), Math.sin(Math.PI * b.p) * 0.9, mitte(a.z, z.z, b.p) + 0.3); if (b.p < 1) b.m.rotation.y = Math.atan2(a.x - z.x, a.z - z.z);
        });
        // Eigene Figur: von Scholle zu Scholle laufen
        if (weg.length) {
          const z = weg[0], dx = z.x - f.position.x, dz = z.z + 0.35 - f.position.z, l = Math.hypot(dx, dz), v = 9.5 * dt; f.rotation.y = Math.atan2(-dx, -dz); trabe(dt, 22); f.position.y = Y + Math.sin(Math.min(1, l / B) * Math.PI) * 0.5;
          if (l > v) { f.position.x += dx / l * v; f.position.z += dz / l * v; return; }
          const alt = hier; hier = z; weg.shift(); f.position.set(z.x, Y, z.z + 0.35); welt.staub(z.x, z.z + 0.35, Y);
          if (alt !== hier && alt.k < 0) { alt.risse++; alt.riss.visible = true; if (alt.risse > 1) brich(alt); } // betretenes Eis bekommt Risse
          if (!weg.length) { f.rotation.y = 0; u.beine(0); u.arme(0.4); }
        }
        if (!hier.da && !weg.length) return entscheide(-1);
        // Wer auf einer Tafel-Scholle stehen bleibt, legt sich fest
        ring.position.set(hier.x, 0.05, hier.z); ring.material.color.set(hier.k >= 0 && !weg.length ? 0x35e07f : 0xffc531); if (!weg.length && hier.k >= 0) { halt += dt; ring.scale.setScalar(1 + 0.06 * Math.sin(halt * 18)); if (halt > 0.9) entscheide(hier.k); } else ring.scale.setScalar(1);
      },
      async gut(i, k, text, sage) {
        aktiv = false; ring.visible = false; tafeln.forEach((t, j) => antwort[j].gut && t.sch.setze(antwort[j].loesung || antwort[j].text, true));
        welt.belohne({ x: hier.x, y: Y, z: hier.z }); sage(); welt.erschuettere(0.25);
        gegner.forEach(b => b.raus || beende(b)); zellen.filter(z => z.da && !(z.k >= 0 && antwort[z.k].gut)).forEach(z => brich(z, Math.random() * 0.35));
        await bewege(1.25, p => { f.position.y = Y + Math.abs(Math.sin(p * Math.PI * 2)) * 0.7; u.arme(2.5); }); f.position.y = Y; u.arme(0.3);
        if (i === n - 1) { tafeln.forEach(t => { t.t.visible = false; }); await springe(0, Y, zielZ + 0.4, 5, 1); }
      },
      async schlecht(i, k) {
        aktiv = false; ring.visible = false; weg = []; tafeln.forEach((t, j) => antwort[j].gut && t.sch.setze(antwort[j].loesung || antwort[j].text, true));
        gegner.forEach(b => b.raus || beende(b)); if (hier.da) await bewege(0.45, p => { hier.riss.visible = true; hier.g.position.y = Math.sin(p * 40) * 0.06; u.arme(0.3 + 2.4 * p); });
        zellen.filter(z => z.da && !(z.k >= 0 && antwort[z.k].gut)).forEach(z => brich(z, z === hier ? 0 : 0.15 + Math.random() * 0.4));
        await falle(f.position.x, f.position.z, Y, WY - 1.5, 0.6);
      },
      zurueck(i) { const gut = zellen.filter(z => z.da && z.k >= 0 && antwort[z.k].gut); hier = gut[0] || zellen.find(z => !z.q && !z.r); stelle(hier.x, Y, hier.z + 0.35); return i; }
    };
  }

  // ---- 4. Sprungturm: das richtige Trampolin katapultiert ein ganzes Stockwerk nach oben ----
  function turm(n) {
    const g = welt.buehne(), H = 11, X = 3.35, TUCH = 1.45, s = sammler(), oben = n * H, bunte = [FARBEN.koralle, FARBEN.gelb, 0x35c9d8, FARBEN.lila];
    s.form(new THREE.CylinderGeometry(6.6, 6.8, 0.7, 34), 0x5fce62, lage(0, -0.35, -1.6)); s.form(new THREE.CylinderGeometry(6.7, 6, 0.9, 34), 0xffdf9a, lage(0, -1.1, -1.6)); s.form(new THREE.CylinderGeometry(5.8, 4, 9, 14), 0xb9785a, lage(0, -6, -1.6));
    ['tree_oak', 'tree_palmDetailedShort', 'tree_fat'].forEach((m, i) => [-1, 1].forEach(r => s.modell(m, r * (5.4 - i * 0.7), 0, -2.6 - i * 1.3, i, 2.8)));
    // Turm: breite Ringe, Fenster mit Rahmen, Wimpel, Wolken und goldene Flugringe
    for (let i = 0; i < n; i++) {
      const y = i * H, farbe = bunte[i % 4];
      s.form(new THREE.CylinderGeometry(2.5, 2.5, H, 28), 0xfff4dc, lage(0, y + H / 2, -4)); s.form(new THREE.CylinderGeometry(2.62, 2.62, 1.5, 28), farbe, lage(0, y + 0.75, -4)); s.form(new THREE.TorusGeometry(2.62, 0.2, 10, 32).rotateX(Math.PI / 2), FARBEN.weiss, lage(0, y + 1.55, -4)); s.form(new THREE.TorusGeometry(2.56, 0.14, 10, 32).rotateX(Math.PI / 2), farbe, lage(0, y + H - 1.2, -4));
      [[4.3, 0], [7.4, 0]].forEach(([h, x]) => { s.form(new THREE.CapsuleGeometry(0.72, 0.7, 6, 16), FARBEN.weiss, lage(x, y + h, -1.5, 0, 1, 1, 0.25)); s.form(new THREE.CapsuleGeometry(0.54, 0.66, 6, 16), 0x34489c, lage(x, y + h, -1.42, 0, 1, 1, 0.25)); });
      if (i) { s.form(new THREE.CylinderGeometry(1.75, 1.45, 0.5, 26), farbe, lage(0, y - 0.25, 0)); s.form(new THREE.TorusGeometry(1.75, 0.16, 8, 30).rotateX(Math.PI / 2), FARBEN.weiss, lage(0, y - 0.12, 0)); s.form(new THREE.BoxGeometry(1.5, 0.45, 2.2), farbe, lage(0, y - 0.45, -1.4)); }
      [-1, 1].forEach(r => {
        s.form(new THREE.TorusGeometry(1.75, 0.17, 10, 34).rotateX(Math.PI / 2), FARBEN.gelb, lage(r * X, y + 6.3, 0.5)); s.form(new THREE.CylinderGeometry(0.1, 0.1, 2.9, 8).rotateZ(Math.PI / 2), FARBEN.weiss, lage(r * 1.5, y + 6.3, -1.1, r * 0.75));
        const wx = r * (8.2 + (i * 3 % 4)), wy = y + 3 + (i * 5 % 6) + (r > 0 ? 3 : 0); [[0, 0, 1.5], [1.5, -0.3, 1.1], [-1.5, -0.3, 1]].forEach(([a, b, q]) => s.form(new THREE.IcosahedronGeometry(q, 2), 0xffffff, lage(wx + a, wy + b, -7 - i % 3, 0, 1.2, 0.8, 1)));
        s.modell(['flag_C_red', 'flag_C_yellow'][i % 2], r * 2.3, y + 1.6, -2.8, r > 0 ? 0 : Math.PI, 0.6);
      });
    }
    s.form(new THREE.CylinderGeometry(3.4, 2.5, 1.4, 28), FARBEN.gelb, lage(0, oben - 1.8, -3.6));
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    // Trampolin: gepolsterter Rahmen, Federn, Beine und ein Sprungtuch, das sich wirklich durchbiegt
    const rs = sammler(); for (let i = 0; i < 12; i++) rs.form(new THREE.TorusGeometry(1.4, 0.2, 10, 5, Math.PI / 6).rotateX(Math.PI / 2).rotateY(i * Math.PI / 6), i % 2 ? FARBEN.weiss : FARBEN.koralle, lage(0, TUCH, 0));
    for (let i = 0; i < 20; i++) rs.form(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 5).rotateZ(Math.PI / 2), 0xaab6d8, lage(Math.cos(i * Math.PI / 10) * 1.16, TUCH, Math.sin(i * Math.PI / 10) * 1.16, -i * Math.PI / 10));
    for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2 + Math.PI / 4; rs.form(new THREE.CylinderGeometry(0.1, 0.13, TUCH + 0.1, 8), 0x34489c, lage(Math.cos(w) * 1.35, TUCH / 2 - 0.1, Math.sin(w) * 1.35)); }
    rs.form(new THREE.CylinderGeometry(1.85, 1.6, 0.4, 26), FARBEN.lila, lage(0, -0.22, 0)); rs.form(new THREE.TorusGeometry(1.85, 0.12, 8, 30).rotateX(Math.PI / 2), FARBEN.weiss, lage(0, -0.1, 0));
    const rahmen = rs.netz(), ts = sammler(), schale = (r0, r1, hex) => ts.form(new THREE.LatheGeometry(Array.from({ length: 7 }, (_, i) => { const r = r0 + (r1 - r0) * i / 6; return new THREE.Vector2(r * 1.06, r * r - 1); }), 28), hex, lage(0, 0, 0));
    schale(0, 0.3, FARBEN.gelb); schale(0.3, 0.62, 0x2b3a8c); schale(0.62, 0.74, FARBEN.weiss); schale(0.74, 1, 0x2b3a8c);
    const tuch = ts.netz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
    const trampoline = [-X, X].map(x => {
      const p = new THREE.Group(); p.position.x = x; g.add(p); const r = rahmen.clone(); r.castShadow = true; p.add(r); const m = tuch.clone(); m.position.y = TUCH; m.scale.y = 0.05; p.add(m);
      const schild = welt.schild(3.7, 1.35); schild.position.set(0, 0.72, 1.8); schild.rotation.x = -0.12; p.add(schild); return { g: p, tuch: m, schild, x, ...flaeche(3.9, 3.6, 3, 0, 1, 0.3, p) };
    });
    const tiefe = (p, d) => { p.tuch.scale.y = Math.max(0.05, d); f.position.y = p.g.position.y + TUCH - Math.max(0, d); };
    const stauche = q => u.koerper.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
    const schwinge = p => bewege(0.9, q => { p.tuch.scale.y = 0.05 + 0.45 * Math.abs(Math.cos(q * 22)) * (1 - q) ** 2; });
    let flug = 0; welt.plattform(-2.6, 'ziel', oben, false); stelle(0, 0, 0.3);
    const ws = sammler(); [-5.3, 5.3, 6.9].forEach((x, k) => { for (let i = 0; i <= n; i++) { [[0, 0, 0.75], [0.7, -0.1, 0.5], [-0.7, -0.1, 0.5]].forEach(([a, b, q]) => ws.form(new THREE.IcosahedronGeometry(q, 2), 0xffffff, lage(x + a, i * H - 0.55 + b, -1.2, 0, 1.2, 0.6, 1))); ws.form(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 20), GEGNER[k][1], lage(x, i * H - 0.06, -1.2)); } }); g.add(ws.netz());
    const W = wettlauf(g, n, { nass: false, ab: 0.1, flug: 1.3, tempo: [4.5, 7.5], ort: (b, a, c, p) => b.m.position.set([-5.3, 5.3, 6.9][b.nr], mitte(a * H, c * H, 1 - (1 - p) ** 2) + Math.sin(Math.PI * p) * 1.6 * (a !== c), -1.2), pech: (b, p) => { b.m.position.y = b.wert * H + Math.sin(Math.PI * Math.min(1, p * 1.3)) * 3.5; b.m.userData.koerper.rotation.z = p * 6.28; b.m.userData.arme(2.4); } });
    welt.setzeKamera(() => { const d = welt.weite(6.3, 11.5) + flug * 3.5, y = Math.max(0, f.position.y); return [f.position.x * 0.2, y + 4.2 - flug * 3, d + 0.6, f.position.x * 0.1, y + 1.7 + flug * 1.2, 0]; });
    const huepfeAuf = async p => { await springe(p.x, p.g.position.y + TUCH, 0.1, 1.5, 0.42); };
    return {
      treffer: trampoline, ziel: { y: oben, z: -2.6 }, immer: W.immer, rang: W.rang,
      zeige(i, o) { W.setzeIch(i);
        trampoline.forEach((p, k) => { p.g.position.y = i * H; p.g.rotation.z = 0; p.tuch.visible = true; p.tuch.scale.y = 0.05; p.schild.setze(o[k].text);
          bewege(0.5, q => { p.g.scale.setScalar(Math.max(0.01, 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2)); }); }); // ploppen federnd auf
      },
      async gut(i, k, text, sage) {
        const p = trampoline[k], y0 = i * H + TUCH; await huepfeAuf(p); p.schild.setze(text, true); sage();
        await bewege(0.2, q => { tiefe(p, 0.45 * Math.sin(Math.PI * q)); stauche(0.18 * Math.sin(Math.PI * q)); });
        await bewege(0.42, q => { f.position.y = y0 + 1.5 * 4 * q * (1 - q); u.arme(1.2 + q); }); // Anlauf-Hüpfer
        await bewege(0.26, q => { const w = 1 - (1 - q) ** 2; tiefe(p, 0.95 * w); stauche(0.38 * w); u.arme(0.2); });
        await bewege(0.09, () => {}); welt.erschuettere(0.18); welt.belohne({ x: p.x, y: y0, z: 0.1 }); schwinge(p);
        const A = H + 2.6, E = H - TUCH, v = 2 * A * (1 + Math.sqrt(1 - E / A)), spur = [0.12, 0.24, 0.36, 0.5, 0.64];
        await bewege(1.45, q => { // Wurfparabel mit doppeltem Salto durch den goldenen Ring
          const r = Math.min(1, Math.max(0, (q - 0.5) / 0.42)), w = r * r * (3 - 2 * r), dreh = -4 * Math.PI * Math.min(1, Math.max(0, (q - 0.18) / 0.66));
          f.position.set(p.x * (1 - w), y0 + v * q - (v - E) * q * q, 0.1 + 0.4 * Math.sin(Math.PI * q) + (i === n - 1 ? -2 * w : 0.2 * w)); flug = Math.sin(Math.PI * q);
          u.koerper.rotation.x = dreh; u.koerper.position.set(0, 1.1 - 1.1 * Math.cos(dreh), -1.1 * Math.sin(dreh)); const st = Math.max(0, 1 - q * 5) * 0.35; u.koerper.scale.set(1 - st * 0.5, 1 + st, 1 - st * 0.5); u.arme(2.9 - 1.6 * Math.sin(Math.PI * q)); u.beine(Math.sin(q * 14) * 0.5);
          if (q > spur[0]) { spur.shift(); welt.staub(f.position.x, f.position.z, f.position.y - 0.3); }
        });
        flug = 0; u.koerper.rotation.x = 0; u.koerper.position.set(0, 0, 0); f.position.y = (i + 1) * H; welt.staub(0, f.position.z, f.position.y); welt.erschuettere(0.12);
        await bewege(0.28, q => stauche(0.32 * Math.sin(Math.PI * q))); u.arme(0.3); u.beine(0);
      },
      async schlecht(i, k, g2, text) {
        const p = trampoline[k], y0 = i * H + TUCH; await huepfeAuf(p); trampoline[g2].schild.setze(text, true);
        await bewege(0.5, q => { tiefe(p, 0.9 * q); stauche(0.2 * q); u.arme(0.3 + 2.4 * q); }); // das Tuch gibt nach und reißt
        p.tuch.visible = false; welt.erschuettere(0.3); welt.streue(p.x, y0, 0, 10, 'konfetti'); const a = f.position.clone(), y = Math.max(0, i - 1) * H, tief = a.y - y; u.koerper.scale.set(1, 1, 1); welt.fuehle(f, 'schreck', tief > 3 ? 1 : 0.35);
        await bewege(tief > 3 ? 1 : 0.35, q => { const w = q * q; f.position.set(a.x * (tief > 3 ? 1 - w : 1 - 0.0 * w), a.y - tief * w, a.z + Math.sin(Math.PI * q) * 2.6 * (tief > 3) + 0.2 * q); u.koerper.rotation.z = Math.sin(q * 11) * 0.7; u.arme(2.4 + Math.sin(q * 45) * 0.5); u.beine(Math.sin(q * 34)); });
        u.koerper.rotation.z = 0; welt.staub(f.position.x, f.position.z, y); welt.erschuettere(0.25); welt.sterne(f.position.x, y + 1.7, f.position.z);
        await bewege(0.3, q => stauche(0.55 * Math.min(1, q * 3))); welt.fuehle(f, 'benommen', 1.3); await warte(0.5); await bewege(0.25, q => stauche(0.55 * (1 - q)));
      },
      zurueck(i) { const neu = Math.max(0, i - 1); flug = 0; stelle(0, neu * H, 0.3); return neu; }
    };
  }
  // ---- Lobby: die Figur und zwei Mitspieler begrüßen die Klasse ----
  let freunde = [], schilder = [], strecke = null; const bahn = erstelleStrecke(welt);
  const zeigeStrecke = (spieler, namen, nur) => { schilder.forEach(([m, x]) => m.remove(x)); schilder = []; strecke = bahn; bahn.baue(spieler, namen, nur); };
  function lobby() {
    strecke = null;
    schilder.forEach(([m, x]) => m.remove(x)); schilder = []; f.visible = true; f.userData.jubel = undefined;
    const g = welt.buehne(), c = document.createElement('canvas'); c.width = c.height = 1024; const k = c.getContext('2d');
    k.fillStyle = '#ffc400'; k.fillRect(0, 0, 1024, 1024); // gelbe Wand mit Wasserringen
    [[40, 26, 0.34], [90, 34, 0.2], [142, 9, 0.42], [196, 50, 0.18], [262, 12, 0.36], [322, 60, 0.16], [392, 10, 0.34], [462, 70, 0.16], [545, 14, 0.3], [640, 80, 0.16]].forEach(([r, b, a]) => { k.strokeStyle = `rgba(255,255,255,${a})`; k.lineWidth = b; k.beginPath(); k.arc(512, 512, r, 0, 7); k.stroke(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const wand = new THREE.Mesh(new THREE.PlaneGeometry(38, 38), new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false })); wand.position.set(0, 1.2, -4); g.add(wand); const boden = new THREE.Mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc400, fog: false, toneMapped: false })); boden.position.set(0, -8.6, 10); g.add(boden); // verdeckt das Wasser vor der Wand
    const s = sammler(), podest = (x, y, z, r, farbe) => { s.form(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 9, 36), farbe, lage(x, y - 5, z)); for (let i = 0; i < 4; i++) s.form(new THREE.TorusGeometry(r * 0.92, 0.07, 8, 40).rotateX(Math.PI / 2), FARBEN.weiss, lage(x, y - 1.5 - i * 1.3, z)); s.form(new THREE.CylinderGeometry(r, r, 0.5, 40), farbe, lage(x, y - 0.42, z)); s.form(new THREE.TorusGeometry(r - 0.1, 0.17, 12, 44).rotateX(Math.PI / 2), farbe, lage(x, y - 0.17, z)); };
    podest(0, 0, 0.6, 1.45, 0xff3d9a); podest(-2.45, -0.75, -0.3, 1.05, 0x27b4f0); podest(2.45, -0.75, -0.3, 1.05, 0x7a4ad8); const p = s.netz(); p.receiveShadow = p.castShadow = true; g.add(p);
    stelle(0, 0, 0.6); f.rotation.y = Math.PI - 0.55;
    freunde = [[-2.45, 0x35c987], [2.45, 0x27b4f0]].map(([x, farbe]) => { const m = welt.baueFigur(farbe); m.position.set(x, 0, -0.3); m.rotation.y = Math.PI + (x < 0 ? -0.5 : 0.5); m.scale.setScalar(0.82); m.userData.boden = -0.75; zieheAn(m, x < 0 ? [4, 1, 11, 0, 6, 0] : [7, 5, 8, 2, 1, 0]); g.add(m); return m; });
  }
  // Siegerehrung: die ersten drei stehen mit Namen auf den Podesten, die eigene Figur leiht dem Sieger ihren Platz
  function podium(sieger) {
    lobby(); welt.zeigeMenue('podium'); [f, freunde[1], freunde[0]].forEach((m, i) => { const p = sieger[i]; m.visible = !!p; if (!p) return; zieheAn(m, p.stil); m.userData.jubel = p.stil[5] || 0; const schild = welt.namen(m, p.name, ['#b07a00', '#5a6685', '#a3541f'][i], 2.8); schild.scale.multiplyScalar(0.72); schild.userData.y0 = schild.position.y; schilder.push([m, schild]); });
    welt.konfetti(0.6, 0);
  }
  function lobbyTakt(t) {
    if (strecke) return strecke.takt(t);
    [f, ...freunde].forEach((m, i) => { if (m.userData.pose) return; if (m.userData.jubel !== undefined) { const z = (t + i * 1.6) % 4.8; const x = schilder.find(([a]) => a === m)?.[1]; if (z < 2.1) { juble(m, m.userData.jubel, Math.min(1, z / 2), m.userData.boden || 0); if (x) x.position.y = x.userData.y0 * Math.max(1, m.userData.koerper.scale.y); return; } if (x) x.position.y = x.userData.y0; m.userData.koerper.position.set(0, 0, 0); m.userData.koerper.rotation.set(0, 0, 0, 'XYZ'); } const p = t * 2.1 + i * 1.7, sprung = Math.max(0, Math.sin(p)), v = m.userData; m.position.y = (v.boden || 0) + sprung * (i ? 0.45 : 0.6); v.arme(0.5 + sprung * 2.1 + Math.sin(t * 9 + i) * 0.12); v.beine(sprung * 0.5); const st = Math.max(0, -Math.sin(p)) ** 6 * 0.12; v.koerper.scale.set(1 + st, 1 - st, 1 + st); });
  }
  // tipp: Anleitung; plaetze: höchste Zahl an Antworten; frist: Sekunden bis zum Absturz nach der Lesezeit
  return {
    stelle, bahn, zeigeStrecke, lobby, podium, lobbyTakt, ...wissensSpiele({ welt, bewege, warte, stelle, springe, renne, falle, trabe, flaeche, mitte, wettlauf, GEGNER }), ...mehrWissen({ welt, bewege, warte, stelle, springe, renne, falle, flaeche, mitte, wettlauf }), ...mehrSpiele({ welt, bewege, warte, melde, stelle, springe, renne, falle, trabe, flaeche, mitte, wettlauf, GEGNER }), ...kommasprung({ welt, bewege, warte, stelle, springe, renne, falle, mitte, wettlauf, GEGNER }), jagd: eierjagd({ welt, bewege, stelle }), krone: kronenturm({ welt, bewege, stelle }), ...rennSpiele({ welt, bewege, stelle }),
    bruecke: { baue: bruecke, plaetze: 2, tipp: 'Tippe auf die Glasplatte, die trägt', schritte: ['Lies unten die Frage und tippe auf die Glasplatte mit der richtigen Antwort.', 'Falsche Platten brechen. Dann geht es am letzten Checkpoint weiter.', 'Neben dir hüpfen drei Gegner. Wer ist zuerst drüben?'], sturz: 'Platsch!' },
    inseln: { baue: inseln, plaetze: 6, frist: 12, tipp: 'Lauf auf eine richtige Scholle', schritte: ['Tippe auf eine Scholle, dann läufst du hin.', 'Bleib auf einer Scholle mit einer richtigen Antwort stehen. Nur sie hält.', 'Beeil dich: Das Eis bricht von außen nach innen. Die anderen stehen nicht immer richtig!'], sturz: 'Platsch!' },
    turm: { baue: turm, plaetze: 2, tipp: 'Tippe auf das richtige Trampolin', schritte: ['Lies unten die Frage. Das richtige Trampolin katapultiert dich ein Stockwerk höher.', 'Das falsche reißt, und du fällst ein Stockwerk tiefer.', 'Drei Gegner springen mit. Wer ist zuerst oben?'], sturz: 'Abgestürzt!' }
  };
}
