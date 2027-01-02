// Eierjagd: frei durch eine große Arena laufen, beschriftete Eier aufheben und ins passende Nest bringen.
// Drei Computerfiguren spielen gleichzeitig mit. Alles läuft in Echtzeit, es gibt keine einzelnen Fragen.
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=21';

export const NESTFARBEN = [0x1b6fe0, 0xe0304f, 0x1f9d57, 0x7a4ad8], GEGNER = [['Pink', 0xff5d9a], ['Gelb', 0xffc81f], ['Türkis', 0x1fc4bd]];
const HX = 17, HZ = 13, zufall = (a, b) => a + Math.random() * (b - a), klemme = (w, a, b) => Math.min(b, Math.max(a, w)), wahl = l => l[Math.floor(Math.random() * l.length)];

export function eierjagd({ welt, bewege, stelle }) {
  const f = welt.figur, { lage, sammler, netz } = welt, kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
  const quer = () => welt.seite() > 1;
  function baue(n) {
    const g = welt.buehne(), s = sammler(), WY = welt.WASSER_Y;
    // Boden, Wulstrand, Muster
    s.form(kasten(HX * 2 + 2, 1, HZ * 2 + 2), 0xffe3a6, lage(0, -0.5, 0)); s.form(kasten(HX * 2 + 1.4, 1.2, HZ * 2 + 1.4), FARBEN.koralle, lage(0, -1.5, 0));
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) if ((x + z) % 2 === 0) s.form(kasten(3.8, 0.02, 3.8), 0xffd685, lage(x * 3.8, 0.01, z * 3.8));
    for (let i = 0; i < 18; i++) [-1, 1].forEach(r => s.form(new THREE.CapsuleGeometry(0.5, 1.1, 4, 12).rotateZ(Math.PI / 2), i % 2 ? FARBEN.weiss : 0xff5d9a, lage(-HX + 1 + i * 2, 0.35, r * (HZ + 0.7))));
    for (let i = 0; i < 14; i++) [-1, 1].forEach(r => s.form(new THREE.CapsuleGeometry(0.5, 1.1, 4, 12).rotateX(Math.PI / 2), i % 2 ? 0x27b4f0 : FARBEN.weiss, lage(r * (HX + 0.7), 0.35, -HZ + i * 2)));
    [[-12, -8], [12, -8], [-12, 8], [12, 8]].forEach(([x, z]) => s.modell('pillar_2x2x8', x, WY - 2, z, 0, 1.2)); // endet unter dem Boden, sonst flimmert er
    // Ränge mit Publikum hinten und an den Seiten
    const plaetze = [], stufen = (x, z, laenge, d) => { for (let r = 0; r < 3; r++) { const a = x - Math.sin(d) * r * 1.5, b = z - Math.cos(d) * r * 1.5; s.form(kasten(laenge, 1.4 + r * 0.8, 1.5), [0x8d5fe8, 0x7a4ad8, 0x6a3fd0][r], lage(a, -0.1 + r * 0.4, b, d)); s.form(kasten(laenge, 0.1, 0.18), 0xffffff, lage(a + Math.sin(d) * 0.68, 0.63 + r * 0.8, b + Math.cos(d) * 0.68, d)); const n = Math.floor(laenge / 1.45); for (let j = 0; j < n; j++) { const q = (j - (n - 1) / 2) * 1.45 + (r % 2) * 0.4 - 0.2; plaetze.push([a + Math.cos(d) * q, 0.6 + r * 0.8, b - Math.sin(d) * q, d]); } } };
    stufen(0, -HZ - 2.3, 35, 0); stufen(-HX - 2.3, 0, 24, Math.PI / 2); stufen(HX + 2.3, 0, 24, -Math.PI / 2); const leute = welt.publikum(plaetze, g); let uhr = 0; leute.takt(0, 0);
    s.form(new THREE.CylinderGeometry(1.5, 1.7, 0.7, 28), 0x7a4ad8, lage(0, 0.35, 0)); s.form(new THREE.TorusGeometry(1.45, 0.16, 8, 30).rotateX(Math.PI / 2), FARBEN.gelb, lage(0, 0.7, 0));
    const t0 = s.netz(); t0.receiveShadow = true; g.add(t0);
    // Drehbalken in der Mitte und zwei wandernde Puffer
    const bs = sammler(); bs.form(new THREE.CylinderGeometry(0.6, 0.7, 1.5, 20), 0xffc531, lage(0, 1.2, 0)); [-1, 1].forEach(r => { for (let i = 0; i < 5; i++) bs.form(new THREE.CylinderGeometry(0.46, 0.46, 0.96, 18).rotateZ(Math.PI / 2), i % 2 ? FARBEN.weiss : 0xff3d7f, lage(r * (1 + i * 0.95), 0.95, 0)); bs.form(new THREE.SphereGeometry(0.62, 16, 12), 0xff3d7f, lage(r * 5.5, 0.95, 0)); }); const balken = bs.netz(); balken.castShadow = true; g.add(balken);
    const ps = sammler(); [0, 1, 2, 3].forEach(i => ps.form(new THREE.CylinderGeometry(1.1, 1.1, 0.62, 24), i % 2 ? FARBEN.weiss : 0x27b4f0, lage(0, 0.35 + i * 0.6, 0))); ps.form(new THREE.SphereGeometry(1.08, 20, 10), 0xffc531, lage(0, 2.3, 0, 0, 1, 0.45, 1)); const pz = ps.netz(), puffer = [pz, pz.clone()].map(m => { m.castShadow = true; g.add(m); return m; });
    // Eier: ein Netz mit Tupfen, in verschiedenen Farben
    const eiGeo = new THREE.SphereGeometry(0.62, 22, 16); { const p = eiGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? 1 - y * 0.24 : 1; p.setXYZ(i, p.getX(i) * k, y * 1.28, p.getZ(i) * k); } eiGeo.computeVertexNormals(); }
    const schalen = [0xfff3dc, 0xffd3e4, 0xcdf3ff, 0xe2d6ff, 0xd8f7c8].map(c => welt.stoff(c, 0.45)), tupfen = new THREE.TorusGeometry(0.6, 0.07, 8, 24).rotateX(Math.PI / 2);
    const neuesEi = i => { const e = { g: new THREE.Group(), frei: false, traeger: null, ruhe: 0 }; e.koerper = new THREE.Group(); netz(eiGeo, schalen[i % 5], 0, 0.8, 0, e.koerper); [0.66, 0.98].forEach(y => { const m = netz(tupfen, welt.stoff([0xff5d9a, 0x27b4f0, 0xffb01f, 0x7a4ad8, 0x35c987][i % 5]), 0, y, 0, e.koerper); m.scale.setScalar(y > 0.9 ? 0.98 : 1.02); m.castShadow = false; }); e.g.add(e.koerper); e.sch = welt.aufschrift(2.15, 0.82, { grund: '#ffffff' }); e.g.add(e.sch); e.g.visible = false; g.add(e.g); return e; };
    const eier = Array.from({ length: 11 }, (_, i) => neuesEi(i));
    // Mitspieler: erster Eintrag ist die eigene Figur
    const spieler = [{ m: f, ich: true, name: 'Du', tempo: 8.8 }, ...GEGNER.map(([name, farbe], i) => { const b = welt.gegner(i, name, farbe, 1, 0); g.add(b.m); return { ...b, tempo: 6 + i * 0.35 }; })];
    spieler.forEach((p, i) => Object.assign(p, { x: (i - 1.5) * 3, z: 9.5, vx: 0, vz: 0, ei: null, punkte: 0, flug: 0, fvx: 0, fvz: 0, schutz: 3, denk: 0, ziel: null, platz: 0, schritt: i, blick: 0 }));
    const pfeile = NESTFARBEN.map(c => { const m = netz(new THREE.ConeGeometry(0.3, 0.75, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c }), 0, 0.1, 0, g); m.castShadow = false; m.visible = false; return m; });
    const ring = netz(new THREE.TorusGeometry(0.95, 0.08, 8, 30).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0.06, 0, g); ring.castShadow = false;
    let nester = [], lenk = [0, 0], marke = null, zeit = 0, an = false, selbst = false, fertige = 0, sieger = false;
    const stelleHin = p => { p.m.position.set(p.x, 0, p.z); p.m.rotation.y = p.blick; }; stelle(0, 0, 0); spieler.forEach(stelleHin);
    welt.setzeKamera(() => { const d = welt.weite(quer() ? 11.5 : 6.6, 18), p = f.position, x = klemme(p.x, -HX + 6, HX - 6) * 0.95, z = klemme(p.z, -HZ + 3, quer() ? HZ - 3 : HZ - 6.5); return [x, d * 0.72, z + d * 0.74, x, 0.6, z - (welt.seite() > 1.75 ? 4.4 : quer() ? 1.6 : 0.6)]; });

    function baueNester(liste) {
      const orte = liste.length === 2 ? [[-13, -3], [13, -3]] : liste.length === 3 ? [[-13, -8.5], [13, -8.5], [0, 10]] : [[-13, -8.5], [13, -8.5], [-13, 8.5], [13, 8.5]];
      nester = liste.map((x, i) => {
        const [nx, nz] = orte[i], t = new THREE.Group(), ns = sammler(), c = NESTFARBEN[i]; t.position.set(nx, 0, nz); ns.form(new THREE.CylinderGeometry(2.1, 2.3, 0.25, 32), c, lage(0, 0.1, 0));
        for (let j = 0; j < 3; j++) ns.form(new THREE.TorusGeometry(1.75 + j * 0.12, 0.3, 8, 26).rotateX(Math.PI / 2), [0xa86a35, 0xc98a4b, 0xe0aa64][j], lage(0, 0.3 + j * 0.3, 0)); for (let j = 0; j < 16; j++) { const a = j * 2.4; ns.form(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6).rotateZ(1.2), j % 2 ? 0xf0c987 : 0x8a5527, lage(Math.cos(a) * 1.9, 0.5 + (j % 3) * 0.25, Math.sin(a) * 1.9, a)); }
        [-1, 1].forEach(r => { ns.form(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 10), FARBEN.weiss, lage(r * 1.9, 1.8, -1.9)); ns.form(new THREE.SphereGeometry(0.34, 14, 10), c, lage(r * 1.9, 3.8, -1.9)); }); ns.form(kasten(5.5, 1.95, 0.16), c, lage(0, 3, -1.98)); const m = ns.netz(); m.castShadow = m.receiveShadow = true; t.add(m);
        const sch = welt.schild(5.1, 1.6); sch.position.set(0, 3, -1.85); sch.setze(x.name); t.add(sch); g.add(t); return { ...x, g: t, x: nx, z: nz, eier: 0, nr: i };
      });
    }
    // Neues Ei: aus dem Nest, von dem am wenigsten herumliegt, und nie doppelt auf dem Feld
    const aktiv = () => eier.filter(e => e.g.visible && e.inhalt);
    function lege(e, ort) {
      if (!an) return; // nach dem Ziel kommt nichts mehr nach
      const da = aktiv().filter(x => x !== e), anzahl = nester.map(x => da.filter(y => y.nest === x.nr).length + Math.random() * 0.9), nr = anzahl.indexOf(Math.min(...anzahl)), frei = nester[nr].eier_.filter(x => !da.some(y => y.inhalt.text === x.text) && x.text !== e.inhalt?.text);
      e.inhalt = wahl(frei.length ? frei : nester[nr].eier_); e.nest = nr; e.sch.setze(kurzText(e.inhalt.text), false, 150); e.traeger = null; e.g.visible = true; setzeAb(e, ort || platz(e)); e.g.scale.setScalar(0.01); bewege(0.35, p => e.g.scale.setScalar(Math.max(0.01, p)));
    }
    function platz(e) { let best = null, weit = -1; for (let i = 0; i < 30; i++) { const o = [zufall(-HX + 2, HX - 2), zufall(-HZ + 2.5, HZ - 1.5)]; if (Math.hypot(...o) < 2.6 || nester.some(x => Math.hypot(x.x - o[0], x.z - o[1]) < 4.4)) continue; const w = Math.min(...aktiv().filter(x => x !== e).map(x => Math.hypot((x.g.position.x - o[0]) * 0.8, x.g.position.z - o[1])), 9); if (w > weit) { weit = w; best = o; } } return best || [0, 5]; }
    const amBoden = e => { e.sch.visible = true; e.sch.rotation.x = -0.75; e.sch.position.set(0, 0.72, 0.78); }; // kleiner Aufkleber auf dem Ei
    const kurzText = t => { if (t.length <= 18) return t; const w = t.split(' '); let k = w[0]; for (const x of w.slice(1)) { if ((k + ' ' + x).length > 15) break; k += ' ' + x; } return k + ' …'; }; // den ganzen Satz zeigt die Leiste unten
    function setzeAb(e, [x, z]) { e.traeger = null; e.frei = true; e.ruhe = 0.5; e.g.position.set(klemme(x, -HX + 1, HX - 1), 0, klemme(z, -HZ + 1, HZ - 1)); amBoden(e); }
    function wirf(e, x, z) { const a = e.g.position.clone(); e.traeger = null; e.frei = false; x = klemme(x, -HX + 2, HX - 2); z = klemme(z, -HZ + 2, HZ - 2); amBoden(e); return bewege(0.6, p => { e.g.position.set(a.x + (x - a.x) * p, a.y * (1 - p) + Math.sin(Math.PI * p) * 3, a.z + (z - a.z) * p); e.koerper.rotation.x = p * Math.PI * 2; if (p === 1) { e.koerper.rotation.x = 0; setzeAb(e, [x, z]); } }); }
    function triff(p, dx, dz, kraft) { // weggeschleudert, das Ei kullert davon
      if (p.flug > 0 || p.schutz > 0) return; const l = Math.hypot(dx, dz) || 1; p.flug = 0.75; p.fvx = dx / l * kraft; p.fvz = dz / l * kraft; p.ziel = null; if (p.ich) { marke = null; welt.erschuettere(0.35); } welt.sterne(p.x, 1.8, p.z);
      if (p.ei) { const e = p.ei; p.ei = null; wirf(e, p.x - dz / l * 2.5 + dx / l, p.z + dx / l * 2.5 + dz / l); }
    }
    function denke(p) { // Computerfigur: Ei suchen, kurz überlegen, meist ins richtige Nest bringen
      if (p.platz) return [0, 0]; if (p.denk > 0) return [0, 0];
      if (p.ei) { if (p.ziel?.nr === undefined) p.ziel = selbst && p.ich ? nester[p.muster++ % 3 === 1 ? (p.ei.nest + 1) % nester.length : p.ei.nest] : Math.random() < 0.82 ? nester[p.ei.nest] : wahl(nester); }
      else if (!p.ziel?.frei) { const l = eier.filter(e => e.frei && !spieler.some(q => q !== p && !q.ich && q.ziel === e)); p.ziel = l.sort((a, b) => Math.hypot(a.g.position.x - p.x, a.g.position.z - p.z) - Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z))[p.ich ? 0 : Math.floor(Math.random() * Math.min(3, l.length))]; }
      if (!p.ziel) return [0, 0]; const o = p.ziel.g.position, dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz) || 1; let x = dx / l, z = dz / l;
      const r = Math.hypot(p.x, p.z); if (r < 7.2 && Math.hypot(o.x, o.z) > 5 && x * -p.x + z * -p.z > 0) { const d = Math.sign(p.x * z - p.z * x) || 1; x = x * 0.4 - p.z / r * d; z = z * 0.4 + p.x / r * d; const q = Math.hypot(x, z) || 1; x /= q; z /= q; } // um den Drehbalken herum
      return [x, z];
    }
    function liefere(p, nest, melde) {
      const e = p.ei; p.ei = null; p.ziel = null;
      if (e.nest === nest.nr) {
        const a = e.g.position.clone(), w = nest.eier++ * 2.4, r = nest.eier > 1 ? 0.85 : 0; e.sch.visible = false; e.inhaltAlt = e.inhalt;
        const klein = netz(eiGeo, e.koerper.children[0].material, 0, 0, 0, nest.g); klein.visible = false; if (nest.eier > 9) { nest.g.remove(klein); }
        bewege(0.35, q => { e.g.position.set(a.x + (nest.x - a.x) * q, a.y * (1 - q) + 0.4 + Math.sin(Math.PI * q) * 1.5, a.z + (nest.z - a.z) * q); if (q === 1) { klein.visible = true; klein.position.set(Math.cos(w) * r, 0.75, Math.sin(w) * r); klein.rotation.z = Math.cos(w) * 0.3; e.g.visible = false; lege(e); } });
        p.punkte++; if (p.ich) { leute.juble(); welt.belohne({ x: nest.x, y: 0.5, z: nest.z }); welt.streue(nest.x, 2, nest.z, 14, 'konfetti'); }
        if (p.punkte >= n && !p.platz) { p.platz = ++fertige; if (p.ich) { an = false; sieger = true; } }
        melde?.({ wer: p, gut: true, text: e.inhaltAlt.text, nest, platz: p.platz });
      } else { // falsches Nest: Das Ei springt wieder heraus
        const l = Math.hypot(nest.x, nest.z) || 1, x = nest.x * (1 - 6 / l), z = nest.z * (1 - 6 / l), text = e.inhalt; wirf(e, x + zufall(-2, 2), z + zufall(-2, 2)); p.denk = p.ich ? 0 : 0.9;
        p.schutz = 0; triff(p, -nest.x, -nest.z, 7); const m = nest.g; bewege(0.5, q => { m.rotation.z = Math.sin(q * 25) * 0.08 * (1 - q); });
        melde?.({ wer: p, gut: false, text: text.text, paar: text.paar, nest, richtig: nester[e.nest] });
      }
    }
    return {
      ziel: { y: 0.7, z: 0 }, spieler, treffer: [],
      // Text für die Leiste unten: was du trägst, sonst das Ei direkt vor dir
      traegt() { const p = spieler[0]; if (p.ei?.inhalt) return ['Du trägst: ', p.ei.inhalt.text]; const e = eier.filter(e => e.frei).map(e => [e, Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z)]).sort((a, b) => a[1] - b[1])[0]; return e && e[1] < 3.6 ? ['Vor dir: ', e[0].inhalt.text] : ['Hol dir ein Ei!']; },
      immer(dt) { leute.takt(dt, uhr += dt); },
      get nester() { return nester; }, get eier() { return eier; }, // für Prüfungen
      starte(jagd, vorfuehrung = false) { selbst = vorfuehrung; spieler[0].muster = 0; baueNester(jagd.nester.map(x => ({ name: x.name, eier_: x.eier }))); an = true; welt.zeigeDu(true); eier.forEach(e => lege(e)); },
      lenke(x, z) { lenk = [x, z]; if (x || z) marke = null; },
      laufe(ort) { if (ort) marke = [klemme(ort.x, -HX + 1, HX - 1), klemme(ort.z, -HZ + 1, HZ - 1)]; },
      takt(dt, q, melde) {
        if (selbst) leute.takt(dt, uhr += dt); if (!an) return; zeit += dt; balken.rotation.y = zeit * 1.25; puffer.forEach((m, i) => { const r = i ? 1 : -1; m.position.set(Math.sin(zeit * 0.9 + i * 2) * 7.5, 0, r * 7.3); });
        for (const p of spieler) {
          const u = p.m.userData; p.schutz -= dt; p.denk -= dt;
          if (p.flug > 0) { p.flug -= dt; p.x += p.fvx * dt; p.z += p.fvz * dt; const k = 1 - Math.max(0, p.flug) / 0.75; p.y = Math.sin(Math.PI * k) * 1.9; u.koerper.rotation.x = -k * Math.PI * 2; u.arme(2.4); if (p.flug <= 0) { p.y = 0; p.vx = p.vz = 0; p.schutz = 1.2; u.koerper.rotation.x = 0; welt.staub(p.x, p.z); } }
          else {
            let [x, z] = p.ich && !selbst ? lenk : denke(p); if (p.ich && !selbst && marke) { const dx = marke[0] - p.x, dz = marke[1] - p.z, l = Math.hypot(dx, dz); if (l < 0.35) marke = null; else { x = dx / l; z = dz / l; } }
            const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const a = Math.min(1, dt * 12); const t = p.tempo * (p.ich ? 1 : welt.zug(p.k, p.punkte / n)); p.vx += (x * t - p.vx) * a; p.vz += (z * t - p.vz) * a; p.x += p.vx * dt; p.z += p.vz * dt;
            const v = Math.hypot(p.vx, p.vz); if (v > 0.6) { const b = Math.atan2(-p.vx, -p.vz); p.blick += Math.atan2(Math.sin(b - p.blick), Math.cos(b - p.blick)) * Math.min(1, dt * 14); } p.schritt += v * dt * 2.6; u.beine(Math.sin(p.schritt) * 0.9 * Math.min(1, v / 4)); u.arme(p.ei ? 2.75 : p.platz ? 1.6 + Math.sin(zeit * 9) : 0.35 + Math.abs(Math.sin(p.schritt)) * 0.3 * Math.min(1, v / 4)); p.y = p.platz && !p.ich ? Math.abs(Math.sin(zeit * 6)) * 0.7 : Math.abs(Math.sin(p.schritt)) * 0.13 * Math.min(1, v / 4);
          }
          p.x = klemme(p.x, -HX + 0.5, HX - 0.5); p.z = klemme(p.z, -HZ + 0.5, HZ - 0.5); const r = Math.hypot(p.x, p.z); if (r < 2.1) { p.x = p.x / (r || 1) * 2.1; p.z = (r ? p.z / r : 1) * 2.1; }
        }
        // Figuren schieben sich auseinander. Wer ein Ei trägt und angerempelt wird, verliert es nur an die eigene Figur
        spieler.forEach((a, i) => spieler.slice(i + 1).forEach(b => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l > 1.15 || a.flug > 0 || b.flug > 0) return; const k = l || 1, w = (1.15 - l) / 2; a.x -= dx / k * w; a.z -= dz / k * w; b.x += dx / k * w; b.z += dz / k * w; if (a.ich && !selbst && b.ei && Math.hypot(a.vx, a.vz) > 4) triff(b, dx, dz, 6); }));
        const c = Math.cos(balken.rotation.y), sn = -Math.sin(balken.rotation.y);
        for (const p of spieler) {
          const laengs = p.x * c + p.z * sn, neben = -p.x * sn + p.z * c; if (Math.abs(laengs) < 6 && Math.abs(neben) < 0.95) triff(p, p.x * 0.5 + p.z, p.z * 0.5 - p.x, 9);
          for (const m of puffer) { const dx = p.x - m.position.x, dz = p.z - m.position.z; if (Math.hypot(dx, dz) < 1.65) triff(p, dx, dz, 8); }
          if (p.flug <= 0 && !p.platz) {
            if (!p.ei && p.denk <= 0) { const e = eier.find(e => e.frei && e.ruhe <= 0 && Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z) < 1.25); if (e) { p.ei = e; e.frei = false; e.traeger = p; p.ziel = null; e.sch.visible = false; if (p.ich) welt.staub(p.x, p.z); if (!p.ich || selbst) { p.denk = selbst && p.ich ? 0.3 : zufall(0.5, 1.5); } } }
            else if (p.ei) { const x = nester.find(x => Math.hypot(x.x - p.x, x.z - p.z) < 1.9); if (x && (p.ich && !selbst || x === p.ziel)) { liefere(p, x, melde); if (!an) break; } }
          }
          p.m.position.set(p.x, p.y || 0, p.z); p.m.rotation.y = p.blick;
        }
        eier.forEach((e, i) => { e.ruhe -= dt; if (e.traeger?.ei === e) { const p = e.traeger; e.g.position.set(p.x, (p.y || 0) + 1.75, p.z); } else if (e.frei) { e.koerper.rotation.z = Math.sin(zeit * 3 + i) * 0.08; } });
        const ich = spieler[0]; welt.zeigeDu(true, ich.ei ? 4 : 2.75); ring.position.set(ich.x, 0.06, ich.z); pfeile.forEach((m, i) => { const x = nester[i]; m.visible = !!x && !!ich.ei && Math.hypot(x.x - ich.x, x.z - ich.z) > 4; if (!m.visible) return; const w = Math.atan2(x.x - ich.x, x.z - ich.z); m.position.set(ich.x + Math.sin(w) * 1.75, 0.15, ich.z + Math.cos(w) * 1.75); m.rotation.y = w + Math.PI; });
      },
      siegerehrung() { balken.visible = ring.visible = false; puffer.forEach(m => { m.visible = false; }); pfeile.forEach(m => { m.visible = false; }); eier.forEach(e => { e.g.visible = false; }); const platz = [[-3, 1], [3, 1], [-4.8, 2.2]]; spieler.forEach((p, i) => { p.m.userData.koerper.rotation.x = 0; p.m.userData.beine(0); if (i) { p.m.position.set(platz[i - 1][0], 0, platz[i - 1][1]); p.m.rotation.y = Math.PI; p.m.userData.arme(1.8); } }); stelle(0, 0.7, 0); }
    };
  }
  const nest = (name, t) => ({ name, eier: t.map(text => ({ text })) });
  return { baue, plaetze: 6, frei: true, jagd: true, tipp: 'Ziehe mit dem Finger, um zu laufen', sturz: 'Falsches Nest!',
    probe: { nester: [nest('Tiere', ['Hund', 'Katze', 'Igel', 'Maus', 'Pferd', 'Fuchs']), nest('Farben', ['rot', 'blau', 'gelb', 'grün', 'lila', 'weiß']), nest('Obst', ['Apfel', 'Birne', 'Kirsche', 'Pflaume', 'Banane', 'Melone'])] },
    schritte: ['Ziehe mit dem Finger über den Bildschirm. So läufst du frei herum.', 'Heb ein Ei auf, lies es und bring es ins passende Nest. Farbige Pfeile zeigen dir die Wege.', 'Die anderen sammeln auch. Remple sie an, dann verlieren sie ihr Ei. Pass auf den Drehbalken auf!'] };
}
