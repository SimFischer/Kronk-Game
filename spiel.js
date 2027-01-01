// Spielregeln, Zeitmessung und Oberfläche. Die Aufgaben stehen in inhalte/aufgaben.json.
import { erstelleWelt } from './welt.js?v=6';
import { erstelleSpiele } from './spiele.js?v=6';
import { ladeModelle } from './modelle.js?v=6';
import { normalisiere, fuelle, klassen, codeStimmt, rundenPaare, SPIELE } from './aufgaben.js?v=6';

const INHALT = 'inhalte/aufgaben.json';
const $ = id => document.getElementById(id);
const zahl = s => s.toFixed(1).replace('.', ',');
const mische = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (tag, text, klasse) => { const e = document.createElement(tag); if (text) e.textContent = text; if (klasse) e.className = klasse; return e; };

let sammlung, inhalt, welt, spiele, lauf = null;
let editor = null, editorOffen = false, probe = false; // probe: Testspiel aus dem Editor

// ---- Bewegungen: laufen im Takt der Bildschleife, Abbruch leert die Liste ----
let bewegungen = [];
const bewege = (dauer, fn) => new Promise(fertig => bewegungen.push({ t: 0, dauer, fn, fertig }));
const warte = s => bewege(s, () => {});

// ---- Bestzeiten bleiben nur auf diesem Gerät ----
// Die Glasbrücke behält ihren alten Schlüssel, damit frühere Bestzeiten erhalten bleiben
const schluessel = (satz, i, spiel) => `glasbruecke:inhalte/${satz.id}.json:${i}${spiel === 'bruecke' ? '' : ':' + spiel}`;
const showSchluessel = show => `glasbruecke:show/${show.id}`;
const bestzeit = k => { try { const z = parseFloat(localStorage.getItem(k)); return z >= 0 ? z : null; } catch { return null; } };
const merke = (k, s) => { try { localStorage.setItem(k, s); } catch { /* privater Modus */ } };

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
// ---- Auswahl: Fach, Klasse, dann ganze Show oder ein einzelnes Spiel. Die letzte Wahl merkt sich das Gerät ----
const WAHL = 'glasbruecke:wahl';
const fachVon = s => s.fach || 'Weitere';
const inKlasse = (s, k) => !k || !klassen(s).length || klassen(s).includes(k);
const wahl = { fach: '', klasse: 0, modus: 'show', spiel: 'bruecke' };
const alleEintraege = () => [...sammlung.saetze, ...sammlung.shows];
const klassenIn = fach => [...new Set(alleEintraege().filter(s => fachVon(s) === fach).flatMap(klassen))].sort((a, b) => a - b);
const themen = () => sammlung.saetze.filter(s => fachVon(s) === wahl.fach && inKlasse(s, wahl.klasse));
function ladeWahl() {
  let w = {}; try { w = JSON.parse(localStorage.getItem(WAHL)) || {}; } catch { /* ohne gemerkte Wahl */ }
  inhalt = sammlung.saetze.find(s => s.id === w.id) || sammlung.saetze[0];
  if (w.modus === 'einzeln') wahl.modus = 'einzeln'; if (SPIELE[w.spiel]) wahl.spiel = w.spiel;
  wahl.fach = w.fach; wahl.klasse = w.klasse; ordneWahl();
}
// Sorgt dafür, dass Fach, Klasse und Thema zueinander passen
function ordneWahl() {
  const faecher = [...new Set(alleEintraege().map(fachVon))]; if (!faecher.includes(wahl.fach)) wahl.fach = fachVon(inhalt);
  const da = klassenIn(wahl.fach); if (!da.includes(wahl.klasse)) wahl.klasse = da[0] || 0;
  if (!themen().includes(inhalt) && themen().length) inhalt = themen()[0];
}
// Gibt es für eine Klasse keine eigene Show, entsteht eine aus den vorhandenen Themen
function showsFuer() {
  const s = sammlung.shows.filter(x => fachVon(x) === wahl.fach && inKlasse(x, wahl.klasse) && rundenVon(x).length); if (s.length || !themen().length) return s;
  const t = themen(); return [{ id: `auto-${wahl.fach}-${wahl.klasse}`, titel: 'Bunte Show', beschreibung: '', runden: Object.keys(SPIELE).map((spiel, i) => ({ spiel, thema: t[i % t.length].id, level: 0, aufgaben: 6 })) }];
}
function zeigeAuswahl() {
  const setze = neu => { const { inhalt: i, ...w } = neu; if (i) inhalt = i; Object.assign(wahl, w); ordneWahl(); try { localStorage.setItem(WAHL, JSON.stringify({ id: inhalt.id, ...wahl })); } catch { /* privater Modus */ } zeigeMenue(); };
  const reihe = (name, werte) => {
    const d = el('div', '', 'reihe'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); d.append(el('span', name));
    const k = el('div'); k.append(...werte.map(([text, an, neu]) => { const b = el('button', text, 'schlicht'); b.type = 'button'; b.setAttribute('aria-pressed', an); b.onclick = () => setze(neu); return b; })); d.append(k); return d;
  };
  const stufen = klassenIn(wahl.fach), einzeln = wahl.modus === 'einzeln';
  $('auswahl').replaceChildren(
    reihe('Fach', [...new Set(alleEintraege().map(fachVon))].map(f => [f, f === wahl.fach, { fach: f }])),
    ...(stufen.length ? [reihe('Klasse', stufen.map(k => [String(k), k === wahl.klasse, { klasse: k }]))] : []),
    reihe('Modus', [['Ganze Show', !einzeln, { modus: 'show' }], ['Einzeln üben', einzeln, { modus: 'einzeln' }]]),
    ...(einzeln ? [reihe('Thema', themen().map(s => [s.titel, s === inhalt, { inhalt: s }])), reihe('Spiel', Object.entries(SPIELE).map(([k, n]) => [n, k === wahl.spiel, { spiel: k }]))] : []));
}

const menueText = () => probe ? 'Zum Editor' : 'Menü';
function zeigeMenue() {
  lauf = null; bewegungen = []; $('antworten').replaceChildren();
  if (probe) { $('dialog').hidden = $('anzeige').hidden = true; $('meldung').classList.remove('an'); return oeffneEditor(); }
  $('dialog').hidden = $('anzeige').hidden = true; $('start').hidden = false; $('meldung').classList.remove('an'); $('vorlesen').textContent = '';
  welt.baueBruecke([4, 4]); spiele.stelle(-0.9, 0, 0.9); welt.figur.rotation.y = Math.PI * 0.8; welt.zeigeMenue(true);
  $('untertitel').textContent = inhalt.titel; $('zurueck').textContent = menueText();
  // Mit Direktlink (#kennung) sieht die Klasse nur dieses eine Thema oder diese eine Show
  const passt = x => '#' + x.id === location.hash, direktShow = sammlung.shows.find(passt), direkt = direktShow || sammlung.saetze.find(passt);
  $('auswahl').hidden = $('editorlink').hidden = !!direkt; $('untertitel').hidden = !direkt;
  if (direkt) $('untertitel').textContent = direkt.titel; else zeigeAuswahl();
  const karte = (titel, text, zeit, fn) => { const b = el('button'); b.type = 'button'; b.append(el('b', titel), el('span', text)); if (zeit !== null) b.append(el('em', `Bestzeit ${zahl(zeit)} s`)); b.onclick = fn; return b; };
  const shows = direktShow ? [direktShow] : !direkt && wahl.modus === 'show' ? showsFuer() : null;
  $('level').className = shows ? 'shows' : '';
  $('level').replaceChildren(...(shows
    ? shows.map(x => karte(x.titel, rundenVon(x).map(y => SPIELE[y.spiel]).join(' · '), bestzeit(showSchluessel(x)), () => starteShow(x)))
    : inhalt.level.map((l, i) => karte(l.name, l.beschreibung, bestzeit(schluessel(inhalt, i, wahl.spiel)), () => starteLevel(inhalt, i, wahl.spiel)))));
}

// ---- Ablauf: Ein Programm besteht aus Runden. Einzeln üben ist ein Programm mit einer Runde ----
const rundenVon = (show, saetze = sammlung.saetze) => show.runden.map(x => { const satz = saetze.find(s => s.id === x.thema); return satz && { spiel: x.spiel, satz, paare: rundenPaare(satz, x.level), anzahl: x.aufgaben, limit: 0 }; }).filter(x => x?.paare.length);
function starteLevel(satz, i, spiel) {
  const l = satz.level[i], naechstes = satz.level[i + 1];
  starteRunde({ titel: l.name, schluessel: schluessel(satz, i, spiel), nochmal: () => starteLevel(satz, i, spiel), weiter: naechstes && !probe && [naechstes.name, () => starteLevel(satz, i + 1, spiel)], ergebnisse: [], runden: [{ spiel, satz, paare: rundenPaare(satz, i + 1), anzahl: l.reihen, limit: l.zeitlimit }] }, 0);
}
function starteShow(show, saetze) {
  starteRunde({ titel: show.titel, show: true, schluessel: showSchluessel(show), nochmal: () => starteShow(show, saetze), ergebnisse: [], runden: rundenVon(show, saetze) }, 0);
}
function starteRunde(programm, nr) {
  const runde = programm.runden[nr], art = spiele[runde.spiel];
  bewegungen = [];
  const plaetze = art.plaetze === 3 && runde.paare.some(p => p.falsch2) ? 3 : 2;
  lauf = { programm, nr, runde, art, plaetze, satz: runde.satz, n: runde.anzahl, bild: art.baue(runde.anzahl, plaetze), stapel: [], wieder: null, letztes: null, index: 0, zeit: 0, strafen: 0, lesen: 0, frist: 0, stuerze: 0, fehler: new Map(), phase: 'warten' };
  welt.zeigeMenue(false);
  $('start').hidden = $('dialog').hidden = true; $('anzeige').hidden = false; $('zurueck').textContent = menueText(); $('antworten').replaceChildren();
  $('fortschritt').replaceChildren(...Array.from({ length: lauf.n }, () => el('i')));
  $('runde').textContent = programm.show ? `Runde ${nr + 1} von ${programm.runden.length}: ${SPIELE[runde.spiel]}` : ''; $('auftrag').textContent = ''; $('frage').textContent = runde.satz.titel;
  $('level').querySelectorAll('button').forEach(k => k.blur());
  const los = () => { zeigeAufgabe(); melde(art.tipp, 3); };
  if (!programm.show) return los();
  dialog(SPIELE[runde.spiel], [el('p', `Runde ${nr + 1} von ${programm.runden.length}`), wortkasten(runde.satz.titel, '', runde.satz.aufgabe, true), el('p', art.regel)], [['Los geht’s', los]]);
}
// Zieht die nächste Aufgabe. Eine verpatzte kommt nach einer anderen Aufgabe noch einmal dran
function ziehe() {
  const l = lauf;
  if (l.wieder && l.wieder.warten-- <= 0) { const p = l.wieder.paar; l.wieder = null; return p; }
  if (!l.stapel.length) l.stapel = mische(l.runde.paare);
  const meide = p => l.runde.paare.length > 2 && (p === l.letztes || p === l.wieder?.paar);
  const i = l.stapel.findLastIndex(p => !meide(p)); return i < 0 ? mische(l.runde.paare.filter(p => !meide(p)))[0] : l.stapel.splice(i, 1)[0];
}
function zeigeAufgabe() {
  const l = lauf, p = l.letztes = l.paar = ziehe(), falsche = [p.falsch, p.falsch2].filter(Boolean).map(text => ({ text }));
  const o = mische([{ text: p.richtig, gut: true }, ...(l.plaetze === 3 ? falsche : mische(falsche).slice(0, 1))]);
  while (o.length < l.plaetze) o.splice(Math.floor(Math.random() * (o.length + 1)), 0, null);
  l.antworten = o; l.richtig = o.findIndex(x => x?.gut); l.bild.zeige(l.index, o);
  $('auftrag').textContent = p.frage ? l.satz.aufgabe : ''; $('frage').textContent = p.frage || l.satz.aufgabe;
  const orte = o.length === 3 ? ['Links', 'Mitte', 'Rechts'] : ['Links', 'Rechts'];
  $('vorlesen').textContent = (p.frage ? p.frage + ' ' : '') + o.map((x, k) => x && `${orte[k]}: ${x.text}.`).filter(Boolean).join(' ');
  // Auf schmalen Handys stehen die Antworten zusätzlich groß unten
  $('antworten').replaceChildren(...o.map((x, k) => { if (!x) return null; const b = el('button', x.text, 'schlicht'); b.type = 'button'; b.onclick = () => waehle(k); return b; }).filter(Boolean));
  [...$('fortschritt').children].forEach((i, n) => i.classList.toggle('ok', n < l.index));
  l.lesen = l.satz.lesezeit + p.frage.length * 0.06; l.frist = l.art.frist || 0; // ganze Sätze bekommen mehr Lesezeit
  l.phase = 'waehlen';
}
async function waehle(k) { // k = -1: Frist abgelaufen
  if (lauf?.phase !== 'waehlen' || (k >= 0 && !lauf.antworten[k])) return;
  const l = lauf, p = l.paar, loesung = p.richtigLoesung || p.richtig; l.phase = 'springen'; $('antworten').replaceChildren();
  if (k === l.richtig) {
    await l.bild.gut(l.index, k, loesung, () => { melde(fuelle(p)); [...$('fortschritt').children][l.index]?.classList.add('ok'); });
    if (++l.index === l.n) return ziel();
    return zeigeAufgabe();
  }
  l.stuerze++; l.strafen += l.satz.zeitstrafe; l.fehler.set(p, (l.fehler.get(p) || 0) + 1);
  await l.bild.schlecht(l.index, k, l.richtig, loesung);
  if (zeitUm()) return zeitAbgelaufen();
  const gewaehlt = l.antworten[k]?.text;
  dialog(k < 0 ? 'Zu langsam!' : l.art.sturz, [
    ...(gewaehlt ? [wortkasten(gewaehlt, gewaehlt === p.falsch ? p.falschLoesung : '', l.satz.erklaerungFalsch, false)] : []),
    wortkasten(p.richtig, p.richtigLoesung, l.satz.erklaerungRichtig, true),
    ...(p.frage ? [el('p', fuelle(p))] : []), ...(p.hinweis ? [el('p', p.hinweis)] : []),
    el('p', `${l.satz.zeitstrafe} Strafsekunden`)
  ], [['Weiter', () => { l.wieder = { paar: p, warten: 1 }; l.index = l.bild.zurueck(l.index); zeigeAufgabe(); }]]);
}
const gesamt = () => lauf.zeit + lauf.strafen;
const zeitUm = () => lauf.runde.limit > 0 && gesamt() >= lauf.runde.limit;
const vorher = () => lauf.programm.ergebnisse.slice(0, lauf.nr).reduce((a, e) => a + e.zeit, 0);
function uebungsliste(fehler) {
  const alle = new Map(fehler.flatMap(f => [...f])); if (!alle.size) return [el('p', 'Kein einziger Fehler!')];
  const u = el('ul', '', 'ueben'); alle.forEach((_, p) => u.append(el('li', fuelle(p)), ...(p.falschLoesung ? [el('li', `${p.falsch} → ${p.falschLoesung}`)] : [])));
  return [el('p', 'Das solltest du noch üben:'), u];
}
function zeitAbgelaufen() {
  const { programm, index, n, fehler } = lauf; lauf.phase = 'ende'; $('antworten').replaceChildren();
  dialog('Die Zeit ist um', [el('p', `Du hast ${index} von ${n} Aufgaben geschafft.`), ...(fehler.size ? uebungsliste([fehler]) : [])], [['Noch einmal', programm.nochmal], [menueText(), zeigeMenue, true]]);
}
function werte(liste) { const w = el('div', '', 'werte'); liste.forEach(([a, b]) => { const d = el('div'); d.append(el('strong', a), el('span', b)); w.append(d); }); return w; }
async function ziel() {
  const l = lauf, { programm } = l; l.phase = 'ende';
  const s = Math.round(gesamt() * 10) / 10; programm.ergebnisse[l.nr] = { spiel: l.runde.spiel, zeit: s, stuerze: l.stuerze, fehler: l.fehler };
  const fertig = l.nr === programm.runden.length - 1, summe = Math.round(programm.ergebnisse.reduce((a, e) => a + e.zeit, 0) * 10) / 10;
  welt.zeigeZiel(l.bild.ziel); welt.konfetti(l.bild.ziel.z, l.bild.ziel.y);
  const f = welt.figur, u = f.userData, y = l.bild.ziel.y;
  await bewege(fertig ? 2 : 1.3, p => { f.position.y = y + Math.abs(Math.sin(p * Math.PI * 3)) * 0.9; f.rotation.y = p * Math.PI * 2; u.arme(2.6); });
  if (!fertig) return dialog('Runde geschafft!', [werte([[`${zahl(s)} s`, 'Diese Runde'], [`${zahl(summe)} s`, 'Gesamtzeit']]), el('p', `Als Nächstes: ${SPIELE[programm.runden[l.nr + 1].spiel]}`)], [['Nächste Runde', () => starteRunde(programm, l.nr + 1)]]);
  const alt = bestzeit(programm.schluessel), rekord = alt === null || summe < alt; if (rekord && !probe) merke(programm.schluessel, summe);
  const stuerze = programm.ergebnisse.reduce((a, e) => a + e.stuerze, 0), teile = [werte([[`${zahl(summe)} s`, rekord ? 'Neue Bestzeit' : `Bestzeit ${zahl(alt)} s`], [String(stuerze), 'Fehler']])];
  if (programm.show) { const t = el('ol', '', 'runden'); programm.ergebnisse.forEach(e => { const z = el('li'); z.append(el('span', SPIELE[e.spiel]), el('strong', `${zahl(e.zeit)} s`)); t.append(z); }); teile.push(t); }
  dialog(programm.show ? 'Show geschafft!' : 'Geschafft!', [...teile, ...uebungsliste(programm.ergebnisse.map(e => e.fehler))],
    [...(programm.weiter ? [programm.weiter] : []), ['Noch einmal', programm.nochmal, !!programm.weiter], [menueText(), zeigeMenue, true]]);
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
    const { erstelleEditor } = await import('./editor.js?v=6');
    editor = erstelleEditor({
      wurzel: $('editor'), sammlung, dialog,
      spiele: (satz, nr, spiel) => { probe = true; schliesseEditor(); starteLevel(satz, nr, spiel); },
      spieleShow: (show, saetze) => { probe = true; schliesseEditor(); starteShow(show, saetze); },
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
  ladeWahl(); if (direkt) inhalt = direkt;
  zeigeMenue();
}

// ---- Eingabe ----
$('welt').addEventListener('pointerdown', e => {
  if (lauf?.phase !== 'waehlen' || !e.isPrimary) return;
  const k = welt.getroffen(e.clientX, e.clientY, lauf.bild.treffer); if (k >= 0) waehle(k);
});
addEventListener('keydown', e => {
  if (e.repeat || lauf?.phase !== 'waehlen') return; const letzter = lauf.plaetze - 1;
  const k = { ArrowLeft: 0, ArrowRight: letzter, ArrowUp: letzter === 2 ? 1 : undefined, 1: 0, 2: 1, 3: 2 }[e.key]; if (k !== undefined) { e.preventDefault(); waehle(k); }
});
$('zurueck').onclick = zeigeMenue;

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
    // Die Uhr läuft nur beim Auswählen, beim Üben erst nach der freien Lesezeit
    if (lauf.phase === 'waehlen') {
      const liest = lauf.lesen > 0, show = lauf.programm.show; if (liest) lauf.lesen -= echt;
      if (!liest || show) lauf.zeit += echt; // in der Show zählt jede Sekunde, sonst hätten alle Schnellen 0,0 s
      if (zeitUm()) zeitAbgelaufen();
      else if (lauf.art.frist) { if (!liest) lauf.frist -= echt; lauf.bild.takt(dt, Math.max(0, lauf.frist / lauf.art.frist)); if (lauf.frist <= 0) waehle(-1); }
      else lauf.bild.takt?.(dt);
    }
    const grenze = lauf.runde.limit, rest = grenze ? Math.max(0, grenze - gesamt()) : gesamt() + vorher(), liest = !lauf.programm.show && lauf.phase === 'waehlen' && lauf.lesen > 0;
    $('zeit').textContent = zahl(rest);
    $('uhrtext').textContent = liest ? 'Lesezeit' : grenze ? 'Sekunden übrig' : lauf.programm.show ? 'Gesamtzeit' : 'Sekunden';
    $('uhr').className = liest ? 'liest' : grenze && rest < 10 ? 'knapp' : '';
  }
  if (!lauf) welt.figur.userData.arme(0.5 + Math.sin(ms / 400) * 0.25);
  if (!editorOffen) welt.zeichne(dt, ms / 1000);
}

try {
  const [antwort, modelle] = await Promise.all([fetch(INHALT, { cache: 'no-cache' }), ladeModelle('modelle/', '?v=6').catch(f => { console.warn('Modelle fehlen', f); return {}; })]); if (!antwort.ok) throw new Error(`${INHALT}: ${antwort.status}`);
  sammlung = normalisiere(await antwort.json());
  if (!sammlung.saetze.length) { sammlung = null; throw new Error('Keine Aufgabensätze gefunden'); }
  ladeWahl();
  welt = erstelleWelt($('welt'), modelle);
  spiele = erstelleSpiele({ welt, bewege, warte, melde });
  zeigeMenue(); folgeAdresse(); addEventListener('hashchange', folgeAdresse); requestAnimationFrame(bild);
} catch (f) {
  console.error(f);
  $('untertitel').textContent = inhalt ? 'Dieses Gerät kann die 3D-Ansicht nicht starten.' : 'Die Aufgaben konnten nicht geladen werden. Prüfe die Datei ' + INHALT + '.';
}
