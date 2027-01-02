// Weitere Wissensspiele: Schleusenspiel, Paarsprung und Fehlersucher. Bausteine wie in spiele.js. Zusätzlich:
//   tippe(k)     etwas antippen, das noch keine fertige Antwort ist. Die Antwort meldet das Spiel über takt als { gut, text, ... }
//   vor(ok)      spielt für „So wird gespielt“ eine richtige oder falsche Lösung vor
import * as THREE from './vendor/three.module.js';

export function mehrWissen({ welt, bewege, warte, stelle, springe, renne, falle, flaeche, mitte, wettlauf }) {
  const f = welt.figur, u = f.userData, WY = welt.WASSER_Y, { lage, sammler, netz } = welt, quer = () => welt.seite() > 1, flach = () => welt.seite() > 1.75, FELD = [0xff5d73, 0x2f9df0, 0xffb02e, 0x35b56a];
  const feder = p => Math.max(0.01, 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2), plopp = (g, v = 0) => { g.scale.setScalar(0.01); return bewege(0.4 + v, p => g.scale.setScalar(feder(Math.max(0, (p * (0.4 + v) - v) / 0.4)))); };
  const pfeiler = (s, x, z) => { s.modell('pillar_2x2x8', x, WY - 0.6, z, 0, 1); s.form(new THREE.TorusGeometry(1.35, 0.2, 8, 22).rotateX(Math.PI / 2), 0xd9fbff, lage(x, WY + 0.05, z)); };
  const liege = (m, x, y, z) => { m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; };
  const wegMit = o => { o.removeFromParent(); o.traverse(m => { if (m.material?.map) { m.material.map.dispose(); m.material.dispose(); } }); };
  // Die drei Gegner laufen auf einem Steg hinter dem Spielfeld von links nach rechts um die Wette
  function steg(s, g, n, z, L, tempo) {
    s.form(welt.rundkasten(L * 2 + 2.4, 0.5, 2.5, 0.6), 0x35c9d8, lage(0, 0, z)); s.form(welt.rundkasten(L * 2 + 2.7, 0.3, 2.8, 0.7), 0xffffff, lage(0, -0.3, z)); [-L + 1, L - 1].forEach(x => pfeiler(s, x, z));
    s.form(new THREE.CylinderGeometry(0.1, 0.1, 3, 10), 0xffffff, lage(L + 0.6, 1.5, z - 0.9)); s.form(new THREE.BoxGeometry(1.1, 0.7, 0.08), 0xffc531, lage(L + 0.05, 2.6, z - 0.9));
    const weit = quer() ? 1.5 : 1, setze = (b, w, y = 0, ab = 0) => b.m.position.set(mitte(-L + 2 * weit, L - 0.4, w / n) + (b.nr - 2) * weit, y, z + (b.nr - 1) * 0.6 + ab);
    const W = wettlauf(g, n, { tempo, ort: (b, a, c, p) => setze(b, mitte(a, c, p), Math.sin(Math.PI * p) * 1.5), pech: (b, p) => { if (p < 0.4) setze(b, b.wert, Math.sin(Math.PI * p / 0.4) * 1.2, -p * 6); else { const q = (p - 0.4) / 0.6; setze(b, b.wert, -9 * q * q, -2.4); b.m.userData.arme(2.5); } }, pechZeit: 1.5 }); welt.zeigeDu(false); return W; // das Schild „Du“ würde Wörter verdecken
  }

  // ---- Schleusenspiel: alle Becken füllen, zu denen eine Aussage passt ----
  function schleuse(n) {
    const g = welt.buehne(), Q = quer(), BREIT = Q ? 17 : 9, TIEF = 3.3, BZ = -1.9, WEG = 1.5, MAUER = -4.3, stegZ = MAUER - 2.5, zielZ = stegZ - 7.5, wasser = new THREE.MeshStandardMaterial({ color: 0x2fc3ef, roughness: 0.15, emissive: 0x0a6f96, emissiveIntensity: 0.35 }), schaum = new THREE.MeshBasicMaterial({ color: 0xe8fbff });
    const s = sammler(); s.form(welt.rundkasten(BREIT + 1, 0.7, 2.7, 0.7), 0x7a4ad8, lage(0, 0, WEG)); s.form(welt.rundkasten(BREIT + 0.5, 0.9, 2.3, 0.7), 0x5a33b0, lage(0, -0.6, WEG)); [-1, 1].forEach(r => { pfeiler(s, r * BREIT * 0.36, WEG); pfeiler(s, r * BREIT * 0.36, BZ); });
    s.form(new THREE.BoxGeometry(BREIT + 1, 0.5, TIEF + 0.4), 0x34489c, lage(0, -1.55, BZ)); // Boden unter den Becken
    const W = steg(s, g, n, stegZ, BREIT / 2, [7, 12]), t0 = s.netz(); t0.receiveShadow = true; g.add(t0); welt.plattform(zielZ, 'ziel');
    let becken = [], namen = '', aktiv = false, fertig = null, soll = [], uhr = 0, ziel = null, laeuft = false;
    function legeBecken(texte) {
      becken.forEach(b => wegMit(b.g)); const m = texte.length, B = Math.min(5.2, BREIT / m);
      becken = texte.map((text, k) => {
        const b = { g: new THREE.Group(), k, text, x: (k - (m - 1) / 2) * B, auf: false, hub: 0, stand: 0, fluss: 0, dreh: 0 }, t = sammler(), w = B - 0.25, farbe = FELD[k]; b.g.position.x = b.x;
        [-1, 1].forEach(r => t.form(new THREE.BoxGeometry(0.28, 1.5, TIEF), farbe, lage(r * (w / 2 - 0.14), -0.7, BZ))); t.form(new THREE.BoxGeometry(w, 1.5, 0.28), farbe, lage(0, -0.7, BZ + TIEF / 2)); t.form(new THREE.BoxGeometry(w - 0.3, 0.1, TIEF - 0.2), 0xbfeaf5, lage(0, -1.25, BZ));
        // Mauer mit Öffnung, dahinter steht das Wasser hoch
        const o = Math.min(2.2, w - 1.1); [-1, 1].forEach(r => t.form(new THREE.BoxGeometry((B - o) / 2, 3.1, 0.8), 0xa9b3d6, lage(r * (o / 2 + (B - o) / 4), 0.3, MAUER))); t.form(new THREE.BoxGeometry(B, 0.5, 1), 0xffffff, lage(0, 1.95, MAUER)); t.form(new THREE.BoxGeometry(o, 1.2, 0.8), 0xa9b3d6, lage(0, -0.65, MAUER));
        // Kurbel am Weg, damit Kronk etwas zu drehen hat
        t.form(new THREE.CylinderGeometry(0.16, 0.22, 0.75, 12), 0xffffff, lage(0, 0.3, WEG - 0.15)); const fest = t.netz(); fest.castShadow = fest.receiveShadow = true; b.g.add(fest);
        b.rad = new THREE.Group(); b.rad.position.set(0, 0.68, WEG - 0.1); b.rad.rotation.x = -0.9; netz(new THREE.TorusGeometry(0.4, 0.1, 10, 24), welt.M.gelb, 0, 0, 0, b.rad); [0, 1, 2].forEach(i => { const q = netz(new THREE.BoxGeometry(0.8, 0.09, 0.09), welt.M.gelb, 0, 0, 0, b.rad); q.rotation.z = i * Math.PI / 3; }); b.g.add(b.rad);
        b.tor = netz(new THREE.BoxGeometry(o + 0.1, 1.75, 0.3), welt.stoff(farbe, 0.5), 0, 0.85, MAUER + 0.32, b.g); b.hinten = netz(new THREE.BoxGeometry(o, 1.3, 0.2), wasser, 0, 0.6, MAUER - 0.1, b.g); b.hinten.castShadow = false;
        b.strahl = netz(new THREE.CylinderGeometry(1, 1, o * 0.92, 18, 1, false, 0, Math.PI / 2).rotateZ(Math.PI / 2), wasser, 0, -1.2, MAUER + 0.4, b.g); b.strahl.visible = b.strahl.castShadow = false; b.gischt = netz(new THREE.SphereGeometry(0.5, 14, 8), schaum, 0, -0.4, MAUER + 2.1, b.g); b.gischt.visible = b.gischt.castShadow = false;
        b.nass = netz(new THREE.BoxGeometry(w - 0.5, 1, TIEF - 0.3), wasser, 0, -1.2, BZ, b.g); b.nass.castShadow = false; b.nass.receiveShadow = true;
        b.sch = welt.aufschrift(w - 0.1, 1.15, { farbe: '#ffffff', grund: '#1b3f9c' }); b.sch.position.set(0, Q ? 0.5 : 0.8, BZ + TIEF / 2 - (Q ? 0.05 : 0.3)); b.sch.rotation.x = -0.75; b.g.add(b.sch);
        b.ring = netz(new THREE.BoxGeometry(w + 0.1, 0.14, TIEF + 0.1), new THREE.MeshBasicMaterial({ color: 0x35e07f }), 0, -1.38, BZ, b.g); b.ring.visible = b.ring.castShadow = false;
        Object.assign(b, flaeche(B, 4.4, TIEF + 5, 0, 0.3, -0.9, b.g)); g.add(b.g); plopp(b.g, k * 0.08); return b;
      }); welt.gleich(becken.map(b => [b.sch, b.text]));
    }
    const schalte = (b, auf = !b.auf) => { b.auf = auf; ziel = b.x; };
    const gewaehlt = () => becken.filter(b => b.auf), melde = () => { const w = gewaehlt(); if (!aktiv || !w.length) return false; fertig = { gut: w.length === soll.length && w.every(b => soll.includes(b.k)), text: w.map(b => b.text).join(', ') }; return true; };
    stelle(0, 0, WEG + 0.75);
    welt.setzeKamera(() => { const d = welt.weite(BREIT / 2 + (Q ? 1.6 : 0.5), flach() ? 15 : 13.5); return [0, d * 0.72, BZ + 0.6 + d * 0.66, 0, 0, BZ + (Q ? -0.2 : -0.6)]; });
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, rang: W.rang, becken: () => becken,
      immer(dt) {
        W.immer(dt); uhr += dt; becken.forEach(b => {
          const von = b.hub; b.hub += ((b.auf ? 1 : 0) - b.hub) * Math.min(1, dt * 9); b.rad.rotation.z += (b.hub - von) * 7; b.tor.position.y = 0.85 + b.hub * 1.55;
          b.strahl.visible = b.gischt.visible = b.fluss > 0.02; if (b.fluss > 0.02) { b.strahl.scale.set(1, 2.1 * b.fluss, 2 * b.fluss); b.gischt.scale.set(2.2 + Math.sin(uhr * 21 + b.k) * 0.2, 0.5 + Math.sin(uhr * 17) * 0.12, 1 + Math.sin(uhr * 25) * 0.15); b.gischt.position.y = -1.2 + b.stand * 1.3; }
          const h = 0.12 + b.stand * 1.2 + Math.sin(uhr * 2.2 + b.k) * 0.02; b.nass.scale.y = h; b.nass.position.y = -1.22 + h / 2;
        });
        if (aktiv && ziel !== null) { const d = ziel - f.position.x, w = Math.min(Math.abs(d), 15 * dt); f.position.x += Math.sign(d) * w; if (Math.abs(d) < 0.05) { ziel = null; f.rotation.y = 0; f.position.y = 0; u.beine(0); u.arme(1.5); } else { f.rotation.y = -Math.sign(d) * 1.1; f.position.y = Math.abs(Math.sin(uhr * 20)) * 0.13; u.beine(Math.sin(uhr * 20) * 0.9); } }
      },
      zeige(i, o) {
        W.setzeIch(i); const neu = o.map(x => x.text).join('|'); if (neu !== namen) { namen = neu; legeBecken(o.map(x => x.text)); }
        soll = o.map((x, k) => x.gut ? k : -1).filter(k => k >= 0); becken.forEach(b => { b.auf = false; b.stand = b.fluss = 0; b.ring.visible = false; b.sch.setze(b.text, false, Math.min(...becken.map(c => c.sch.px(c.text)))); }); this.treffer = becken; aktiv = true; fertig = ziel = null;
      },
      tippe(k) { if (!aktiv) return; if (k === becken.length) melde(); else if (becken[k]) schalte(becken[k]); }, los: melde,
      async vor(ok) { await warte(0.3); for (const k of ok ? soll : [(soll[0] + 1) % becken.length]) { schalte(becken[k], true); await warte(0.7); } await warte(0.3); melde(); },
      takt(dt, q, entscheide) { if (fertig) { const x = fertig; fertig = null; aktiv = false; entscheide(x); } },
      async fliesse(bis, dauer = 1.1) { u.beine(0); f.rotation.y = 0; f.position.y = 0; const w = gewaehlt(); await bewege(dauer, p => { w.forEach(b => { b.fluss = Math.min(1, p * 5); b.stand = bis * p; }); u.arme(0.4 + p * 1.4); }); },
      async gut(i, k, text, sage) {
        await this.fliesse(0.95); becken.forEach(b => { if (!b.auf) return; b.sch.setze(b.text, true); b.ring.visible = true; welt.belohne({ x: b.x || 0.01, y: 0.2, z: BZ }); }); sage();
        await bewege(0.7, p => { becken.forEach(b => { b.fluss = b.auf ? 1 - p : 0; }); f.position.y = Math.abs(Math.sin(p * Math.PI * 2)) * 0.5; u.arme(0.3 + 2.2 * Math.sin(Math.PI * p)); });
        becken.forEach(b => { b.auf = false; }); await bewege(0.4, p => { becken.forEach(b => { b.stand = Math.min(b.stand, 0.95 * (1 - p)); }); });
        if (i === n - 1) await springe(0, 0, zielZ + 0.4, 6, 1.1);
      },
      async schlecht() {
        const w = gewaehlt(), falsch = w.find(b => !soll.includes(b.k)) || becken[soll.find(k => !becken[k].auf)] || becken[0]; await this.fliesse(1);
        soll.forEach(k => { becken[k].ring.visible = true; becken[k].sch.setze(becken[k].text, true); }); welt.erschuettere(0.3); welt.fuehle(f, 'schreck', 1.4);
        // Das Wasser schwappt über und spült Kronk vom Weg
        const x = falsch.x, welle = netz(new THREE.SphereGeometry(1, 20, 12), wasser, x, 0, BZ + 1, g), x0 = f.position.x; await bewege(0.45, p => { welle.scale.set(1.9, 0.4 + p * 1.1, 1); welle.position.z = BZ + 1 + p * 1.6; welle.position.x = mitte(x, f.position.x, p); u.arme(0.4 + 2.2 * p); });
        bewege(0.9, p => { welle.position.z = BZ + 2.6 + p * 4; welle.position.y = -9 * p * p; welle.scale.set(1.9 + p, 1.5 - p * 0.9, 1.2); if (p === 1) welle.removeFromParent(); }); await bewege(0.3, p => { f.position.z = mitte(WEG + 0.75, WEG + 2.4, p); f.position.y = Math.sin(p * Math.PI) * 0.5; }); becken.forEach(b => { b.auf = false; bewege(0.6, p => { b.fluss = Math.min(b.fluss, 1 - p); }); });
        await falle(x0, WEG + 2.4, 0, WY - 1, 0.85);
      },
      zurueck(i) { stelle(0, 0, WEG + 0.75); return i; }
    };
  }

  // Cursor für die Tastatur: Pfeile wandern von Platte zu Platte, Enter tippt sie an
  const wanderer = () => { let hier = -1; return { hier: () => hier, weg: () => { hier = -1; }, geh(p, dx, dz) { const da = p.filter(t => !t.weg); if (!da.length) return; if (!p[hier] || p[hier].weg) { hier = p.indexOf(da[0]); return; } const a = p[hier]; let best = null, wert = 1e9; da.forEach(t => { const x = t.x - a.x, z = t.z - a.z, vor = Math.abs(dx) > 0.5 ? x * dx : z * dz, quer = Math.abs(dx) > 0.5 ? Math.abs(z) : Math.abs(x); if (t !== a && vor > 0.3 && vor + quer * 2 < wert) { wert = vor + quer * 2; best = t; } }); if (best) hier = p.indexOf(best); } }; };

  // ---- Paarsprung: erst auf einen Begriff springen, dann auf das, was dazugehört. Jedes Paar wird ein Stück Brücke ----
  function paar(n) {
    const g = welt.buehne(), Q = quer(), HZ = Q ? 3.75 : 6.1, HINTEN = Q ? -4.4 : -7.6, STUECK = 1.75, stegZ = HINTEN - 1.3, L = Q ? 9.5 : 4.4, start = stegZ - 1.9, zielZ = start - n * STUECK - 2, s = sammler();
    s.form(welt.rundkasten(4.6, 0.7, 2.3, 0.6), 0x7a4ad8, lage(0, 0, HZ)); s.form(welt.rundkasten(4.2, 0.9, 1.9, 0.6), 0x5a33b0, lage(0, -0.6, HZ)); pfeiler(s, 0, HZ); const W = steg(s, g, n, stegZ, L, [6, 11]), t0 = s.netz(); t0.receiveShadow = true; g.add(t0); welt.plattform(zielZ, 'ziel');
    const teileB = []; // gebaute Brückenstücke
    let platten = [], brett = null, erst = -1, fertig = null, aktiv = false, uhr = 0, paart = false, zug = 0, soll = null, aufruf = null; const cursor = wanderer();
    function platte(text, art, x, z, b, t, farbe, i) {
      const p = { g: new THREE.Group(), text, art, x, z, b, t, stoff: welt.stoff(farbe, 0.5), i, hoch: 0 }; netz(welt.rundkasten(b, 0.45, t, 0.4), p.stoff, 0, 0, 0, p.g).receiveShadow = true; netz(welt.rundkasten(b - 0.3, 0.12, t - 0.3, 0.3), welt.M.weiss, 0, 0.07, 0, p.g).receiveShadow = true;
      p.sch = liege(welt.aufschrift(b - 0.5, t - 0.45), 0, 0.09, 0); p.g.add(p.sch); p.g.position.set(x, 0, z); Object.assign(p, flaeche(b + 0.2, 0.8, t + 0.2, 0, 0, 0, p.g)); g.add(p.g); plopp(p.g, i * 0.05); return p;
    }
    function lege(b) {
      brett = b; platten.forEach(p => wegMit(p.g)); const a = b.links.length, c = b.rechts.length; cursor.weg();
      const L1 = b.links.map((t, i) => Q ? platte(t, 0, (i - (a - 1) / 2) * 5.9, -2.6, 5.5, 1.8, 0xffb02e, i) : platte(t, 0, -2.62, -4.5 + (i + (c - a) / 2) * 2.65, 3.9, 1.9, 0xffb02e, i));
      const R1 = b.rechts.map((t, i) => Q ? platte(t, 1, (i - (c - 1) / 2) * 4.95, 1.1, 4.65, 2.5, 0x2f9df0, i + 2) : platte(t, 1, 2.1, -4.5 + i * 2.65, 4.95, 2.4, 0x2f9df0, i + 2));
      platten = [...L1, ...R1]; welt.gleich(L1.map(p => [p.sch, p.text])); const px = Math.max(44, Math.min(...R1.map(p => p.sch.px(p.text)))); R1.forEach(p => p.sch.setze(p.text, false, px * 1.25));
    }
    const hell = (p, an) => { p.stoff.emissive.set(an ? 0xff3d9a : 0); p.stoff.emissiveIntensity = an ? 0.75 : 0; };
    const stehe = p => [p.x + (p.art ? 0 : (Q ? 0 : -0.1)), p.z + (Q ? p.t / 2 - 0.15 : p.t / 2 - 0.1)]; // am unteren Rand, damit der Text frei bleibt
    async function huepfe(k) { const p = platten[k], [x, z] = stehe(p), nr = ++zug; await springe(x, 0.05, z, 1.7, 0.42); if (nr === zug) p.tief = 1; }
    function tippe(k) {
      if (!aktiv || paart) return; if (k === platten.length + 99) return; const p = platten[k]; if (!p || p.weg) return;
      if (erst < 0 || platten[erst].art === p.art) { if (erst === k) return; if (erst >= 0) hell(platten[erst], false); erst = k; hell(p, true); aufruf?.(p.text); huepfe(k); return; }
      const a = platten[erst], [l, r] = p.art ? [a, p] : [p, a], da = brett.paare.find(x => x.frage === l.text && x.richtig === r.text); paart = true; hell(p, true); soll = brett.paare.find(x => x.frage === l.text);
      (async () => { await huepfe(k); fertig = { gut: !!da, text: r.text, paar: da || soll, l, r }; })();
    }
    stelle(0, 0, HZ); let laeufer = false;
    welt.setzeKamera(() => { if (laeufer) return [0, 7, f.position.z + 11, 0, 0.5, f.position.z - 3]; const d = welt.weite(Q ? 10.6 : 4.75, flach() ? 15.5 : 15); return Q ? [0, d * 0.86, d * 0.5 - 0.2, 0, 0, -0.5] : [0, d * 0.95, d * 0.34 + 0.6, 0, 0, 0.1]; });
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, rang: W.rang, platten: () => platten, tippe(k) { tippe(k === platten.length ? cursor.hier() : k); }, pfeil(dx, dz) { cursor.geh(platten, dx, dz); },
      immer(dt) { W.immer(dt); uhr += dt; platten.forEach((p, k) => { if (p.weg) return; p.tief = Math.max(0, (p.tief || 0) - dt * 3); p.g.position.y = Math.sin(uhr * 1.6 + k * 1.3) * 0.05 - Math.sin((p.tief || 0) * 9) * 0.14 * (p.tief || 0) + (k === cursor.hier() ? 0.3 : 0); }); if (aktiv && !paart && erst >= 0 && zug && !platten[erst].weg && !f.userData.springt) f.position.y = Math.max(f.position.y, platten[erst].g.position.y); },
      zeige(i, o) { W.setzeIch(i); aufruf = o.gewaehlt; if (o.brett !== brett) lege(o.brett); this.treffer = platten.map(p => p.weg ? {} : p); erst = -1; platten.forEach(p => hell(p, false)); aktiv = true; paart = false; fertig = null; },
      async vor(ok) { await warte(0.2); const l = platten.findIndex(p => !p.weg && !p.art), r = brett.paare.find(x => x.frage === platten[l].text).richtig; tippe(l); await warte(1); tippe(platten.findIndex(p => p.art && !p.weg && (p.text === r) === ok)); },
      takt(dt, q, entscheide) { if (fertig) { const x = fertig; fertig = null; aktiv = false; entscheide(x); } },
      async gut(i, k, text, sage) {
        const { l, r } = k; [l, r].forEach(p => { p.weg = true; p.sch.setze(p.text, true); p.stoff.color.set(0x35c987); p.stoff.emissiveIntensity = 0; }); welt.belohne({ x: r.x || 0.01, y: 0.1, z: r.z }); sage();
        await bewege(0.5, p => { f.position.y = 0.05 + Math.sin(Math.PI * p) * 0.9; u.arme(0.3 + 2.2 * Math.sin(Math.PI * p)); });
        // Beide Platten fliegen zusammen nach hinten und werden ein Brückenstück
        const z1 = start - i * STUECK - 0.5, flug = [l, r].map((p, j) => [p, p.x, p.z, (j - 0.5) * 2.1]); const heim = springe(0, 0, HZ, 2.6, 0.7);
        await bewege(0.75, p => { const q = p * p * (3 - 2 * p); flug.forEach(([a, x, z, zx]) => { a.g.position.set(mitte(x, zx, q), Math.sin(Math.PI * p) * 3.4, mitte(z, z1, q)); a.g.scale.set(mitte(1, 2 / a.b, q), 1, mitte(1, 1.5 / a.t, q)); }); }); await heim;
        const b = netz(welt.rundkasten(4.2, 0.45, STUECK - 0.12, 0.3), welt.stoff(FELD[i % 4], 0.5), 0, 0, z1, g); b.receiveShadow = true; teileB.push(b); [l, r].forEach(p => { p.g.visible = false; }); plopp(b);
        if (i === n - 1) { laeufer = true; await springe(0, 0, stegZ, 4, 0.8); await springe(0, 0, start - 0.4, 1.6, 0.35); await renne(0, start - n * STUECK, 12); await springe(0, 0, zielZ + 0.4, 2, 0.5); }
      },
      async schlecht(i, k) {
        const { l, r } = k, auf = f.position.z === stehe(r)[1] ? r : l, recht = platten.find(p => !p.weg && p.art && p.text === k.paar?.richtig); hell(l, false); hell(r, false); if (recht) { recht.stoff.color.set(0x35e07f); l.stoff.color.set(0x35e07f); }
        await bewege(0.45, p => { const w = Math.sin(p * 28) * 0.08; auf.g.rotation.z = w; u.koerper.rotation.z = -w; u.arme(0.3 + 2.4 * p); }); auf.weg = true; const [x, z] = [f.position.x, f.position.z];
        bewege(0.5, p => { auf.g.rotation.set(p * 1.3, 0, 0); auf.g.position.y = -p * 3; }); await falle(x, z, 0.05, WY - 1, 0.85); auf.g.rotation.set(0, 0, 0); auf.g.position.y = 0; auf.weg = false;
      },
      zurueck(i) { platten.forEach(p => p.stoff.color.set(p.art ? 0x2f9df0 : 0xffb02e)); stelle(0, 0, HZ); return i; }
    };
  }

  // ---- Fehlersucher: Ein Text liegt als Weg aus Platten da. Auf die falschen Wörter springen und sie verbessern ----
  function fehler(n) {
    const g = welt.buehne(), Q = quer(), BREIT = Q ? 18.5 : 9.3, RT = Q ? 2.15 : 1.95, HZ = Q ? 4.9 : 7.2, OBEN = Q ? -4.4 : -7, stegZ = OBEN - 1.8, zielZ = stegZ - 7.5, s = sammler();
    s.form(welt.rundkasten(4.6, 0.7, 2.2, 0.6), 0x7a4ad8, lage(0, 0, HZ)); s.form(welt.rundkasten(4.2, 0.9, 1.8, 0.6), 0x5a33b0, lage(0, -0.6, HZ)); pfeiler(s, 0, HZ); const W = steg(s, g, n, stegZ, BREIT / 2 - 0.4, [9, 15]), t0 = s.netz(); t0.receiveShadow = true; g.add(t0); welt.plattform(zielZ, 'ziel');
    let platten = [], offen = 0, fertig = null, aktiv = false, belegt = false, uhr = 0, aufgabe = null, steht = null; const cursor = wanderer();
    function lege(worte) {
      platten.forEach(p => { p.weg = true; bewege(0.45, q => { p.g.position.y = -6 * q * q; if (q === 1) wegMit(p.g); }); }); cursor.weg(); if (!worte) { platten = []; return; }
      // Die Wörter laufen wie im Heft von links nach rechts. Passt es nicht, werden alle etwas kleiner
      let k = Q ? 1.12 : 1, zeilen; for (;; k *= 0.93) { zeilen = [[]]; let x = 0; worte.forEach((w, i) => { const b = Math.max(1.25, 0.43 * Math.max(w.zeigt.length, w.wort.length) + 0.65) * k; if (x && x + b > BREIT) { zeilen.push([]); x = 0; } zeilen.at(-1).push({ w, b, x: x + b / 2, i }); x += b + 0.16; }); if (zeilen.length * RT * Math.max(0.8, k) <= HZ - 1.7 - OBEN || k < 0.5) break; }
      const t = RT * Math.max(0.8, k) - 0.2, hoehe = zeilen.length * (t + 0.2), mitteZ = (HZ - 1.5 + OBEN) / 2, lang = Math.max(...zeilen.map(z => z.at(-1).x + z.at(-1).b / 2)); platten = zeilen.flatMap((z, r) => z.map(({ w, b, x, i }) => {
        const p = { g: new THREE.Group(), w, x: x - lang / 2, z: mitteZ - hoehe / 2 + (r + 0.5) * (t + 0.2), b, t, i, stoff: welt.stoff(0xffffff, 0.5) }; netz(welt.rundkasten(b, 0.4, t, 0.3), p.stoff, 0, 0, 0, p.g).receiveShadow = true; netz(welt.rundkasten(b - 0.1, 0.5, t - 0.1, 0.3), welt.stoff(0x2f9df0, 0.6), 0, -0.34, 0, p.g);
        p.sb = Math.max(b - 0.24, 1.8 * k); p.sch = liege(welt.aufschrift(p.sb, Math.min(t - 0.3, 1.35 * k)), 0, 0.02, 0); p.g.add(p.sch); p.g.position.set(p.x, 0, p.z); Object.assign(p, flaeche(b + 0.14, 0.7, t + 0.18, 0, 0, 0, p.g)); g.add(p.g); plopp(p.g, i * 0.035); return p;
      })); const gr = Math.min(0.64 * k, ...platten.map(p => p.sch.px(p.w.zeigt) * p.sb / 512)); platten.forEach(p => { p.px = gr * 512 / p.sb; p.sch.setze(p.w.zeigt, false, p.px); }); // überall gleich große Schrift
    }
    const ort = p => [p.x, p.z + p.t / 2 - 0.05], platte = k => platten[k];
    async function tippe(k) {
      const p = platte(k); if (!aktiv || belegt || !p || p.weg || p.gefunden) return; belegt = true; const nr = aufgabe; steht = p; await springe(...[ort(p)[0], 0.05, ort(p)[1]], 2, 0.45); p.tief = 1; if (nr !== aufgabe || !aktiv) return;
      if (!p.w.falsch) { fertig = { gut: false, text: p.w.zeigt, stimmt: true }; return; }
      p.stoff.color.set(0xffd02e); const auswahl = p.w.falsch.slice(1); if (!auswahl.length) return verbessere(p, p.w.kern); aufgabe.waehle?.([p.w.kern, ...auswahl], w => verbessere(p, w)); nurDemo?.(p);
    }
    let nurDemo = null;
    function verbessere(p, wort) {
      if (!aktiv) return; if (wort !== p.w.kern) { fertig = { gut: false, text: wort }; return; }
      p.gefunden = true; p.stoff.color.set(0x8ff0b8); const u0 = f.position.y; bewege(0.45, q => { p.g.rotation.x = Math.PI * 2 * q; p.g.position.y = Math.sin(Math.PI * q) * 1.2; f.position.y = u0 + Math.sin(Math.PI * q) * 2.4; u.arme(0.3 + 2.2 * Math.sin(Math.PI * q)); if (q === 1) { p.g.rotation.x = 0; f.position.y = 0.05; } }); setTimeout(() => !p.weg && p.sch.setze(p.w.wort, true, p.px), 220); welt.belohne({ x: p.x || 0.01, y: 0.1, z: p.z });
      offen--; aufgabe.rest?.(offen); belegt = false; if (!offen) fertig = { gut: true };
    }
    stelle(0, 0, HZ);
    welt.setzeKamera(() => { const d = welt.weite(BREIT / 2 + 0.35, flach() ? 15.5 : 15); return Q ? [0, d * 0.9, d * 0.45 + 0.6, 0, 0, 0.3] : [0, d * 0.96, d * 0.3, 0, 0, -0.2]; });
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, rang: W.rang, platten: () => platten, tippe(k) { tippe(k === platten.length ? cursor.hier() : k); }, pfeil(dx, dz) { if (!belegt) cursor.geh(platten, dx, dz); },
      immer(dt) { W.immer(dt); uhr += dt; platten.forEach((p, k) => { if (p.weg || p.g.rotation.x) return; p.tief = Math.max(0, (p.tief || 0) - dt * 3); p.g.position.y = Math.sin(uhr * 1.6 + k * 0.9) * 0.035 - Math.sin(p.tief * 9) * 0.13 * p.tief + (k === cursor.hier() ? 0.3 : 0); }); },
      zeige(i, o) { W.setzeIch(i); aufgabe = o; lege(o.worte); offen = o.worte.filter(w => w.falsch).length; o.rest?.(offen); this.treffer = platten; aktiv = true; belegt = false; fertig = null; },
      async vor(ok) { await warte(0.5); nurDemo = p => verbessere(p, p.w.kern); if (!ok) return tippe(platten.findIndex(p => !p.w.falsch)); for (const p of platten.filter(p => p.w.falsch)) { await tippe(p.i); await warte(0.7); } },
      takt(dt, q, entscheide) { if (fertig) { const x = fertig; fertig = null; aktiv = false; entscheide(x); } },
      async gut(i, k, text, sage) {
        await warte(0.5); sage(); platten.forEach((p, j) => bewege(0.3 + j * 0.03, q => { const w = Math.max(0, (q * (0.3 + j * 0.03) - j * 0.03) / 0.3); p.stoff.color.setRGB(mitte(p.gefunden ? 0.28 : 1, 0.28, w), mitte(0.87, 0.87, w), mitte(p.gefunden ? 0.48 : 1, 0.48, w)); })); await warte(1.1);
        if (i === n - 1) { await springe(0, 0, zielZ + 0.4, 6, 1.2); } else { await springe(0, 0, HZ, 2.6, 0.7); }
      },
      async schlecht() {
        const p = steht; platten.forEach(a => { if (a.w.falsch && !a.gefunden) { a.stoff.color.set(0x8ff0b8); a.sch.setze(a.w.wort, true, a.px); } }); p.stoff.color.set(0xff8a98);
        await bewege(0.45, q => { const w = Math.sin(q * 28) * 0.08; p.g.rotation.z = w; u.koerper.rotation.z = -w; u.arme(0.3 + 2.4 * q); }); p.weg = true; const { x, z } = f.position; bewege(0.5, q => { p.g.position.y = -4 * q * q; p.g.rotation.set(q * 1.2, 0, 0); }); await falle(x, z, 0.05, WY - 1, 0.85);
      },
      zurueck(i) { stelle(0, 0, HZ); return i; }
    };
  }

  return {
    schleuse: { baue: schleuse, plaetze: 4, wissen: true, tipp: 'Öffne alle passenden Schleusen', sturz: 'Überflutet!', schritte: ['Lies die Aussage und öffne jede Schleuse, zu der sie passt. Das können eine, zwei oder alle sein.', 'Noch einmal antippen schließt eine Schleuse wieder. Dann tippe auf „Wasser marsch!“.', 'Fehlt ein Becken oder ist eines zu viel offen, schwappt das Wasser über und spült dich weg.'] },
    paar: { baue: paar, plaetze: 7, wissen: true, tipp: 'Spring erst auf Gelb, dann auf Blau', sturz: 'Kein Paar!', schritte: ['Tippe auf eine gelbe Scholle und dann auf die blaue, die dazugehört.', 'Jedes richtige Paar wird ein Stück deiner Brücke zum Ziel.', 'Vorsicht: Eine blaue Scholle passt zu nichts. Bei einem falschen Paar gehst du baden.'] },
    fehler: { baue: fehler, plaetze: 20, wissen: true, tipp: 'Spring auf das falsche Wort', sturz: 'Platsch!', schritte: ['Lies den Text auf den Platten. Unten steht, wie viele Fehler darin stecken.', 'Tippe auf ein falsches Wort und wähle, wenn nötig, die richtige Verbesserung.', 'Springst du auf ein Wort, das stimmt, geht die Platte unter.'] }
  };
}
