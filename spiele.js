// Die vier Minispiele. Jedes liefert dieselben Bausteine, den Ablauf steuert spiel.js:
//   treffer      antippbare Flächen der aktuellen Aufgabe
//   zeige(i, o)  Aufgabe i mit den Antworten o anzeigen (null = gesperrter Platz)
//   gut / schlecht  Bewegung nach der Wahl; zurueck(i) stellt danach auf und nennt die nächste Aufgabe
//   takt(dt, q)  läuft mit, solange gewählt wird; q ist die restliche Frist von 1 bis 0
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=6';

export function erstelleSpiele({ welt, bewege, warte, melde }) {
  const f = welt.figur, u = f.userData, WY = welt.WASSER_Y, { lage, sammler, netz } = welt;
  const mitte = (a, b, p) => a + (b - a) * p;

  // ---- Figur ----
  function stelle(x, y, z) {
    f.position.set(x, y, z); f.rotation.set(0, 0, 0); f.visible = true;
    u.koerper.rotation.set(0, 0, 0); u.koerper.scale.set(1, 1, 1); u.koerper.position.set(0, 0, 0); u.arme(0.3); u.beine(0);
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
    await bewege(dauer, p => { f.position.y = y0 + (tief - y0) * p * p; u.koerper.rotation.z = p * 1.6; u.arme(2.4 + Math.sin(p * 40) * 0.5); u.beine(Math.sin(p * 30)); });
    f.visible = false; welt.platsch(x, z); await warte(0.6);
  }
  const flaeche = (b, h, t, x, y, z, eltern) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, t), welt.unsichtbar); m.position.set(x, y, z); eltern.add(m); return { treffer: m }; };

  // ---- 1. Glasbrücke: nur die richtige Platte trägt ----
  function bruecke(n) {
    const abschnitte = []; for (let r = n; r > 0; r -= 4) abschnitte.push(Math.min(4, r));
    const b = welt.baueBruecke(abschnitte); stelle(0, 0, 0.4);
    return {
      treffer: [], ziel: { y: 0, z: b.inseln.at(-1) },
      zeige(i, o) { this.treffer = b.reihen[i].platten; this.treffer.forEach((p, k) => welt.beschrifte(p, o[k].text)); },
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

  // ---- 2. Türenlauf: durch die richtige Tür rennen ----
  function tueren(n, plaetze) {
    const g = welt.buehne(), ABSTAND = 12, xs = plaetze === 3 ? [-3.9, 0, 3.9] : [-2.1, 2.1], breit = plaetze === 3 ? 12.2 : 8.6, TB = 3.2;
    const wandZ = i => -(i * ABSTAND + 9), ende = wandZ(n - 1) - 4, s = sammler();
    for (let z = 3.5, j = 0; z > ende; z -= 1.5, j++) {
      s.form(new THREE.BoxGeometry(breit, 0.8, 1.5), j % 2 ? 0x8d5fe8 : FARBEN.lila, lage(0, -0.4, z - 0.75));
      if (j % 2 === 0) [-1, 1].forEach(x => s.form(new THREE.CapsuleGeometry(0.34, 2.5, 4, 10).rotateX(Math.PI / 2), j % 4 ? FARBEN.weiss : FARBEN.koralle, lage(x * breit / 2, 0.1, z - 1.5)));
    }
    const STEIN = 0xf3d3a2, DUNKEL = 0xd9a56f;
    const boden = s.netz(); boden.receiveShadow = true; g.add(boden);
    const mauern = Array.from({ length: n }, (_, i) => {
      const s = sammler(), z = wandZ(i), aussen = breit / 2 + 0.5;
      const kanten = [-aussen, ...xs.flatMap(x => [x - TB / 2, x + TB / 2]), aussen];
      for (let j = 0; j < kanten.length; j += 2) { const w = kanten[j + 1] - kanten[j]; s.form(new THREE.BoxGeometry(w, 4.1, 1), STEIN, lage((kanten[j] + kanten[j + 1]) / 2, 2.05, z)); s.form(new THREE.BoxGeometry(w + 0.12, 0.5, 1.14), DUNKEL, lage((kanten[j] + kanten[j + 1]) / 2, 0.25, z)); }
      s.form(new THREE.BoxGeometry(2 * aussen, 0.9, 1.1), STEIN, lage(0, 4.5, z)); s.form(new THREE.BoxGeometry(2 * aussen + 0.1, 0.22, 1.3), DUNKEL, lage(0, 4.15, z));
      for (let x = -aussen + 0.5; x <= aussen - 0.3; x += 1.5) s.form(new THREE.BoxGeometry(0.8, 0.6, 1.1), STEIN, lage(x, 5.2, z));
      [-1, 1].forEach(r => { const x = r * (aussen + 1); ['tower-square-base', 'tower-square-mid-windows', 'tower-square-roof'].forEach((m, h) => s.modell(m, x, h * 2.1 - 0.1, z, 0, 2.1)); s.modell('pillar_2x2x8', r * (breit / 2 - 1), WY - 0.6, z, 0, 1, 1.13); });
      const m = s.netz(), gruppe = new THREE.Group(); m.receiveShadow = true; gruppe.add(m); g.add(gruppe); return gruppe;
    });
    const farben = [welt.stoff(0xff5d73), welt.stoff(0x2f9df0), welt.stoff(0xff9a2e)], gruen = welt.stoff(FARBEN.gruen), blatt = new THREE.BoxGeometry(TB - 0.06, 4.05, 0.3), knauf = new THREE.SphereGeometry(0.15, 12, 10), latte = new THREE.BoxGeometry(4.3, 0.42, 0.16), holz = welt.stoff(0x9a5b3c, 0.9);
    const waende = Array.from({ length: n }, (_, i) => xs.map((x, k) => {
      const t = new THREE.Group(); t.position.set(x, 0, wandZ(i)); mauern[i].add(t);
      const panel = netz(blatt, farben[k], 0, 2.02, 0, t); netz(knauf, welt.M.gelb, TB / 2 - 0.35, 0.85, 0.22, t);
      const schild = welt.schild(2.85, 1.75); schild.position.set(0, 2.35, 0.17); t.add(schild);
      const sperre = new THREE.Group(); t.add(sperre); sperre.visible = false; [-0.75, 0.75].forEach(r => { netz(latte, holz, 0, 2.1, 0.3, sperre).rotation.z = r; });
      return { t, panel, schild, sperre, farbe: farben[k], x, ...flaeche(TB + 0.5, 4.6, 1, x, 2.3, wandZ(i) + 0.3, g) };
    }));
    welt.plattform(ende - 2.3, 'ziel'); stelle(0, 0, 1.5);
    welt.setzeKamera(() => { const d = welt.weite(breit / 2 + 0.3, 12.5); return [f.position.x * 0.25, 2.2 + d * 0.27, f.position.z + d - 4.4, 0, 1.9, f.position.z - 5]; });
    let halt = 0, reihe = 0;
    const neu = (i, o) => waende[i].forEach((t, k) => { t.t.visible = true; t.panel.material = t.farbe; t.sperre.visible = !o[k]; t.schild.setze(o[k]?.text || ''); });
    return {
      treffer: [], ziel: { y: 0, z: ende - 2.3 },
      zeige(i, o) { reihe = i; neu(i, o); halt = wandZ(i) + 4.8; this.treffer = waende[i].map((t, k) => o[k] ? t : { treffer: null }); },
      takt(dt) { const weg = f.position.z - halt; f.position.z -= Math.min(Math.max(0, weg), 7.5 * dt); f.position.x *= Math.exp(-dt * 5); f.rotation.y *= Math.exp(-dt * 8); trabe(dt, weg > 0.05 ? 18 : 9); },
      async gut(i, k, text, sage) {
        const t = waende[i][k], z = wandZ(i); await renne(t.x, z + 0.8);
        t.t.visible = false; welt.streue(t.x, 2, z, 16, 'bretter'); welt.belohne({ x: t.x, y: 0, z: z - 1 }); sage();
        const m = mauern[i]; bewege(0.35, p => { m.position.y = -6 * p * p; if (p === 1) m.visible = false; }); // die Mauer versinkt, sonst verdeckt sie die Sicht
        await renne(t.x, z - 2.4); if (i === n - 1) await renne(0, ende - 2);
      },
      async schlecht(i, k, g2, text) {
        const t = waende[i][k], z = wandZ(i), gut = waende[i][g2]; await renne(t.x, z + 0.75);
        welt.erschuettere(0.3); welt.staub(t.x, z + 0.5, 1.2);
        gut.panel.material = gruen; gut.schild.setze(text, true);
        await bewege(0.5, p => { f.position.set(t.x, 1.3 * 4 * p * (1 - p), z + 0.75 + 2.4 * p); u.koerper.rotation.x = Math.min(1.45, p * 2.2); u.arme(2.2); t.t.rotation.z = Math.sin(p * 30) * 0.03 * (1 - p); });
        welt.staub(t.x, z + 3.2); welt.sterne(t.x, 0.9, z + 4.2); await warte(0.9);
      },
      zurueck(i) { stelle(f.position.x, 0, f.position.z); return i; }
    };
  }

  // ---- 3. Schrumpfende Inseln: abspringen, bevor die eigene Insel verschwindet ----
  function inseln(n, plaetze) {
    const g = welt.buehne(), Y = WY + 1.2, WEIT = 5.8, xs = plaetze === 3 ? [-4, 0, 4] : [-2.6, 2.6], zielZ = -(n + 1) * WEIT - 1.4; g.position.y = Y;
    const formen = [0x5fce62, 0x35c9a4, 0x8ad84f].map((gruenton, k) => {
      const s = sammler(), blumen = ['flower_redA', 'flower_yellowC', 'flower_purpleA'];
      s.form(new THREE.CylinderGeometry(1.75, 1.82, 0.35, 26), gruenton, lage(0, -0.175, 0)); s.form(new THREE.CylinderGeometry(1.98, 1.85, 0.4, 26), 0xffdf9a, lage(0, -0.5, 0)); s.form(new THREE.CylinderGeometry(1.7, 0.9, 2.6, 12), 0xb9785a, lage(0, -1.95, 0));
      for (let i = 0; i < 5; i++) { const w = 0.4 + i * 1.3 + k; s.modell(blumen[(i + k) % 3], Math.cos(w) * 1.45, 0, Math.sin(w) * 1.45, w, 1.9); }
      return s.netz();
    });
    const pfosten = new THREE.CylinderGeometry(0.09, 0.09, 1.5, 8), rest = [];
    function neueInsel(x, z, k, gross = 1) {
      const i = new THREE.Group(); i.position.set(x, 0, z); g.add(i);
      const land = formen[k % 3].clone(); land.receiveShadow = true; land.scale.set(gross, 1, gross); i.add(land); return { g: i, x, z };
    }
    let hier = neueInsel(0, 0, 0, 1.35), wahl = [];
    const versenke = (x, dauer = 0.7) => { rest.push(x); bewege(dauer, p => { x.g.position.y = -3.6 * p * p; if (p === 1) { g.remove(x.g); x.schild?.material.map?.dispose(); } }); };
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); ring.position.y = -0.75; g.add(ring);
    welt.plattform(zielZ, 'ziel'); stelle(0, Y, 0);
    welt.setzeKamera(() => { const d = welt.weite(plaetze === 3 ? 6 : 4.6, 13); return [f.position.x * 0.4, Y + 2.4 + d * 0.3, hier.z + d - 5.2, hier.x * 0.3, Y + 0.7, hier.z - 4.6]; });
    return {
      treffer: [], ziel: { y: Y, z: zielZ },
      zeige(i, o) {
        wahl.filter(w => w && w !== hier).forEach(w => versenke(w));
        wahl = xs.map((x, k) => {
          if (!o[k]) return null;
          const w = neueInsel(x, -(i + 1) * WEIT, i + k), tafel = new THREE.Group(); tafel.position.set(0, 0, -1.25); tafel.rotation.x = -0.28; w.g.add(tafel);
          [-1.1, 1.1].forEach(px => netz(pfosten, welt.M.orange, px, 0.6, -0.06, tafel));
          w.schild = welt.schild(3.5, 1.7); w.schild.position.y = 1.75; w.schild.setze(o[k].text); tafel.add(w.schild); w.tafel = tafel;
          Object.assign(w, flaeche(3.8, 3.4, 3.6, 0, 1, 0, w.g)); bewege(0.4, p => { w.g.position.y = -3 * (1 - p) ** 2; }); return w;
        });
        this.treffer = wahl.map(w => w || { treffer: null });
      },
      takt(dt, q) { const s = 0.3 + 0.7 * q; schritt += dt * (q < 0.35 ? 22 : 4); hier.g.scale.set(s, 1, s); hier.g.position.y = q < 0.35 ? Math.sin(schritt) * 0.05 : 0; ring.position.set(hier.x, -0.75, hier.z); ring.scale.set(s, 1, s); ring.material.color.set(q < 0.35 ? 0xff5d73 : 0xffffff); u.arme(q < 0.35 ? 1.6 + Math.sin(schritt) * 0.6 : 0.4 + Math.sin(schritt) * 0.15); },
      async gut(i, k, text, sage) {
        const w = wahl[k], alt = hier; await springe(w.x, Y, w.z + 0.3, 2.3, 0.52);
        welt.federn(w); welt.belohne({ x: w.x, y: Y, z: w.z }); sage(); versenke(alt); hier = w; wahl.forEach(x => x && x !== w && versenke(x)); wahl = [];
        bewege(0.25, p => { w.tafel.scale.setScalar(Math.max(0.01, 1 - p)); if (p === 1) w.tafel.visible = false; });
        if (i === n - 1) { await warte(0.35); await springe(0, Y, zielZ + 0.4, 2.6, 0.6); } else await warte(0.25);
      },
      async schlecht(i, k, g2, text) {
        wahl[g2].schild.setze(text, true);
        if (k >= 0) { const w = wahl[k]; await springe(w.x, Y, w.z + 0.3, 2.3, 0.52); await bewege(0.25, p => { w.g.rotation.z = Math.sin(p * 25) * 0.08; u.arme(0.3 + 2.4 * p); }); versenke(w, 0.6); wahl[k] = null; }
        await falle(f.position.x, f.position.z, Y, WY - 1.5, 0.55);
      },
      zurueck(i) { hier.g.scale.set(1, 1, 1); hier.g.position.y = 0; stelle(hier.x, Y, hier.z + 0.2); return i; }
    };
  }

  // ---- 4. Sprungturm: das richtige Trampolin schleudert nach oben ----
  function turm(n) {
    const g = welt.buehne(), H = 4.5, X = 2.8, s = sammler(), oben = n * H;
    s.form(new THREE.CylinderGeometry(6, 6.2, 0.7, 30), 0x5fce62, lage(0, -0.35, -2)); s.form(new THREE.CylinderGeometry(6.1, 5.4, 0.9, 30), 0xffdf9a, lage(0, -1.1, -2)); s.form(new THREE.CylinderGeometry(5.2, 3.6, 9, 14), 0xb9785a, lage(0, -6, -2));
    ['tree_oak', 'tree_palmDetailedShort', 'tree_fat'].forEach((m, i) => { s.modell(m, -4.6 + i * 0.5, 0, -2.5 - i * 1.3, i, 2.8); s.modell(m, 4.6 - i * 0.5, 0, -2.5 - i * 1.3, i + 2, 2.8); });
    for (let y = 0, j = 0; y < oben - 1; y += H / 3, j++) s.form(new THREE.CylinderGeometry(2.6, 2.6, H / 3, 24), j % 3 === 0 ? FARBEN.koralle : 0xfff1d6, lage(0, y + H / 6, -3.6));
    s.form(new THREE.CylinderGeometry(3, 2.6, 1, 24), FARBEN.gelb, lage(0, oben - 1.4, -3.6));
    for (let i = 0; i < n; i++) {
      if (i) { s.form(new THREE.BoxGeometry(2.5, 0.35, 2.3), FARBEN.lila, lage(0, i * H - 0.175, 0.05)); s.form(new THREE.BoxGeometry(2.1, 0.3, 1.8), FARBEN.koralle, lage(0, i * H - 0.5, -0.05)); }
      [-1, 1].forEach(r => { s.form(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8).rotateZ(Math.PI / 2).rotateY(r * 0.55), FARBEN.weiss, lage(r * 2, i * H + 1.55, -0.9)); s.form(new THREE.BoxGeometry(0.7, 1.1, 0.2), 0x3a4a8a, lage(r * 0.0 + r * 1.1, i * H + 3.2, -1.25, r * 0.42)); });
    }
    const t = s.netz(); t.receiveShadow = true; g.add(t);
    const ps = sammler(); ps.form(new THREE.CylinderGeometry(1.25, 1.1, 0.3, 24), FARBEN.lila, lage(0, -0.15, 0)); ps.form(new THREE.TorusGeometry(1.05, 0.14, 8, 28).rotateX(Math.PI / 2), FARBEN.gelb, lage(0, 0.02, 0)); ps.form(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 24), 0x2b3566, lage(0, 0.01, 0));
    const form = ps.netz();
    const etagen = Array.from({ length: n }, (_, i) => [-X, X].map(x => {
      const p = new THREE.Group(); p.position.set(x, i * H + 1.9, 0.1); g.add(p); const m = form.clone(); m.castShadow = true; p.add(m);
      const schild = welt.schild(3.1, 1.3); schild.position.set(0, -0.95, 1.15); p.add(schild);
      return { g: p, schild, x, y: i * H + 1.9, z: 0.1, ...flaeche(3.3, 3.2, 1.6, 0, -0.3, 0.6, p) };
    }));
    welt.plattform(-3, 'ziel', oben, false); stelle(0, 0, 0.3);
    welt.setzeKamera(() => { const d = welt.weite(4.9, 10.5), y = Math.max(0, f.position.y); return [f.position.x * 0.15, y + 2.9, d + 1, 0, y + 2.3, 0]; });
    return {
      treffer: [], ziel: { y: oben, z: -3 },
      zeige(i, o) { this.treffer = etagen[i]; etagen[i].forEach((p, k) => p.schild.setze(o[k].text)); },
      async gut(i, k, text, sage) {
        const p = etagen[i][k]; await springe(p.x, p.y, p.z, 1.3, 0.42);
        p.schild.setze(text, true); sage(); welt.belohne(p);
        await bewege(0.16, q => { p.g.position.y = p.y - 0.35 * Math.sin(Math.PI * q); f.position.y = p.g.position.y; u.koerper.scale.set(1 + 0.2 * Math.sin(Math.PI * q), 1 - 0.25 * Math.sin(Math.PI * q), 1); });
        await springe(0, (i + 1) * H, i === n - 1 ? -2.2 : 0.25, 2, 0.68, Math.PI * 2 * Math.sign(p.x));
      },
      async schlecht(i, k, g2, text) {
        const p = etagen[i][k]; await springe(p.x, p.y, p.z, 1.3, 0.42); etagen[i][g2].schild.setze(text, true); welt.erschuettere(0.25);
        const a = f.position.clone(), y = Math.max(0, i - 1) * H;
        bewege(0.9, q => { p.g.position.y = p.y - 9 * q * q; p.g.rotation.z = -Math.sign(p.x) * q * 1.6; if (q === 1) p.g.visible = false; });
        await bewege(0.8, q => { f.position.set(a.x * (1 - q * q), a.y + (y - a.y) * q * q, a.z + Math.sin(Math.PI * q) * 2.4 + 0.15 * q); u.koerper.rotation.z = Math.sin(q * 9) * 0.5; u.arme(2.4 + Math.sin(q * 40) * 0.5); u.beine(Math.sin(q * 30)); });
        u.koerper.rotation.z = 0; welt.staub(0, 0.3, y); welt.sterne(0, y + 2.3, 0.3); await warte(0.8);
      },
      zurueck(i) {
        const neu = Math.max(0, i - 1); for (let j = neu; j < n; j++) etagen[j].forEach(p => { p.g.visible = true; p.g.position.y = p.y; p.g.rotation.z = 0; p.schild.setze(''); });
        stelle(0, neu * H, 0.25); return neu;
      }
    };
  }
  // tipp: Anleitung; plaetze: höchste Zahl an Antworten; frist: Sekunden bis zum Absturz nach der Lesezeit
  return {
    stelle,
    bruecke: { baue: bruecke, plaetze: 2, tipp: 'Tippe auf die Glasplatte, die trägt', regel: 'Falsche Platten brechen. Dann geht es am letzten Checkpoint weiter.', sturz: 'Platsch!' },
    tueren: { baue: tueren, plaetze: 3, tipp: 'Tippe auf die richtige Tür', regel: 'Nur die richtige Tür geht auf. An den anderen prallst du ab.', sturz: 'Rumms!' },
    inseln: { baue: inseln, plaetze: 3, frist: 12, tipp: 'Spring, bevor deine Insel verschwindet', regel: 'Deine Insel schrumpft. Falsche Inseln gehen unter.', sturz: 'Platsch!' },
    turm: { baue: turm, plaetze: 2, tipp: 'Tippe auf das richtige Trampolin', regel: 'Das richtige Trampolin schleudert dich nach oben. Beim falschen fällst du ein Stockwerk zurück.', sturz: 'Abgestürzt!' }
  };
}
