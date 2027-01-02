// Wissensspiele: Zeitsprung, Kippinsel und Nebelinsel. Bausteine wie in spiele.js. Zusätzlich:
//   o.leiste, o.neu      Zeitsprung: Ereignisse, die schon liegen, und das neue. Die Antworten sind die Lücken von früh bis spät
//   o.hinweise, o.zeigt  Nebelinsel: Hinweise von schwer bis leicht. zeigt(nr) meldet, welcher gerade dran ist
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=38';

export function wissensSpiele({ welt, bewege, warte, stelle, springe, renne, falle, trabe, flaeche, mitte, wettlauf, GEGNER }) {
  const f = welt.figur, u = f.userData, WY = welt.WASSER_Y, { lage, sammler, netz } = welt, quer = () => welt.seite() > 1, flach = () => welt.seite() > 1.75, FELD = [0xff5d73, 0x2f9df0, 0xffb02e, 0x35b56a];
  const plopp = (g, v = 0) => bewege(0.4 + v, p => { const q = Math.max(0, (p * (0.4 + v) - v) / 0.4); g.scale.setScalar(Math.max(0.01, 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2)); });
  const pfeiler = (s, x, z) => { s.modell('pillar_2x2x8', x, WY - 0.6, z, 0, 1); s.form(new THREE.TorusGeometry(1.35, 0.2, 8, 22).rotateX(Math.PI / 2), 0xd9fbff, lage(x, WY + 0.05, z)); };
  const liege = (m, x, y, z) => { m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; };

  // ---- Zeitsprung: ein Ereignis in die richtige Lücke der Zeitleiste tragen. Im Querformat läuft die Zeit nach rechts, im Hochformat nach hinten ----
  function zeit(n) {
    const g = welt.buehne(), Q = quer(), P = Math.min(Q ? 4.4 : 3, (Q ? 22 : 13.5) / (n + 1)), B = Q ? P - 0.8 : 7.6, T = Q ? 3.1 : P - 0.75, ZM = Q ? -1.4 : -8.2, PZ = Q ? 3.5 : 1, zielZ = Q ? -10.5 : -24, L = P * (n + 1) / 2 + 0.9;
    const ort = s => Q ? [s, ZM] : [0, ZM - s], s = sammler(), lang = (b, h, l, q, y, farbe, mit = 0) => s.form(new THREE.BoxGeometry(Q ? l : b, h, Q ? b : l), farbe, lage(Q ? mit : q, y, Q ? ZM + q : ZM - mit)); // Körper, der längs der Zeit liegt
    const breit = (Q ? T : B) / 2;
    [-1, 1].forEach(r => { lang(0.34, 0.3, L * 2, r * (breit - 0.5), -0.62, 0xffc531); for (let i = 0; i <= n + 1; i++) { const [x, z] = ort((i - (n + 1) / 2) * P); s.form(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 14), 0x34489c, lage(Q ? x : r * (breit - 0.5), -0.75, Q ? ZM + r * (breit - 0.5) : z)); } });
    { const spitze = new THREE.CylinderGeometry(breit + 0.5, breit + 0.5, 0.34, 3).rotateY(Q ? Math.PI / 2 : Math.PI), [x, z] = ort(L + breit * 0.45); spitze.scale(Q ? 0.62 : 1, 1, Q ? 1 : 0.5); s.form(spitze, 0xffc531, lage(x, -0.62, z)); }
    s.form(welt.rundkasten(Q ? 7 : 8, 0.7, 2.9, 0.6), 0x7a4ad8, lage(0, 0, PZ + 0.3)); s.form(welt.rundkasten(Q ? 6.6 : 7.6, 0.9, 2.5, 0.6), 0x5a33b0, lage(0, -0.6, PZ + 0.3)); pfeiler(s, 0, PZ + 0.4);
    (Q ? [-L + 1.5, 0, L - 1.5] : [-L + 1.5, L - 1.5]).forEach(a => { const [x, z] = ort(a); pfeiler(s, x, z); });
    // Steg der anderen: im Querformat hinter der Zeitleiste, im Hochformat daneben
    const reihe = b => Q ? ZM - T / 2 - 1.7 : b.nr === 1 ? 4.85 : -4.85, weitBei = (b, w) => mitte(-L + 1, L - (Q ? 3.6 : 1.6), w / n) + (Q ? b.nr * 1.7 : b.nr * 0.7); (Q ? [[ZM - T / 2 - 1.7]] : [[-4.85], [4.85]]).forEach(([a]) => { s.form(new THREE.BoxGeometry(Q ? L * 2 + 2 : 1.3, 0.4, Q ? 1.6 : L * 2 + 2), 0x35c9d8, lage(Q ? 0.5 : a, -0.2, Q ? a : ZM - 0.5)); s.form(new THREE.BoxGeometry(Q ? L * 2 + 2.2 : 1.5, 0.2, Q ? 1.8 : L * 2 + 2.2), 0xffffff, lage(Q ? 0.5 : a, -0.44, Q ? a : ZM - 0.5)); });
    const t0 = s.netz(); t0.receiveShadow = t0.castShadow = true; g.add(t0);
    const setzeBot = (b, w, y = 0, ab = 0) => { const a = weitBei(b, w); Q ? b.m.position.set(a, y, reihe(b) - ab) : b.m.position.set(reihe(b) + Math.sign(reihe(b)) * ab, y, ZM - a); };
    const W = wettlauf(g, n, { tempo: [6, 10], ort: (b, a, c, p) => setzeBot(b, mitte(a, c, p), Math.sin(Math.PI * p) * 1.5), pech: (b, p) => { if (p < 0.4) setzeBot(b, b.wert, Math.sin(Math.PI * p / 0.4) * 1.2, p * 3); else { const q = (p - 0.4) / 0.6; setzeBot(b, b.wert, -9 * q * q, 1.2); b.m.userData.arme(2.5); } }, pechZeit: 1.5 });
    welt.plattform(zielZ, 'ziel');
    // Ereignisplatten: farbiger Rand, helle Fläche, Jahreszahl als Band
    const platten = [], brettform = welt.rundkasten(B, 0.42, T, 0.3), flach1 = welt.rundkasten(B - 0.28, 0.14, T - 0.28, 0.22), jahrB = Q ? B - 0.3 : 2.1, jahrT = Q ? 0.95 : T - 0.3;
    function platte(e, farbe, mitJahr) {
      const t = { g: new THREE.Group(), e, s: 0 }, k = sammler(); k.form(brettform.clone(), farbe, lage(0, 0, 0)); k.form(flach1.clone(), 0xfffaf0, lage(0, 0.07, 0)); k.form(welt.rundkasten(jahrB, 0.16, jahrT, 0.2), farbe, lage(Q ? 0 : -B / 2 + 0.15 + jahrB / 2, 0.1, Q ? -T / 2 + 0.15 + jahrT / 2 : 0)); const m = k.netz(); m.receiveShadow = true; t.g.add(m);
      t.was = liege(welt.aufschrift(Q ? B - 0.4 : B - jahrB - 0.6, Q ? T - jahrT - 0.45 : T - 0.35), Q ? 0 : jahrB / 2, 0.09, Q ? jahrT / 2 : 0); t.jahr = liege(welt.aufschrift(jahrB - 0.25, jahrT - 0.15, { farbe: '#ffffff', rand: '#14205c' }), Q ? 0 : -B / 2 + 0.15 + jahrB / 2, 0.12, Q ? -T / 2 + 0.15 + jahrT / 2 : 0);
      t.was.setze(e.was); if (mitJahr) t.jahr.setze(e.wann); t.g.add(t.was, t.jahr); g.add(t.g); return t;
    }
    const setze = (t, s, y = 0) => { const [x, z] = ort(s); t.s = s; t.g.position.set(x, y, z); };
    // Lücken: leuchtender Balken mit hüpfendem Pfeil
    const gelb = new THREE.MeshBasicMaterial({ color: 0xffd02e }), gruen = new THREE.MeshBasicMaterial({ color: 0x35e07f }), balkenform = new THREE.CapsuleGeometry(0.17, (Q ? T : B) - 0.5, 4, 8).rotateX(Q ? Math.PI / 2 : 0).rotateZ(Q ? 0 : Math.PI / 2), zeiger = (() => { const p = new THREE.Shape(); [[0, 0.75], [0.72, -0.05], [0.3, -0.05], [0.3, -0.7], [-0.3, -0.7], [-0.3, -0.05], [-0.72, -0.05]].forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); return new THREE.ExtrudeGeometry(p, { depth: 0.16, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).rotateX(-Math.PI / 2); })();
    const luecken = Array.from({ length: n + 1 }, () => { const l = { g: new THREE.Group() }; l.balken = new THREE.Mesh(balkenform, gelb); l.pfeil = [0, 1].slice(0, Q ? 1 : 2).map(r => { const m = netz(zeiger, welt.M.gelb, 0, 0.35, 0, l.g); m.rotation.y = Q ? 0 : r ? Math.PI / 2 : -Math.PI / 2; m.scale.setScalar(Q ? 1.15 : 0.62); return m; }); l.g.add(l.balken); Object.assign(l, flaeche(Q ? P : B + 1, 0.8, Q ? T + 2.6 : P, 0, 0.1, Q ? 0.6 : 0, l.g)); l.g.visible = false; g.add(l.g); return l; });
    const rand = [['früher', -1], ['später', 1]].map(([t, r]) => { const m = welt.aufschrift(2.3, 0.8, { farbe: '#ffffff', grund: '#1b5fd9' }); m.setze(t); g.add(m); m.rotation.x = -0.9; return { m, r }; });
    const ruecke = (liste, dauer, mit) => { const von = liste.map(t => t.s), m = liste.length; return bewege(dauer, p => { const q = p * p * (3 - 2 * p); liste.forEach((t, j) => { if (t !== mit) setze(t, mitte(von[j], (j - (m - 1) / 2) * P, q), t.g.position.y); }); if (mit) { const j = liste.indexOf(mit); setze(mit, mitte(von[j], (j - (m - 1) / 2) * P, q), mit.g.position.y); const [x, z] = ort(mit.s); f.position.set(x, 0.1, z); } }); };
    let neu = null, tafel = null, uhr = 0, aktiv = false, gewaehlt = -1;
    const wegMit = t => { if (!t) return; g.remove(t.g); t.g.traverse(o => { if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); };
    stelle(0, 0, PZ);
    welt.setzeKamera(() => { if (!Q) { const d = welt.weite(5.5, 21.5); return [0, d * 0.94, ZM + 2.2 + d * 0.36, 0, 0, ZM + 2.2]; } const d = welt.weite(11.7, 15.5); return [0, d * (flach() ? 0.95 : 0.86), ZM + 0.8 + d * 0.52, 0, 0, ZM + (flach() ? 0.9 : 0.7)]; });
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, rang: W.rang,
      immer(dt) { W.immer(dt); uhr += dt; luecken.forEach((l, k) => { const weg = Math.sin(uhr * 5 + k) * 0.13; l.pfeil.forEach((m, r) => { if (Q) m.position.z = T / 2 + 0.95 + weg; else m.position.x = (r ? 1 : -1) * (3.45 + weg); }); }); if (tafel) { tafel.g.position.set(f.position.x + (Q ? 1.95 : 2.6), f.position.y + 0.9 + Math.sin(uhr * 3) * 0.05, f.position.z); tafel.g.rotation.x = 0.55; /* schwebt neben ihm her */ } },
      zeige(i, o) {
        W.setzeIch(i); neu = o.neu; aktiv = true; gewaehlt = -1;
        if (!platten.length) { o.leiste.forEach(e => { const t = platte(e, FELD[platten.length % 4], true); platten.push(t); plopp(t.g); }); platten.forEach((t, j) => setze(t, (j - (platten.length - 1) / 2) * P)); }
        const m = platten.length; luecken.forEach((l, k) => { l.g.visible = k <= m; l.balken.material = gelb; const [x, z] = ort((k - m / 2) * P); l.g.position.set(x, 0, z); });
        rand.forEach(({ m: w, r }) => { const [x, z] = ort(r * (m + 1) / 2 * P - r * (Q ? 0 : P * 0.5)); w.visible = true; Q ? w.position.set(x - r * P * 0.5 + r * 1.55, 0.5, z) : w.position.set(0, 0.55, z); });
        wegMit(tafel); tafel = platte(neu, 0xff3d9a, false); tafel.jahr.setze('?'); tafel.g.scale.setScalar(Q ? Math.min(0.85, 2.4 / B) : 0.5); this.treffer = luecken.slice(0, m + 1);
      },
      async gut(i, k, text, sage) {
        aktiv = false; luecken.forEach(l => { l.g.visible = false; }); rand.forEach(r => { r.m.visible = false; });
        const s = (k - platten.length / 2) * P, [x, z] = ort(s); await springe(x, 0.1, z, 3, 0.75);
        const t = platte(neu, FELD[platten.length % 4], false); wegMit(tafel); tafel = null; setze(t, s); platten.splice(k, 0, t); plopp(t.g); await ruecke(platten, 0.45, t);
        t.jahr.setze(neu.wann); welt.belohne({ x: Q ? f.position.x + 0.01 : 0.01, y: 0.1, z: f.position.z }); sage(); await bewege(0.7, p => { u.arme(0.3 + 2.2 * Math.sin(Math.PI * p)); f.position.y = 0.1 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.45; });
        if (i === n - 1) { await warte(0.25); await springe(0, 0, zielZ + 0.4, 4.5, 1); } else await springe(0, 0, PZ, 2.4, 0.6);
      },
      async schlecht(i, k, r) {
        aktiv = false; luecken.forEach((l, j) => { l.g.visible = j === r; l.balken.material = gruen; }); const s = (k - platten.length / 2) * P, [x, z] = ort(s);
        await springe(x, 0.5, z, 3, 0.75); const t = tafel; tafel = null; if (t) { t.g.position.set(x, 0.4, z); t.g.rotation.set(0, 0, 0); }
        await bewege(0.5, p => { const w = Math.sin(p * 26) * 0.16 * (1 - p); if (t) t.g.rotation.z = w; u.koerper.rotation.z = -w; u.arme(0.3 + 2.4 * p); }); const seite = Q ? 1 : 0; // die Platte findet keinen Halt und kippt weg
        bewege(0.8, p => { if (!t) return; t.g.rotation.set(seite * p * 2.2, 0, seite ? 0 : p * 2.2); t.g.position.y = 0.4 - 9 * p * p; if (p === 1) wegMit(t); });
        bewege(0.35, p => { if (Q) f.position.z = z + p * (T / 2 + 0.9); else f.position.x = x - p * (B / 2 + 0.3); }); await falle(x, z, 0.5, WY - 1, 0.85);
      },
      zurueck(i) { stelle(0, 0, PZ); return i; }
    };
  }

  // ---- Kippinsel: auf das passende Feld laufen, dann kippt die Scheibe und alle anderen rutschen ins Wasser ----
  function kipp(n) {
    const g = welt.buehne(), Q = quer(), R = 5.6, NABE = 1.25, zielZ = -R - 8, insel = new THREE.Group(), s = sammler(); g.add(insel);
    s.modell('pillar_2x2x8', 0, WY - 0.6, 0, 0, 0.85); s.form(new THREE.SphereGeometry(1.5, 22, 14), 0xffc531, lage(0, -1.55, 0)); s.form(new THREE.CylinderGeometry(1.9, 2.3, 0.7, 26), 0x34489c, lage(0, -2.6, 0)); s.form(new THREE.TorusGeometry(2.6, 0.26, 8, 26).rotateX(Math.PI / 2), 0xd9fbff, lage(0, WY + 0.05, 0));
    for (let i = 0; i < 10; i++) { const w = i * 0.628 + 0.3; s.form(new THREE.SphereGeometry(0.6, 14, 10), i % 2 ? 0xff5d73 : 0xffffff, lage(Math.cos(w) * 9.5, WY + 0.1, Math.sin(w) * 9.5)); } const fest = s.netz(); fest.receiveShadow = true; g.add(fest);
    const randnetz = netz(new THREE.TorusGeometry(R, 0.2, 10, 56).rotateX(Math.PI / 2), welt.M.weiss, 0, -0.14, 0, insel), nabe = new THREE.Group(); insel.add(nabe); randnetz.castShadow = false;
    netz(new THREE.CylinderGeometry(NABE, NABE, 0.14, 30), welt.M.weiss, 0, 0.0, 0, nabe); netz(new THREE.CylinderGeometry(NABE - 0.16, NABE - 0.16, 0.16, 30), welt.stoff(0x7a4ad8), 0, 0.01, 0, nabe);
    // Die Felder entstehen, sobald die Namen bekannt sind
    let felder = [], namen = '', antwort = [], aktiv = false, halt = 0, runde = 0, lenk = [0, 0], marke = null, ich = { x: 0, z: 0 }, gleis = null, neig = { w: 0, dx: 1, dz: 0 };
    const ORTE = { 2: [[-1, 0], [1, 0]], 3: [[0, -1], [0.866, 0.5], [-0.866, 0.5]], 4: [[-0.707, -0.707], [0.707, -0.707], [-0.707, 0.707], [0.707, 0.707]] };
    function legeFelder(texte) {
      felder.forEach(a => { insel.remove(a.g); a.g.traverse(o => { if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } else if (o.geometry) o.geometry.dispose(); }); });
      const m = texte.length; felder = ORTE[m].map(([dx, dz], k) => {
        const a = { g: new THREE.Group(), dx, dz, k }, teil = Math.PI * 2 / m, mitteW = Math.atan2(dx, dz), stoff = welt.stoff(FELD[k], 0.6); a.stoff = stoff;
        const form = new THREE.CylinderGeometry(R, R * 0.97, 0.5, Math.ceil(56 / m), 1, false, mitteW - teil / 2, teil); netz(form, stoff, 0, -0.25, 0, a.g).castShadow = false; netz(new THREE.CylinderGeometry(R * 0.95, R * 0.6, 0.9, Math.ceil(40 / m), 1, false, mitteW - teil / 2, teil), welt.stoff(0x5a33b0, 0.7), 0, -0.95, 0, a.g);
        [-1, 1].forEach(r => { const w = mitteW + r * teil / 2, l = netz(new THREE.BoxGeometry(0.12, 0.06, R - NABE), welt.M.weiss, Math.sin(w) * (R + NABE) / 2, 0.01, Math.cos(w) * (R + NABE) / 2, a.g); l.rotation.y = w; l.castShadow = false; });
        const [b, h, x, z] = m === 2 ? [4.3, 2.3, dx * 2.85, -1.9] : m === 3 ? (k ? [4.2, 1.4, dx * 2.9, 0.9] : [6, 1.4, 0, -4]) : k < 2 ? [4.1, 1.7, dx * 3.75, -2.5] : [3.9, 1.7, dx * 3.2, 2.9];
        a.sch = liege(welt.aufschrift(b, h, { farbe: '#ffffff', rand: '#14205c' }), x, 0.03, z); a.ort = m === 2 ? [dx * 2.9, 1.5] : m === 3 ? (k ? [dx * 3, 2.9] : [0, -2.1]) : [dx * 3.9, k < 2 ? -4.1 : 1.2]; a.g.add(a.sch); insel.add(a.g); return a;
      });
      welt.gleich(felder.map((a, k) => [a.sch, texte[k]]));
    }
    const feldVon = (x, z) => { if (Math.hypot(x, z) < NABE || !felder.length) return -1; let best = 0; felder.forEach((a, k) => { if (a.dx * x + a.dz * z > felder[best].dx * x + felder[best].dz * z) best = k; }); return best; };
    // Punkt der geneigten Scheibe: Das richtige Feld steht oben
    const PIVOT = -0.6, hoehe = (x, z) => { const a = x * neig.dx + z * neig.dz, qx = x - a * neig.dx, qz = z - a * neig.dz, c = Math.cos(neig.w), si = Math.sin(neig.w); return [qx + neig.dx * (a * c + PIVOT * si), a * si - PIVOT * (c - 1) * -1, qz + neig.dz * (a * c + PIVOT * si)]; };
    const achse = new THREE.Vector3(); function neige(w) { neig.w = w; insel.quaternion.setFromAxisAngle(achse.set(-neig.dz, 0, neig.dx).normalize(), w); }
    const stelleM = (m, x, z, y = 0) => { const p = hoehe(x, z); m.position.set(p[0], p[1] + y, p[2]); };
    const gegner = GEGNER.map(([name, farbe], i) => { const b = welt.gegner(i, name, farbe, 0.8, 0); g.add(b.m); const w = i * 2.1 + 0.6; return { ...b, nr: i, x: Math.cos(w) * 2.4, z: Math.sin(w) * 2.4, zx: 0, zz: 0, wert: 0, raus: false, wahl: 0, zeit: 0, ab: 0.5, schritt: i }; });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 34).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); insel.add(ring);
    welt.plattform(zielZ, 'ziel'); stelle(0, 0, 0); welt.zeigeDu(true);
    welt.setzeKamera(() => { const d = welt.weite(Q ? 7.4 : 5.9, flach() ? 21 : 15.5); return [f.position.x * 0.08, d * 0.86, 0.5 + d * (Q ? 0.6 : 0.52), f.position.x * 0.04, 0, Q ? 0.3 : 0]; });
    const klemme = p => { const l = Math.hypot(p.x, p.z), m = R - 0.75; if (l > m) { p.x *= m / l; p.z *= m / l; } };
    const inFeld = k => { const a = felder[k], p = { x: a.ort[0] + (Math.random() - 0.5) * (felder.length === 2 ? 3 : 2.2), z: a.ort[1] + (Math.random() - 0.5) * (felder.length === 2 ? 2.6 : 0.9) }; klemme(p); return feldVon(p.x, p.z) === k ? [p.x, p.z] : [...a.ort]; }; // neben dem Namen, damit man ihn lesen kann
    // Scheibe kippt: Wer auf einem falschen Feld steht, rutscht hinunter
    async function kippe(k, ichRutsche) {
      aktiv = false; ring.visible = false; marke = null; u.beine(0); f.rotation.y = 0;
      const a = felder[k]; neig = { w: 0, dx: a.dx, dz: a.dz }; gegner.forEach(b => { if (b.raus) return; const da = feldVon(b.x, b.z); if (da !== b.wahl) { const [x, z] = inFeld(b.wahl); const von = [b.x, b.z]; bewege(0.35, p => { b.x = mitte(von[0], x, p); b.z = mitte(von[1], z, p); stelleM(b.m, b.x, b.z, Math.sin(Math.PI * p) * 0.9); }); } });
      await bewege(0.5, p => { neige(Math.sin(p * 30) * 0.02); u.arme(0.4 + p * 1.5); stelleM(f, ich.x, ich.z); });
      a.sch.setze(namen.split('|')[k], true); felder.forEach(b => { if (b !== a) b.stoff.color.multiplyScalar(0.72); }); welt.erschuettere(0.25);
      const rutscher = gegner.filter(b => !b.raus && b.wahl !== k); rutscher.forEach(b => { b.raus = true; welt.fuehle(b.m, 'schreck', 1.5, { nass: true, ab: 0.3 }); }); gegner.forEach(b => { if (!b.raus) b.wert++; }); if (ichRutsche) welt.fuehle(f, 'schreck', 1.1);
      const wege = [...rutscher, ...(ichRutsche ? [{ m: f, x: ich.x, z: ich.z, ich: true }] : [])].map(b => ({ b, x: b.x, z: b.z, l: 0, v: 0, fall: 0, vy: 0, weg: false })); let vor = 0; const DAUER = 1.7;
      await bewege(DAUER, p => {
        const dt = (p - vor) * DAUER, q = Math.min(1, p * 2.6); vor = p; neige(0.5 * (1 - (1 - q) ** 3) + (q === 1 ? Math.sin(p * 20) * 0.012 * (1 - p) : 0));
        gegner.forEach(b => { if (!b.raus) { stelleM(b.m, b.x, b.z, Math.abs(Math.sin(p * 9 + b.nr)) * 0.25 * p); b.m.userData.arme(0.4 + p * 1.8); } }); if (!ichRutsche) { stelleM(f, ich.x, ich.z); u.arme(1.9 + Math.sin(p * 30) * 0.3); u.koerper.rotation.x = -0.25 * q; }
        wege.forEach(w => { if (w.weg) return; w.v += dt * 15 * neig.w * 2; w.l += w.v * dt; const x = w.x - neig.dx * w.l, z = w.z - neig.dz * w.l, m = w.b.m; if (Math.hypot(x, z) > R + 0.1) { w.vy += dt * 26; w.fall += w.vy * dt; } stelleM(m, x, z, -w.fall); m.userData.arme(2.3 + Math.sin(p * 40) * 0.4); m.userData.koerper.rotation.x = 0.5 * q; if (m.position.y < WY) { w.weg = true; m.visible = false; welt.platsch(m.position.x, m.position.z); } });
      });
      wege.forEach(w => { if (!w.weg) { w.b.m.visible = false; welt.platsch(w.b.m.position.x, w.b.m.position.z); } w.b.m.userData.koerper.rotation.x = 0; }); u.koerper.rotation.x = 0;
    }
    const gerade = (dauer, mit) => { const w = neig.w; return bewege(dauer, p => { neige(w * (1 - p) ** 2); gegner.forEach(b => { if (!b.raus) stelleM(b.m, b.x, b.z); }); if (mit) stelleM(f, ich.x, ich.z); }); };
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, rang: () => ({ platz: 1 + gegner.filter(b => b.wert > runde).length, von: 4 }),
      zeige(i, o) {
        runde = i; antwort = o; halt = 0; marke = null; aktiv = true; ring.visible = true; const neueNamen = o.map(x => x.text).join('|'); if (neueNamen !== namen) { namen = neueNamen; legeFelder(o.map(x => x.text)); } else felder.forEach((a, k) => { a.stoff.color.set(FELD[k]); a.sch.setze(o[k].text, false, Math.min(...felder.map((b, j) => b.sch.px(o[j].text)))); });
        if (neig.w) neige(0); ich = { x: f.position.x, z: f.position.z }; const gut = o.findIndex(x => x.gut);
        gegner.forEach(b => { if (b.raus) { const w = Math.random() * 6.3; b.x = Math.cos(w) * 1.9; b.z = Math.sin(w) * 1.9; b.raus = false; welt.trockne(b.m); } b.m.visible = true; b.m.userData.koerper.rotation.set(0, 0, 0); stelleM(b.m, b.x, b.z); const a = welt.anteil(b.k), sicher = a === null ? Math.random() < 0.74 : a * n + 0.01 > b.wert; b.wahl = sicher ? gut : (gut + 1 + Math.floor(Math.random() * (o.length - 1))) % o.length; b.ab = 0.45 + Math.random() * 0.4; b.zeit = 0.3 + Math.random(); b.zx = b.x; b.zz = b.z; });
      },
      lenke(x, z) { lenk = [x, z]; if (x || z) marke = null; }, laufe(ort) { if (typeof ort === 'number') { const a = felder[ort]; if (a) marke = [...a.ort]; } else if (ort) marke = [ort.x, ort.z]; if (marke) { const p = { x: marke[0], z: marke[1] }; klemme(p); marke = [p.x, p.z]; } },
      stand: () => feldVon(ich.x, ich.z), feld: k => felder[k], ich: () => ich,
      takt(dt, q, entscheide) {
        if (!aktiv) return; gegner.forEach(b => {
          b.zeit -= dt; if (b.zeit < 0) { const jetzt = q < b.ab || halt > 0.5, k = jetzt ? b.wahl : Math.floor(Math.random() * felder.length); if (!jetzt || feldVon(b.zx, b.zz) !== b.wahl) [b.zx, b.zz] = inFeld(k); b.zeit = 0.7 + Math.random() * 1.1; }
          const dx = b.zx - b.x, dz = b.zz - b.z, l = Math.hypot(dx, dz); if (l > 0.1) { const v = Math.min(l, 4.6 * dt); b.x += dx / l * v; b.z += dz / l * v; b.schritt += dt * 17; b.m.rotation.y = Math.atan2(-dx, -dz); b.m.userData.beine(Math.sin(b.schritt) * 0.8); } else b.m.userData.beine(0);
          gegner.forEach(c => { const ex = b.x - c.x, ez = b.z - c.z, e = Math.hypot(ex, ez); if (c !== b && e < 0.9 && e > 0.01) { b.x += ex / e * dt * 2; b.z += ez / e * dt * 2; } }); klemme(b); stelleM(b.m, b.x, b.z, Math.abs(Math.sin(b.schritt)) * 0.1);
        });
        let [x, z] = lenk; if (marke) { x = marke[0] - ich.x; z = marke[1] - ich.z; const l = Math.hypot(x, z); if (l < 0.15) { marke = null; x = z = 0; } else { x /= l; z /= l; } }
        if (x || z) { const v = 7 * dt; ich.x += x * v; ich.z += z * v; klemme(ich); halt = 0; trabe(dt, 21 * Math.min(1, Math.hypot(x, z) + 0.2)); stelleM(f, ich.x, ich.z, Math.max(0, f.position.y) < 0.2 ? f.position.y : 0); f.rotation.y = Math.atan2(-x, -z); } else { u.beine(0); stelleM(f, ich.x, ich.z); const k = feldVon(ich.x, ich.z); if (k >= 0) halt += dt; }
        // Der Ring zieht sich zusammen: So lange kannst du es dir noch überlegen
        ring.position.set(ich.x, 0.06, ich.z); ring.scale.setScalar(halt ? Math.max(0.55, 1.55 - halt / 1.5) : 1); ring.material.color.set(halt ? 0x35e07f : 0xffffff); if (halt > 1.5) entscheide(feldVon(ich.x, ich.z));
      },
      async gut(i, k, text, sage) {
        await kippe(k, false); sage(); welt.belohne({ x: f.position.x || 0.01, y: f.position.y, z: f.position.z }); await gerade(0.5, true);
        if (i === n - 1) await springe(0, 0, zielZ + 0.4, 4.5, 1);
      },
      async schlecht(i, k, r) { await kippe(r, k !== r); await warte(0.4); gerade(0.5, false); },
      zurueck(i) { neige(0); ich = { x: 0, z: 0 }; stelle(0, 0, 0); return i; }
    };
  }

  // ---- Nebelinsel: Hinweise werden immer leichter. Wer früh durchs richtige Tor läuft, spart Zeit ----
  const schwaden = document.createElement('canvas'); schwaden.width = schwaden.height = 128; { const k = schwaden.getContext('2d'); [[64, 70, 52], [42, 76, 34], [88, 76, 34], [62, 50, 36]].forEach(([x, y, r]) => { const v = k.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, 'rgba(255,255,255,.95)'); v.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = v; k.fillRect(0, 0, 128, 128); }); }
  function nebel(n) {
    const g = welt.buehne(), Q = quer(), T = Q ? 15 : 19, B = Q ? 3.5 : 3.9, basis = i => -i * T, zielZ = basis(n) + 3, s = sammler(), breit = Q ? 13.4 : 9;
    welt.wasserfarbe(0x6f86c9, 0x93a9e2, 0xe6edff, 0xc4d2f7);
    for (let i = 0; i < n; i++) { const z = basis(i); s.form(welt.rundkasten(breit, 0.7, 4.4, 0.9), 0x5fce62, lage(0, 0, z + 0.3)); s.form(welt.rundkasten(breit - 0.5, 1, 3.9, 0.9), 0xb9785a, lage(0, -0.65, z + 0.3)); [-1, 1].forEach(r => { pfeiler(s, r * breit * 0.3, z + 0.3); s.modell(r < 0 ? 'tree_pineRoundC' : 'tree_default', r * (breit / 2 - 0.8), 0, z + 1.1, i, 2.5); s.modell('mushroom_redGroup', r * (breit / 2 - 1.9), 0, z + 1.7, i, 2.2); s.modell('stone_largeB', r * (breit / 2 - 0.9), 0, z - 0.9, i * 2, 1.3); }); }
    const LANE = Q ? [-8.6, 8.6, 10.2] : [-6, 6, 7.4], vorn = w => w >= n ? zielZ : basis(w) + 0.3; for (let i = 0; i <= n; i++) LANE.forEach(x => { s.form(new THREE.CylinderGeometry(0.95, 0.8, 0.5, 20), 0x5fce62, lage(x, -0.25, vorn(i))); s.form(new THREE.CylinderGeometry(0.8, 0.3, 1.2, 12), 0xb9785a, lage(x, -1.05, vorn(i))); });
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    const W = wettlauf(g, n, { tempo: [7, 13], flug: 1, ort: (b, a, c, p) => b.m.position.set(LANE[b.nr], Math.sin(Math.PI * p) * 3, mitte(vorn(a), vorn(c), p)), pech: (b, p) => { const z = vorn(b.wert); if (p < 0.4) b.m.position.set(LANE[b.nr], Math.sin(Math.PI * p / 0.4) * 1.2, z - p * 5); else { const q = (p - 0.4) / 0.6; b.m.position.y = -9 * q * q; b.m.userData.arme(2.5); } }, pechZeit: 1.5 });
    welt.plattform(zielZ, 'ziel');
    // Vier Tore stehen auf eigenen Steinen: im Querformat nebeneinander, im Hochformat zwei vorn und zwei dahinter erhöht
    const ts = sammler(); ts.form(welt.rundkasten(B - 0.2, 0.5, 2.6, 0.5), 0xa9b3d6, lage(0, 0, 0)); ts.form(new THREE.CylinderGeometry(1.1, 0.5, 2.6, 10), 0x7f8abb, lage(0, -1.7, 0));
    [-1, 1].forEach(r => ts.form(new THREE.CylinderGeometry(0.24, 0.28, 2.3, 12), 0x7a4ad8, lage(r * 1.25, 1.15, 0))); ts.form(new THREE.TorusGeometry(1.25, 0.24, 10, 20, Math.PI), 0x7a4ad8, lage(0, 2.3, 0)); [-1, 1].forEach(r => ts.form(new THREE.SphereGeometry(0.36, 14, 10), 0xffc531, lage(r * 1.25, 0.15, 0)));
    const torform = ts.netz(), bogen = new THREE.Shape(); bogen.moveTo(-1.1, 0); bogen.lineTo(-1.1, 2.3); bogen.absarc(0, 2.3, 1.1, Math.PI, 0, true); bogen.lineTo(1.1, 0); const schleierform = new THREE.ShapeGeometry(bogen, 16);
    const tore = [0, 1, 2, 3].map(k => { const t = { g: new THREE.Group(), k }; const m = torform.clone(); m.castShadow = m.receiveShadow = true; t.g.add(m); t.stoff = new THREE.MeshBasicMaterial({ color: 0xe9edff, transparent: true, opacity: 0.8 }); t.g.add(new THREE.Mesh(schleierform, t.stoff)); t.sch = welt.aufschrift(B - 0.25, 1.35, { farbe: '#ffffff', grund: '#1b5fd9' }); t.sch.position.set(0, Q ? 3.15 : 2.75, 0.5); t.sch.rotation.x = -0.35; t.g.add(t.sch); Object.assign(t, flaeche(B, 4.6, 1.4, 0, 1.9, 0.2, t.g)); t.g.visible = false; g.add(t.g); return t; });
    const bild = new THREE.CanvasTexture(schwaden); bild.colorSpace = THREE.SRGBColorSpace; const dunst = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: bild, transparent: true, depthWrite: false, opacity: 0 })), q = (i * 7 % 26) / 25, art = i < 8 ? 0 : i < 16 ? 1 : 2; m.scale.set(6.5 + i % 3, 3.4 + i % 2, 1); m.userData = { x: (q - 0.5) * (Q ? 19 : 11), y: [2.4 + (Q ? 0 : i % 2 * 3), 0.1 + i % 3 * 0.25, 2.4 + i % 4 * (Q ? 1 : 1.9)][art], z: [-3, Q ? -3 : -2.6, Q ? -6.5 - i % 3 : -9.5 - i % 3][art], vorn: i < 8, t: i }; m.renderOrder = i < 16 ? 3 : 1; g.add(m); return m; });
    let z0 = 0, hinweise = [], nr = 0, rest = 0, zeigt = null, dichte = 1, schleier = 1, uhr = 0, aktiv = false; stelle(0, 0, 0.6);
    welt.setzeKamera(() => { const z = Math.min(z0, f.position.z), d = welt.weite(Q ? 8 : 4.6, flach() ? 15 : Q ? 14.5 : 14); return Q ? [0, 3 + d * 0.42, z + d * 0.86 - 1.2, 0, flach() ? 1.7 : 1.1, z - 3.4] : [0, 4 + d * 0.44, z + d * 0.84 - 1, 0, 1.6, z - 4]; });
    const dauer = t => 4.5 + t.length * 0.055; function weiter() { if (!aktiv || nr >= hinweise.length - 1) return; rest = dauer(hinweise[++nr]); zeigt?.(nr); }
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, rang: W.rang, weiter,
      immer(dt) { W.immer(dt); uhr += dt; const soll = aktiv ? 1 - nr / Math.max(1, hinweise.length - 1) * 0.75 : 0.15; dichte += (soll - dichte) * Math.min(1, dt * 2); schleier = Math.max(0, schleier - dt * 0.9); dunst.forEach(m => { const d = m.userData; m.position.set(d.x + Math.sin(uhr * 0.35 + d.t) * 1.3, d.y + Math.sin(uhr * 0.5 + d.t * 2) * 0.25, z0 + d.z); m.material.opacity = d.vorn ? schleier : dichte * 0.9; m.visible = m.material.opacity > 0.02; }); },
      zeige(i, o) {
        W.setzeIch(i); z0 = basis(i); schleier = 1; hinweise = o.hinweise || ['']; nr = 0; zeigt = o.zeigt; rest = dauer(hinweise[0]); aktiv = true; zeigt?.(0);
        tore.forEach((t, k) => { const da = k < o.length; t.g.visible = da; if (!da) return; const oben = !Q && k > 1, m = o.length; t.x = Q ? (k - (m - 1) / 2) * 3.85 : m === 3 && k === 2 ? 0 : k % 2 ? 2.2 : -2.2; t.y = oben ? 3.1 : 0; t.z = z0 - (oben ? 7.4 : Q ? 4.2 : 3.9); t.g.position.set(t.x, t.y, t.z); t.g.rotation.set(0, 0, 0); t.stoff.color.set(0xe9edff); t.stoff.opacity = 0.8; plopp(t.g, k * 0.06); });
        welt.gleich(o.map((x, k) => [tore[k].sch, x.text])); this.treffer = tore.slice(0, o.length);
      },
      takt(dt) { rest -= dt; if (rest < 0) weiter(); },
      async gut(i, k, text, sage) {
        aktiv = false; const t = tore[k]; if (t.y) await springe(t.x, t.y, t.z + 0.95, 2.6, 0.7); else { await renne(t.x, z0 - 0.9); await springe(t.x, 0, t.z + 0.95, 1.4, 0.4); }
        t.stoff.color.set(0x35e07f); t.sch.setze(text, true); tore.forEach((a, j) => { if (j !== k && a.g.visible) { const y = a.y; bewege(0.9, p => { a.g.position.y = y - 12 * p * p; if (p === 1) a.g.visible = false; }); } });
        welt.belohne({ x: t.x || 0.01, y: t.y, z: t.z }); sage(); await bewege(0.5, p => { f.position.y = t.y + Math.sin(Math.PI * p) * 0.8; u.arme(0.3 + 2.2 * Math.sin(Math.PI * p)); });
        t.stoff.opacity = 0.25; const von = f.position.z; await bewege(0.25, p => { f.position.z = mitte(von, t.z - 0.9, p); }); await springe(0, 0, i === n - 1 ? zielZ + 0.4 : basis(i + 1) + 0.6, 4, 0.9); t.g.visible = false;
      },
      async schlecht(i, k, r, text) {
        aktiv = false; const t = tore[k], a = tore[r]; if (t.y) await springe(t.x, t.y, t.z + 0.95, 2.6, 0.7); else { await renne(t.x, z0 - 0.9); await springe(t.x, 0, t.z + 0.95, 1.4, 0.4); }
        t.stoff.color.set(0xff5d73); a.sch.setze(text, true); a.stoff.color.set(0x35e07f); await bewege(0.45, p => { t.g.rotation.z = Math.sin(p * 34) * 0.06; u.arme(0.3 + 2.4 * p); });
        const y = t.y; bewege(0.9, p => { t.g.position.y = y - 13 * p * p; t.g.rotation.x = p * 0.5; if (p === 1) t.g.visible = false; }); await falle(t.x, t.z + 0.95, y, WY - 1, 0.9);
      },
      zurueck(i) { stelle(0, 0, basis(i) + 0.6); return i; }
    };
  }

  return {
    zeit: { baue: zeit, plaetze: 2, wissen: true, tipp: 'Tippe auf die richtige Lücke', sturz: 'Falsche Zeit!', schritte: ['Kronk trägt ein neues Ereignis. Tippe auf die Lücke der Zeitleiste, in die es gehört.', 'Passt es, erscheint die Jahreszahl und die Zeitleiste wird länger.', 'In der falschen Lücke kippt die Platte weg. Dann kommt das Ereignis später noch einmal.'] },
    kipp: { baue: kipp, plaetze: 2, wissen: true, frist: 14, tipp: 'Lauf auf das passende Feld', sturz: 'Abgerutscht!', schritte: ['Lies die Aussage und lauf auf das Feld, zu dem sie gehört. Ziehe mit dem Finger oder tippe auf ein Feld.', 'Bleib dort stehen, bis sich der Ring geschlossen hat. Dann kippt die Insel.', 'Wer falsch steht, rutscht ins Wasser. Die anderen stehen nicht immer richtig!'] },
    nebel: { baue: nebel, plaetze: 4, wissen: true, tipp: 'Tippe auf das richtige Tor', sturz: 'Falsches Tor!', schritte: ['Im Nebel stehen Tore mit Namen. Unten liest du Hinweise, erst schwere, dann leichte.', 'Tippe auf das Tor, sobald du die Lösung weißt. Je früher, desto besser deine Zeit.', 'Rate nicht zu früh: Ein falsches Tor bricht ein und kostet Strafsekunden.'] }
  };
}
