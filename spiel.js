// Spielregeln, Zeitmessung und Oberfläche. Die Aufgaben stehen in inhalte/aufgaben.json.
import { erstelleWelt } from './welt.js?v=7';
import { erstelleSpiele } from './spiele.js?v=7';
import { ladeModelle } from './modelle.js?v=7';
import { normalisiere, fuelle, klassen, codeStimmt, rundenPaare, SPIELE } from './aufgaben.js?v=7';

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
// Zeichen der vier Spiele: fester Text, keine fremden Daten
const ZEICHEN = {
  bruecke: ['#1fc8db', '<path d="M6 50 24 12h6L20 50z" fill="#fff"/><path d="M58 50 40 12h-6l10 38z" fill="#fff"/><path d="M24 14h16l2 7H22zM20 26h24l2 9H17zM15 40h34l3 10H11z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/>'],
  tueren: ['#ff8a2b', '<path d="M8 56V16h6v5h6v-5h7v5h10v-5h7v5h6v-5h6v40z" fill="#fff0cf" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M20 56V40a12 12 0 0 1 24 0v16z" fill="#ff3d7f" stroke="#1c2350" stroke-width="3"/><circle cx="38" cy="45" r="2.6" fill="#ffd02e"/>'],
  inseln: ['#ff6fa3', '<path d="M32 6 54 18v20L32 50 10 38V18z" fill="#d8f8ff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M10 38v8l22 12 22-12v-8L32 50z" fill="#3aa9ee" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="m32 28-9-8m9 8 11-6m-11 6-4 12m4-12 9 7" fill="none" stroke="#1767b3" stroke-width="3.4" stroke-linecap="round"/>'],
  turm: ['#8d5fe8', '<path d="m32 4 13 15h-8v14H27V19h-8z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M12 46 9 59m43-13 3 13M25 50l-2 9m16-9 2 9" stroke="#1c2350" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="44" rx="25" ry="8" fill="#ff3d7f" stroke="#1c2350" stroke-width="3"/><ellipse cx="32" cy="44" rx="16" ry="4" fill="#fff"/>']
};
function marke(spiel) { const m = el('span', '', 'marke'); m.style.setProperty('--farbe', ZEICHEN[spiel][0]); m.innerHTML = `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">${ZEICHEN[spiel][1]}</svg>`; return m; }
let rufEnde;
function rufe(text, s = 0.9) { clearTimeout(rufEnde); $('ruf').replaceChildren(el('span', text, text.length > 4 ? 'band' + (text === 'Geschafft!' ? '' : ' schlecht') : '')); rufEnde = setTimeout(() => $('ruf').replaceChildren(), s * 1000); }
let meldungEnde;
function melde(text, s = 1.8) { $('meldung').textContent = text; $('meldung').classList.add('an'); clearTimeout(meldungEnde); meldungEnde = setTimeout(() => $('meldung').classList.remove('an'), s * 1000); }
function dialog(titel, teile, knoepfe, art = '') {
  $('dialog').className = 'schirm ' + art; // 'unten': Rückmeldung am Rand, das Spielfeld bleibt sichtbar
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
const wahl = { fach: '', klasse: 0, spiel: 'bruecke' };
const alleEintraege = () => [...sammlung.saetze, ...sammlung.shows];
const klassenIn = fach => [...new Set(alleEintraege().filter(s => fachVon(s) === fach).flatMap(klassen))].sort((a, b) => a - b);
const themen = () => sammlung.saetze.filter(s => fachVon(s) === wahl.fach && inKlasse(s, wahl.klasse));
function ladeWahl() {
  let w = {}; try { w = JSON.parse(localStorage.getItem(WAHL)) || {}; } catch { /* ohne gemerkte Wahl */ }
  inhalt = sammlung.saetze.find(s => s.id === w.id) || sammlung.saetze[0];
  if (SPIELE[w.spiel]) wahl.spiel = w.spiel;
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
function setzeWahl({ inhalt: i, ...w }) { if (i) inhalt = i; Object.assign(wahl, w); ordneWahl(); try { localStorage.setItem(WAHL, JSON.stringify({ id: inhalt.id, ...wahl })); } catch { /* privater Modus */ } }
function chips(werte, fn) { const d = el('div', '', 'chips'); d.append(...werte.map(([text, an, wert]) => { const b = el('button', text, 'schlicht'); b.type = 'button'; b.setAttribute('aria-pressed', an); b.onclick = () => fn(wert); return b; })); return d; }
function waehleKlasse() {
  const reihe = (name, kinder) => { const d = el('div', '', 'reihe'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); d.append(el('span', name), kinder); return d; };
  const neu = w => { setzeWahl(w); zeigeMenue(); waehleKlasse(); }, stufen = klassenIn(wahl.fach);
  dialog('Wer spielt?', [reihe('Fach', chips([...new Set(alleEintraege().map(fachVon))].map(f => [f, f === wahl.fach, { fach: f }]), neu)), ...(stufen.length ? [reihe('Klasse', chips(stufen.map(k => [String(k), k === wahl.klasse, { klasse: k }]), neu))] : [])], [['Fertig', () => {}]]);
}
let showNr = 0;
function zeigePult(shows) {
  const show = shows[showNr] || shows[showNr = 0]; $('pult').hidden = $('spielen').hidden = !show; $('rekord').replaceChildren(); if (!show) return;
  const zeit = bestzeit(showSchluessel(show)), strecke = el('ol', '', 'strecke'); strecke.setAttribute('aria-label', 'Runden');
  rundenVon(show).forEach(x => { const li = el('li'); li.append(marke(x.spiel), SPIELE[x.spiel]); strecke.append(li); });
  if (zeit !== null) $('rekord').append('Bestzeit ', el('b', `${zahl(zeit)} s`));
  $('pult').replaceChildren(el('h2', show.titel), ...(shows.length > 1 ? [chips(shows.map((x, i) => [x.titel, i === showNr, i]), i => { showNr = i; zeigePult(shows); })] : []), strecke);
  $('spielen').onclick = () => starteShow(show);
}
function zeigeOrt(ueben) { $('ort').textContent = ueben ? 'Einzeln üben' : 'Lobby'; $('uebenknopf').setAttribute('aria-current', ueben); $('showknopf').setAttribute('aria-current', !ueben); $('rekord').hidden = ueben; }
// Einzeln üben: erst das Spiel antippen, dann Thema und Level
function zeigeUeben(nur) {
  $('start').hidden = true; $('ueben').hidden = false; $('ueben').classList.toggle('direkt', !!nur); zeigeOrt(true);
  $('spielwahl').replaceChildren(...Object.entries(SPIELE).map(([k, n]) => { const b = el('button'); b.type = 'button'; b.append(el('b', n), marke(k)); b.setAttribute('aria-pressed', k === wahl.spiel); b.onclick = () => { setzeWahl({ spiel: k }); zeigeUeben(nur); }; return b; }));
  $('themenliste').replaceChildren(...(nur ? [nur] : themen()).map(s => {
    const d = el('div', '', 'thema tafel'), t = el('div'), c = el('div', '', 'chips'); t.append(el('h3', s.titel), el('p', s.aufgabe));
    c.append(...s.level.map((l, i) => { const b = el('button', l.name), z = bestzeit(schluessel(s, i, wahl.spiel)); b.type = 'button'; b.title = l.beschreibung; if (z !== null) b.append(el('small', `${zahl(z)} s`)); b.onclick = () => { ausUeben = true; if (!nur) setzeWahl({ inhalt: s }); starteLevel(s, i, wahl.spiel); }; return b; }));
    d.append(t, c); return d;
  }));
}
let ausUeben = false; // nach dem Üben geht es zurück zur Übungsauswahl

const menueText = () => probe ? 'Zum Editor' : 'Menü';
function zeigeMenue() {
  lauf = demo = null; bewegungen = []; $('antworten').replaceChildren();
  if (probe) { $('dialog').hidden = $('anzeige').hidden = $('ansage').hidden = true; $('meldung').classList.remove('an'); return oeffneEditor(); }
  $('dialog').hidden = $('anzeige').hidden = true; $('start').hidden = false; $('meldung').classList.remove('an'); $('vorlesen').textContent = '';
  $('ansage').hidden = $('ueben').hidden = true; $('ruf').replaceChildren();
  spiele.lobby(); welt.zeigeMenue(true); zeigeOrt(false);
  $('untertitel').textContent = 'Die Lernshow'; $('zurueck').textContent = menueText();
  // Mit Direktlink (#kennung) sieht die Klasse nur dieses eine Thema oder diese eine Show
  const passt = x => '#' + x.id === location.hash, direktShow = sammlung.shows.find(passt), direktThema = sammlung.saetze.find(passt);
  $('klassenwahl').hidden = $('leiste').hidden = !!(direktShow || direktThema);
  $('klassenwahl').replaceChildren(`${wahl.fach}${wahl.klasse ? `, Klasse ${wahl.klasse}` : ''}`, el('small', 'Klasse wechseln'));
  if (direktThema) return zeigeUeben(direktThema);
  zeigePult(direktShow ? [direktShow] : showsFuer());
  if (ausUeben) { ausUeben = false; zeigeUeben(); }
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
// „So wird gespielt“: kommt vor jeder Runde der Show, beim Üben nur beim ersten Mal. Im Bild läuft das echte Spiel als Vorführung
let demo = null; const gesehen = new Set();
function starteRunde(programm, nr) {
  const runde = programm.runden[nr], art = spiele[runde.spiel], name = SPIELE[runde.spiel];
  lauf = null; bewegungen = []; $('leiste').hidden = $('start').hidden = $('ueben').hidden = $('dialog').hidden = $('anzeige').hidden = true; $('ruf').replaceChildren(); $('meldung').classList.remove('an'); $('vorlesen').textContent = '';
  if (!programm.show && gesehen.has(runde.spiel)) return beginne(programm, nr);
  gesehen.add(runde.spiel); welt.zeigeMenue(false);
  const titel = el('h2', name, 'name gross'), bild = el('canvas'), text = el('div', '', 'text'), liste = el('ol'), aufgabe = el('p', '', 'aufgabe'), fuss = el('footer'), menue = el('button', menueText(), 'schlicht'), los = el('button', 'Bereit!', 'los');
  titel.id = 'atitel'; bild.id = 'vorschau'; bild.width = 960; bild.height = 600; bild.setAttribute('role', 'img'); bild.setAttribute('aria-label', `Vorführung: ${name}`);
  liste.append(...art.schritte.map(x => el('li', x))); aufgabe.append(el('b', runde.satz.titel), `${runde.satz.aufgabe} Jeder Fehler kostet ${runde.satz.zeitstrafe} Sekunden.`);
  text.append(el('h3', 'So wird gespielt', 'gross'), liste, aufgabe); menue.type = los.type = 'button'; menue.onclick = zeigeMenue; los.onclick = () => beginne(programm, nr); fuss.append(menue, los);
  $('ansage').replaceChildren(titel, ...(programm.show ? [el('p', `Runde ${nr + 1} von ${programm.runden.length}`, 'rundennr')] : []), bild, text, fuss);
  $('ansage').hidden = false; $('ansage').scrollTop = 0; los.focus({ preventScroll: true }); fuehreVor(art, bild.getContext('2d'));
}
// Erst eine richtige, dann eine falsche Antwort. Ein Abbruch leert die Bewegungen, damit endet auch diese Schleife
async function fuehreVor(art, stift) {
  for (;;) {
    const spiel = art.baue(2, art.plaetze), d = demo = { spiel, stift, entscheide: null };
    for (const [i, ok] of [true, false].entries()) {
      const g = art.plaetze === 6 ? 2 : i, o = Array.from({ length: art.plaetze }, (_, k) => { const gut = art.plaetze === 6 ? k % 2 === 0 : k === g; return { text: gut ? 'richtig' : 'falsch', gut }; }), k = ok ? g : art.plaetze === 6 ? 3 : 0;
      spiel.zeige(i, o); await warte(1.2);
      if (spiel.laufe) { spiel.laufe(k); await new Promise(fertig => { d.entscheide = fertig; }); d.entscheide = null; }
      if (ok) await spiel.gut(i, k, 'richtig', () => {}); else await spiel.schlecht(i, k, g, 'richtig');
    }
    await warte(0.8);
  }
}
async function beginne(programm, nr) {
  const runde = programm.runden[nr], art = spiele[runde.spiel];
  demo = null; bewegungen = []; $('ansage').hidden = true;
  const plaetze = art.plaetze === 6 ? 6 : art.plaetze === 3 && runde.paare.some(p => p.falsch2) ? 3 : 2;
  lauf = { programm, nr, runde, art, plaetze, satz: runde.satz, n: runde.anzahl, bild: art.baue(runde.anzahl, plaetze), stapel: [], wieder: null, letztes: null, index: 0, zeit: 0, strafen: 0, lesen: 0, frist: 0, stuerze: 0, fehler: new Map(), phase: 'warten' };
  welt.zeigeMenue(false);
  $('anzeige').hidden = false; $('zurueck').textContent = menueText(); $('antworten').replaceChildren();
  $('fortschritt').replaceChildren(...Array.from({ length: lauf.n }, () => el('i')));
  $('runde').textContent = programm.show ? `Runde ${nr + 1} von ${programm.runden.length}: ${SPIELE[runde.spiel]}` : SPIELE[runde.spiel]; $('auftrag').textContent = ''; $('frage').textContent = runde.satz.titel;
  document.activeElement?.blur?.();
  for (const x of programm.show ? ['3', '2', '1'] : []) { rufe(x, 0.7); await warte(0.6); }
  rufe('Los!', 0.8); zeigeAufgabe(); melde(art.tipp, 3);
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
  const o = l.plaetze === 6 ? eisfeld(p) : mische([{ text: p.richtig, gut: true }, ...(l.plaetze === 3 ? falsche : mische(falsche).slice(0, 1))]);
  while (o.length < l.plaetze) o.splice(Math.floor(Math.random() * (o.length + 1)), 0, null);
  l.antworten = o; l.richtig = o.findIndex(x => x?.gut); l.bild.zeige(l.index, o);
  $('auftrag').textContent = p.frage ? l.satz.aufgabe : ''; $('frage').textContent = p.frage || l.satz.aufgabe;
  const orte = o.length === 6 ? o.map((_, k) => `Scholle ${k + 1}`) : o.length === 3 ? ['Links', 'Mitte', 'Rechts'] : ['Links', 'Rechts'];
  $('vorlesen').textContent = (p.frage ? p.frage + ' ' : '') + o.map((x, k) => x && `${orte[k]}: ${x.text}.`).filter(Boolean).join(' ');
  // Auf schmalen Handys stehen die Antworten zusätzlich groß unten
  $('antworten').replaceChildren(...(o.length === 6 ? [] : o).map((x, k) => { if (!x) return null; const b = el('button', x.text, 'schlicht'); b.type = 'button'; b.onclick = () => waehle(k); return b; }).filter(Boolean));
  [...$('fortschritt').children].forEach((i, n) => i.classList.toggle('ok', n < l.index));
  l.lesen = l.satz.lesezeit + p.frage.length * 0.06; l.frist = l.art.frist || 0; // ganze Sätze bekommen mehr Lesezeit
  l.phase = 'waehlen';
}
// Sechs Schollen: ohne eigene Frage drei richtige und drei falsche Wörter aus verschiedenen Aufgaben, sonst zwei richtige und vier falsche
function eisfeld(p) {
  const r = x => ({ text: x.richtig, loesung: x.richtigLoesung, gut: true, paar: x }), f = (x, text = x.falsch) => ({ text, paar: x }), da = new Set([p.richtig, p.falsch]);
  const mehr = p.frage ? [] : mische(lauf.runde.paare).filter(x => x !== p && !x.frage && ![x.richtig, x.falsch].some(t => da.has(t)) && da.add(x.richtig) && da.add(x.falsch)).slice(0, 2);
  if (mehr.length === 2) return mische([p, ...mehr].flatMap(x => [r(x), f(x)]));
  const g = p.falsch2 || p.falsch; return mische([r(p), r(p), f(p), f(p, g), f(p), f(p, g)]);
}
async function waehle(k) { // k = -1: Frist abgelaufen
  if (lauf?.phase !== 'waehlen' || (k >= 0 && !lauf.antworten[k])) return;
  const l = lauf, p = l.paar, loesung = p.richtigLoesung || p.richtig, gewaehlt = l.antworten[k]; l.phase = 'springen'; $('antworten').replaceChildren();
  if (gewaehlt?.gut) {
    await l.bild.gut(l.index, k, loesung, () => { melde(fuelle(gewaehlt.paar || p)); [...$('fortschritt').children][l.index]?.classList.add('ok'); });
    if (++l.index === l.n) return ziel();
    return zeigeAufgabe();
  }
  const q = gewaehlt?.paar || p; // auf dem Eis kann ein Wort aus einer anderen Aufgabe stammen
  l.stuerze++; l.strafen += l.satz.zeitstrafe; l.fehler.set(q, (l.fehler.get(q) || 0) + 1);
  const ruf = k < 0 && l.frist <= 0 ? 'Zu langsam!' : l.art.sturz; setTimeout(() => lauf === l && rufe(ruf, 1.1), 900);
  await l.bild.schlecht(l.index, k, l.richtig, loesung);
  if (zeitUm()) return zeitAbgelaufen();
  const paarung = el('div', '', 'paarung'); paarung.append(
    ...(gewaehlt ? [wortkasten(gewaehlt.text, gewaehlt.text === q.falsch ? q.falschLoesung : '', l.satz.erklaerungFalsch, false)] : []),
    wortkasten(q.richtig, q.richtigLoesung, l.satz.erklaerungRichtig, true));
  dialog(ruf, [paarung,
    ...(q.frage ? [el('p', fuelle(q))] : []), ...(q.hinweis ? [el('p', q.hinweis)] : []),
    el('p', `${l.satz.zeitstrafe} Strafsekunden`)
  ], [['Weiter', () => { l.wieder = { paar: q, warten: 1 }; l.index = l.bild.zurueck(l.index); zeigeAufgabe(); }]], 'unten');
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
  rufe('Geschafft!', fertig ? 1.9 : 1.2); welt.zeigeZiel(l.bild.ziel); welt.konfetti(l.bild.ziel.z, l.bild.ziel.y);
  const f = welt.figur, u = f.userData, y = l.bild.ziel.y;
  await bewege(fertig ? 2 : 1.3, p => { f.position.y = y + Math.abs(Math.sin(p * Math.PI * 3)) * 0.9; f.rotation.y = p * Math.PI * 2; u.arme(2.6); });
  if (!fertig) return dialog('Runde geschafft!', [werte([[`${zahl(s)} s`, 'Diese Runde'], [`${zahl(summe)} s`, 'Gesamtzeit']]), el('p', `Als Nächstes: ${SPIELE[programm.runden[l.nr + 1].spiel]}`)], [['Nächste Runde', () => starteRunde(programm, l.nr + 1)]]);
  const alt = bestzeit(programm.schluessel), rekord = alt === null || summe < alt; if (rekord && !probe) merke(programm.schluessel, summe);
  const stuerze = programm.ergebnisse.reduce((a, e) => a + e.stuerze, 0), teile = [werte([[`${zahl(summe)} s`, rekord ? 'Neue Bestzeit' : `Bestzeit ${zahl(alt)} s`], [String(stuerze), 'Fehler']])];
  if (programm.show) { const t = el('ol', '', 'runden'); programm.ergebnisse.forEach(e => { const z = el('li'); z.append(marke(e.spiel), SPIELE[e.spiel], el('strong', `${zahl(e.zeit)} s`)); t.append(z); }); teile.push(t); }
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
  lauf = demo = null; bewegungen = []; probe = false; editorOffen = true; $('leiste').hidden = true;
  $('start').hidden = $('ueben').hidden = $('ansage').hidden = $('anzeige').hidden = true; $('editor').hidden = false;
  if (!editor) {
    const { erstelleEditor } = await import('./editor.js?v=7');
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
  const k = welt.getroffen(e.clientX, e.clientY, lauf.bild.treffer); if (k >= 0) lauf.bild.tippe ? lauf.bild.tippe(k) : waehle(k);
});
addEventListener('keydown', e => {
  if (e.repeat || lauf?.phase !== 'waehlen') return; const letzter = lauf.plaetze - 1;
  if (lauf.bild.tippe) { // freies Laufen: Pfeile bewegen, Zahlen laufen zur Scholle
    const pfeil = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0.2, -1], ArrowDown: [-0.2, 1] }[e.key]; if (pfeil) { e.preventDefault(); lauf.bild.pfeil(...pfeil); } else if (e.key >= 1 && e.key <= 6) lauf.bild.laufe(e.key - 1); return;
  }
  const k = { ArrowLeft: 0, ArrowRight: letzter, ArrowUp: letzter === 2 ? 1 : undefined, 1: 0, 2: 1, 3: 2 }[e.key]; if (k !== undefined) { e.preventDefault(); waehle(k); }
});
$('zurueck').onclick = zeigeMenue;
$('klassenwahl').onclick = waehleKlasse; $('uebenknopf').onclick = () => zeigeUeben(); $('showknopf').onclick = zeigeMenue;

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
      else if (lauf.art.frist) { if (!liest) lauf.frist -= echt; lauf.bild.takt(dt, Math.max(0, lauf.frist / lauf.art.frist), waehle); if (lauf?.frist <= 0) waehle(lauf.bild.stand()); }
      else lauf.bild.takt?.(dt);
    }
    const grenze = lauf.runde.limit, rest = grenze ? Math.max(0, grenze - gesamt()) : gesamt() + vorher(), liest = !lauf.programm.show && lauf.phase === 'waehlen' && lauf.lesen > 0;
    $('zeit').textContent = zahl(rest);
    $('uhrtext').textContent = liest ? 'Lesezeit' : grenze ? 'Sekunden übrig' : lauf.programm.show ? 'Gesamtzeit' : 'Sekunden';
    $('uhr').className = 'reiter-s ' + (liest ? 'liest' : grenze && rest < 10 ? 'knapp' : '');
  }
  if (demo) { const d = demo; if (d.entscheide) d.spiel.takt(dt, 1, k => d.entscheide?.(k)); else if (!d.spiel.laufe) d.spiel.takt?.(dt, 1); } else if (!lauf) spiele.lobbyTakt(ms / 1000);
  if (!editorOffen) welt.zeichne(dt, ms / 1000);
  if (demo) { const c = $('welt'), z = demo.stift, f = Math.min(c.width / 960, c.height / 600); z.drawImage(c, (c.width - 960 * f) / 2, (c.height - 600 * f) / 2, 960 * f, 600 * f, 0, 0, 960, 600); }
}

try {
  const [antwort, modelle] = await Promise.all([fetch(INHALT, { cache: 'no-cache' }), ladeModelle('modelle/', '?v=7').catch(f => { console.warn('Modelle fehlen', f); return {}; })]); if (!antwort.ok) throw new Error(`${INHALT}: ${antwort.status}`);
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
