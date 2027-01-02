// Gefühle: eine Schicht über den Bewegungen der Spiele. Sie ändert nur die Gruppe „seele“ und die Augen,
// nie den Ort der Figur oder den Ablauf. Deshalb kostet kein Gefühl Spielzeit.
import * as THREE from './vendor/three.module.js';
import { gesicht, AUGE } from './kronk.js?v=38';

const weich = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// Rein und wieder raus: 0 am Anfang und am Ende, dazwischen 1
const huelle = (p, rein = 0.2, raus = 0.25) => weich(p / rein) * weich((1 - p) / raus);

export function erstelleGefuehle({ streue, ruhig }) {
  const figuren = new Set(), ort = new THREE.Vector3();
  const gemuet = m => m.userData.gemuet ||= { soll: 0, angst: 0, umsehen: true, blick: 0, uhr: Math.random() * 3, art: '', t: 0, dauer: 1, ab: 0, nass: false, getropft: 0, wirbelt: false, blinz: 1 + Math.random() * 4 };
  const belebe = m => { figuren.add(m); gemuet(m); return m; };
  // art: schreck, nass, froh, benommen. ab: Anteil der Dauer, nach dem es erst losgeht
  function fuehle(m, art, dauer, { nass = false, ab = 0 } = {}) { Object.assign(gemuet(m), { art, t: 0, dauer, ab, getropft: 0 }, nass ? { nass } : {}); }
  function beruhige(m) { const z = gemuet(m); if (z.art && z.art !== 'schreck') z.t = Math.max(z.t, z.dauer * 0.8); } // wer weiterspielt, hört auf zu feiern
  // Nach einem Sturz ins Wasser schüttelt sich die Figur, sobald sie wieder dasteht
  function trockne(m) { const z = gemuet(m); if (z.nass) { z.nass = false; fuehle(m, 'nass', 1.15); } else z.art = ''; }
  function aengstige(m, stufe, umsehen = true) { const z = gemuet(m); z.soll = Math.max(z.soll, Math.min(1, stufe)); z.umsehen = umsehen; }

  function lebe(m, dt, t, spielt) {
    const u = m.userData, z = gemuet(m), s = u.seele, k = u.koerper; let blick = 'normal', lid = 1, dreh = 0;
    s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); s.scale.set(1, 1, 1);
    if (!spielt) { z.art = ''; z.angst = z.blick = z.soll = 0; z.wirbelt = false; } else {
      // Angst: zittern in Schüben, sich ducken, Hilfe suchend zur Kamera schauen
      z.angst += (z.soll - z.angst) * Math.min(1, dt * 4); z.soll = 0; const a = z.angst;
      if (a > 0.03 && !z.art) {
        z.uhr += dt; const schub = ruhig ? 0 : 0.3 + 0.7 * Math.max(0, Math.sin(z.uhr * 1.9)), q = z.uhr % 5.4;
        s.position.x = Math.sin(t * 62) * 0.028 * a * schub; s.rotation.z = Math.sin(t * 53) * 0.035 * a * schub; s.scale.set(1 + 0.035 * a, 1 - 0.07 * a, 1 + 0.035 * a);
        if (z.umsehen && a > 0.2 && q > 3.4 && q < 4.6) dreh = Math.floor(z.uhr / 5.4) % 2 ? 2.5 : -2.5; if (a > 0.6) blick = 'weit';
      }
      z.blick += (dreh - z.blick) * Math.min(1, dt * 10); if (Math.abs(z.blick) < 0.01) z.blick = 0; s.rotation.y = z.blick; if (Math.abs(z.blick) > 0.7) blick = 'weit';
      // Überschlag oder plattgerollt: große Augen, danach kurz wackelig auf den Beinen
      const wirbelt = Math.abs(k.rotation.x) > 0.5 || k.scale.y < 0.6; if (wirbelt) blick = 'weit'; else if (z.wirbelt && !z.art) fuehle(m, 'benommen', 0.8); z.wirbelt = wirbelt;
      if (z.art) {
        z.t += dt; const p0 = z.t / z.dauer, p = Math.max(0, (p0 - z.ab) / (1 - z.ab));
        if (p0 >= 1) { if (z.art === 'nass' || z.art === 'froh') u.arme(0.3); z.art = ''; } else if (p0 >= z.ab) {
          if (z.art === 'schreck') { const r = weich(p * 5); s.rotation.y = Math.PI * r; s.scale.set(1 - 0.08 * r, 1 + 0.14 * r, 1 - 0.08 * r); u.arme(2.1 + Math.sin(t * 46) * 0.9); u.beine(Math.sin(t * 34) * 1.1); blick = 'weit'; }
          if (z.art === 'nass') {
            const h = huelle(p, 0.12, 0.3); s.rotation.y = 2.5 * huelle(p, 0.15, 0.2) + Math.sin(t * 44) * 0.5 * h; s.rotation.z = Math.sin(t * 44 + 1) * 0.1 * h; s.scale.set(1 + 0.07 * h, 1 - 0.07 * h, 1 + 0.07 * h); u.arme(0.3 + 0.9 * h); lid = h > 0.3 ? 0.1 : 1;
            if (!ruhig && p > 0.15 + z.getropft * 0.2 && z.getropft < 3) { z.getropft++; m.getWorldPosition(ort); streue(ort.x, ort.y + 1.1, ort.z, 7, 'wasser', 0.5); }
          }
          if (z.art === 'froh') { const h = huelle(p, 0.25, 0.25); s.rotation.y = 2.6 * h; s.position.y = Math.abs(Math.sin(p * Math.PI * 2)) * 0.32; u.arme(0.3 + 1.9 * h); blick = h > 0.25 ? 'froh' : blick; }
          if (z.art === 'benommen') { const h = 1 - p; s.rotation.z = Math.sin(z.t * 13) * 0.2 * h; s.rotation.x = Math.cos(z.t * 13) * 0.12 * h; }
        }
      }
    }
    if (!u.augen) return;
    z.blinz -= dt; if (z.blinz < 0) { lid = 0.1; if (z.blinz < -0.11) z.blinz = 1.6 + Math.random() * 3.6; } if (blick !== 'normal') lid = 1;
    const g = gesicht(u.stufe, blick); u.augen.geometry = g.augen; u.pupillen.geometry = g.pupillen; u.pupillen.visible = blick !== 'froh';
    [u.augen, u.pupillen].forEach(x => { x.scale.y = lid; x.position.y = AUGE * (1 - lid); });
  }
  return { belebe, fuehle, beruhige, trockne, aengstige, vergiss: () => { for (const m of figuren) { const z = gemuet(m); z.nass = false; z.art = ''; if (!m.userData.bleibt) figuren.delete(m); } }, takt: (dt, t, spielt) => figuren.forEach(m => { if (m.visible) lebe(m, dt, t, spielt); }) };
}
