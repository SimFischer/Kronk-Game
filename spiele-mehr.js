// Fünf weitere Minispiele mit denselben Bausteinen wie in spiele.js. Zusätzlich:
//   takt(dt, q, entscheide)  freie Spiele melden ihr Ergebnis selbst: entscheide({ gut, text })
//   vor(ok)                  spielt für „So wird gespielt“ eine richtige oder falsche Lösung vor
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=8';

export function mehrSpiele({ welt, bewege, warte, stelle, springe, renne, falle, trabe, flaeche, mitte }) {
  const f = welt.figur, u = f.userData, WY = welt.WASSER_Y, { lage, sammler, netz } = welt;
  const quer = () => welt.seite() > 1, flach = () => welt.seite() > 1.75, /* Handy im Querformat: oben verdeckt die Aufgabe viel */ kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
  const stauche = q => u.koerper.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
  const pfeiler = (s, x, z) => { s.modell('pillar_2x2x8', x, WY - 0.6, z, 0, 1); s.form(new THREE.TorusGeometry(1.35, 0.2, 8, 22).rotateX(Math.PI / 2), 0xd9fbff, lage(x, WY + 0.05, z)); };
  const plopp = (g, v = 0) => bewege(0.4 + v, p => { const q = Math.max(0, (p * (0.4 + v) - v) / 0.4); g.scale.setScalar(Math.max(0.01, 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2)); });

  // ---- Brückenbauer: Teile in der richtigen Reihenfolge verlegen, dann darüber rennen ----
  function bauen(n) {
    const g = welt.buehne(), T = 21, L = 12.4, B = 4.8, holz = welt.stoff(0xffb02e, 0.7), basis = i => -i * T, s = sammler(), zielZ = basis(n - 1) - 15.7;
    for (let i = 0; i < n; i++) {
      const z = basis(i);
      s.form(kasten(11, 0.9, 8.6), 0x6fd26b, lage(0, -0.45, z + 3.4)); s.form(kasten(10.4, 1.1, 8), 0xb9785a, lage(0, -1.4, z + 3.4)); s.form(kasten(11.1, 0.12, 0.5), FARBEN.weiss, lage(0, 0.01, z - 0.65)); [-3.2, 3.2].forEach(x => pfeiler(s, x, z + 3.4));
      [-1, 1].forEach(r => { if (!flach()) s.modell(['tree_oak', 'tree_fat', 'tree_palmDetailedShort'][i % 3], r * 6.6, -0.3, z + 1, i, 2.3); s.form(new THREE.CylinderGeometry(0.16, 0.16, L + 0.8, 10).rotateX(Math.PI / 2), 0x34489c, lage(r * 2.75, -0.25, z - 0.9 - L / 2)); s.form(new THREE.CylinderGeometry(0.2, 0.2, 2.6, 10), 0xff8a2b, lage(r * 3.1, 1.3, z - 0.5)); s.form(new THREE.SphereGeometry(0.34, 14, 10), FARBEN.gelb, lage(r * 3.1, 2.7, z - 0.5)); });
      [-4.4, 4.4].forEach(x => { s.form(new THREE.ConeGeometry(0.35, 0.9, 14), 0xff7a1a, lage(x, 0.45, z - 0.2)); s.form(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 14), FARBEN.weiss, lage(x, 0.45, z - 0.2)); });
    }
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    const los = new THREE.Group(), losSchild = welt.schild(4.4, 1.7); los.add(losSchild); g.add(los); const losFlaeche = flaeche(4.6, 1.9, 0.5, 0, 0, 0, los);
    welt.plattform(zielZ, 'ziel'); stelle(0, 0, -0.1); let z0 = 0, tiefe = 4, teile = [], fach = [], soll = [], fertig = false, aktiv = false, gruppe = null;
    welt.setzeKamera(() => { const d = welt.weite(5.3, 13.5), z = Math.min(z0, f.position.z + 0.2); return flach() ? [0, d * 1.1, z + 2 + d * 0.5, 0, 0, z - 7.4] : [0, d * 0.95, z + 2.4 + d * 0.72, 0, 0, z - 1.5]; });
    const fachZ = j => z0 - 0.9 - tiefe * (j + 0.5);
    function fliege(t, x, y, z, neigung, dehnung) { const a = t.g.position.clone(), n0 = t.g.rotation.x, d0 = t.brett.scale.z; bewege(0.34, p => { const w = p * p * (3 - 2 * p); t.g.position.set(mitte(a.x, x, w), mitte(a.y, y, w) + Math.sin(Math.PI * p) * 1.6, mitte(a.z, z, w)); t.g.rotation.x = mitte(n0, neigung, w); t.brett.scale.z = mitte(d0, dehnung, w); }); }
    const insLager = t => fliege(t, t.x, 0.75, t.z, 0.62, 1.65);
    const pruefeVoll = () => { const voll = fach.every(Boolean); if (voll && !losSchild.visible) { losSchild.setze('Rennen!', true); plopp(los); } else if (!voll) losSchild.setze(''); };
    function tippe(k) {
      if (!aktiv) return; if (k === teile.length) { if (losSchild.visible) fertig = true; return; }
      const t = teile[k]; if (!t) return; const j = fach.indexOf(t);
      if (j >= 0) { fach[j] = null; insLager(t); } else { const frei = fach.indexOf(null); if (frei < 0) return; fach[frei] = t; fliege(t, 0, -0.14, fachZ(frei), 0, tiefe - 0.14); }
      pruefeVoll();
    }
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, tippe,
      zeige(i, o) {
        z0 = basis(i); tiefe = L / o.length; soll = [...o].sort((a, b) => a.nr - b.nr).map(x => x.text); fach = o.map(() => null); fertig = false; aktiv = true; if (gruppe) g.remove(gruppe); gruppe = new THREE.Group(); g.add(gruppe);
        f.rotation.y = 0; losSchild.setze(''); flach() ? los.position.set(7.6, 1.1, z0 - 0.6) : los.position.set(0, 1.3, z0 + 3.2); los.rotation.x = -0.75;
        o.forEach((_, j) => { const nr = welt.schild(1.1, 0.95); nr.setze(String(j + 1)); nr.rotation.x = -Math.PI / 2; nr.position.set(-3.75, 0.02, fachZ(j)); gruppe.add(nr); const quer = netz(kasten(5.5, 0.14, 0.2), welt.M.weiss, 0, -0.42, fachZ(j), gruppe); quer.castShadow = false; });
        const seitlich = flach(); teile = o.map((x, k) => {
          const reihe = Math.floor(k / 2), t = { g: new THREE.Group(), text: x.text, x: seitlich ? (k % 2 ? 7.6 : -7.6) : k === o.length - 1 && k % 2 === 0 ? 0 : k % 2 ? 2.55 : -2.55, z: seitlich ? z0 - 0.6 - reihe * 3.1 : z0 + 1.75 + reihe * 2.1 };
          t.brett = netz(kasten(B, 0.28, 1), holz, 0, 0, 0, t.g); t.brett.scale.z = 1.65; const sch = welt.schild(B - 0.2, Math.min(1.55, tiefe - 0.3)); sch.setze(x.text); sch.rotation.x = -Math.PI / 2; sch.position.y = 0.16; t.g.add(sch);
          t.g.position.set(t.x, 0.75, t.z); t.g.rotation.x = 0.62; gruppe.add(t.g); plopp(t.g, k * 0.05); return Object.assign(t, flaeche(B, 0.8, Math.max(1.7, tiefe - 0.3), 0, 0, 0, t.g));
        });
        this.treffer = [...teile, losFlaeche];
      },
      takt(dt, q, entscheide) { if (!fertig) return; fertig = aktiv = false; losSchild.setze(''); const bruch = fach.findIndex((t, j) => t.text !== soll[j]); entscheide({ gut: bruch < 0, bruch, text: fach.map(t => t.text).join(' → '), meldung: 'Die Brücke hält!' }); },
      async vor(ok) { const r = soll.map(t => teile.findIndex(x => x.text === t)); if (!ok) r.push(...r.splice(1, 1)); for (const k of r) { tippe(k); await warte(0.5); } await warte(0.5); fertig = true; },
      async gut(i, k, text, sage) {
        sage(); for (let j = 0; j < fach.length; j++) { await renne(0, fachZ(j), 13); const t = fach[j].g; welt.staub(0, fachZ(j)); bewege(0.25, p => { t.position.y = -0.14 - Math.sin(Math.PI * p) * 0.18; }); }
        welt.belohne({ x: 0, y: 0, z: z0 - L - 1.5 }); await renne(0, i === n - 1 ? zielZ + 0.4 : basis(i + 1) - 0.1, 15);
      },
      async schlecht(i, k) {
        const j = Math.max(0, k.bruch ?? 0); for (let a = 0; a <= j; a++) await renne(0, fachZ(a), 12);
        const t = fach[j].g; await bewege(0.4, p => { t.rotation.z = Math.sin(p * 30) * 0.05; u.arme(0.3 + 2.2 * p); });
        t.visible = false; welt.streue(0, 0, fachZ(j), 18, 'bretter'); welt.erschuettere(0.35); await falle(0, fachZ(j), 0, WY - 1, 0.8);
      },
      zurueck(i) { stelle(0, 0, basis(i) - 0.1); return i; }
    };
  }

  // ---- Irrgarten: an jeder Kreuzung den richtigen Weg wählen, falsche Wege enden an der Hecke ----
  const KARTE = ['##.###.###.##', '#...#...#...#', '###.###.###.#', '#...#...#...#', '#.###.###.###', '#...#...#...#', '##.###.###.##'], WEG = [[2, 7], [2, 6], [1, 6], [1, 5], [1, 4], [2, 4], [3, 4], [3, 3], [3, 2], [2, 2], [2, 1]];
  function irrgarten(n, plaetze) {
    const g = welt.buehne(), C = 1.4, s = sammler(), X = c => (c - 6) * C, Z = (i, r) => -(i * 8 + 8 - r) * C, gaenge = plaetze === 3 ? [0, 1, 2] : [0, 2], zielZ = Z(n, 8) - 3.3;
    const hecke = (x, z, j) => { s.form(kasten(C, 1.2, C), j % 3 ? 0x3aa655 : 0x349a4e, lage(x, 0.6, z)); s.form(kasten(C * 0.86, 0.3, C * 0.86), j % 2 ? 0x5cc96a : 0x52bd62, lage(x, 1.3, z)); if (j % 7 === 0) s.form(new THREE.SphereGeometry(0.2, 8, 6), [0xff5d9a, 0xffd02e, 0xffffff][j % 3], lage(x + 0.2, 1.5, z + 0.1)); };
    for (let i = 0; i <= n; i++) {
      const lang = i < n ? 8 : 1, zm = Z(i, 8) - (lang - 1) * C / 2; s.form(kasten(13 * C + 0.6, 0.8, lang * C + 0.02), i % 2 ? 0xf7d08a : 0xffdf9f, lage(0, -0.4, zm)); s.form(kasten(13 * C - 0.4, 1, lang * C), 0xb9785a, lage(0, -1.3, zm)); [-5, 5].forEach(x => pfeiler(s, x, zm));
      [0, 12].forEach(c => hecke(X(c), Z(i, 8), i * 5 + c)); if (i < n) KARTE.forEach((zeile, r) => [...zeile].forEach((a, c) => { if (a === '#') hecke(X(c), Z(i, r + 1), i * 31 + r * 13 + c); }));
    }
    const t0 = s.netz(); t0.receiveShadow = t0.castShadow = true; g.add(t0);
    const ts = sammler(); ts.form(kasten(C, 1.2, C), 0x3aa655, lage(0, 0.6, 0)); ts.form(kasten(C * 0.86, 0.3, C * 0.86), 0x5cc96a, lage(0, 1.3, 0)); const tor = ts.netz();
    const tore = Array.from({ length: n }, (_, i) => [0, 1, 2].map(b => { const t = tor.clone(); t.castShadow = true; t.position.set(X(2 + b * 4), 0, Z(i, 1)); g.add(t); return t; })), sperren = Array.from({ length: n }, (_, i) => [0, 1, 2].map(b => { const t = tor.clone(); t.position.set(X(2 + b * 4), 0, Z(i, 7)); t.visible = plaetze !== 3 && b === 1; g.add(t); return t; }));
    const schilder = [0, 1, 2].map(b => { const t = new THREE.Group(); g.add(t); [-1.6, 1.6].forEach(x => netz(new THREE.CylinderGeometry(0.09, 0.09, 2, 8), welt.M.weiss, x, 1.1, -0.1, t)); const sch = welt.schild(plaetze === 3 ? 5 : 6.4, 1.9); sch.position.y = 2.5; sch.rotation.x = -0.6; t.add(sch); return { t, sch, ...flaeche(5.4, 2.8, 2.6, 0, 1.9, 0, t) }; }), halt = welt.schild(4.2, 1.5); halt.rotation.x = -0.6; g.add(halt);
    welt.plattform(zielZ, 'ziel'); stelle(0, 0, Z(0, 8));
    welt.setzeKamera(() => { const d = welt.weite(8.9, 15.5), z = f.position.z; return [f.position.x * 0.15, d * 0.86, z + d * 0.56 - 1, f.position.x * 0.1, 0, z - (quer() ? 3.4 : 7)]; });
    async function laufe(punkte, tempo = 13) { for (const [x, z] of punkte) { const a = f.position.clone(), l = Math.hypot(x - a.x, z - a.z); if (l < 0.01) continue; let vor = 0; const dauer = l / tempo; f.rotation.y = Math.atan2(a.x - x, a.z - z); await bewege(dauer, p => { trabe((p - vor) * dauer, 24); vor = p; f.position.x = mitte(a.x, x, p); f.position.z = mitte(a.z, z, p); }); } f.position.y = 0; u.beine(0); }
    const weg = (i, b) => [[X(2 + b * 4), Z(i, 8)], ...WEG.map(([c, r]) => [X(c + b * 4), Z(i, r)])];
    return {
      treffer: [], ziel: { y: 0, z: zielZ },
      zeige(i, o) {
        halt.setze(''); tore[i].forEach(t => { t.visible = true; t.position.y = 0; });
        schilder.forEach((x, b) => { const k = gaenge.indexOf(b), a = o[k]; x.t.visible = !!a; x.sch.setze(a?.text || ''); x.t.position.set(X(2 + b * 4), 0, Z(i, 7) - 0.3); if (k >= 0) sperren[i][b].visible = !a; if (a) plopp(x.t); });
        this.treffer = gaenge.map((b, k) => o[k] ? schilder[b] : { treffer: null });
      },
      async gut(i, k, text, sage) {
        const b = gaenge[k], w = weg(i, b), t = tore[i][b]; schilder.forEach((x, j) => { x.t.visible = j === b; }); schilder[b].sch.setze(text, true); sage();
        bewege(1, p => { const q = Math.max(0, p * 2 - 1); t.position.y = -1.7 * q * q; if (p === 1) t.visible = false; });
        await laufe([...w, [w.at(-1)[0], Z(i, 0)]], 15); welt.belohne({ x: f.position.x, y: 0, z: f.position.z }); await laufe([[0, Z(i + 1, 8)]], 15); f.rotation.y = 0; if (i === n - 1) { schilder.forEach(x => { x.t.visible = false; }); await laufe([[0, zielZ + 0.4]], 15); f.rotation.y = 0; }
      },
      async schlecht(i, k, g2, text) {
        const b = gaenge[k], w = weg(i, b); schilder.forEach((x, j) => { x.t.visible = j === gaenge[g2]; }); schilder[gaenge[g2]].sch.setze(text, true);
        await laufe(w.slice(0, -1), 14); const x = f.position.x, z = f.position.z; await bewege(0.12, p => { f.position.z = z - 0.45 * p; }); welt.erschuettere(0.3); halt.position.set(x, 3, z - 1.6); halt.setze('Sackgasse!'); plopp(halt);
        await bewege(0.4, p => { f.position.z = z - 0.45 + 0.5 * p; f.position.y = Math.sin(Math.PI * p) * 0.9; u.koerper.rotation.x = Math.min(1.3, p * 2); u.arme(2); }); welt.sterne(x, 1, z + 0.5); await warte(1);
      },
      zurueck(i) { halt.setze(''); stelle(0, 0, Z(i, 8)); return i; }
    };
  }

  // ---- Rotes Licht: stimmt die Aussage, wird gerannt. Stimmt sie nicht, heißt es stehen bleiben ----
  function licht(n) {
    const g = welt.buehne(), ST = 7, s = sammler(), zielZ = -n * ST - 3, Q = quer();
    for (let z = 4, j = 0; z > -n * ST - 0.7; z -= 1.75, j++) { s.form(kasten(11.5, 0.8, 1.76), j % 2 ? 0x5fd0e8 : 0x49c2de, lage(0, -0.4, z - 0.88)); [-1, 1].forEach(r => s.form(new THREE.CapsuleGeometry(0.32, 1.2, 4, 10).rotateX(Math.PI / 2), j % 2 ? FARBEN.weiss : FARBEN.koralle, lage(r * 5.75, 0.08, z - 0.88))); if (j % 6 === 2) [-3.6, 3.6].forEach(x => pfeiler(s, x, z)); }
    for (let i = 0; i <= n; i++) s.form(kasten(10.8, 0.02, 0.35), FARBEN.weiss, lage(0, 0.012, -i * ST - 1.1));
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0); welt.plattform(zielZ - 1.2, 'ziel');
    // Der Ampelwächter rollt vor der Gruppe her und hält die Aussage hoch
    const w = new THREE.Group(); g.add(w); const ws = sammler(); ws.form(new THREE.CapsuleGeometry(1.15, 2.6, 8, 24), 0x2b3a8c, lage(0, 4.3, 0, 0, 1, 1, 0.75)); ws.form(new THREE.TorusGeometry(1.1, 0.2, 10, 30).rotateX(Math.PI / 2), 0xffc531, lage(0, 2.5, 0, 0, 1, 1, 0.8)); ws.form(new THREE.CylinderGeometry(0.28, 0.4, 2, 14), 0xffc531, lage(0, 1.4, 0)); ws.form(kasten(3, 0.5, 1.6), 0x2b3a8c, lage(0, 0.55, 0));
    [-1.1, 1.1].forEach(x => { ws.form(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 20).rotateZ(Math.PI / 2), 0x17182e, lage(x, 0.42, 0.6)); ws.form(new THREE.SphereGeometry(0.44, 18, 14), FARBEN.weiss, lage(x * 0.52, 6.75, 0.35)); ws.form(new THREE.SphereGeometry(0.2, 12, 10), 0x17182e, lage(x * 0.5, 6.72, 0.7)); ws.form(new THREE.CapsuleGeometry(0.2, 1.5, 6, 12), 0x2b3a8c, lage(x * 1.55, 3.3, 0.5)); });
    ws.form(new THREE.ConeGeometry(0.5, 0.9, 18), 0xff3d7f, lage(0, 7.55, 0)); const wm = ws.netz(); wm.castShadow = true; w.add(wm);
    const lampen = [[5.45, 0xff2440], [4.55, 0xffc800], [3.65, 0x22d46b]].map(([y, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), new THREE.MeshBasicMaterial({ color: c })); m.scale.z = 0.5; m.position.set(0, y, 0.82); m.userData.c = new THREE.Color(c); w.add(m); return m; }), zeigeLicht = k => lampen.forEach((m, i) => m.material.color.copy(m.userData.c).multiplyScalar(i === k ? 1.25 : 0.22));
    const tafel = welt.schild(Q ? 8.6 : 7.4, 1.9); tafel.position.set(0, 2.15, 1.25); w.add(tafel);
    const tasten = [[-3.3, 0xff2440], [3.3, 0x22b45b]].map(([x, c]) => { const t = new THREE.Group(); g.add(t); netz(new THREE.CylinderGeometry(1.5, 1.65, 0.3, 30), welt.stoff(c), 0, 0.15, -0.5, t); const sch = welt.schild(3.9, 1.5); sch.position.set(0, 1.25, 0.2); sch.rotation.x = -0.35; t.add(sch); return { t, x, sch, ...flaeche(4.2, 2.6, 3, 0, 0.9, 0, t) }; });
    const bots = [[-1.9, 0x7a4ad8], [1.7, 0x35c987], [4.2, 0x2f9df0]].map(([x, c]) => { const m = welt.baueFigur(c); m.scale.setScalar(0.8); g.add(m); return { m, x }; }), strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 1, 10), new THREE.MeshBasicMaterial({ color: 0xbff3ff })); strahl.visible = false; g.add(strahl);
    let z0 = 0, stimmt = false; stelle(0, 0, 0); zeigeLicht(1); w.position.z = -10;
    welt.setzeKamera(() => { const d = welt.weite(5.6, 12); return [f.position.x * 0.1, 2.6 + d * 0.32, z0 + d, 0, 2.6, z0 - 6]; });
    const alle = (von, nach, dauer, wer) => bewege(dauer, p => { const q = p * p * (3 - 2 * p); z0 = mitte(von, nach, q); w.position.z = z0 - 10; wer.forEach(m => { m.position.z = (m === f ? 0 : -2.6) + z0; m.position.y = Math.abs(Math.sin(p * 14)) * 0.15; m.userData.beine(Math.sin(p * 26)); m.userData.arme(0.6 + Math.sin(p * 26) * 0.4); }); });
    async function spritze(m, weit = 8) { const a = new THREE.Vector3(0, 4.6, w.position.z + 1), b = m.position.clone().setY(1.1), l = a.distanceTo(b); strahl.visible = true; strahl.position.copy(a).lerp(b, 0.5); strahl.scale.y = l; strahl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); welt.streue(b.x, 1, b.z, 14, 'wasser'); const x = m.position.x, r = x < 0 ? -1 : 1, z = m.position.z; bewege(0.35, p => { if (p === 1) strahl.visible = false; }); await bewege(0.9, p => { m.position.set(mitte(x, r * weit, p), 1.2 + 5 * p * (1 - p) * 2 - 11 * p * p, z + p); m.userData.koerper.rotation.z = -r * p * 6; m.userData.arme(2.4); }); m.visible = false; welt.platsch(r * weit, z + 1); m.userData.koerper.rotation.z = 0; }
    return {
      treffer: [], ziel: { y: 0, z: zielZ - 1.2 }, stand: () => 0,
      zeige(i, o) { z0 = -i * ST; stimmt = o[1].gut; w.position.z = z0 - 10; f.position.set(0, 0, z0); f.rotation.y = 0; u.beine(0); u.arme(0.3); tafel.setze(o.aussage); zeigeLicht(1); tasten.forEach((t, k) => { t.t.visible = true; t.t.position.set(t.x, 0, z0 + 2.3); t.sch.setze(o[k].text); plopp(t.t); }); bots.forEach(b => { b.m.visible = true; b.m.position.set(b.x, 0, z0 - 2.6); b.m.userData.beine(0); b.m.userData.arme(0.3); }); this.treffer = tasten; },
      takt(dt, q) { w.rotation.z = Math.sin(q * 40) * 0.03 * (1 - q); lampen[1].scale.setScalar(1 + Math.sin(q * 50) * 0.08); lampen[1].scale.z = 0.5; },
      async gut(i, k, text, sage) {
        sage(); tasten.forEach(t => { t.t.visible = false; }); tafel.setze(stimmt ? 'Stimmt!' : 'Stimmt nicht!', stimmt);
        if (k === 1) { zeigeLicht(2); await alle(z0, z0 - ST, 0.95, [f, ...bots.map(b => b.m)]); }
        else { zeigeLicht(0); const b = bots[Math.floor(Math.random() * 3)]; await bewege(0.35, p => { b.m.position.z = z0 - 2.6 - 1.4 * p; b.m.userData.beine(Math.sin(p * 20)); }); spritze(b.m); await bewege(0.85, p => { f.position.y = Math.abs(Math.sin(p * Math.PI * 2)) * 0.5; u.arme(2.3); }); zeigeLicht(2); await alle(z0, z0 - ST, 0.6, [f, ...bots.filter(x => x !== b).map(x => x.m)]); }
        welt.staub(0, f.position.z); f.position.y = 0; if (i === n - 1) { tafel.setze(''); w.visible = false; await renne(0, zielZ - 0.8); }
      },
      async schlecht(i, k) {
        tasten.forEach(t => { t.t.visible = false; }); tafel.setze(stimmt ? 'Das hat gestimmt!' : 'Das war falsch!');
        if (!stimmt) { zeigeLicht(0); const z = f.position.z; await bewege(0.4, p => { f.position.z = z - 2 * p; trabe(0.016, 24); }); } else { zeigeLicht(2); bewege(0.9, p => bots.forEach(b => { b.m.position.z = z0 - 2.6 - 9 * p; b.m.userData.beine(Math.sin(p * 30)); })); await warte(0.5); }
        welt.erschuettere(0.3); await spritze(f, 8.5); await warte(0.5);
      },
      zurueck(i) { stelle(0, 0, -i * ST); return i; }
    };
  }

  // ---- Rollende Steine: bergauf auf die richtige Spur wechseln, bevor die Steine losrollen ----
  function steine(n, plaetze) {
    const g = welt.buehne(), ST = 15, A = 0.36, hang = z => -Math.min(0, z) * A, w0 = Math.atan(A), xs = plaetze === 3 ? [-3.7, 0, 3.7] : [-2.3, 2.3], sb = plaetze === 3 ? 3.5 : 4.4, breit = xs.length * (sb + 0.2), s = sammler(), ende = -n * ST, zielZ = ende - 2.2;
    s.form(kasten(breit + 1, 1, 7), 0x6fd26b, lage(0, -0.5, 3.5)); pfeiler(s, 0, 3.5);
    const schraeg = (geo, x, y, z, hex, hebe = 0) => s.form(geo.rotateX(w0).translate(x, y + hebe, z), hex, lage(0, 0, 0)), lang = (-ende) / Math.cos(w0);
    xs.forEach((x, k) => { for (let j = 0; j < n * 5; j++) { const l = lang / (n * 5), z = -(j + 0.5) * ST / 5; schraeg(kasten(sb + 0.2, 0.8, l + 0.02), x, hang(z), z, [[0xffb648, 0xffc767], [0xff9a5a, 0xffab74], [0xffb648, 0xffc767]][k][j % 2], -0.43); } });
    for (let j = 0; j < n * 5; j++) { const z = -(j + 0.5) * 3; [-1, 1].forEach(r => { s.form(new THREE.IcosahedronGeometry(1.05, 1), j % 2 ? 0xb9785a : 0xa5694e, lage(r * (breit / 2 + 0.5), hang(z) - 0.1, z, j, 1, 0.9 + (j * 7 % 4) * 0.12, 1.2)); if (j % 3 === 1) s.modell(['tree_pineRoundC', 'tree_oak', 'tree_fat'][j % 3 === 1 ? (j % 2) : 2], r * (breit / 2 + 1.5), hang(z) + 0.2, z, j, 2); }); s.form(kasten(breit + 2.4, hang(z) * 0 + 5, 3.05), 0x9c6248, lage(0, hang(z) - 3.6, z)); }
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    const bogen = Array.from({ length: n }, (_, i) => { const s = sammler(), z = -i * ST - 9.5, y = hang(z); [-1, 1].forEach(r => s.form(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 14), FARBEN.weiss, lage(r * (breit / 2 + 0.1), y + 2.4, z))); s.form(new THREE.CylinderGeometry(0.26, 0.26, breit + 0.6, 14).rotateZ(Math.PI / 2), FARBEN.koralle, lage(0, y + 5, z)); const m = s.netz(); g.add(m); return m; });
    welt.plattform(zielZ, 'ziel', hang(ende), false);
    const R = 1.45, bs = sammler(); bs.form(new THREE.IcosahedronGeometry(R, 2), 0x8f93a8, lage(0, 0, 0)); for (let j = 0; j < 9; j++) { const a = j * 2.4, y = 1 - j / 4.5, r = Math.sqrt(Math.max(0, 1 - y * y)); bs.form(new THREE.SphereGeometry(0.3, 8, 6), j % 2 ? 0x777b92 : 0xa6aabf, lage(Math.cos(a) * r * R * 0.9, y * R * 0.9, Math.sin(a) * r * R * 0.9)); } const fels = bs.netz();
    const brocken = xs.map(x => { const m = fels.clone(); m.castShadow = true; g.add(m); return { m, x, z: 0 }; }), tafeln = xs.map(x => { const t = new THREE.Group(); g.add(t); const sch = welt.schild(sb, 1.7); sch.rotation.x = -0.12; t.add(sch); return { t, sch, x, ...flaeche(sb, 9, 1, 0, -2.6, 0.5, t) }; });
    const setze = (b, z) => { b.m.rotation.x += (z - b.z) / R; b.z = z; b.m.position.set(b.m.position.x, hang(z) + R + 0.05, z); };
    let zh = 0; stelle(0, 0, 0);
    welt.setzeKamera(() => { const d = welt.weite(breit / 2 + 0.3, 11.5), z = f.position.z, y = hang(z); return [f.position.x * 0.2, y + 2.2 + d * 0.36, z + d * 0.92, 0, y + 3, z - 6]; });
    const lauf = (x, z, tempo = 12) => { const a = f.position.clone(), l = Math.hypot(x - a.x, z - a.z), dauer = Math.max(0.05, l / tempo); let vor = 0; return bewege(dauer, p => { f.position.x = mitte(a.x, x, Math.min(1, p * 1.0)); f.position.z = mitte(a.z, z, p); f.rotation.y = Math.atan2(a.x - x, a.z - z) * (1 - p); trabe((p - vor) * dauer, 24); f.position.y += hang(f.position.z); vor = p; }); };
    const rolle = (b, bis, dauer) => { const a = b.z; return bewege(dauer, p => { setze(b, mitte(a, bis, p * p * 0.5 + p * 0.5)); }); };
    return {
      treffer: [], ziel: { y: hang(ende), z: zielZ }, stand: () => -1,
      zeige(i, o) { zh = -i * ST; bogen.forEach((b, j) => { b.visible = j >= i; }); xs.forEach((x, k) => { const b = brocken[k], a = o[k]; b.m.visible = true; b.m.scale.setScalar(1); b.m.position.x = x; b.z = zh - 11; setze(b, zh - 11); tafeln[k].t.visible = !!a; tafeln[k].t.position.set(x, hang(zh - 9.5) + 3.95, zh - 9.1); tafeln[k].sch.setze(a?.text || ''); if (a) plopp(tafeln[k].t); }); this.treffer = tafeln.map((t, k) => o[k] ? t : { treffer: null }); },
      takt(dt, q) { u.beine(0); brocken.forEach((b, k) => { b.m.position.x = xs[k] + Math.sin(q * 300 + k * 2) * 0.07 * (1 - q); b.m.position.z = b.z + Math.sin(q * 190 + k) * 0.06 * (1 - q); }); },
      async gut(i, k, text, sage) {
        tafeln[k].sch.setze(text, true); sage(); const b = brocken[k]; await lauf(xs[k], zh - 2.5, 13);
        brocken.forEach((x, j) => { if (j !== k) rolle(x, zh + 7, 1).then(() => { x.m.visible = false; }); }); welt.erschuettere(0.25);
        b.m.visible = false; welt.streue(xs[k], hang(zh - 11) + 1.5, zh - 11, 22, 'konfetti'); // der richtige Stein war nur ein Ballon
        await lauf(xs[k], zh - 11, 13); welt.belohne({ x: xs[k], y: hang(zh - 11), z: zh - 11 }); await lauf(0, zh - ST, 13); f.rotation.y = 0;
        if (i === n - 1) { tafeln.forEach(t => { t.t.visible = false; }); const y = hang(ende); await bewege(0.25, p => { f.position.set(0, y, ende - 1.8 * p); }); }
      },
      async schlecht(i, k, g2, text) {
        tafeln[g2].sch.setze(text, true); const zeit = k < 0, j = zeit ? (g2 === 0 ? 1 : 0) : k, b = brocken[j]; if (!zeit) await lauf(xs[j], zh - 3, 12); const x = f.position.x, z = f.position.z, bx = b.m.position.x; if (zeit) bewege(0.6, p => { b.m.position.x = mitte(bx, x, p); });
        brocken.forEach((c, a) => { if (a !== g2 && a !== j) rolle(c, zh + 7, 1.1); }); bewege(0.5, p => u.arme(0.3 + 2.3 * p)); rolle(b, zh + 7, 1.1).then(() => { b.m.visible = false; });
        while (b.z < z - 0.9) await warte(0.02); welt.erschuettere(0.55); welt.staub(x, z, hang(z)); await bewege(0.08, p => u.koerper.scale.set(1 + 0.7 * p, 1 - 0.86 * p, 1 + 0.7 * p)); await warte(0.7); welt.sterne(x, hang(z) + 0.9, z);
        await bewege(0.5, p => { f.position.z = mitte(z, zh + 0.5, p); f.position.y = hang(f.position.z); }); await bewege(0.3, p => u.koerper.scale.set(1.7 - 0.7 * p, 0.14 + 0.86 * p, 1.7 - 0.7 * p)); await warte(0.2);
      },
      zurueck(i) { stelle(0, hang(-i * ST), -i * ST); return i; }
    };
  }

  // ---- Finale Kronenturm: Stufe für Stufe zur Krone, Fehler kosten zwei Stufen ----
  function krone(n, plaetze) {
    const g = welt.buehne(), H = 2.5, D = 4.2, xs = plaetze === 3 ? [-3.75, 0, 3.75] : [-2.35, 2.35], sb = plaetze === 3 ? 3.6 : 4.5, s = sammler(), breit = 12.4, Y = i => i * H, Z = i => -i * D, bunt = [0xe6127a, 0x7a4ad8, 0x1b5fd9, 0x1fa5c9];
    for (let i = 0; i <= n; i++) {
      const c = bunt[i % 4], t = i === n ? D + 3.4 : D, zm = Z(i) - t / 2 + 1.1; s.form(kasten(breit, i ? H : 1, t), c, lage(0, Y(i) - (i ? H : 1) / 2, zm)); s.form(kasten(breit + 0.25, 0.26, t + 0.02), 0xffc531, lage(0, Y(i) - 0.12, zm)); s.form(kasten(breit - 0.4, 0.02, t - 0.5), 0xfff0cf, lage(0, Y(i) + 0.015, zm));
      if (i) s.form(kasten(breit - 1, Y(i) + 5, t), 0x4b2f9c, lage(0, Y(i) / 2 - H - 2.5, zm));
      [-1, 1].forEach(r => { s.form(new THREE.CylinderGeometry(0.34, 0.4, 2.4, 14), FARBEN.weiss, lage(r * (breit / 2 - 0.1), Y(i) + 1.1, Z(i) + 0.4)); s.form(new THREE.SphereGeometry(0.46, 16, 12), 0xffc531, lage(r * (breit / 2 - 0.1), Y(i) + 2.5, Z(i) + 0.4)); if (i % 2) s.modell(i % 4 > 1 ? 'flag_C_red' : 'flag_C_yellow', r * (breit / 2 - 0.1), Y(i) + 2.7, Z(i) + 0.4, r > 0 ? 0 : Math.PI, 0.8); });
    }
    [-3.5, 3.5].forEach(x => pfeiler(s, x, 0)); const wolke = (x, y, z) => [[0, 0, 1.6], [1.6, -0.3, 1.1], [-1.6, -0.3, 1]].forEach(([a, b, q]) => s.form(new THREE.IcosahedronGeometry(q, 2), 0xffffff, lage(x + a, y + b, z, 0, 1.2, 0.8, 1))); for (let i = 1; i <= n; i += 2) [-1, 1].forEach(r => wolke(r * (11 + i % 3), Y(i) + 1 + r, Z(i) - 3));
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    // Krone
    const ks = sammler(), gold = 0xffc21a; ks.form(new THREE.TorusGeometry(0.5, 0.13, 10, 30).rotateX(Math.PI / 2), gold, lage(0, 0, 0)); ks.form(new THREE.CylinderGeometry(0.56, 0.5, 0.4, 24, 1, true), gold, lage(0, 0.2, 0)); ks.form(new THREE.CylinderGeometry(0.5, 0.45, 0.4, 24), 0xe6127a, lage(0, 0.14, 0)); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3, x = Math.cos(a) * 0.52, z = Math.sin(a) * 0.52; ks.form(new THREE.ConeGeometry(0.17, 0.5, 10), gold, lage(x, 0.6, z)); ks.form(new THREE.SphereGeometry(0.1, 10, 8), j % 2 ? 0xff3d9a : 0x27c4f0, lage(x, 0.9, z)); ks.form(new THREE.SphereGeometry(0.08, 8, 6), 0xffffff, lage(x * 1.08, 0.2, z * 1.08)); }
    const kr = ks.netz(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.15, emissive: 0x7a4a00, emissiveIntensity: 0.35, side: THREE.DoubleSide })); kr.scale.setScalar(2.2); kr.position.set(0, Y(n) + 2.6, Z(n) - 1.4); g.add(kr);
    const faust = new THREE.Group(); netz(new THREE.SphereGeometry(0.85, 20, 16), welt.stoff(0xff2440, 0.3), 0, 0, 0.3, faust); netz(new THREE.SphereGeometry(0.36, 14, 10), welt.stoff(0xff2440, 0.3), 0.6, 0.45, 0.3, faust); netz(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 18).rotateX(Math.PI / 2), welt.M.weiss, 0, 0, -0.55, faust); netz(new THREE.CylinderGeometry(0.2, 0.2, 3, 10).rotateX(Math.PI / 2), welt.stoff(0x8f93a8), 0, 0, -2, faust); faust.visible = false; g.add(faust);
    const tafeln = xs.map(x => { const t = new THREE.Group(); g.add(t); const sch = welt.schild(sb, 1.9); t.add(sch); return { t, sch, x, ...flaeche(sb, 2.4, 1, 0, 0, 0.3, t) }; }); welt.plattform(Z(n) - 2.6, 'ziel', Y(n) + 0.02, false); stelle(0, 0, 0);
    welt.setzeKamera(() => { const d = welt.weite(breit / 2 + 0.2, 12.5), y = f.position.y; return [f.position.x * 0.15, y + 2.6 + d * 0.34, f.position.z + d * 0.95, 0, y + 2, f.position.z - 2.5]; });
    return {
      treffer: [], ziel: { y: Y(n), z: Z(n) - 2.6 },
      zeige(i, o) { faust.visible = false; tafeln.forEach((t, k) => { t.t.visible = !!o[k]; t.t.position.set(t.x, Y(i) + 1.25, Z(i) - 2.95); t.sch.setze(o[k]?.text || ''); if (o[k]) plopp(t.t); }); this.treffer = tafeln.map((t, k) => o[k] ? t : { treffer: null }); },
      takt(dt) { kr.rotation.y += dt * 1.4; },
      async gut(i, k, text, sage) {
        const x = xs[k]; await springe(x, Y(i), Z(i) - 0.7, 0.6, 0.22); tafeln[k].sch.setze(text, true); sage(); welt.belohne({ x, y: Y(i), z: Z(i) - 0.7 });
        await bewege(0.14, p => stauche(0.3 * p)); await springe(x * 0.4, Y(i + 1), Z(i + 1), 2, 0.55, i % 2 ? Math.PI * 2 : 0); await bewege(0.12, p => { f.position.x = x * 0.4 * (1 - p); });
        if (i === n - 1) { tafeln.forEach(t => { t.t.visible = false; }); await springe(0, Y(n), Z(n) - 1.6, 2.2, 0.6); g.remove(kr); kr.scale.setScalar(1); kr.position.set(0, 2.02, 0); u.koerper.add(kr); u.krone = kr; welt.konfetti(Z(n) - 2.6, Y(n)); welt.erschuettere(0.3); await warte(0.35); }
      },
      async schlecht(i, k, g2, text) {
        const x = xs[k]; await springe(x, Y(i), Z(i) - 0.5, 0.6, 0.22); tafeln[g2].sch.setze(text, true); tafeln[k].t.visible = false; faust.visible = true; await bewege(0.13, p => { faust.position.set(x, Y(i) + 1.15, mitte(Z(i) - 4.4, Z(i) - 1, p)); }); welt.erschuettere(0.45); welt.sterne(x, Y(i) + 2, Z(i) + 0.3);
        const bis = Math.max(0, i - 2); if (bis === i) { await bewege(0.6, p => { f.position.z = Z(i) - 0.5 + 0.9 * p; f.position.y = Math.sin(Math.PI * p) * 1.2; u.koerper.rotation.x = -p * Math.PI * 2; }); }
        for (let j = i - 1; j >= bis; j--) { const a = f.position.clone(); await bewege(0.5, p => { f.position.set(mitte(a.x, 0, p), mitte(a.y, Y(j), p * p) + Math.sin(Math.PI * p) * 1, mitte(a.z, Z(j), p)); u.koerper.rotation.x = -p * Math.PI * 2; u.koerper.position.y = 0.5 * Math.sin(Math.PI * p); u.arme(2.4); }); welt.staub(f.position.x, f.position.z, Y(j)); welt.erschuettere(0.2); }
        u.koerper.rotation.x = 0; u.koerper.position.y = 0; await bewege(0.7, p => stauche(0.5 * Math.sin(Math.PI * Math.min(1, p * 1.2))));
      },
      zurueck(i) { const neu = Math.max(0, i - 2); stelle(0, Y(neu), Z(neu)); return neu; }
    };
  }

  return {
    licht: { baue: licht, plaetze: 2, frist: 10, tipp: 'Stimmt das? Dann renn los!', sturz: 'Erwischt!', schritte: ['Lies, was der Ampelwächter hochhält.', 'Stimmt es? Dann tippe auf „Rennen“.', 'Stimmt es nicht? Dann tippe auf „Stehen“. Sonst trifft dich der Wasserstrahl.'] },
    steine: { baue: steine, plaetze: 3, frist: 14, tipp: 'Lauf auf die richtige Spur', sturz: 'Plattgemacht!', schritte: ['Lies oben die Aufgabe.', 'Tippe auf die Spur mit der richtigen Antwort. Dort wartet nur ein Ballon.', 'Beeil dich: Auf den anderen Spuren rollen gleich die Steine los.'] },
    irrgarten: { baue: irrgarten, plaetze: 3, tipp: 'Wähle den richtigen Weg', sturz: 'Sackgasse!', schritte: ['Lies oben die Frage.', 'Tippe auf das Schild mit der richtigen Antwort. Nur dieser Weg führt weiter.', 'Falsche Wege enden in einer Sackgasse. Dann geht es zurück zur Kreuzung.'] },
    bauen: { baue: bauen, plaetze: 4, frei: true, auftrag: 'Was kommt zuerst, was danach?', tipp: 'Tippe die Teile der Reihe nach an', sturz: 'Krach!', schritte: ['Tippe die Teile in der richtigen Reihenfolge an. So entsteht die Brücke.', 'Vertippt? Tippe das Teil noch einmal an, dann kommt es zurück.', 'Tippe auf „Rennen!“. An der ersten falschen Stelle bricht die Brücke.'] },
    krone: { baue: krone, plaetze: 3, tipp: 'Hol dir die Krone!', sturz: 'Abgerutscht!', schritte: ['Im Finale kommen Aufgaben aus allen Runden.', 'Tippe auf die richtige Antwort und spring eine Stufe höher.', 'Bei einem Fehler fliegst du zwei Stufen zurück.'] }
  };
}
