// Spielregeln, Zeitmessung und Oberfläche. Die Aufgaben stehen in inhalte/aufgaben.json.
import { erstelleWelt } from './welt.js?v=3';
import { normalisiere, fuelle, klassen, codeStimmt } from './aufgaben.js?v=3';

const INHALT = 'inhalte/aufgaben.json';
const PRO_ABSCHNITT = 4;
const $ = id => document.getElementById(id);
const zahl = s => s.toFixed(1).replace('.', ',');
const mische = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (tag, text, klasse) => { const e = document.createElement(tag); if (text) e.textContent = text; if (klasse) e.className = klasse; return e; };

let sammlung, inhalt, welt, lauf = null;
let editor = null, editorOffen = false, probe = false; // probe: Testspiel aus dem Editor

// ---- Bewegungen: laufen im Takt der Bildschleife, Abbruch leert die Liste ----
let bewegungen = [];
const bewege = (dauer, fn) => new Promise(fertig => bewegungen.push({ t: 0, dauer, fn, fertig }));
const warte = s => bewege(s, () => {});

// ---- Ton ----
let audio, tonAn = true;
function weckeTon() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().catch(() => {}); } catch { /* Spiel läuft auch ohne Ton */ }
}
function klang(von, bis, dauer, form = 'sine', laut = 0.16, start = 0) {
  if (!audio || !tonAn) return;
  const t = audio.currentTime + start, o = audio.createOscillator(), g = audio.createGain();
  o.type = form; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.001, t + dauer);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dauer);
}
const toene = {
  sprung: () => klang(280, 620, 0.16),
  gut: () => { klang(660, 660, 0.12, 'triangle'); klang(990, 990, 0.2, 'triangle', 0.16, 0.09); },
  bruch: () => { for (let i = 0; i < 9; i++) klang(1400 + Math.random() * 2600, 700, 0.14, 'triangle', 0.07, i * 0.035); },
  platsch: () => klang(240, 50, 0.4, 'sine', 0.3),
  ziel: () => [523, 659, 784, 1047].forEach((f, i) => klang(f, f, 0.3, 'triangle', 0.16, i * 0.13))
};

// ---- Bestzeiten bleiben nur auf diesem Gerät ----
const schluessel = i => `glasbruecke:inhalte/${inhalt.id}.json:${i}`;
const bestzeit = i => { try { const z = parseFloat(localStorage.getItem(schluessel(i))); return z >= 0 ? z : null; } catch { return null; } };
const merke = (i, s) => { try { localStorage.setItem(schluessel(i), s); } catch { /* privater Modus */ } };

// ---- Oberfläche ----
let meldungEnde;
function melde(text, s = 1.8) { $('meldung').textContent = text; $('meldung').classList.add('an'); clearTimeout(meldungEnde); meldungEnde = setTimeout(() => $('meldung').classList.remove('an'), s * 1000); }
function dialog(titel, teile, knoepfe) {
  $('meldung').classList.remove('an');
  $('dtitel').textContent = titel; $('dinhalt').replaceChildren(...teile);
  $('dknoepfe').replaceChildren(...knoepfe.map(([text, fn, schlicht]) => { const b = el('button', text, schlicht ? 'schlicht' : ''); b.type = 'button'; b.onclick = () => { $('dialog').hidden = true; fn(); }; return b; }));
  $('dialog').hidden = false; $('dknoepfe').firstChild.focus({ preventScroll: true });
}
function wortkasten(wort, loesung, erklaerung, gut) {
  const d = el('div', '', gut ? 'wort gut' : 'wort'); d.append(el('strong', loesung ? `${wort} → ${loesung}` : wort)); if (erklaerung) d.append(el('span', erklaerung)); return d;
}
// ---- Auswahl: Fach, Klasse, Thema. Die letzte Wahl merkt sich das Gerät ----
const WAHL = 'glasbruecke:wahl';
const fachVon = s => s.fach || 'Weitere';
const inKlasse = (s, k) => !k || !klassen(s).length || klassen(s).includes(k);
let klasse = 0;
function ladeWahl() {
  let w = {}; try { w = JSON.parse(localStorage.getItem(WAHL)) || {}; } catch { /* ohne gemerkte Wahl */ }
  inhalt = sammlung.saetze.find(s => s.id === w.id) || sammlung.saetze[0]; waehleKlasse(w.klasse);
}
const klassenIn = fach => [...new Set(sammlung.saetze.filter(s => fachVon(s) === fach).flatMap(klassen))].sort((a, b) => a - b);
function waehleKlasse(k) { const da = klassenIn(fachVon(inhalt)); klasse = da.includes(k) && inKlasse(inhalt, k) ? k : klassen(inhalt)[0] || da[0] || 0; }
function zeigeAuswahl() {
  const fach = fachVon(inhalt), imFach = sammlung.saetze.filter(s => fachVon(s) === fach);
  const nimm = (satz, k) => { inhalt = satz; waehleKlasse(k); try { localStorage.setItem(WAHL, JSON.stringify({ id: satz.id, klasse })); } catch { /* privater Modus */ } zeigeMenue(); };
  const reihe = (name, werte) => {
    const d = el('div', '', 'reihe'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); d.append(el('span', name));
    const k = el('div'); k.append(...werte.map(([text, an, fn]) => { const b = el('button', text, 'schlicht'); b.type = 'button'; b.setAttribute('aria-pressed', an); b.onclick = fn; return b; })); d.append(k); return d;
  };
  const stufen = klassenIn(fach);
  $('auswahl').replaceChildren(
    reihe('Fach', [...new Set(sammlung.saetze.map(fachVon))].map(f => [f, f === fach, () => nimm(sammlung.saetze.find(s => fachVon(s) === f && inKlasse(s, klasse)) || sammlung.saetze.find(s => fachVon(s) === f), klasse)])),
    ...(stufen.length ? [reihe('Klasse', stufen.map(k => [String(k), k === klasse, () => nimm(inKlasse(inhalt, k) ? inhalt : imFach.find(s => inKlasse(s, k)), k)]))] : []),
    reihe('Thema', imFach.filter(s => inKlasse(s, klasse)).map(s => [s.titel, s === inhalt, () => nimm(s, klasse)])));
}

const menueText = () => probe ? 'Zum Editor' : 'Menü';
function zeigeMenue() {
  lauf = null; bewegungen = [];
  if (probe) { $('dialog').hidden = $('anzeige').hidden = true; $('meldung').classList.remove('an'); return oeffneEditor(); }
  $('dialog').hidden = $('anzeige').hidden = true; $('start').hidden = false; $('meldung').classList.remove('an'); $('vorlesen').textContent = '';
  welt.baueBruecke([4, 4]); stelle(-0.9, 0, 0.9); welt.figur.rotation.y = Math.PI * 0.8; welt.zeigeMenue(true);
  $('untertitel').textContent = inhalt.titel; $('zurueck').textContent = menueText();
  // Mit Direktlink (#kennung) sieht die Klasse nur dieses eine Thema
  const direkt = sammlung.saetze.some(x => '#' + x.id === location.hash);
  $('auswahl').hidden = $('editorlink').hidden = direkt; $('untertitel').hidden = !direkt;
  if (!direkt) zeigeAuswahl();
  $('level').replaceChildren(...inhalt.level.map((l, i) => {
    const b = el('button'); b.type = 'button'; b.append(el('b', l.name), el('span', l.beschreibung));
    const z = bestzeit(i); if (z !== null) b.append(el('em', `Bestzeit ${zahl(z)} s`));
    b.onclick = () => { weckeTon(); starte(i); }; return b;
  }));
}

// ---- Figur ----
function stelle(x, y, z) {
  const f = welt.figur; f.position.set(x, y, z); f.rotation.set(0, 0, 0); f.visible = true;
  const u = f.userData; u.koerper.rotation.set(0, 0, 0); u.koerper.scale.set(1, 1, 1); u.arme(0.3); u.beine(0);
}
async function springe(x, z, hoehe = 1.9, dauer = 0.46) {
  const f = welt.figur, u = f.userData, a = f.position.clone(); toene.sprung();
  await bewege(dauer, p => {
    f.position.set(a.x + (x - a.x) * p, a.y * (1 - p) + hoehe * 4 * p * (1 - p), a.z + (z - a.z) * p);
    f.rotation.y = Math.atan2(a.x - x, a.z - z) * Math.sin(Math.PI * p) * 0.8;
    u.arme(0.3 + 2.1 * Math.sin(Math.PI * p)); u.beine(0.9 * Math.sin(Math.PI * p));
  });
  await bewege(0.12, p => { const s = Math.sin(Math.PI * p) * 0.2; u.koerper.scale.set(1 + s, 1 - s, 1 + s); });
}

// ---- Ablauf ----
function starte(nr) {
  const level = inhalt.level[nr], abschnitte = [];
  for (let r = level.reihen; r > 0; r -= PRO_ABSCHNITT) abschnitte.push(Math.min(PRO_ABSCHNITT, r));
  const b = welt.baueBruecke(abschnitte);
  bewegungen = [];
  lauf = { nr, level, ...b, abschnitte, stapel: [], index: 0, zeit: 0, strafen: 0, lesen: 0, stuerze: 0, fehler: new Map(), phase: 'warten' };
  abschnitte.forEach((_, a) => belege(a));
  stelle(0, 0, 0.4); welt.zeigeMenue(false);
  $('start').hidden = $('dialog').hidden = true; $('anzeige').hidden = false; $('zurueck').textContent = menueText();
  $('fortschritt').replaceChildren(...b.reihen.map(() => el('i')));
  $('level').querySelectorAll('button').forEach(k => k.blur());
  zeigeReihe();
  melde('Tippe auf die Glasplatte, die trägt', 3);
}
// Wortpaare auf einen Abschnitt verteilen; ein verpatztes Paar kommt darin noch einmal vor
function belege(abschnitt, wiederholen) {
  const reihen = lauf.reihen.filter(r => r.abschnitt === abschnitt);
  const belegt = new Set(lauf.reihen.filter(r => r.abschnitt !== abschnitt).map(r => r.paar)); if (wiederholen) belegt.add(wiederholen);
  const paare = [];
  while (paare.length < reihen.length - (wiederholen ? 1 : 0)) {
    if (!lauf.stapel.length) {
      const frei = lauf.level.paare.filter(p => !belegt.has(p) && !paare.includes(p));
      lauf.stapel = mische(frei.length ? frei : lauf.level.paare);
    }
    const p = lauf.stapel.pop();
    if (p !== wiederholen || lauf.level.paare.length === 1) paare.push(p);
  }
  if (wiederholen) paare.splice(reihen.length > 1 ? 1 + Math.floor(Math.random() * (reihen.length - 1)) : 0, 0, wiederholen);
  reihen.forEach((r, i) => { r.paar = paare[i]; r.richtig = Math.random() < 0.5 ? 0 : 1; r.platten.forEach(welt.setzeGanz); });
}
function zeigeReihe() {
  const r = lauf.reihen[lauf.index], w = [0, 1].map(s => s === r.richtig ? r.paar.richtig : r.paar.falsch);
  r.platten.forEach((p, s) => welt.beschrifte(p, w[s]));
  $('frage').textContent = r.paar.frage || inhalt.aufgabe;
  $('vorlesen').textContent = `${r.paar.frage ? r.paar.frage + ' ' : ''}Links: ${w[0]}. Rechts: ${w[1]}.`;
  [...$('fortschritt').children].forEach((i, n) => i.classList.toggle('ok', n < lauf.index));
  lauf.lesen = inhalt.lesezeit + r.paar.frage.length * 0.06; // ganze Sätze bekommen mehr Lesezeit
  lauf.phase = 'waehlen';
}
async function waehle(seite) {
  if (lauf?.phase !== 'waehlen') return;
  weckeTon();
  const l = lauf; l.phase = 'springen';
  const r = l.reihen[l.index], p = r.platten[seite], gut = r.platten[r.richtig];
  await springe(p.x, p.z + 1);
  if (seite !== r.richtig) return stuerze(r, p, gut);
  welt.beschrifte(p, r.paar.richtigLoesung || r.paar.richtig); welt.faerbe(p, true); toene.gut();
  melde(fuelle(r.paar));
  l.index++;
  const naechste = l.reihen[l.index];
  if (naechste?.abschnitt !== r.abschnitt) {
    await warte(0.35); await springe(0, l.inseln[r.abschnitt + 1] + 0.4);
    if (!naechste) return ziel();
    melde('Checkpoint erreicht');
  }
  zeigeReihe();
}
async function stuerze(r, p, gut) {
  const l = lauf, f = welt.figur, u = f.userData;
  l.stuerze++; l.strafen += inhalt.zeitstrafe; l.fehler.set(r.paar, (l.fehler.get(r.paar) || 0) + 1);
  toene.bruch(); welt.scherben(p); welt.beschrifte(gut, r.paar.richtigLoesung || r.paar.richtig); welt.faerbe(gut, true);
  await bewege(0.22, x => u.arme(0.3 + 2.4 * x));
  const tief = welt.WASSER_Y - 1;
  await bewege(0.85, x => { f.position.y = tief * x * x; u.koerper.rotation.z = x * 1.6; u.arme(2.4 + Math.sin(x * 40) * 0.5); u.beine(Math.sin(x * 30)); });
  f.visible = false; welt.platsch(f.position.x, f.position.z); toene.platsch();
  await warte(0.6);
  if (zeitUm()) return zeitAbgelaufen();
  dialog('Platsch!', [
    wortkasten(r.paar.falsch, r.paar.falschLoesung, inhalt.erklaerungFalsch, false),
    wortkasten(r.paar.richtig, r.paar.richtigLoesung, inhalt.erklaerungRichtig, true),
    ...(r.paar.frage ? [el('p', fuelle(r.paar))] : []), ...(r.paar.hinweis ? [el('p', r.paar.hinweis)] : []),
    el('p', `${inhalt.zeitstrafe} Strafsekunden. Weiter geht es am letzten Checkpoint mit neuen Wörtern.`)
  ], [['Weiter', () => {
    l.index = l.reihen.findIndex(x => x.abschnitt === r.abschnitt);
    belege(r.abschnitt, r.paar); stelle(0, 0, l.inseln[r.abschnitt] + 0.4); zeigeReihe();
  }]]);
}
const gesamt = () => lauf.zeit + lauf.strafen;
const zeitUm = () => lauf.level.zeitlimit > 0 && gesamt() >= lauf.level.zeitlimit;
function uebungsliste() {
  if (!lauf.fehler.size) return [];
  const u = el('ul', '', 'ueben');
  lauf.fehler.forEach((_, p) => u.append(el('li', fuelle(p)), ...(p.falschLoesung ? [el('li', `${p.falsch} → ${p.falschLoesung}`)] : [])));
  return [el('p', 'Das solltest du noch üben:'), u];
}
function zeitAbgelaufen() {
  const nr = lauf.nr; lauf.phase = 'ende';
  dialog('Die Zeit ist um', [el('p', `Du hast ${lauf.index} von ${lauf.reihen.length} Reihen geschafft.`), ...uebungsliste()], [['Noch einmal', () => starte(nr)], [menueText(), zeigeMenue, true]]);
}
async function ziel() {
  const l = lauf; l.phase = 'ende'; [...$('fortschritt').children].forEach(i => i.classList.add('ok'));
  const s = Math.round(gesamt() * 10) / 10, alt = bestzeit(l.nr), rekord = alt === null || s < alt; if (rekord && !probe) merke(l.nr, s);
  welt.konfetti(l.inseln.at(-1)); toene.ziel();
  const f = welt.figur, u = f.userData;
  await bewege(1.5, p => { f.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 0.9; f.rotation.y = p * Math.PI * 2; u.arme(2.6); });
  const w = el('div', '', 'werte');
  [[`${zahl(s)} s`, rekord ? 'Neue Bestzeit' : `Bestzeit ${zahl(alt)} s`], [String(l.stuerze), l.stuerze === 1 ? 'Sturz' : 'Stürze']].forEach(([a, b]) => { const d = el('div'); d.append(el('strong', a), el('span', b)); w.append(d); });
  const weiter = inhalt.level[l.nr + 1];
  dialog('Geschafft!', [w, ...(l.fehler.size ? uebungsliste() : [el('p', 'Kein einziger Fehler!')])],
    [...(weiter ? [[weiter.name, () => starte(l.nr + 1)]] : []), ['Noch einmal', () => starte(l.nr), !!weiter], [menueText(), zeigeMenue, true]]);
}

// ---- Editor: wird erst geladen, wenn ihn jemand öffnet ----
let freigeschaltet = false;
// Ohne veröffentlichten Code ist der Editor offen, damit der erste Code festgelegt werden kann
function betreteEditor(meldung) {
  const c = sammlung.lehrercode; if (!c || freigeschaltet) return oeffneEditor();
  const zurueck = () => { if (location.hash === '#editor') history.replaceState(null, '', '#'); };
  const f = el('input'); Object.assign(f, { id: 'code', type: 'password', autocomplete: 'off', maxLength: 64 }); f.setAttribute('aria-label', 'Lehrkräftecode');
  const t = el('p', meldung || 'Gib den Lehrkräftecode ein, um Aufgaben zu bearbeiten.'); if (meldung) t.setAttribute('role', 'alert');
  dialog('Für Lehrkräfte', [t, f], [
    ['Öffnen', async () => {
      let gut = false; try { gut = await codeStimmt(f.value, c); } catch { return betreteEditor('Dieser Browser kann den Code nicht prüfen.'); }
      if (location.hash !== '#editor') return;
      if (gut) { freigeschaltet = true; oeffneEditor(); } else betreteEditor('Der Code stimmt nicht. Versuche es noch einmal.');
    }],
    ['Abbrechen', zurueck, true]]);
  f.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('dknoepfe').firstChild.click(); } };
  f.focus();
}
async function oeffneEditor() {
  lauf = null; bewegungen = []; probe = false; editorOffen = true;
  $('start').hidden = $('anzeige').hidden = true; $('editor').hidden = false;
  if (!editor) {
    const { erstelleEditor } = await import('./editor.js?v=3');
    editor = erstelleEditor({
      wurzel: $('editor'), sammlung, dialog,
      spiele: (satz, nr) => { weckeTon(); inhalt = satz; probe = true; schliesseEditor(); starte(nr); },
      zumSpiel: () => { schliesseEditor(); ladeWahl(); if (location.hash) history.replaceState(null, '', '#'); zeigeMenue(); }
    });
  }
  editor.zeige();
}
function schliesseEditor() { editorOffen = false; $('editor').hidden = true; }
function folgeAdresse() {
  if (location.hash === '#editor') { if (!editorOffen && !probe) betreteEditor(); return; }
  if (editorOffen) schliesseEditor();
  probe = false; const direkt = sammlung.saetze.find(x => '#' + x.id === location.hash);
  if (direkt) inhalt = direkt; else ladeWahl();
  zeigeMenue();
}

// ---- Eingabe ----
$('welt').addEventListener('pointerdown', e => {
  if (lauf?.phase !== 'waehlen' || !e.isPrimary) return;
  const s = welt.getroffen(e.clientX, e.clientY, lauf.reihen[lauf.index].platten); if (s >= 0) waehle(s);
});
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'ArrowLeft') waehle(0); if (e.key === 'ArrowRight') waehle(1); });
$('zurueck').onclick = zeigeMenue;
$('ton').onclick = () => { tonAn = !tonAn; $('ton').textContent = tonAn ? 'Ton ist an' : 'Ton ist aus'; $('ton').setAttribute('aria-pressed', tonAn); };

// ---- Bildschleife ----
let letzte = 0;
function bild(ms) {
  requestAnimationFrame(bild);
  const echt = Math.min((ms - letzte) / 1000, 1), dt = Math.min(echt, 0.1); letzte = ms; // Uhr in Echtzeit, Bewegung begrenzt
  for (const b of [...bewegungen]) {
    if (!bewegungen.includes(b)) continue;
    b.t += dt; const p = Math.min(1, b.t / b.dauer); b.fn(p);
    if (p === 1) { bewegungen = bewegungen.filter(x => x !== b); b.fertig(); }
  }
  if (lauf) {
    // Die Uhr läuft nur beim Auswählen, und erst nach der freien Lesezeit
    if (lauf.phase === 'waehlen') {
      if (lauf.lesen > 0) lauf.lesen -= echt; else lauf.zeit += echt;
      if (zeitUm()) zeitAbgelaufen();
    }
    const grenze = lauf.level.zeitlimit, rest = grenze ? Math.max(0, grenze - gesamt()) : gesamt(), liest = lauf.phase === 'waehlen' && lauf.lesen > 0;
    $('zeit').textContent = zahl(rest);
    $('uhrtext').textContent = liest ? 'Lesezeit' : grenze ? 'Sekunden übrig' : 'Sekunden';
    $('uhr').className = liest ? 'liest' : grenze && rest < 10 ? 'knapp' : '';
  }
  if (!lauf) welt.figur.userData.arme(0.5 + Math.sin(ms / 400) * 0.25);
  if (!editorOffen) welt.zeichne(dt, ms / 1000);
}

try {
  const antwort = await fetch(INHALT, { cache: 'no-cache' }); if (!antwort.ok) throw new Error(`${INHALT}: ${antwort.status}`);
  sammlung = normalisiere(await antwort.json());
  if (!sammlung.saetze.length) { sammlung = null; throw new Error('Keine Aufgabensätze gefunden'); }
  ladeWahl();
  welt = erstelleWelt($('welt'));
  zeigeMenue(); folgeAdresse(); addEventListener('hashchange', folgeAdresse); requestAnimationFrame(bild);
} catch (f) {
  console.error(f);
  $('untertitel').textContent = inhalt ? 'Dieses Gerät kann die 3D-Ansicht nicht starten.' : 'Die Aufgaben konnten nicht geladen werden. Prüfe die Datei ' + INHALT + '.';
}
