// Brückenbauer und Rotes Licht mit denselben Bausteinen wie in spiele.js. Zusätzlich:
//   takt(dt, q, entscheide)  freie Spiele melden ihr Ergebnis selbst: entscheide({ gut, text })
//   vor(ok)                  spielt für „So wird gespielt“ eine richtige oder falsche Lösung vor
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=28';

export function mehrSpiele({ welt, bewege, warte, melde, stelle, springe, renne, falle, trabe, flaeche, mitte, wettlauf, GEGNER }) {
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
      [-1, 1].forEach(r => { s.form(new THREE.CylinderGeometry(0.16, 0.16, L + 0.8, 10).rotateX(Math.PI / 2), 0x34489c, lage(r * 2.75, -0.25, z - 0.9 - L / 2)); s.form(new THREE.CylinderGeometry(0.2, 0.2, 2.6, 10), 0xff8a2b, lage(r * 3.1, 1.3, z - 0.5)); s.form(new THREE.SphereGeometry(0.34, 14, 10), FARBEN.gelb, lage(r * 3.1, 2.7, z - 0.5)); });
      [-4.4, 4.4].forEach(x => { s.form(new THREE.ConeGeometry(0.35, 0.9, 14), 0xff7a1a, lage(x, 0.45, z - 0.2)); s.form(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 14), FARBEN.weiss, lage(x, 0.45, z - 0.2)); });
    }
    // Links und rechts bauen zwei Gegner ihre eigene Brücke, der dritte ist nur in der Rangliste zu sehen
    const SPUR = [-7.7, 7.7, 10.6]; for (let i = 0; i <= n; i++) SPUR.forEach((x, k) => { const z = i < n ? basis(i) : zielZ; s.form(kasten(2.5, 0.8, i < n ? 8.6 : 4), 0x6fd26b, lage(x, -0.42, i < n ? z + 3.4 : z)); s.form(kasten(2.3, 0.9, i < n ? 8 : 3.6), 0xb9785a, lage(x, -1.2, i < n ? z + 3.4 : z)); if (i < n) [-1, 1].forEach(r => s.form(new THREE.CylinderGeometry(0.1, 0.1, L + 0.6, 8).rotateX(Math.PI / 2), GEGNER[k][1], lage(x + r * 1.05, -0.2, z - 0.9 - L / 2))); });
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    const planke = kasten(2, 0.2, L / 4 - 0.15), bretter = SPUR.map(x => [0, 1, 2, 3].map(j => { const m = netz(planke, holz, x, -0.12, 0, g); m.visible = false; return m; }));
    const zeigeBretter = (b, zahl) => bretter[b.nr].forEach((m, j) => { m.visible = j < zahl && b.wert < n; m.position.z = basis(b.wert) - 0.9 - L / 4 * (j + 0.5); }), vorn = w => w >= n ? zielZ : basis(w) - 0.1;
    const W = wettlauf(g, n, { tempo: [7, 12], flug: 1.7, pechZeit: 1.6, arbeite: (b, p) => zeigeBretter(b, Math.floor(p * 4.4)), ort: (b, a, c, p) => { b.m.position.set(SPUR[b.nr], Math.abs(Math.sin(p * 20)) * 0.12, mitte(vorn(a), vorn(c), p)); if (p === 1) zeigeBretter({ nr: b.nr, wert: c }, 0); }, pech: (b, p) => { const z = vorn(b.wert); if (p < 0.5) b.m.position.set(SPUR[b.nr], 0, z - p * 12); else { const q = (p - 0.5) * 2, m = bretter[b.nr][1]; if (m.visible) { m.visible = false; welt.streue(SPUR[b.nr], 0, z - 6, 8, 'bretter'); } b.m.position.y = -9 * q * q; b.m.userData.arme(2.5); } } });
    const los = new THREE.Group(), losSchild = welt.schild(4.4, 1.7); los.add(losSchild); g.add(los); const losMasse = flaeche(4.6, 1.9, 0.5, 0, 0, 0, los).treffer, losFlaeche = { treffer: null }; // erst antippbar, wenn der Knopf zu sehen ist
    welt.plattform(zielZ, 'ziel'); stelle(0, 0, -0.1); let z0 = 0, tiefe = 4, teile = [], fach = [], soll = [], fertig = false, aktiv = false, gruppe = null;
    welt.setzeKamera(() => { const d = welt.weite(5.5, 12.5), z = Math.min(z0, f.position.z + 0.2); return flach() ? [0, d * 1.1, z + 2 + d * 0.5, 0, 0, z - 7.4] : quer() ? [0, d * 1.12, z + 1.8 + d * 0.62, 0, 0, z - 0.9] : [0, d * 0.98, z + 1 + d * 0.66, 0, 0, z - 2.6]; });
    const fachZ = j => z0 - 0.9 - tiefe * (j + 0.5);
    function fliege(t, x, y, z, neigung, dehnung) { const a = t.g.position.clone(), n0 = t.g.rotation.x, d0 = t.brett.scale.z; bewege(0.34, p => { const w = p * p * (3 - 2 * p); t.g.position.set(mitte(a.x, x, w), mitte(a.y, y, w) + Math.sin(Math.PI * p) * 1.6, mitte(a.z, z, w)); t.g.rotation.x = mitte(n0, neigung, w); t.brett.scale.z = mitte(d0, dehnung, w); }); }
    const insLager = t => fliege(t, t.x, 0.75, t.z, 0.62, 1.65);
    const pruefeVoll = () => { const voll = fach.every(Boolean); if (voll && !losSchild.visible) { losSchild.setze('Rennen!', true); plopp(los); } else if (!voll) losSchild.setze(''); losFlaeche.treffer = voll ? losMasse : null; nummern.forEach((m, j) => { m.visible = !fach[j]; }); };
    const insFach = (t, j) => { fach[j] = t; fliege(t, 0, -0.14, fachZ(j), 0, tiefe - 0.14); welt.staub(0, fachZ(j)); }; let nummern = [];
    function tippe(k) {
      if (!aktiv) return; if (k === teile.length) { if (losSchild.visible) fertig = true; return; }
      const t = teile[k]; if (!t) return; const j = fach.indexOf(t);
      if (j >= 0) { fach[j] = null; insLager(t); } else { const frei = fach.indexOf(null); if (frei < 0) return; insFach(t, frei); }
      pruefeVoll();
    }
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, tippe, immer: W.immer, rang: W.rang,
      // Ziehen: Das Teil folgt dem Finger und landet auf dem nächsten Platz
      zieh(k, ort) { const t = teile[k]; if (!aktiv || !t || !ort) return false; const j = fach.indexOf(t); if (j >= 0) { fach[j] = null; pruefeVoll(); } t.g.position.set(ort.x, 0.9, ort.z); t.g.rotation.x = 0.2; return true; },
      ablegen(k, ort) { const t = teile[k]; if (!aktiv || !t) return; const j = ort && Math.abs(ort.x) < 4 ? fach.findIndex((_, j) => Math.abs(ort.z - fachZ(j)) < tiefe * 0.6) : -1; if (j < 0) insLager(t); else { if (fach[j]) insLager(fach[j]); insFach(t, j); } pruefeVoll(); },
      zeige(i, o) { W.setzeIch(i);
        z0 = basis(i); tiefe = L / o.length; soll = [...o].sort((a, b) => a.nr - b.nr).map(x => x.text); fach = o.map(() => null); fertig = false; aktiv = true; if (gruppe) g.remove(gruppe); gruppe = new THREE.Group(); g.add(gruppe);
        f.rotation.y = 0; losSchild.setze(''); losFlaeche.treffer = null; flach() ? los.position.set(0, 1.3, z0 - 4) : los.position.set(0, 1.3, z0 + 3.2); los.rotation.x = -0.75;
        nummern = o.map((_, j) => { const nr = welt.aufschrift(1.9, Math.min(2.6, tiefe - 0.5), { farbe: '#ffffff', rand: '#14205c' }); nr.setze(String(j + 1)); nr.rotation.x = -Math.PI / 2; nr.position.set(1.5, -0.3, fachZ(j)); gruppe.add(nr); return nr; }); o.forEach((_, j) => { const quer = netz(kasten(5.5, 0.14, 0.2), welt.M.weiss, 0, -0.42, fachZ(j), gruppe); quer.castShadow = false; });
        const seitlich = flach(), drei = !seitlich && quer() && o.length > 4; teile = o.map((x, k) => {
          const reihe = Math.floor(k / (drei ? 3 : 2)), rest = Math.min(3, o.length - reihe * 3), t = { g: new THREE.Group(), text: x.text, x: drei ? (k % 3 - (rest - 1) / 2) * 5 : seitlich ? (k % 2 ? 7.6 : -7.6) : k === o.length - 1 && k % 2 === 0 ? 0 : k % 2 ? 2.55 : -2.55, z: seitlich ? z0 - 3.4 - reihe * 3 : z0 + 1.75 + reihe * 2.1 };
          t.brett = netz(kasten(B, 0.28, 1), holz, 0, 0, 0, t.g); t.brett.scale.z = 1.65; const sch = t.sch = welt.aufschrift(B - 0.3, Math.min(1.5, tiefe - 0.3)); sch.rotation.x = -Math.PI / 2; sch.position.y = 0.16; t.g.add(sch);
          t.g.position.set(t.x, 0.75, t.z); t.g.rotation.x = 0.62; gruppe.add(t.g); plopp(t.g, k * 0.05); return Object.assign(t, flaeche(B + 0.1, 0.34, 1.9, 0, 0, 0, t.g));
        });
        welt.gleich(teile.map(t => [t.sch, t.text])); this.treffer = [...teile, losFlaeche];
      },
      takt(dt, q, entscheide) { if (!fertig) return; fertig = aktiv = false; losSchild.setze(''); losFlaeche.treffer = null; const bruch = fach.findIndex((t, j) => t.text !== soll[j]); entscheide({ gut: bruch < 0, bruch, text: fach.map(t => t.text).join(' → '), meldung: 'Die Brücke hält!' }); },
      async vor(ok) { const r = soll.map(t => teile.findIndex(x => x.text === t)); if (!ok) r.push(...r.splice(1, 1)); for (const k of r) { tippe(k); await warte(0.5); } await warte(0.5); fertig = true; },
      async gut(i, k, text, sage) {
        sage(); W.setzeIch(i + 1); for (let j = 0; j < fach.length; j++) { await renne(0, fachZ(j), 13); const t = fach[j].g; welt.staub(0, fachZ(j)); bewege(0.25, p => { t.position.y = -0.14 - Math.sin(Math.PI * p) * 0.18; }); }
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

  // ---- Rotes Licht: stimmt die Aussage, wird gerannt. Stimmt sie nicht, heißt es stehen bleiben ----
  function licht(n) {
    const g = welt.buehne(), ST = 7, s = sammler(), zielZ = -n * ST - 3, Q = quer();
    for (let z = 4, j = 0; z > -n * ST - 0.7; z -= 1.75, j++) { s.form(kasten(11.5, 0.8, 1.76), j % 2 ? 0x5fd0e8 : 0x49c2de, lage(0, -0.4, z - 0.88)); [-1, 1].forEach(r => s.form(new THREE.CapsuleGeometry(0.32, 1.2, 4, 10).rotateX(Math.PI / 2), j % 2 ? FARBEN.weiss : FARBEN.koralle, lage(r * 5.75, 0.08, z - 0.88))); if (j % 6 === 2) [-3.6, 3.6].forEach(x => pfeiler(s, x, z)); }
    for (let i = 0; i <= n; i++) s.form(kasten(10.8, 0.02, 0.35), FARBEN.weiss, lage(0, 0.012, -i * ST - 1.1));
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0); welt.plattform(zielZ - 1.2, 'ziel');
    // Der Ampelwächter: ein riesiger Kronk mit Dienstmütze neben seiner Ampel. Solange Gelb leuchtet, dreht er der Gruppe den Rücken zu, dann fährt er herum
    const w = new THREE.Group(); g.add(w); const ws = sammler(), SOCKEL = 0.95, GROSS = 2.75, KX = -1.25, AX = 2.05, NACHT = 0x24307a;
    ws.form(new THREE.CylinderGeometry(3.25, 3.25, 0.75, 44), 0xff3d9a, lage(0, 0.45, 0, 0, 1, 1, 0.72)); [0.12, 0.82].forEach(y => ws.form(new THREE.TorusGeometry(3.2, 0.14, 10, 48).rotateX(Math.PI / 2), FARBEN.weiss, lage(0, y, 0, 0, 1, 1, 0.72))); const sockel = ws.netz(); sockel.castShadow = sockel.receiveShadow = true; w.add(sockel);
    const ampel = new THREE.Group(), as = sammler(); ampel.position.set(AX, SOCKEL - 0.1, 0); w.add(ampel); // steht mit dem Fuß auf dem Sockel und kippelt um ihn
    for (let i = 0; i < 5; i++) as.form(new THREE.CylinderGeometry(0.2, 0.2, 0.46, 16), i % 2 ? FARBEN.weiss : FARBEN.koralle, lage(0, 0.3 + i * 0.46, 0)); as.form(new THREE.CylinderGeometry(0.5, 0.62, 0.22, 24), 0xffc531, lage(0, 0.1, 0));
    as.form(new THREE.CapsuleGeometry(0.98, 1.95, 10, 30), 0xffc531, lage(0, 4.05, -0.06, 0, 1, 1, 0.5)); as.form(new THREE.CapsuleGeometry(0.84, 1.95, 10, 30), NACHT, lage(0, 4.05, 0.06, 0, 1, 1, 0.56));
    const LAMPEN = [[5.05, 0xff2440], [4.05, 0xffc800], [3.05, 0x22d46b]];
    LAMPEN.forEach(([y]) => { as.form(new THREE.TorusGeometry(0.43, 0.07, 10, 28), 0x131a4a, lage(0, y, 0.5)); const schute = new THREE.CylinderGeometry(0.5, 0.47, 0.5, 24, 1, true, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), innen = schute.clone(); innen.index.array.reverse(); innen.attributes.normal.array.forEach((v, i, l) => { l[i] = -v; }); as.form(schute, 0x131a4a, lage(0, y, 0.72)); as.form(innen, 0x131a4a, lage(0, y, 0.72)); });
    const am = as.netz(); am.castShadow = true; ampel.add(am);
    const lampen = LAMPEN.map(([y, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 22, 16), new THREE.MeshBasicMaterial({ color: c })); m.scale.z = 0.4; m.position.set(0, y, 0.48); m.userData.c = new THREE.Color(c); const schein = new THREE.Mesh(new THREE.CircleGeometry(1, 30), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, depthWrite: false })); schein.position.set(0, y, 1); m.userData.schein = schein; ampel.add(m, schein); return m; });
    let licht_ = 1; const zeigeLicht = k => { licht_ = k; lampen.forEach((m, i) => { m.material.color.copy(m.userData.c).multiplyScalar(i === k ? 1.25 : 0.2); m.userData.schein.visible = i === k; m.scale.set(1, 1, 0.4); }); };
    const wart = welt.baueFigur(0x2b2a31), wu = wart.userData; wart.scale.setScalar(GROSS); wart.position.set(KX, SOCKEL, 0); w.add(wart); wu.schopf.visible = false;
    { const ms = sammler(), m = new THREE.Group(); m.position.set(0, 1.6, 0.03); m.rotation.x = 0.1; // Dienstmütze, sitzt fest auf dem Kopf und dreht sich mit
      ms.form(new THREE.CylinderGeometry(0.37, 0.385, 0.16, 32), 0xffc531, lage(0, 0.04, 0)); ms.form(new THREE.CylinderGeometry(0.5, 0.37, 0.17, 32), NACHT, lage(0, 0.2, 0)); ms.form(new THREE.SphereGeometry(0.5, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), NACHT, lage(0, 0.28, 0, 0, 1, 0.26, 1)); ms.form(new THREE.CylinderGeometry(0.34, 0.37, 0.045, 28, 1, false, Math.PI / 2, Math.PI), 0x131a4a, lage(0, 0, -0.2, 0, 1, 1, 1.05)); ms.form(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20).rotateX(Math.PI / 2), FARBEN.weiss, lage(0, 0.2, -0.46)); const n = ms.netz(); n.castShadow = true; m.add(n); wu.koerper.add(m); }
    let zeitW = 0, seit = 0, zustand = 'wartet', gier = 0, schluss = 0; const setzeWart = x => { if (x !== zustand) { zustand = x; seit = 0; } };
    function bewegeWart(dt) {
      zeitW += dt; seit += dt; const k = wu.koerper, t = zeitW; let ziel = Math.PI, arm = 0.3, hoch = 0, neig = 0, kipp = 0, bein = 0;
      if (zustand === 'wartet') { const p = t % 3.4; ziel = p > 2.3 && p < 3.1 ? (Math.floor(t / 3.4) % 2 ? 1 : -1) * 0.95 : 0; kipp = Math.sin(t * 2.6) * 0.045; arm = 0.25 + Math.max(0, Math.sin(t * 2.6)) * 0.2; bein = Math.max(0, Math.sin(t * 7)) * 0.22 * schluss; } // wippt und schielt über die Schulter
      else if (zustand === 'rot') { const s = Math.min(1, seit / 0.45); hoch = Math.sin(Math.PI * s) * 0.3; arm = 2.5; neig = -0.2 * s; kipp = seit < 1 ? Math.sin(t * 46) * 0.03 : 0; } // „Erwischt!“: springt herum, Flügel hoch, beugt sich vor
      else { const s = Math.abs(Math.sin(t * 7)); hoch = s * 0.24; arm = 1.1 + s * 1.5; kipp = Math.sin(t * 7) * 0.14; bein = Math.sin(t * 7) * 0.5; } // Grün: hüpft und wedelt alle nach vorn
      gier += (ziel - gier) * Math.min(1, dt * (zustand === 'wartet' ? 7 : 15)); wart.rotation.y = gier; k.position.y = hoch; k.rotation.set(neig, 0, kipp); wu.arme(arm); wu.beine(bein);
      const wackel = zustand === 'wartet' ? Math.sin(t * 24) * 0.05 * schluss : Math.sin(seit * 22) * 0.1 * Math.max(0, 1 - seit * 1.6); ampel.rotation.z = wackel; // kippelt, wenn die Zeit knapp wird, und federt beim Umschalten
      const m = lampen[licht_], puls = zustand === 'wartet' ? 1 + Math.sin(t * (6 + 12 * schluss)) * 0.07 : 1 + 0.45 * Math.max(0, 1 - seit * 3); m.scale.set(puls, puls, 0.4); m.userData.schein.scale.setScalar(0.62 * puls);
    }
    const tafel = welt.schild(4.6, 1.35); tafel.position.set(0, 2.45, 2.1); w.add(tafel); [-1.6, 1.6].forEach(x => netz(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 12), welt.M.weiss, x, -1.1, -0.08, tafel)); // steht auf zwei Pfosten am Rand des Sockels
    const tasten = [[-3.3, 0xff2440], [3.3, 0x22b45b]].map(([x, c]) => { const t = new THREE.Group(); g.add(t); const p = new THREE.Group(); p.rotation.x = 0.5; p.position.y = 0.75; t.add(p); netz(new THREE.CylinderGeometry(1.75, 1.9, 0.35, 34), welt.stoff(c), 0, 0, 0, p); netz(new THREE.TorusGeometry(1.75, 0.14, 8, 36).rotateX(Math.PI / 2), welt.M.weiss, 0, 0.17, 0, p); const sch = welt.aufschrift(3.1, 1.2, { farbe: '#ffffff' }); sch.rotation.x = -Math.PI / 2; sch.position.y = 0.2; p.add(sch); return { t, x, sch, ...flaeche(4, 2, 4, 0, 0, 0, p) }; });
    // Ein Rennen: Jede richtige Antwort bringt ein Feld. Wer im Schnitt schneller antwortet, steht innerhalb des Feldes weiter vorn.
    // Bei Grün rennen alle sofort. Bei Rot bewegt sich niemand ungestraft: Wer stillsteht, darf weiter, sobald die Ampel wieder auf Grün springt.
    const ich = { wert: 0, summe: 0, weg: 0, soll: 0 }, punkte = (x, tempo) => { x.wert++; x.summe += Math.max(0, Math.min(1, tempo)); x.soll = ST * (x.wert + 0.85 * x.summe / x.wert); };
    const bots = GEGNER.map(([name, c], i) => { const b = welt.gegner(i, name, c, 0.85, 0); g.add(b.m); return { ...b, x: [-2.6, 2.3, 4.3][i], wert: 0, summe: 0, weg: 0, soll: 0, platz: 0, zeit: 0, plan: 0, rennt: null, nass: false }; }); let fertige = 0, rest = 1, lesen = 0; // lesen: Sekunden, in denen die Frist noch nicht läuft
    const entscheidet = b => { const a = welt.anteil(b.k); b.rennt = (a === null ? Math.random() < 0.74 : a * n + 0.01 > b.wert) ? stimmt : !stimmt; };
    welt.zeigeDu(true); const strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 1, 10), new THREE.MeshBasicMaterial({ color: 0xbff3ff })); strahl.visible = false; g.add(strahl);
    let z0 = 0, stimmt = false; stelle(0, 0, 0); zeigeLicht(1); w.position.z = -10;
    welt.setzeKamera(() => { const d = welt.weite(Q && !flach() ? 9.4 : 6.1, 12); return [f.position.x * 0.1, 2.6 + d * 0.32, z0 + d, 0, 2.6, z0 - 6]; });
    // Abstände werden zusammengerückt gezeigt, damit alle im Bild bleiben. Die Reihenfolge stimmt immer
    const botZ = b => { const d = b.weg - ich.weg; return z0 - (d < 0 ? 2.2 : 5) * Math.tanh(d / (d < 0 ? 4 : 8)); }, lege = () => { z0 = -ich.weg; w.position.z = z0 - 10; bots.forEach(b => { if (!b.platz && !b.nass) b.m.position.z = botZ(b); }); };
    const huepfe = (m, t) => { m.position.y = Math.abs(Math.sin(t * 14)) * 0.15; m.userData.beine(Math.sin(t * 26)); m.userData.arme(0.6 + Math.sin(t * 26) * 0.4); }, ruhe = (m, arm = 0.3) => { m.position.y = 0; m.userData.beine(0); m.userData.arme(arm); };
    async function renneAlle(mitMir) {
      const wer = [...bots.filter(b => !b.platz && !b.nass && b.soll > b.weg), ...(mitMir ? [ich] : [])], von = wer.map(x => x.weg); if (!wer.length) return;
      await bewege(1.25, p => { const q = p * p * (3 - 2 * p); wer.forEach((x, i) => { x.weg = mitte(von[i], x.soll, q); huepfe(x === ich ? f : x.m, p); }); lege(); if (mitMir) f.position.z = z0; });
      wer.forEach(x => ruhe(x === ich ? f : x.m));
    }
    // Wer alle Felder hat, läuft außen am Wächter vorbei ins Ziel
    const insZiel = b => { const x = b.m.position.x, z = b.m.position.z, aussen = Math.sign(b.x) * 4.75, dauer = Math.min(2.2, Math.max(0.7, (z - zielZ) / 15)); return bewege(dauer, p => { b.m.position.x = p < 0.75 ? mitte(x, aussen, Math.min(1, p * 5)) : mitte(aussen, b.x, (p - 0.75) * 4); b.m.position.z = mitte(z, zielZ - 1, p); huepfe(b.m, p * dauer); if (p === 1) ruhe(b.m, 2.4); }); };
    async function spritze(m, weit = 8) { welt.fuehle(m, 'schreck', 1.3, { nass: true }); const a = new THREE.Vector3(KX, SOCKEL + 1.3 * GROSS, w.position.z + 1.05 * GROSS), b = m.position.clone().setY(1.1), l = a.distanceTo(b); strahl.visible = true; strahl.position.copy(a).lerp(b, 0.5); strahl.scale.y = l; strahl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); welt.streue(b.x, 1, b.z, 14, 'wasser'); const x = m.position.x, r = x < 0 ? -1 : 1, z = m.position.z; bewege(0.35, p => { if (p === 1) strahl.visible = false; }); await bewege(0.9, p => { m.position.set(mitte(x, r * weit, p), 1.2 + 5 * p * (1 - p) * 2 - 11 * p * p, z + p); m.userData.koerper.rotation.z = -r * p * 6; m.userData.arme(2.4); }); m.visible = false; welt.platsch(r * weit, z + 1); m.userData.koerper.rotation.z = 0; }
    // Zeigt die Lösung und wickelt die Runde für alle ab. wahl: Was habe ich getan? richtig: War das richtig?
    async function loese(richtig) {
      const letzte = richtig && ich.wert === n - 1; tasten.forEach(t => { t.t.visible = false; }); bots.forEach(b => { if (!b.platz && b.rennt === null) entscheidet(b); b.m.rotation.y = 0; });
      const dabei = bots.filter(b => !b.platz), gut = dabei.filter(b => b.rennt === stimmt), falsch = dabei.filter(b => b.rennt !== stimmt), flitzt = (m, j) => { const z = m.position.z; return bewege(0.5, p => { m.position.z = z - 2.2 * p; huepfe(m, p * 0.7); }).then(() => warte(j * 0.1)).then(() => ruhe(m, 2.4)); };
      gut.forEach(b => punkte(b, 1 - (b.plan - lesen) / 12)); if (richtig) punkte(ich, rest); falsch.forEach(b => { b.nass = true; });
      setzeWart(stimmt ? 'gruen' : 'rot'); tafel.setze(stimmt ? 'Ja: Los!' : 'Nein: Stopp!', stimmt); zeigeLicht(stimmt ? 2 : 0);
      const strafe = [...falsch.map(async (b, j) => { if (stimmt) await warte(0.3 + j * 0.15); else await flitzt(b.m, j); await spritze(b.m, 8.5); }), ...(richtig ? [] : [(async () => { if (stimmt) await warte(0.5); else await flitzt(f, 0); welt.erschuettere(0.3); await spritze(f, 8.5); })()])];
      if (!stimmt) { // Rot: Alle, die richtig liegen, sind wie eingefroren. Erst danach geht es weiter
        gut.forEach(b => ruhe(b.m, 0.1)); if (richtig) ruhe(f, 0.1); await Promise.all([warte(1), ...strafe]);
        if (gut.length || richtig) { setzeWart('gruen'); tafel.setze('Jetzt: Los!', true); zeigeLicht(2); await warte(0.25); }
      }
      const fertig = gut.filter(b => b.wert >= n).sort((x, y) => y.soll - x.soll); fertig.forEach(b => { b.platz = ++fertige; b.nachMir = letzte && b.soll <= ich.soll; });
      if (fertig.length && !letzte) melde(`${fertig.map(b => b.name).join(' und ')} im Ziel!`, 1.6);
      if (letzte) { tafel.setze(''); const vor = fertig.filter(b => !b.nachMir), nach = fertig.filter(b => b.nachMir), laeuft = vor.map(insZiel); if (vor.length) await warte(0.35); w.visible = false; await Promise.all([renne(0, zielZ - 0.8, 17), renneAlle(false), ...laeuft, ...nach.map(b => warte(0.4).then(() => insZiel(b)))]); }
      else await Promise.all([renneAlle(richtig), ...fertig.map(insZiel), ...(stimmt ? strafe : [])]);
    }
    return {
      treffer: [], ziel: { y: 0, z: zielZ - 1.2 }, stand: () => 0, rang: () => ({ platz: 1 + bots.filter(b => b.platz ? !b.nachMir : b.soll > ich.soll).length, von: 4 }), pruef: { ich, bots, get stimmt() { return stimmt; } },
      zeige(i, o) { stimmt = o[1].gut; lege(); f.position.set(0, 0, z0); f.rotation.y = 0; ruhe(f); tafel.setze(''); zeigeLicht(1); setzeWart('wartet'); schluss = 0; rest = 1; lesen = 0; tasten.forEach((t, k) => { t.t.visible = true; Q ? t.t.position.set(Math.sign(t.x) * 7.8, 0, z0 - 0.5) : t.t.position.set(t.x, 0, z0 + 3.9); t.sch.setze(o[k].text); plopp(t.t); }); bots.forEach(b => { if (b.platz) return; if (b.nass) welt.trockne(b.m); b.nass = false; b.m.visible = true; b.m.rotation.y = 0; b.m.userData.koerper.rotation.set(0, 0, 0); b.m.position.set(b.x, 0, botZ(b)); ruhe(b.m); b.rennt = null; b.plan = b.zeit = 2 + Math.random() * 6; }); this.treffer = tasten; },
      takt(dt, q) { rest = q; if (q >= 1) lesen += dt; bots.forEach(b => { if (b.platz) return; if (b.rennt === null) { b.zeit -= dt; b.m.rotation.y = Math.sin(b.zeit * 2.2) * 0.25; if (b.zeit < 0) { entscheidet(b); b.m.rotation.y = 0; } } else b.m.userData.arme(0.1); }); schluss = Math.max(0, 1 - q * 1.6); }, // die letzten Sekunden werden unruhig
      immer: bewegeWart,
      async gut(i, k, text, sage) { sage(); if (rest > 0.7) welt.belohne({ x: 0, y: 0, z: z0 }); await loese(true); }, // Stern für eine schnelle Antwort
      async schlecht() { await loese(false); await warte(0.3); },
      zurueck(i) { stelle(0, 0, z0); return i; }
    };
  }

  return {
    licht: { baue: licht, plaetze: 2, frist: 12, tipp: 'Schnell antworten!', sturz: 'Erwischt!', schritte: ['Unten steht eine Frage. Tippe auf „Richtig“ oder „Falsch“, bei manchen Themen auf „Ja“ oder „Nein“.', 'Richtig: Du kommst ein Feld weiter. Falsch: Du wirst nass und die anderen ziehen vorbei.', 'Antworte schnell! Wer schneller ist, steht weiter vorn und läuft zuerst ins Ziel.'] },
    bauen: { baue: bauen, plaetze: 4, frei: true, auftrag: 'Was kommt zuerst, was danach?', tipp: 'Tippe die Teile der Reihe nach an', sturz: 'Krach!', schritte: ['Tippe die Teile in der richtigen Reihenfolge an oder ziehe sie auf ihren Platz.', 'Vertippt? Tippe das Teil noch einmal an, dann kommt es zurück.', 'Tippe auf „Rennen!“. An der ersten falschen Stelle bricht die Brücke. Sei schneller als die anderen!'] }
  };
}
