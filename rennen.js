// Rennspiele: Alle laufen gleichzeitig, die eigene Figur wird frei gesteuert. Türenlauf, Rollende Kugeln und Irrgarten.
// Der Kronenturm steht in kronenturm.js und nutzt denselben Kern.
//   starte(aufgaben, vorfuehrung)  legt los; in der Vorführung steuert der Computer auch die eigene Figur
//   takt(dt, q, melde)             meldet { art: 'frage' | 'weiter' | 'falsch' | 'hinweis' | 'ziel', ... }
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=25';
import { kronenturm } from './kronenturm.js?v=25';

export const zufall = (a, b) => a + Math.random() * (b - a), klemme = (w, a, b) => Math.min(b, Math.max(a, w)), wahl = l => l[Math.floor(Math.random() * l.length)];
const BOTFARBEN = [0xff5d9a, 0xffc81f, 0x1fc4bd, 0x7a4ad8, 0x35c987, 0x2f9df0, 0xe0304f, 0xb7e04a, 0xff9ad0, 0x5b6bff, 0x9fe8ff];
const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);

// Gemeinsamer Kern: Figuren laufen, fliegen nach einem Treffer, schieben sich auseinander und bekommen Plätze
export function renngruppe({ welt, g, bots, start, tempo = 8.4, weite = 1.05, gummi = [0.007, 0.84, 1.14], laenge = 1 }) {
  const f = welt.figur, spieler = [{ m: f, ich: true, tempo }, ...Array.from({ length: bots }, (_, i) => { const b = welt.gegner(i, '', BOTFARBEN[i % 11], 0.92, 0); g.add(b.m); return { ...b, tempo: tempo * zufall(0.84, 0.97) }; })];
  spieler.forEach((p, i) => { const [x, z] = start(i); Object.assign(p, { nr: i, x, z, h: 0, vx: 0, vz: 0, flug: 0, dauer: 1, hoch: 2, fvx: 0, fvz: 0, schutz: 0, denk: i ? zufall(0, 0.5) : 0, blick: 0, schritt: i, platz: 0, tor: 0, strecke: 0, platt: 0, schub: 0 }); });
  const ich = spieler[0]; let fertig = 0;
  return {
    spieler, ich,
    triff(p, dx, dz, kraft, dauer = 0.7, hoch = 1.8) { if (p.flug > 0 || p.schutz > 0) return false; const l = Math.hypot(dx, dz) || 1; Object.assign(p, { flug: dauer, dauer, hoch, fvx: dx / l * kraft, fvz: dz / l * kraft, vx: 0, vz: 0 }); if (p.ich) welt.erschuettere(0.3); return true; },
    gehe(p, dt, [x, z], frei) {
      const u = p.m.userData, schiebe = (dx, dz) => { if (frei(p, p.x + dx, p.z)) p.x += dx; else p.vx = 0; if (frei(p, p.x, p.z + dz)) p.z += dz; else p.vz = 0; }; p.schutz -= dt; p.denk -= dt; p.schub -= dt;
      if (p.platt > 0) { p.platt -= dt; const q = p.platt > 0.3 ? 1 : Math.max(0, p.platt / 0.3); u.koerper.scale.set(1 + 0.6 * q, 1 - 0.82 * q, 1 + 0.6 * q); if (p.platt <= 0) p.schutz = 1.2; return; }
      if (p.flug > 0) { p.flug -= dt; schiebe(p.fvx * dt, p.fvz * dt); const k = 1 - Math.max(0, p.flug) / p.dauer; p.h = Math.sin(Math.PI * k) * p.hoch; u.koerper.rotation.x = -k * Math.PI * 2; u.arme(2.4); if (p.flug <= 0) { p.h = 0; p.schutz = 0.8; u.koerper.rotation.x = 0; } return; }
      const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const t = p.tempo * (p.ich ? 1 : klemme(1 + (ich.strecke - p.strecke) * gummi[0], gummi[1], gummi[2]) * welt.zug(p.k, p.strecke / laenge)) * (p.schub > 0 ? 1.5 : 1), a = Math.min(1, dt * 12); // wer weit vorn liegt, wird etwas langsamer
      p.vx += (x * t - p.vx) * a; p.vz += (z * t - p.vz) * a; schiebe(p.vx * dt, p.vz * dt); const v = Math.hypot(p.vx, p.vz);
      if (v > 0.6) { const b = Math.atan2(-p.vx, -p.vz); p.blick += Math.atan2(Math.sin(b - p.blick), Math.cos(b - p.blick)) * Math.min(1, dt * 14); } p.schritt += v * dt * 2.6; const s = Math.min(1, v / 4);
      u.beine(Math.sin(p.schritt) * 0.9 * s); u.arme(p.schub > 0 ? 2.6 : 0.35 + Math.abs(Math.sin(p.schritt)) * 0.35 * s); p.h = Math.abs(Math.sin(p.schritt)) * 0.13 * s; u.koerper.rotation.z = Math.sin(p.schritt) * 0.07 * s;
    },
    draengle(frei) { for (let i = 0; i < spieler.length; i++) for (let j = i + 1; j < spieler.length; j++) { const a = spieler[i], b = spieler[j], dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > weite || Math.abs(dz) > weite || a.flug > 0 || b.flug > 0) continue; const l = Math.hypot(dx, dz) || 0.01; if (l > weite) continue; const w = (weite - l) * 0.3, ax = a.x - dx / l * w, az = a.z - dz / l * w, bx = b.x + dx / l * w, bz = b.z + dz / l * w; if (frei(a, ax, az)) { a.x = ax; a.z = az; } if (frei(b, bx, bz)) { b.x = bx; b.z = bz; } } },
    zeichne(hoch = () => 0) { spieler.forEach(p => { p.m.position.set(p.x, p.h + hoch(p.x, p.z), p.z); p.m.rotation.y = p.blick; }); },
    insZiel: p => (p.platz = ++fertig),
    rang: quote => () => ({ platz: ich.platz || 1 + spieler.filter(p => !p.ich && (p.platz || p.strecke > ich.strecke)).length, von: spieler.length, drin: fertig, quote }),
    ehre(y, z) { spieler.forEach((p, i) => { p.m.userData.koerper.rotation.set(0, 0, 0); p.m.userData.koerper.scale.set(1, 1, 1); if (!i) return; const da = p.platz && p.platz <= 4 || i <= 3; p.m.visible = da; p.m.position.set([-2.9, 2.9, -1.7, 1.7][i % 4], y, z - (i % 4 > 1 ? 1.5 : 0.2)); p.m.rotation.y = Math.PI; p.m.userData.arme(2.2); p.m.userData.beine(0); }); }
  };
}
const nach = (p, x, z) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1; return [dx / Math.max(l, 0.3), dz / Math.max(l, 0.3)]; };
const probeTore = (n, drei) => Array.from({ length: n }, (_, i) => ({ paar: { richtig: 'richtig', falsch: 'falsch' }, frage: '', o: Array.from({ length: drei ? 3 : 2 }, (_, k) => ({ text: k === [1, 2, 0][i % 3] ? 'richtig' : 'falsch', gut: k === [1, 2, 0][i % 3] })) }));

export function rennSpiele({ welt, bewege, stelle }) {
  const f = welt.figur, { lage, sammler, netz } = welt, WY = welt.WASSER_Y, quer = () => welt.seite() > 1;
  const pfeiler = (s, x, z) => { s.modell('pillar_2x2x8', x, WY - 0.6, z, 0, 1); s.form(new THREE.TorusGeometry(1.35, 0.2, 8, 22).rotateX(Math.PI / 2), 0xd9fbff, lage(x, WY + 0.05, z)); };
  const steuer = () => { let lenk = [0, 0], marke = null; return { lenke(x, z) { lenk = [x, z]; if (x || z) marke = null; }, laufe(ort) { if (ort) marke = [ort.x, ort.z]; }, richtung(p) { if (marke) { if (Math.hypot(marke[0] - p.x, marke[1] - p.z) < 0.4) marke = null; else return nach(p, ...marke); } return lenk; }, get lenk() { return lenk; }, get marke() { return marke; } }; };

  // ---- Türenlauf: Alle rennen auf die Türen zu. Die richtige schwingt auf, an den anderen prallt man ab ----
  function tueren(n, plaetze) {
    const g = welt.buehne(), ABST = 15, xs = plaetze === 3 ? [-3.9, 0, 3.9] : [-2.3, 2.3], breit = plaetze === 3 ? 12.2 : 9.4, TB = 3.2, wandZ = i => -(i * ABST + 13), ende = wandZ(n - 1) - 6, s = sammler(), innen = breit / 2 - 0.55;
    for (let z = 6, j = 0; z > ende; z -= 1.5, j++) { s.form(kasten(breit, 0.8, 1.5), j % 2 ? 0x8d5fe8 : FARBEN.lila, lage(0, -0.4, z - 0.75)); if (j % 2 === 0) [-1, 1].forEach(x => s.form(new THREE.CapsuleGeometry(0.34, 2.5, 4, 10).rotateX(Math.PI / 2), j % 4 ? FARBEN.weiss : FARBEN.koralle, lage(x * breit / 2, 0.1, z - 1.5))); }
    const boden = s.netz(); boden.receiveShadow = true; g.add(boden); const STEIN = 0xf3d3a2, DUNKEL = 0xd9a56f;
    const mauern = Array.from({ length: n }, (_, i) => {
      const s = sammler(), z = wandZ(i), aussen = breit / 2 + 0.5, kanten = [-aussen, ...xs.flatMap(x => [x - TB / 2, x + TB / 2]), aussen];
      for (let j = 0; j < kanten.length; j += 2) { const w = kanten[j + 1] - kanten[j]; s.form(kasten(w, 4.1, 1), STEIN, lage((kanten[j] + kanten[j + 1]) / 2, 2.05, z)); s.form(kasten(w + 0.12, 0.5, 1.14), DUNKEL, lage((kanten[j] + kanten[j + 1]) / 2, 0.25, z)); }
      s.form(kasten(2 * aussen, 0.9, 1.1), STEIN, lage(0, 4.5, z)); for (let x = -aussen + 0.5; x <= aussen - 0.3; x += 1.5) s.form(kasten(0.8, 0.6, 1.1), STEIN, lage(x, 5.2, z));
      [-1, 1].forEach(r => { const x = r * (aussen + 1); ['tower-square-base', 'tower-square-mid-windows', 'tower-square-roof'].forEach((m, h) => s.modell(m, x, h * 2.1 - 0.1, z, 0, 2.1)); s.modell('pillar_2x2x8', r * (breit / 2 - 1), WY - 0.6, z, 0, 1, 1.13); });
      const gruppe = new THREE.Group(), m = s.netz(); m.receiveShadow = true; gruppe.add(m); g.add(gruppe); return gruppe;
    });
    const farben = [0xffd54a, 0x8fdcff, 0xffb3d1].map(c => welt.stoff(c)), gruen = welt.stoff(0xa8f0c0), blatt = kasten(TB - 0.06, 4.05, 0.3), latte = kasten(4.3, 0.42, 0.16), holz = welt.stoff(0x9a5b3c, 0.9);
    const waende = mauern.map((m, i) => xs.map((x, k) => { const t = new THREE.Group(); t.position.set(x, 0, wandZ(i)); m.add(t); const panel = netz(blatt, farben[k], 0, 2.02, 0, t); netz(kasten(TB - 0.5, 0.14, 0.1), welt.M.weiss, 0, 0.5, 0.16, t); netz(new THREE.SphereGeometry(0.15, 12, 10), welt.M.koralle, TB / 2 - 0.35, 1, 0.22, t); const wort = welt.aufschrift(TB - 0.25, 2); wort.position.set(0, 2.4, 0.17); t.add(wort); const sperre = new THREE.Group(); t.add(sperre); sperre.visible = false; [-0.75, 0.75].forEach(r => { netz(latte, holz, 0, 2.1, 0.3, sperre).rotation.z = r; }); return { t, panel, wort, sperre, auf: 0, soll: 0, offen: false, zu: false }; }));
    const ps = sammler(); [0, 1, 2].forEach(i => ps.form(new THREE.CylinderGeometry(0.95, 0.95, 0.62, 22), i % 2 ? FARBEN.weiss : 0x27b4f0, lage(0, 0.35 + i * 0.6, 0))); ps.form(new THREE.SphereGeometry(0.93, 18, 10), 0xffc531, lage(0, 1.7, 0, 0, 1, 0.45, 1)); const pn = ps.netz(), puffer = []; for (let i = 1; i < n; i += 2) { const m = pn.clone(); m.castShadow = true; g.add(m); puffer.push({ m, z: wandZ(i) + 9.4, i }); }
    welt.plattform(ende - 2.3, 'ziel'); stelle(0, 0, 1.5);
    const R = renngruppe({ welt, g, bots: 9, laenge: -ende, start: i => i ? [((i - 1) % 5 - 2) * (innen / 2.3), i > 5 ? 4.6 : 3.1] : [0, 1.2] }), { ich } = R, S = steuer(); let auf = [], selbst = false, an = false, zeit = 0, takt = 0, melde = () => {};
    welt.setzeKamera(() => { const d = welt.weite(breit / 2 + 0.6, 12.5); return [f.position.x * 0.25, 2.8 + d * 0.33, f.position.z + d - 3.2, f.position.x * 0.12, 1.5, f.position.z - 5]; });
    const beschrifte = i => { if (i >= n) return; welt.gleich(waende[i].map((t, k) => [t.wort, auf[i].o[k]?.text])); waende[i].forEach((t, k) => { t.sperre.visible = !auf[i].o[k]; }); };
    const zuTor = i => { beschrifte(i); beschrifte(i + 1); if (i < n) melde({ art: 'frage', aufgabe: auf[i] }); };
    function frei(p, x, z) {
      if (Math.abs(x) > innen || z > 5.4) return false; const i = Math.round((-z - 13) / ABST); if (i < 0 || i >= n || Math.abs(z - wandZ(i)) > 0.95) return true;
      const k = xs.findIndex(a => Math.abs(a - x) < TB / 2 - 0.35), t = waende[i][k], o = auf[i]?.o[k]; if (!t) return false; if (p.tor > i || t.offen && p.ich) return true;
      if (p.flug > 0) return false; if (!o || t.zu && p.ich) return false;
      if (o.gut) { p.tor = i + 1; p.wahl = null; t.soll = 1; t.bis = zeit + 0.55; if (p.ich) { t.offen = true; welt.belohne({ x, y: 0, z: wandZ(i) - 1 }); welt.streue(xs[k], 2, wandZ(i), 12, 'konfetti'); melde({ art: 'weiter', bis: i + 1, text: lob(auf[i].paar) }); zuTor(i + 1); } return true; }
      R.triff(p, (p.x - xs[k]) * 0.3, 1, 5.5); p.irrt = false; p.wahl = null; if (p.ich) { t.zu = true; t.sperre.visible = true; welt.sterne(p.x, 2, p.z); waende[i].forEach((a, j) => { if (auf[i].o[j]?.gut) a.panel.material = gruen; }); if (!selbst) melde({ art: 'falsch', paar: auf[i].paar, nr: i }); } return false;
    }
    function denke(p) {
      if (p.platz) return [0, 0]; if (p.tor >= n) return nach(p, p.x * 0.5, ende - 3); const i = p.tor, o = auf[i].o, wz = wandZ(i); if (p.wahl == null) { const gut = o.findIndex(x => x?.gut), falsch = o.map((x, k) => x && !x.gut ? k : -1).filter(k => k >= 0); p.irrt ??= Math.random() < 0.34; if (p.ich) p.irrt = i === 1 && !p.vorbei && (p.vorbei = true); p.wahl = p.irrt ? wahl(falsch) : gut; p.warte = zufall(0.5, 2.4); p.seite = zufall(-0.6, 0.6); }
      const vor = p.z - wz; if (vor > 2.6) return nach(p, xs[p.wahl] * 0.85 + p.seite, wz + 2.4); if (p.warte > 0) { p.warte -= takt; return nach(p, xs[p.wahl] + p.seite, wz + 2.2).map(x => x * 0.3); } return nach(p, xs[p.wahl] + p.seite * 0.6, wz - 2);
    }
    return {
      treffer: [], ziel: { y: 0, z: ende - 2.3 }, lenke: S.lenke, laufe: S.laufe, rang: R.rang(7), spieler: R.spieler,
      starte(a, vorf) { auf = a; selbst = !!vorf; an = true; welt.zeigeDu(true); beschrifte(0); beschrifte(1); ich.neu = true; },
      pruef: { frei, wandZ, xs, get auf() { return auf; } },
      takt(dt, q, m) {
        melde = m; if (!an) return; zeit += takt = dt; if (ich.neu) { ich.neu = false; zuTor(0); }
        R.spieler.forEach(p => { const alt = p.tor; R.gehe(p, dt, p.ich && !selbst ? S.richtung(p) : denke(p), frei); if (p.tor !== alt) p.irrt = undefined; p.strecke = -p.z; }); R.draengle(frei);
        puffer.forEach(b => { b.m.position.set(Math.sin(zeit * 1.3 + b.i) * (innen - 0.6), 0, b.z); R.spieler.forEach(p => { const dx = p.x - b.m.position.x, dz = p.z - b.z; if (Math.abs(dz) < 1.5 && Math.hypot(dx, dz) < 1.45) R.triff(p, dx, dz, 6); }); });
        waende.forEach((w, i) => { if (mauern[i].visible) w.forEach(t => { if (t.soll && !t.offen && zeit > t.bis) t.soll = 0; t.auf += (t.soll - t.auf) * Math.min(1, dt * 14); t.t.position.y = 3.9 * t.auf; }); if (!mauern[i].weg && ich.z < wandZ(i) - 2.4) { const m = mauern[i]; m.weg = true; bewege(0.35, p => { m.position.y = -6 * p * p; if (p === 1) m.visible = false; }); } });
        R.zeichne(); for (const p of R.spieler) if (!p.platz && p.z < ende - 1.4) { R.insZiel(p); if (p.ich && !selbst) { an = false; melde({ art: 'ziel', platz: p.platz }); return; } }
      },
      siegerehrung() { R.ehre(0, ende - 2.3); stelle(0, 0, ende - 1.9); }
    };
  }

  // ---- Rollende Kugeln: bergauf rennen, falschen Kugeln ausweichen, richtige platzen lassen ----
  function steine(n) {
    const g = welt.buehne(), L = 30 + n * 24, A = 0.3, hang = z => -klemme(z, -L, 0) * A, w0 = Math.atan(A), B = 11, s = sammler(), lang = 3 / Math.cos(w0), schraeg = (geo, x, hebe, z, hex) => s.form(geo.rotateX(w0).translate(x, hang(z) + hebe, z), hex, lage(0, 0, 0));
    s.form(kasten(B + 1, 1, 10), 0x6fd26b, lage(0, -0.5, 5)); pfeiler(s, -3, 5); pfeiler(s, 3, 5);
    for (let j = 0; j < L / 3; j++) { const z = -(j + 0.5) * 3; schraeg(kasten(B, 0.8, lang + 0.02), 0, -0.43, z, j % 2 ? 0xffb648 : 0xffc86a); [-1, 1].forEach(r => { schraeg(new THREE.CapsuleGeometry(0.42, lang - 0.7, 4, 10).rotateX(Math.PI / 2), r * (B / 2 + 0.1), 0.2, z, j % 2 ? FARBEN.weiss : 0xff5d9a); if (j % 4 === 1) s.modell(['tree_pineRoundC', 'tree_oak', 'tree_fat'][(j >> 2) % 3], r * (B / 2 + 1.6), hang(z) - 0.2, z, j, 2); }); s.form(kasten(B + 4, 5, 3.05), j % 2 ? 0x9c6248 : 0xa56a4f, lage(0, hang(z) - 3.6, z)); }
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0); const zielZ = -L - 2.2; welt.plattform(zielZ, 'ziel', hang(-L), false);
    const RK = 1.3, bs = sammler(); bs.form(new THREE.SphereGeometry(RK, 24, 18), 0x2f7df0, lage(0, 0, 0)); [[0, 0], [Math.PI / 2, 0]].forEach(([a]) => bs.form(new THREE.TorusGeometry(RK * 0.985, 0.11, 6, 30).rotateY(a), FARBEN.weiss, lage(0, 0, 0))); const kn = bs.netz();
    const kugeln = Array.from({ length: 15 }, () => { const k = new THREE.Group(), m = kn.clone(), wort = welt.aufschrift(3.3, 1.05, { grund: '#ffffff' }); m.castShadow = true; wort.position.set(0, 0.25, RK + 0.12); wort.rotation.x = -0.25; k.add(m, wort); k.visible = false; g.add(k); return { k, m, wort, an: false, x: 0, z: 0 }; });
    stelle(0, 0, 0); const R = renngruppe({ welt, g, bots: 7, laenge: L, tempo: 6.6, weite: 1, gummi: [0.03, 0.8, 1.6], start: i => i ? [((i - 1) % 4 - 1.5) * 2.6, i > 4 ? 4.2 : 2.6] : [0, 1] }), { ich } = R; let lenk = 0, zielX = null, regel = null, gutes = [], schlechtes = [], reihe = 1.2, selbst = false, an = false, zeit = 0, bis = 0;
    welt.setzeKamera(() => { const d = welt.weite(B / 2 + 0.4, 12), z = f.position.z, y = hang(z); return [f.position.x * 0.2, y + 2.4 + d * 0.42, z + d * 0.86, f.position.x * 0.1, y + 2.6, z - 7]; });
    const frei = (p, x, z) => Math.abs(x) < B / 2 - 0.6 && z < 7, zieh = (topf, quelle) => { if (!topf.length) topf.push(...[...quelle].sort(() => Math.random() - 0.5)); return topf.pop(); };
    function reiheKugeln() {
      const fort = ich.strecke / L, zahl = fort < 0.2 ? 1 : fort < 0.55 ? 2 : Math.random() < 0.6 ? 3 : 2, arten = zahl === 1 ? [Math.random() < 0.55] : zahl === 2 ? [true, Math.random() < 0.15] : [true, false, Math.random() < 0.25]; arten.sort(() => Math.random() - 0.5); const z = ich.z - 40; if (z < -L + 1) return;
      const xs = zahl === 1 ? [zufall(-3.4, 3.4)] : zahl === 2 ? [-2.5, 2.5].map(x => x + zufall(-0.7, 0.7)) : [-3.7, 0, 3.7], worte = new Set();
      arten.forEach((gut, i) => { const k = kugeln.find(k => !k.an); if (!k) return; let ei = zieh(gut ? gutes : schlechtes, gut ? regel.gut : regel.schlecht); if (worte.has(ei.text)) ei = zieh(gut ? gutes : schlechtes, gut ? regel.gut : regel.schlecht); worte.add(ei.text); Object.assign(k, { an: true, gut, ei, x: xs[i], z: z - zufall(0, 2.5), opfer: Math.random() < 0.3 ? 1 + Math.floor(Math.random() * 7) : 0 }); k.wort.setze(ei.text, false, 92); k.k.visible = true; k.k.scale.setScalar(1); });
    }
    const loesung = ({ text, paar }) => paar.falsch === text && paar.falschLoesung ? `${text} → ${paar.falschLoesung}` : regel.richtig === 'Passt' ? `${text} passt nicht` : `${text} → ${paar.richtig}`;
    const denke = p => { let x = 0; for (const k of kugeln) { const vor = p.z - k.z; if (!k.an || vor < -1 || vor > 13) continue; const dx = p.x - k.x; if (p.ich && selbst && k.gut) { x = klemme(-dx, -1, 1); break; } if (Math.abs(dx) < 2.1 && k.opfer !== p.nr) { x = dx >= 0 ? 1 : -1; if (Math.abs(p.x + x) > B / 2 - 0.9) x = -x; break; } } return x; };
    return {
      treffer: [], ziel: { y: hang(-L), z: zielZ }, rang: R.rang(5), spieler: R.spieler, kugeln, boden: () => hang(ich.z),
      lenke(x) { lenk = x; if (x) zielX = null; }, laufe(ort) { if (ort) zielX = klemme(ort.x, -B / 2 + 0.7, B / 2 - 0.7); },
      starte(a, vorf) { regel = a; selbst = !!vorf; an = true; welt.zeigeDu(true); },
      takt(dt, q, melde) {
        if (!an) return; zeit += dt; const fort = ich.strecke / L; if ((reihe -= dt) < 0) { reihe = 2.5 - fort * 0.8; reiheKugeln(); }
        R.spieler.forEach(p => { let x = p.ich && !selbst ? lenk * 1.25 : denke(p); if (p.ich && !selbst && zielX !== null) { const dx = zielX - p.x; x = klemme(dx, -1, 1) * 1.2; if (Math.abs(dx) < 0.12) { zielX = null; x = 0; } } if (!p.ich && p.schub < -5 && Math.random() < dt * 0.3) p.schub = 1.2; const vx = p.x; R.gehe(p, dt, [0, -1], frei); if (p.flug <= 0 && p.platt <= 0 && !p.platz) { p.qx = (p.qx || 0) + (x * 8 - (p.qx || 0)) * Math.min(1, dt * 11); const nx = vx + p.qx * dt; if (frei(p, nx, p.z)) p.x = nx; p.blick = -p.qx * 0.07; } else if (p.platt > 0) p.z = Math.min(2, p.z + 2.6 * dt); p.strecke = -p.z; }); R.draengle(frei);
        const v = 4.6 + fort * 3; for (const k of kugeln) { if (!k.an) continue; k.z += v * dt; k.m.rotation.x += v * dt / RK; k.k.position.set(k.x, hang(k.z) + RK + 0.02, k.z); if (k.z > ich.z + 9) { k.an = k.k.visible = false; continue; }
          for (const p of R.spieler) { if (Math.abs(p.z - k.z) > 1.3 || Math.abs(p.x - k.x) > 1.45 || p.platt > 0 || p.schutz > 0 || p.platz) continue; if (!p.ich) { if (k.opfer === p.nr) p.platt = 0.9; continue; }
            if (k.gut) { k.an = k.k.visible = false; p.schub = 1.7; welt.streue(k.x, hang(k.z) + 1.3, k.z, 18, 'konfetti'); welt.belohne({ x: p.x, y: hang(p.z), z: p.z }); melde({ art: 'hinweis', text: `${k.ei.text}${k.ei.paar?.richtigLoesung && k.ei.paar.richtig === k.ei.text ? ` → ${k.ei.paar.richtigLoesung}` : ''}: richtig!` }); break; }
            p.platt = 1; p.schub = 0; welt.erschuettere(0.45); welt.sterne(p.x, hang(p.z) + 1, p.z); melde({ art: 'falsch', paar: k.ei.paar, loesung: loesung(k.ei), text: k.ei.text, nr: 99 }); } }
        const b = Math.floor(klemme(fort, 0, 1) * n); if (b !== bis) { bis = b; melde({ art: 'weiter', bis }); }
        R.zeichne((x, z) => hang(z)); for (const p of R.spieler) if (!p.platz && p.z < -L - 1) { R.insZiel(p); p.tempo = 0; if (p.ich && !selbst) { an = false; melde({ art: 'weiter', bis: n }); melde({ art: 'ziel', platz: p.platz }); return; } }
      },
      siegerehrung() { kugeln.forEach(k => { k.k.visible = false; }); R.ehre(hang(-L), zielZ); stelle(0, hang(-L), zielZ + 0.4); }
    };
  }

  // ---- Irrgarten: Wettlauf durch die Gänge. Falsche Wege enden an der Hecke, hinten steigt das Wasser ----
  const KARTE = ['##.###.###.##', '#...#...#...#', '###.###.###.#', '#...#...#...#', '#.###.###.###', '#...#...#...#', '##.###.###.##'], WEG = [[2, 7], [2, 6], [1, 6], [1, 5], [1, 4], [2, 4], [3, 4], [3, 3], [3, 2], [2, 2], [2, 1]];
  function irrgarten(n, plaetze) {
    const g = welt.buehne(), C = 1.65, H = 11, s = sammler(), X = c => (c - 6) * C, Z = (i, r) => -(i * H + H - r) * C, gaenge = plaetze === 3 ? [0, 1, 2] : [0, 2], ende = Z(n, H), zielZ = ende - 5;
    const hecke = (x, z, j) => { s.form(kasten(C, 1.1, C), j % 3 ? 0x3aa655 : 0x349a4e, lage(x, 0.55, z)); s.form(kasten(C * 0.86, 0.28, C * 0.86), j % 2 ? 0x5cc96a : 0x52bd62, lage(x, 1.2, z)); if (j % 7 === 0) s.form(new THREE.SphereGeometry(0.2, 8, 6), [0xff5d9a, 0xffd02e, 0xffffff][j % 3], lage(x + 0.2, 1.38, z + 0.1)); };
    for (let i = -1; i <= n; i++) { const lang = i < 0 ? 4 : i < n ? H : 2, z1 = i < 0 ? 4 * C : Z(i, H) , zm = z1 - (lang - 1) * C / 2; s.form(kasten(13 * C + 0.6, 0.8, lang * C + 0.02), i % 2 ? 0xf7d08a : 0xffdf9f, lage(0, -0.4, zm)); s.form(kasten(13 * C - 0.4, 1, lang * C), 0xb9785a, lage(0, -1.3, zm)); [-5, 5].forEach(x => pfeiler(s, x, zm)); for (let q = 0; q < lang; q++) [0, 12].forEach(c => { if (i < 0 || i >= n || q < 4) hecke(X(c), z1 - q * C, i * 5 + c + q); }); if (i >= 0 && i < n) KARTE.forEach((zeile, r) => [...zeile].forEach((a, c) => { if (a === '#') hecke(X(c), Z(i, r + 1), i * 31 + r * 13 + c); })); }
    for (let c = 1; c < 12; c++) hecke(X(c), 5 * C, c); [0, 12].forEach(c => hecke(X(c), 5 * C, c));
    const t0 = s.netz(); t0.receiveShadow = t0.castShadow = true; g.add(t0); const ts = sammler(); ts.form(kasten(C, 1.1, C), 0x3aa655, lage(0, 0.55, 0)); ts.form(kasten(C * 0.86, 0.28, C * 0.86), 0x5cc96a, lage(0, 1.2, 0)); const tor = ts.netz();
    const tore = Array.from({ length: n }, (_, i) => [0, 1, 2].map(b => { const t = tor.clone(); t.castShadow = true; t.position.set(X(2 + b * 4), 0, Z(i, 1)); g.add(t); return { t, bis: 0, offen: false, zu: false }; })), sperren = Array.from({ length: n }, (_, i) => [0, 1, 2].map(b => { const t = tor.clone(); t.position.set(X(2 + b * 4), 0, Z(i, 7)); t.visible = false; g.add(t); return t; }));
    const worte = Array.from({ length: n }, (_, i) => [0, 1, 2].map(b => { const m = welt.aufschrift(5.3, 2.4); m.rotation.x = -Math.PI / 2; m.position.set(X(2 + b * 4), 0.03, Z(i, 8.9)); g.add(m); return m; }));
    const flut = new THREE.Group(); { const w = new THREE.Mesh(kasten(13 * C + 1, 1.5, 60), new THREE.MeshStandardMaterial({ color: 0x1fa9dc, transparent: true, opacity: 0.8, roughness: 0.2 })); w.position.set(0, 0.7, 30); flut.add(w); const fs = sammler(); for (let j = 0; j < 15; j++) fs.form(new THREE.SphereGeometry(0.85, 10, 8), 0xffffff, lage((j - 7) * 1.5, 0.9 + (j % 3) * 0.2, (j % 2) * 0.5, 0, 1.1, 0.8, 0.8)); flut.add(fs.netz()); flut.position.z = 30; g.add(flut); }
    welt.plattform(zielZ, 'ziel'); stelle(0, 0, C); const R = renngruppe({ welt, g, bots: 11, laenge: -zielZ, weite: 0.95, tempo: 8, start: i => i ? [((i - 1) % 6 - 2.5) * 2.7, i > 6 ? 3.9 * C : 2.6 * C] : [0, 1.2 * C] }), { ich } = R, S = steuer(); let auf = [], selbst = false, an = false, zeit = 0, front = 30, melde = () => {};
    welt.setzeKamera(() => { const d = welt.weite(quer() ? 11 : 9.8, 15.5), z = f.position.z; return [f.position.x * 0.3, d * 0.92, z + d * 0.5, f.position.x * 0.3, 0, z - (quer() ? 3 : 4)]; });
    const beschrifte = i => { if (i >= n) return; welt.gleich(worte[i].map((m, b) => [m, auf[i].o[gaenge.indexOf(b)]?.text])); sperren[i].forEach((t, b) => { t.visible = !auf[i].o[gaenge.indexOf(b)]; }); }, zuTor = i => { beschrifte(i); beschrifte(i + 1); if (i < n) melde({ art: 'frage', aufgabe: auf[i] }); };
    function zelle(p, x, z) {
      const q = Math.round(-z / C), c = Math.round(x / C + 6); if (c < 1 || c > 11 || q < -4) return false; if (q < 0) return true; const i = Math.floor(q / H), r = H - (q - i * H); if (i >= n || r > 7) return true; if (KARTE[r - 1][c] === '#') return false; const b = (c - 2) / 4;
      if (r === 7 && !auf[i]?.o[gaenge.indexOf(b)]) return false; if (r > 1 || p.tor > i) return true; const o = auf[i]?.o[gaenge.indexOf(b)], t = tore[i][b]; if (!o || p.flug > 0) return false;
      if (o.gut) { p.tor = i + 1; p.pfad = null; t.bis = zeit + 0.7; if (p.ich) { t.offen = true; welt.belohne({ x, y: 0, z }); melde({ art: 'weiter', bis: i + 1, text: lob(auf[i].paar) }); zuTor(i + 1); } return true; }
      if (p.ich && !t.zu) { t.zu = true; welt.sterne(p.x, 1.8, p.z); R.triff(p, 0, 1, 2, 0.5, 1.2); worte[i].forEach((m, a) => { const x = auf[i].o[gaenge.indexOf(a)]; if (x?.gut) m.setze(x.text, true); }); if (!selbst) melde({ art: 'falsch', paar: auf[i].paar, nr: i }); } return false;
    }
    const frei = (p, x, z) => [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]].every(([a, b]) => zelle(p, x + a, z + b));
    function denke(p) {
      if (p.platz) return [0, 0]; if (p.tor >= n) return nach(p, p.x * 0.6, ende - 6); const i = p.tor; if (!p.pfad) { const gang = b => [[X(2 + b * 4), Z(i, 8)], ...WEG.map(([c, r]) => [X(c + b * 4), Z(i, r)])], o = auf[i].o, gut = gaenge[o.findIndex(x => x?.gut)], falsch = gaenge.filter((b, k) => o[k] && !o[k].gut), irrt = p.ich ? i === 1 : Math.random() < 0.3, w = irrt && gang(wahl(falsch)).slice(0, -1); p.pfad = [...(w ? [...w, ...w.slice(0, -1).reverse()] : []), ...gang(gut), [X(2 + gut * 4), Z(i, -0.3)]]; p.denk = zufall(0.5, 2.4); }
      if (p.denk > 0) return [0, 0]; while (p.pfad.length > 1 && Math.hypot(p.pfad[0][0] - p.x, p.pfad[0][1] - p.z) < 0.4) p.pfad.shift(); return nach(p, ...p.pfad[0]);
    }
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, lenke: S.lenke, laufe: S.laufe, rang: R.rang(8), spieler: R.spieler, pruef: { frei, X, Z, WEG, gaenge, denke, get auf() { return auf; } },
      starte(a, vorf) { auf = a; selbst = !!vorf; an = true; welt.zeigeDu(true); beschrifte(0); beschrifte(1); ich.neu = true; },
      takt(dt, q, m) {
        melde = m; if (!an) return; zeit += dt; if (ich.neu) { ich.neu = false; zuTor(0); }
        R.spieler.forEach(p => { R.gehe(p, dt, p.ich && !selbst ? S.richtung(p) : denke(p), frei); p.strecke = -p.z; }); R.draengle(frei);
        tore.forEach(w => w.forEach(t => { const y = t.offen || zeit < t.bis ? -1.7 : 0; t.t.position.y += (y - t.t.position.y) * Math.min(1, dt * 12); }));
        if (zeit > 6) front = Math.min(front - (2.6 + zeit * 0.02) * dt, ich.z + 24); flut.position.set(0, Math.sin(zeit * 3) * 0.12, front); if (front < ich.z + 0.3 && !selbst && ich.platt <= 0) { front = ich.z + 13; ich.platt = 1.1; welt.streue(ich.x, 1, ich.z, 24, 'wasser'); welt.erschuettere(0.3); melde({ art: 'hinweis', text: 'Nass geworden! Lauf weiter!' }); }
        R.zeichne(); for (const p of R.spieler) if (!p.platz && p.z < ende - 3.4) { R.insZiel(p); if (p.ich && !selbst) { an = false; melde({ art: 'ziel', platz: p.platz }); return; } }
      },
      siegerehrung() { flut.visible = false; R.ehre(0, zielZ); stelle(0, 0, zielZ + 0.4); }
    };
  }
  const lob = p => p.frage ? `${p.richtig} ist richtig!` : p.richtigLoesung ? `${p.richtig} → ${p.richtigLoesung}` : `${p.richtig} ist richtig!`, ei = (t, r) => t.map(text => ({ text, paar: { richtig: r, falsch: '' } }));
  return {
    tueren: { baue: tueren, plaetze: 3, frei: true, rennen: true, probe: () => probeTore(3, true), tipp: 'Ziehe mit dem Finger, um zu laufen', sturz: 'Rumms!', schritte: ['Ziehe mit dem Finger über den Bildschirm. So läufst du frei herum.', 'Lies unten die Frage und renn durch die Tür mit der richtigen Antwort.', 'An falschen Türen prallst du ab. Die ersten 7 kommen ohne Strafe weiter.'] },
    steine: { baue: steine, plaetze: 3, frei: true, rennen: true, probe: () => ({ gut: ei(['Hund', 'Katze', 'Igel', 'Maus'], 'Tiere'), schlecht: ei(['rot', 'blau', 'gelb', 'grün'], 'Farben'), richtig: 'Tiere' }), tipp: 'Ziehe nach links und rechts', sturz: 'Überrollt!', schritte: ['Du rennst von allein bergauf. Ziehe mit dem Finger nach links oder rechts.', 'Unten steht, was du sammelst. Lauf in richtige Kugeln hinein, dann wirst du schneller.', 'Weich den falschen Kugeln aus, sonst überrollen sie dich.'] },
    irrgarten: { baue: irrgarten, plaetze: 3, frei: true, rennen: true, probe: () => probeTore(3, true), tipp: 'Ziehe mit dem Finger, um zu laufen', sturz: 'Sackgasse!', schritte: ['Ziehe mit dem Finger über den Bildschirm. So läufst du durch die Gänge.', 'Nur der Weg mit der richtigen Antwort führt weiter. Die anderen sind Sackgassen.', 'Beeil dich: Hinter dir steigt das Wasser, und nur die ersten 8 kommen ohne Strafe weiter.'] },
    krone: kronenturm({ welt, bewege, stelle })
  };
}
