// Kommasprung: Ein Satz liegt als Steg aus Wörtern auf dem Wasser. An jedem Übergang heißt es „Weiter“ oder „Komma“.
// Bei Wörtern mit zwei Schreibungen, zum Beispiel das und dass, wird zusätzlich die richtige gewählt.
import * as THREE from './vendor/three.module.js';
import { FARBEN } from './welt.js?v=31';

export function kommasprung({ welt, bewege, warte, stelle, springe, renne, falle, mitte, wettlauf, GEGNER }) {
  const f = welt.figur, WY = welt.WASSER_Y, { lage, sammler, netz } = welt, kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
  const gold = welt.stoff(0xffc21f), gruen = welt.stoff(0x3fd47c), hell = welt.stoff(0xfff3d6), blau = welt.stoff(0xbfeaff), frage = welt.stoff(0xff9fc6);
  function komma(eltern, x, y, z) { // ein großes Komma als Figur
    const k = new THREE.Group(); netz(new THREE.SphereGeometry(0.42, 20, 14), gold, 0, 0.75, 0, k);
    const schweif = netz(new THREE.ConeGeometry(0.34, 1.15, 18), gold, -0.13, 0.28, 0, k); schweif.rotation.z = Math.PI - 0.5; k.position.set(x, y, z); eltern.add(k); return k;
  }
  function baue(n) {
    const g = welt.buehne(), T = 33, L = 25, basis = i => -i * T, zielZ = basis(n - 1) - L - 3.3, s = sammler(), SPUR = [-7.7, 7.7, 10.6], STEGE = 8;
    for (let i = 0; i < n; i++) {
      const z = basis(i); s.form(kasten(9, 0.9, 7.6), 0x6fd26b, lage(0, -0.45, z + 3.2)); s.form(kasten(8.4, 1.1, 7), 0xb9785a, lage(0, -1.4, z + 3.2)); s.form(kasten(9.1, 0.12, 0.5), FARBEN.weiss, lage(0, 0.01, z - 0.35));
      [-3, 3].forEach(x => s.modell('pillar_2x2x8', x, WY - 0.6, z + 3.2, 0, 1)); [-1.9, 1.9].forEach(x => s.form(new THREE.CylinderGeometry(0.13, 0.13, L + 1, 10).rotateX(Math.PI / 2), 0x34489c, lage(x, -0.42, z - 0.9 - L / 2)));
      SPUR.forEach((x, k) => { for (let j = 0; j < STEGE; j++) s.form(kasten(2, 0.25, L / STEGE - 0.5), j % 2 ? FARBEN.weiss : GEGNER[k][1], lage(x, -0.12, z - 0.9 - L / STEGE * (j + 0.5))); s.form(kasten(2.5, 0.8, 7.6), 0x6fd26b, lage(x, -0.42, z + 3.2)); });
    }
    SPUR.forEach(x => s.form(kasten(2.5, 0.8, 4), 0x6fd26b, lage(x, -0.42, zielZ))); const boden = s.netz(); boden.receiveShadow = true; g.add(boden); welt.plattform(zielZ, 'ziel');
    const vorn = w => w >= n ? zielZ : basis(w) + 0.5;
    // Die Gegner hüpfen auf ihren eigenen Stegen mit
    const W = wettlauf(g, n, { bange: 0.3, ab: 0.5, tempo: [11, 17], flug: 2.2, pechZeit: 1.6, ort: (b, a, c, p) => b.m.position.set(SPUR[b.nr], a === c ? 0 : Math.abs(Math.sin(p * Math.PI * 8)) * 0.8, mitte(vorn(a), vorn(c), p)), pech: (b, p) => { const z = vorn(b.wert); if (p < 0.5) b.m.position.set(SPUR[b.nr], Math.abs(Math.sin(p * Math.PI * 4)) * 0.8, z - p * 12); else { const q = (p - 0.5) * 2; b.m.position.set(SPUR[b.nr] + q * 2, 1 - 9 * q * q, z - 6); b.m.userData.arme(2.5); } } });
    let z0 = 0, schritt = 2, worte = [], bretter = [], pos = -1, arbeitet = true, naechster = null, gruppe = null, sturz = Promise.resolve(), ereignisse = []; stelle(0, 0, 0.5);
    const brettZ = j => z0 - 0.9 - schritt * (j + 0.5), offen = () => pos >= 0 && !!worte[pos]?.wahl && !worte[pos].fest;
    welt.setzeKamera(() => { const d = welt.weite(6.6, 15), z = f.position.z, flach = welt.seite() > 1.75; return [0, d * (flach ? 1.02 : 1.05), z + d * (flach ? 0.12 : 0.22), 0, 0, z - (flach ? 2.6 : 2.9)]; }); welt.zeigeDu(false);
    const setzeWort = (j, gut) => { const b = bretter[j], w = worte[j]; b.brett.material = w.wahl && !w.fest ? frage : gut ? gruen : j % 2 ? blau : hell; b.schrift.setze(w.wahl && !w.fest ? w.wahl.join(' / ') : w.wort + w.ende); };
    const setzeKomma = j => { const k = komma(gruppe, 3.05, -0.1, (brettZ(j) + brettZ(j + 1)) / 2); bewege(0.4, p => k.scale.setScalar(Math.max(0.01, 1.15 * (1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2)))); worte[j].gesetzt = true; };
    const lande = () => { if (offen()) return; if (pos === worte.length - 1) ereignisse.push({ art: 'fertig' }); };
    async function huepfe(j, mitKomma) { await springe(0, 0.12, brettZ(j), mitKomma ? 2.7 : 0.75, mitKomma ? 0.5 : 0.24); bewege(0.22, p => { bretter[j].g.position.y = -Math.sin(Math.PI * p) * 0.2; }); }
    // Falsch: Das Brett bricht. Danach steht die Figur wieder da, und die Stelle ist gelöst
    async function brich(j) {
      const b = bretter[j]; b.g.visible = false; welt.streue(0, 0, brettZ(j), 18, 'bretter'); welt.erschuettere(0.3); await falle(0, brettZ(j), 0, WY - 1, 0.7); await warte(0.35);
      b.g.visible = true; b.g.scale.setScalar(0.01); bewege(0.3, p => b.g.scale.setScalar(Math.max(0.01, p))); stelle(0, 0.12, brettZ(j));
    }
    async function gehe(wert) {
      if (offen()) { const w = worte[pos], gut = wert === w.wort; w.fest = true; if (!gut) { ereignisse.push({ art: 'falsch', grund: 'wort', wort: w.wort }); await brich(pos); } else welt.staub(0, brettZ(pos)); setzeWort(pos, true); return lande(); }
      const a = worte[pos], j = pos + 1; if (j >= worte.length) return; const gut = !!wert === a.komma, von = pos; if (gut) { pos = j; if (a.komma) setzeKomma(von); } await huepfe(j, wert);
      if (!gut) { ereignisse.push({ art: 'falsch', grund: a.komma ? 'fehlt' : 'zuviel', wort: a.wort }); await brich(j); }
      if (!gut) { if (a.komma) setzeKomma(von); pos = j; } lande();
    }
    async function arbeite(wert) { arbeitet = true; await (sturz = gehe(wert)); arbeitet = false; if (naechster !== null) { const x = naechster; naechster = null; if (offen() ? typeof x === 'string' : typeof x === 'boolean' && pos < worte.length - 1) arbeite(x); } }
    return {
      treffer: [], ziel: { y: 0, z: zielZ }, immer: W.immer, rang: W.rang,
      stand: () => ({ worte, pos, wahl: offen() ? worte[pos].wahl : null, bereit: !arbeitet }),
      // wert: true = Komma, false = kein Komma, Text = gewählte Schreibung. Ein Tipp darf dem Sprung vorauseilen
      schritt(wert) { if (!arbeitet) arbeite(wert); else if (pos >= 0) naechster = wert; },
      zeige(i, o) {
        W.setzeIch(i); z0 = basis(i); worte = o.map(w => ({ ...w, fest: false, gesetzt: false })); schritt = L / worte.length; pos = -1; naechster = null; ereignisse = []; arbeitet = true; if (gruppe) g.remove(gruppe); gruppe = new THREE.Group(); g.add(gruppe); f.rotation.y = 0;
        bretter = worte.map((w, j) => { const b = { g: new THREE.Group() }; b.brett = netz(kasten(5, 0.3, schritt - 0.32), hell, 0, 0, 0, b.g); b.schrift = welt.aufschrift(4.7, Math.min(1.75, schritt - 0.45)); b.schrift.rotation.x = -Math.PI / 2; b.schrift.position.y = 0.17; b.g.add(b.schrift); b.g.position.set(0, 0, brettZ(j)); gruppe.add(b.g); return b; }); worte.forEach((_, j) => setzeWort(j));
        (async () => { await renne(0, z0 - 0.2, 12); await huepfe(0, false); pos = 0; arbeitet = false; lande(); })();
      },
      takt(dt, q, melde) { while (ereignisse.length) melde(ereignisse.shift()); },
      async vor(ok) { while (arbeitet) await warte(0.1); for (;;) { await warte(0.45); if (offen()) { await arbeite(worte[pos].wort); continue; } if (pos >= worte.length - 1) return; const k = worte[pos].komma; if (k && !ok) { await warte(0.3); return arbeite(false); } await arbeite(k); } },
      async gut(i, k, text, sage) { sage(); W.setzeIch(i + 1); welt.belohne({ x: 0, y: 0, z: brettZ(worte.length - 1) }); await renne(0, i === n - 1 ? zielZ + 0.4 : basis(i + 1) + 0.5, 15); },
      async schlecht() { await sturz; await warte(0.8); }, zurueck: i => i
    };
  }
  return { komma: { baue, plaetze: 2, frei: true, komma: true, tipp: 'Spring, wo ein Komma hingehört!', sturz: 'Platsch!', schritte: ['Du läufst Wort für Wort über den Satz. Die Kommas fehlen.', 'Gehört nach dem Wort ein Komma hin? Tippe auf „Komma“ und spring. Sonst tippe auf „Weiter“.', 'Auf rosa Brettern wählst du die richtige Schreibung, zum Beispiel „das“ oder „dass“.'] } };
}
