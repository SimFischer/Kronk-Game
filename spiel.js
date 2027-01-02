// Spielregeln, Zeitmessung und Oberfläche. Die Aufgaben stehen in inhalte/aufgaben.json.
import { erstelleWelt } from './welt.js?v=38';
import { erstelleSpiele } from './spiele.js?v=38';
import { NESTFARBEN } from './eierjagd.js?v=38';
import { erstelleRaum } from './raum.js?v=38';
import { juble } from './figur.js?v=38';
import { ladeModelle, hole } from './modelle.js?v=38';
import { normalisiere, fuelle, klassen, stufenName, codeStimmt, rundenPaare, jaNeinFrage, finaltore, weicheTrennung, kommaWorte, textWorte, SPIELE } from './aufgaben.js?v=38';

const INHALT = 'inhalte/aufgaben.json';
const $ = id => document.getElementById(id);
const zahl = s => s.toFixed(1).replace('.', ',');
const mische = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (tag, text, klasse) => { const e = document.createElement(tag); if (text) e.textContent = text; if (klasse) e.className = klasse; return e; };

let sammlung, inhalt, welt, spiele, raum, lauf = null;
let editor = null, editorOffen = false, probe = false; // probe: Testspiel aus dem Editor

// ---- Bewegungen: laufen im Takt der Bildschleife, Abbruch leert die Liste ----
let bewegungen = [];
const bewege = (dauer, fn) => new Promise(fertig => bewegungen.push({ t: 0, dauer, fn, fertig }));
const warte = s => bewege(s, () => {});

// ---- Bestzeiten bleiben nur auf diesem Gerät ----
// Die Glasbrücke behält ihren alten Schlüssel, damit frühere Bestzeiten erhalten bleiben
const schluessel = (satz, i, spiel) => `platsch9:${satz.id}:${i}${spiel === 'bruecke' ? '' : ':' + spiel}`;
const showSchluessel = show => `platsch9:show/${show.id}`;
const bestzeit = k => { try { const z = parseFloat(localStorage.getItem(k)); return z >= 0 ? z : null; } catch { return null; } };
const merke = (k, s) => { try { localStorage.setItem(k, s); } catch { /* privater Modus */ } };

// ---- Oberfläche ----
// Zeichen der Spiele: fester Text, keine fremden Daten
const ZEICHEN = {
  bruecke: ['#1fc8db', '<path d="M6 50 24 12h6L20 50z" fill="#fff"/><path d="M58 50 40 12h-6l10 38z" fill="#fff"/><path d="M24 14h16l2 7H22zM20 26h24l2 9H17zM15 40h34l3 10H11z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/>'],
  tueren: ['#ff8a2b', '<path d="M8 56V16h6v5h6v-5h7v5h10v-5h7v5h6v-5h6v40z" fill="#fff0cf" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M20 56V40a12 12 0 0 1 24 0v16z" fill="#ff3d7f" stroke="#1c2350" stroke-width="3"/><circle cx="38" cy="45" r="2.6" fill="#ffd02e"/>'],
  inseln: ['#ff6fa3', '<path d="M32 6 54 18v20L32 50 10 38V18z" fill="#d8f8ff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M10 38v8l22 12 22-12v-8L32 50z" fill="#3aa9ee" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="m32 28-9-8m9 8 11-6m-11 6-4 12m4-12 9 7" fill="none" stroke="#1767b3" stroke-width="3.4" stroke-linecap="round"/>'],
  turm: ['#8d5fe8', '<path d="m32 4 13 15h-8v14H27V19h-8z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M12 46 9 59m43-13 3 13M25 50l-2 9m16-9 2 9" stroke="#1c2350" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="44" rx="25" ry="8" fill="#ff3d7f" stroke="#1c2350" stroke-width="3"/><ellipse cx="32" cy="44" rx="16" ry="4" fill="#fff"/>'],
  licht: ['#35c987', '<rect x="20" y="5" width="24" height="46" rx="11" fill="#2b3a8c" stroke="#1c2350" stroke-width="3"/><circle cx="32" cy="15" r="5.5" fill="#ff2440"/><circle cx="32" cy="28" r="5.5" fill="#ffd02e"/><circle cx="32" cy="41" r="5.5" fill="#3be07f"/><path d="M32 51v6m-10 2h20" stroke="#1c2350" stroke-width="4" stroke-linecap="round"/>'],
  steine: ['#ffb02e', '<path d="M4 58 60 30v28z" fill="#fff0cf" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><circle cx="29" cy="25" r="16" fill="#a6aabf" stroke="#1c2350" stroke-width="3"/><path d="m22 18 6 4m4 8 5-4m-14 5 3 3" stroke="#1c2350" stroke-width="3" stroke-linecap="round"/><path d="M50 8v8m7-5-5 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
  irrgarten: ['#49b85c', '<path d="M8 56V8h48v48H38M20 56V20h24v24H32V32" fill="none" stroke="#1c2350" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 56V8h48v48H38M20 56V20h24v24H32V32" fill="none" stroke="#e5ffd9" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'],
  bauen: ['#2f9df0', '<path d="M4 34h56v9H4z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M18 34v9m14-9v9m14-9v9" stroke="#1c2350" stroke-width="3"/><path d="M10 43v14m44-14v14" stroke="#1c2350" stroke-width="5" stroke-linecap="round"/><path d="m36 27-3-5 12-12-4-4 9-1 7 7-3 6-4-2-10 13z" fill="#fff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/>'],
  komma: ['#6a5cf0', '<path d="M4 46h17v9H4zm39 0h17v9H43z" fill="#fff3d6" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M12 38C17 12 46 12 52 36" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="5 6" stroke-linecap="round"/><path d="M32 29a8 8 0 1 1 8 9c-1 8-5 13-12 16 4-6 5-10 5-15-1-2-1-6-1-10z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/>'],
  jagd: ['#ff5d73', '<path d="M32 6c9 0 15 13 15 22a15 15 0 0 1-30 0C17 19 23 6 32 6z" fill="#fff3dc" stroke="#1c2350" stroke-width="3"/><path d="m18 24 5-4 5 4 4-4 5 4 4-4 5 4" fill="none" stroke="#27b4f0" stroke-width="4" stroke-linejoin="round"/><path d="M6 36h52c0 13-10 21-26 21S6 49 6 36z" fill="#c98a4b" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="m14 43 12 5m-6-9 18 10m-4-10 16 6m-20 7 16-3" stroke="#ffe0a8" stroke-width="3" stroke-linecap="round"/>'],
  zeit: ['#12b5a6', '<path d="M5 47h54" stroke="#1c2350" stroke-width="5" stroke-linecap="round"/><path d="M6 40h12v14H6zm40 0h12v14H46z" fill="#fff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M25 40h14v14H25z" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/><circle cx="32" cy="19" r="13" fill="#ffd02e" stroke="#1c2350" stroke-width="3"/><path d="M32 11v8l6 4" fill="none" stroke="#1c2350" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'],
  kipp: ['#f2609a', '<path d="M32 36 20 58h24z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><g transform="rotate(-16 32 32)"><ellipse cx="32" cy="34" rx="27" ry="10" fill="#5a33b0" stroke="#1c2350" stroke-width="3"/><path d="M32 20a27 10 0 0 0 0 20z" fill="#2f9df0"/><path d="M32 20a27 10 0 0 1 0 20z" fill="#fff"/><ellipse cx="32" cy="30" rx="27" ry="10" fill="none" stroke="#1c2350" stroke-width="3"/></g><path d="m8 15 8 6m-2-13 5 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'],
  nebel: ['#6f86c9', '<path d="M15 52V28a17 17 0 0 1 34 0v24z" fill="#7a4ad8" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M23 52V29a9 9 0 0 1 18 0v23z" fill="#e9edff" stroke="#1c2350" stroke-width="3"/><path d="M29 32a3.5 3.5 0 1 1 5 3c-1.6.8-2 1.6-2 3.4" fill="none" stroke="#1c2350" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="43" r="1.9" fill="#1c2350"/><path d="M5 49h26m6 0h22M10 57h20m7 0h15" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'],
  schleuse: ['#2f7df0', '<path d="M6 12h52v20H6z" fill="#a9b3d6" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M14 17h13v15H14z" fill="#ff5d73" stroke="#1c2350" stroke-width="3"/><path d="M37 32V17h13v15c0 6 4 6 4 12H33c0-6 4-6 4-12z" fill="#7fe3ff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M5 42h24v14H5zm30 0h24v14H35z" fill="#fff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M37 47h20v7H37z" fill="#2fc3ef"/>'],
  paar: ['#ff8a2b', '<rect x="5" y="9" width="27" height="18" rx="6" fill="#ffd02e" stroke="#1c2350" stroke-width="3"/><rect x="32" y="37" width="27" height="18" rx="6" fill="#2f9df0" stroke="#1c2350" stroke-width="3"/><path d="M38 15c10 0 14 5 14 14" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="m45 25 7 7 7-7" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 18h13m14 28h13" stroke="#1c2350" stroke-width="3.4" stroke-linecap="round"/>'],
  fehler: ['#17a46b', '<path d="M4 12h24v13H4zm28 0h28v13H32zM4 30h31v13H4zm35 0h21v13H39z" fill="#fff" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M6 32h27v9H6z" fill="#ff5d73"/><circle cx="38" cy="41" r="11" fill="#bff0ff" fill-opacity=".85" stroke="#1c2350" stroke-width="3.4"/><path d="m46 49 11 10" stroke="#1c2350" stroke-width="6" stroke-linecap="round"/><path d="m34 37 8 8m0-8-8 8" stroke="#e6127a" stroke-width="3.6" stroke-linecap="round"/>'],
  krone: ['#e6127a', '<path d="M9 47 5 18l14 11L32 9l13 20 14-11-4 29z" fill="#ffd02e" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><path d="M10 47h44v9H10z" fill="#ffb01f" stroke="#1c2350" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="37" r="4" fill="#ff3d7f"/><circle cx="20" cy="39" r="3" fill="#27c4f0"/><circle cx="44" cy="39" r="3" fill="#27c4f0"/>']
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
  const d = el('div', '', gut ? 'wort gut' : 'wort'); d.append(el('strong', weicheTrennung(loesung ? `${wort} → ${loesung}` : wort), wort.length + (loesung || '').length > 28 ? 'lang' : '')); if (erklaerung) d.append(el('span', erklaerung)); return d;
}
// ---- Auswahl: Fach, Klasse, dann ganze Show oder ein einzelnes Spiel. Die letzte Wahl merkt sich das Gerät ----
const WAHL = 'glasbruecke:wahl';
const fachVon = s => s.fach || 'Weitere';
const inKlasse = (s, k) => !k || !klassen(s).length || klassen(s).includes(k);
const wahl = { fach: '', klasse: 0, spiel: 'bruecke' };
const frei = x => !x.versteckt, alleEintraege = () => [...sammlung.saetze, ...sammlung.shows].filter(frei); // Verstecktes sieht nur die Lehrkraft
const klassenIn = fach => [...new Set(alleEintraege().filter(s => fachVon(s) === fach).flatMap(klassen))].sort((a, b) => a - b);
const themen = () => sammlung.saetze.filter(s => frei(s) && fachVon(s) === wahl.fach && inKlasse(s, wahl.klasse));
function ladeWahl() {
  let w = {}; try { w = JSON.parse(localStorage.getItem(WAHL)) || {}; } catch { /* ohne gemerkte Wahl */ }
  inhalt = sammlung.saetze.find(s => s.id === w.id && frei(s)) || sammlung.saetze.find(frei) || sammlung.saetze[0];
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
  const s = sammlung.shows.filter(x => frei(x) && fachVon(x) === wahl.fach && inKlasse(x, wahl.klasse) && rundenVon(x).length); if (s.length || !themen().length) return s;
  const t = themen(); return [{ id: `auto-${wahl.fach}-${wahl.klasse}`, titel: 'Bunte Show', beschreibung: '', runden: ['bruecke', 'bauen', 'tueren', 'jagd', 'kipp', 'inseln', 'nebel', 'schleuse', 'zeit', 'paar', 'turm', 'fehler'].flatMap((spiel, i) => { const passt = t.filter(x => rundenPaare(x, 0, spiel).length); return passt.length ? [{ spiel, thema: passt[i % passt.length].id, level: 0, aufgaben: spiel === 'bauen' ? 3 : 6 }] : []; }) }];
}
function setzeWahl({ inhalt: i, ...w }) { if (i) inhalt = i; Object.assign(wahl, w); ordneWahl(); try { localStorage.setItem(WAHL, JSON.stringify({ id: inhalt.id, ...wahl })); } catch { /* privater Modus */ } }
function chips(werte, fn) { const d = el('div', '', 'chips'); d.append(...werte.map(([text, an, wert]) => { const b = el('button', text, 'schlicht'); b.type = 'button'; b.setAttribute('aria-pressed', an); b.onclick = () => fn(wert); return b; })); return d; }
function waehleKlasse() {
  const reihe = (name, kinder) => { const d = el('div', '', 'reihe'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); d.append(el('span', name), kinder); return d; };
  const neu = w => { showNr = 0; setzeWahl(w); zeigeMenue(); waehleKlasse(); }, stufen = klassenIn(wahl.fach);
  dialog('Wer spielt?', [reihe('Fach', chips([...new Set(alleEintraege().map(fachVon))].map(f => [f, f === wahl.fach, { fach: f }]), neu)), ...(stufen.length ? [reihe('Klasse', chips(stufen.map(k => [k < 11 ? String(k) : stufenName(k), k === wahl.klasse, { klasse: k }]), neu))] : [])], [['Fertig', () => {}]]);
}
let showNr = 0;
// Alle Shows einer Klasse auf einer Seite: eine Karte pro Show mit Thema, Spielen und Bestzeit
function zeigeKarten() {
  const shows = showsFuer(), zeiten = shows.map(x => bestzeit(showSchluessel(x))), da = zeiten.filter(z => z !== null).length, kopf = el('header'), balken = el('i'), stand = el('div', '', 'stand');
  $('start').hidden = $('ueben').hidden = true; $('karten').hidden = false; $('karten').scrollTop = 0; $('ort').textContent = 'Alle Shows'; $('rekord').hidden = true;
  balken.style.width = `${shows.length ? da / shows.length * 100 : 0}%`; stand.append(el('b', da === shows.length ? 'Alle Shows geschafft!' : `${da} von ${shows.length} Shows geschafft`), el('span', '', 'balken')); stand.lastChild.append(balken);
  const zurueck = el('button', 'Zurück', 'schlicht'); zurueck.type = 'button'; zurueck.onclick = zeigeMenue; kopf.append(el('h2', 'Wähle deine Show', 'gross'), stand, zurueck);
  const liste = el('div', '', 'kartenliste'); liste.append(...shows.map((x, i) => {
    const k = el('button', '', zeiten[i] === null ? 'showkarte' : 'showkarte fertig'), runden = rundenVon(x), spiele = el('span', '', 'spiele'), fuss = el('span', '', 'fuss'); k.type = 'button';
    spiele.append(...runden.map(r => marke(r.spiel))); fuss.append(el('span', `${runden.length} ${runden.length === 1 ? 'Spiel' : 'Spiele'}`), el('b', zeiten[i] === null ? 'Noch offen' : `✓ Geschafft in ${zahl(zeiten[i])} s`));
    k.append(el('strong', x.titel), el('span', x.beschreibung || [...new Set(runden.map(r => r.satz.titel))].join(', '), 'worum'), spiele, fuss); k.onclick = () => { showNr = i; ausKarten = true; starteShow(x); }; return k;
  })); $('karten').replaceChildren(kopf, liste);
}
function zeigePult(shows) {
  const show = shows[showNr] || shows[showNr = 0]; $('pult').hidden = $('spielen').hidden = !show; $('rekord').replaceChildren(); if (!show) return;
  const zeit = bestzeit(showSchluessel(show)), strecke = el('ol', '', 'strecke'); strecke.setAttribute('aria-label', 'Runden');
  rundenVon(show).forEach(x => { const li = el('li'); li.append(marke(x.spiel), SPIELE[x.spiel]); strecke.append(li); });
  if (zeit !== null) $('rekord').append('Bestzeit ', el('b', `${zahl(zeit)} s`));
  strecke.classList.toggle('lang', strecke.children.length > 4); strecke.classList.toggle('viele', strecke.children.length > 6); const alle = el('button', `Alle ${shows.length} Shows ansehen`, 'alle'); alle.type = 'button'; alle.onclick = zeigeKarten;
  $('pult').classList.toggle('mehrere', shows.length > 2); $('pult').replaceChildren(el('h2', show.titel), ...(shows.length === 2 ? [chips(shows.map((x, i) => [x.titel, i === showNr, i]), i => { showNr = i; zeigePult(shows); })] : []), strecke, ...(shows.length > 2 ? [alle] : []));
  $('spielen').onclick = () => starteShow(show);
}
function zeigeOrt(ueben) { $('ort').textContent = ueben ? 'Einzeln üben' : 'Lobby'; $('uebenknopf').setAttribute('aria-current', ueben); $('showknopf').setAttribute('aria-current', !ueben); $('rekord').hidden = ueben; }
// Einzeln üben: erst das Spiel antippen, dann Thema und Level
function zeigeUeben(nur) {
  $('start').hidden = $('karten').hidden = true; $('ueben').hidden = false; $('ueben').classList.toggle('direkt', !!nur); zeigeOrt(true);
  $('spielwahl').replaceChildren(...Object.entries(SPIELE).map(([k, n]) => { const b = el('button'); b.type = 'button'; b.append(el('b', n), marke(k)); b.setAttribute('aria-pressed', k === wahl.spiel); b.onclick = () => { setzeWahl({ spiel: k }); zeigeUeben(nur); }; return b; }));
  const passend = (nur ? [nur] : themen()).filter(s => rundenPaare(s, 0, wahl.spiel).length);
  if (!passend.length) { const d = el('div', '', 'thema tafel'); d.append(el('h3', `Für ${SPIELE[wahl.spiel]} gibt es hier noch keine Aufgaben. Wähle ein anderes Spiel.`)); return $('themenliste').replaceChildren(d); }
  $('themenliste').replaceChildren(...passend.map(s => {
    const d = el('div', '', 'thema tafel'), t = el('div'), c = el('div', '', 'chips'); t.append(el('h3', s.titel), el('p', s.aufgabe));
    c.append(...s.level.map((l, i) => { if (!rundenPaare(s, i + 1, wahl.spiel).length) return ''; const b = el('button', l.name), z = bestzeit(schluessel(s, i, wahl.spiel)); b.type = 'button'; b.title = l.beschreibung; if (z !== null) b.append(el('small', `${zahl(z)} s`)); b.onclick = () => { ausUeben = true; if (!nur) setzeWahl({ inhalt: s }); starteLevel(s, i, wahl.spiel); }; return b; }));
    d.append(t, c); return d;
  }));
}
let ausUeben = false, ausKarten = false; // danach geht es dorthin zurück, wo man herkam

const menueText = () => probe ? 'Zum Editor' : 'Menü';
function zeigeMenue() {
  stopp(); lauf = demo = null; bewegungen = []; $('antworten').replaceChildren(); raum.verlasse(); raum.beende(); welt.setzeKlasse(null); raum.kleide();
  if (probe) { $('dialog').hidden = $('anzeige').hidden = $('ansage').hidden = true; $('meldung').classList.remove('an'); return oeffneEditor(); }
  $('dialog').hidden = $('anzeige').hidden = true; $('start').hidden = false; $('meldung').classList.remove('an'); $('vorlesen').textContent = '';
  $('ansage').hidden = $('ueben').hidden = $('karten').hidden = true; $('ruf').replaceChildren();
  spiele.lobby(); welt.zeigeMenue(true); zeigeOrt(false);
  $('untertitel').textContent = 'Die Lernshow'; $('zurueck').textContent = menueText();
  // Mit Direktlink (#kennung) sieht die Klasse nur dieses eine Thema oder diese eine Show
  const passt = x => frei(x) && '#' + x.id === location.hash, direktShow = sammlung.shows.find(passt), direktThema = sammlung.saetze.find(passt);
  $('klassenwahl').hidden = $('leiste').hidden = $('raumknopf').hidden = !!(direktShow || direktThema); $('figurknopf').hidden = false;
  $('figurknopf').replaceChildren('Meine Figur', el('small', `${raum.ich.sterne} ★`)); $('raumknopf').replaceChildren('Klassenraum', el('small', raum.imRaum() ? `Zurück in Raum ${raum.imRaum()}` : 'Mit Code beitreten'));
  $('klassenwahl').replaceChildren(`${wahl.fach}${wahl.klasse ? `, ${stufenName(wahl.klasse)}` : ''}`, el('small', 'Klasse wechseln'));
  if (direktThema) return zeigeUeben(direktThema);
  zeigePult(direktShow ? [direktShow] : showsFuer());
  if (ausUeben) { ausUeben = false; if (!direktShow) zeigeUeben(); }
  if (ausKarten) { ausKarten = false; if (!direktShow) zeigeKarten(); }
}

// ---- Ablauf: Ein Programm besteht aus Runden. Einzeln üben ist ein Programm mit einer Runde ----
// Der Kronenturm mischt die Aufgaben aller Runden einer Show. Jede bringt dafür ihre eigene Fragestellung mit
function rundenVon(show, saetze = sammlung.saetze) {
  const finde = x => saetze.find(s => s.id === x.thema), mix = show.runden.flatMap(x => { const satz = finde(x); return satz ? rundenPaare(satz, x.level).map(p => ({ ...p, satz })) : []; }).filter((p, i, a) => a.findIndex(q => q.richtig === p.richtig && q.falsch === p.falsch && q.frage === p.frage) === i);
  return show.runden.map(x => { const satz = finde(x); return satz && { spiel: x.spiel, satz, paare: x.spiel === 'krone' ? mix : rundenPaare(satz, x.level, x.spiel), quellen: show.runden.map(y => ({ satz: finde(y), level: y.level })).filter(q => q.satz), kette: istKette(satz, x), anzahl: anzahlFuer(x.spiel, x.aufgaben), limit: 0 }; }).filter(x => x?.paare.length);
}
// Große Spiele brauchen weniger Aufgaben, sonst dauern sie zu lange
const anzahlFuer = (spiel, n) => spiel === 'zeit' ? Math.min(5, n) : ['nebel', 'schleuse', 'paar'].includes(spiel) ? Math.min(6, n) : ['bauen', 'komma', 'fehler'].includes(spiel) ? Math.min(4, n) : spiel === 'krone' ? Math.max(3, Math.min(4, n)) : spiel === 'irrgarten' ? Math.min(6, n) : spiel === 'steine' ? Math.max(5, Math.min(8, n)) : n;
const vorfrage = r => { const f = r.spiel === 'licht' ? r.satz.jaNein.replace(/^\[\w+\]\s+/, '') : ''; return f.includes('[') ? '' : f; }; // Rotes Licht: die Frage schon vor der ersten Aufgabe zeigen
// Im Irrgarten können Aufgaben aufeinander aufbauen, dann bleibt ihre Reihenfolge fest
const istKette = (satz, x) => x.spiel === 'irrgarten' && (x.level ? [satz.level[x.level - 1]] : satz.level).every(l => l?.kette);
function starteLevel(satz, i, spiel) {
  const l = satz.level[i], naechstes = rundenPaare(satz, i + 2, spiel).length ? satz.level[i + 1] : null;
  starteRunde({ titel: l.name, schluessel: schluessel(satz, i, spiel), nochmal: () => starteLevel(satz, i, spiel), weiter: naechstes && !probe && [naechstes.name, () => starteLevel(satz, i + 1, spiel)], ergebnisse: [], runden: [{ spiel, satz, paare: rundenPaare(satz, i + 1, spiel), kette: istKette(satz, { spiel, level: i + 1 }), quellen: [{ satz, level: i + 1 }], anzahl: spiel === 'jagd' ? 8 : anzahlFuer(spiel, l.reihen), limit: spiele[spiel].frei ? 0 : l.zeitlimit }] }, 0);
}
// klasse: Verbindung zum Klassenraum, wenn die Show dort gestartet wurde
function starteShow(show, saetze, klasse) {
  starteRunde({ titel: show.titel, show: true, klasse, schluessel: showSchluessel(show), nochmal: () => starteShow(show, saetze), ergebnisse: [], runden: rundenVon(show, saetze) }, 0);
}
// „So wird gespielt“: kommt vor jeder Runde der Show, beim Üben nur beim ersten Mal. Im Bild läuft das echte Spiel als Vorführung
let demo = null; const gesehen = new Set();
function starteRunde(programm, nr) {
  const runde = programm.runden[nr], art = spiele[runde.spiel], name = SPIELE[runde.spiel];
  welt.setzeKlasse(null); lauf = null; bewegungen = []; stopp(); $('leiste').hidden = $('start').hidden = $('ueben').hidden = $('karten').hidden = $('dialog').hidden = $('anzeige').hidden = true; $('ruf').replaceChildren(); $('meldung').classList.remove('an'); $('vorlesen').textContent = '';
  if (!programm.show && gesehen.has(runde.spiel)) return beginne(programm, nr);
  gesehen.add(runde.spiel); welt.zeigeMenue(false);
  const titel = el('h2', name, 'name gross'), bild = el('canvas'), text = el('div', '', 'text'), liste = el('ol'), aufgabe = el('p', '', 'aufgabe'), fuss = el('footer'), menue = el('button', menueText(), 'schlicht'), los = el('button', 'Bereit!', 'los');
  titel.id = 'atitel'; bild.id = 'vorschau'; bild.width = 960; bild.height = 600; bild.setAttribute('role', 'img'); bild.setAttribute('aria-label', `Vorführung: ${name}`);
  liste.append(...art.schritte.map(x => el('li', x))); aufgabe.append(el('b', runde.satz.titel), `${vorfrage(runde) || runde.satz.aufgabe} Jeder Fehler kostet ${runde.satz.zeitstrafe} Sekunden.`);
  text.append(el('h3', 'So wird gespielt', 'gross'), liste, aufgabe); menue.type = los.type = 'button'; menue.onclick = zeigeMenue; los.onclick = () => beginne(programm, nr); fuss.append(menue, los);
  $('ansage').replaceChildren(titel, ...(programm.show ? [el('p', `Runde ${nr + 1} von ${programm.runden.length}`, 'rundennr')] : []), bild, text, fuss);
  $('ansage').hidden = false; $('ansage').scrollTop = 0; los.focus({ preventScroll: true }); fuehreVor(art, bild.getContext('2d'));
}
// Erst eine richtige, dann eine falsche Antwort. Ein Abbruch leert die Bewegungen, damit endet auch diese Schleife
async function fuehreVor(art, stift) {
  for (;;) {
    const spiel = art.baue(art.rennen ? 3 : 2, art.plaetze), d = demo = { spiel, stift, entscheide: null };
    if (art.jagd || art.rennen) { spiel.starte(art.jagd ? art.probe : art.probe(), true); d.wahl = true; await warte(20); continue; }
    for (const [i, ok] of [true, false].entries()) {
      const { o, k, g } = probeAufgabe(spiel, art, i, ok); spiel.zeige(i, o); await warte(1.2); d.wahl = true;
      let wert = k; if (spiel.vor || spiel.laufe) { const ergebnis = new Promise(fertig => { d.entscheide = fertig; }); if (spiel.vor) spiel.vor(ok); else spiel.laufe(k); wert = await ergebnis; d.entscheide = null; if (spiel.laufe) wert = k; } d.wahl = false;
      if (ok) await spiel.gut(i, wert, 'richtig', () => {}); else await spiel.schlecht(i, wert, g, 'richtig');
    }
    await warte(0.8);
  }
}
function probeAufgabe(spiel, art, i, ok) {
  if (art === spiele.bauen) return { o: [2, 0, 1].map(nr => ({ text: ['Zuerst', 'Danach', 'Zum Schluss'][nr], nr })) };
  if (art === spiele.licht) { const o = [{ text: 'Falsch', gut: !ok }, { text: 'Richtig', gut: ok }]; return { o, k: 1, g: 0 }; }
  if (art === spiele.zeit) { const e = (wann, was) => ({ wann, was }), leiste = [e('1969', 'Erste Mondlandung'), ...(i ? [e('1492', 'Kolumbus erreicht Amerika')] : [])].reverse().sort((a, b) => a.wann - b.wann); return { o: Object.assign([0, 1, 2].slice(0, leiste.length + 1).map(k => ({ text: '', gut: k === (i ? 2 : 0) })), { leiste, neu: i ? e('1989', 'Fall der Berliner Mauer') : e('1492', 'Kolumbus erreicht Amerika') }), k: ok ? 0 : 1, g: i ? 2 : 0 }; }
  if (art === spiele.kipp) return { o: ['Obst', 'Gemüse'].map((text, k) => ({ text, gut: k === i })), k: ok ? i : 1 - i, g: i };
  if (art === spiele.nebel) return { o: ['Mozart', 'Goethe', 'Einstein', 'Kolumbus'].map((text, k) => ({ text, gut: k === 2 })), k: ok ? 2 : 1, g: 2 };
  if (art === spiele.schleuse) return { o: ['Fliegt', 'Schwimmt', 'Läuft'].map((text, k) => ({ text, gut: i ? k !== 0 : true })), k: 0, g: 0 };
  if (art === spiele.paar) return { o: Object.assign([], { brett: demoBrett }), k: 0, g: 0 };
  if (art === spiele.fehler) return { o: { worte: textWorte(i ? 'Ein {Jahr/Tag} hat zwölf Monate.' : 'Die Sonne scheint {tagsüber/nachts}.') }, k: 0, g: 0 };
  if (art === spiele.komma) return { o: kommaWorte('Ich hoffe, {dass/das} du kommst.') };
  const sechs = art.plaetze === 6, g = sechs ? 2 : i; return { g, k: ok ? g : sechs ? 3 : 0, o: Array.from({ length: art.plaetze }, (_, k) => { const gut = sechs ? k % 2 === 0 : k === g; return { text: gut ? 'richtig' : 'falsch', gut }; }) };
}
const demoBrett = { paare: [['Hund', 'bellt'], ['Katze', 'miaut'], ['Kuh', 'muht']].map(([frage, richtig]) => ({ frage, richtig })), links: ['Hund', 'Katze', 'Kuh'], rechts: ['miaut', 'bellt', 'wiehert', 'muht'] };
async function beginne(programm, nr) {
  const runde = programm.runden[nr], art = spiele[runde.spiel];
  demo = null; bewegungen = []; $('ansage').hidden = true; $('meldung').classList.toggle('oben', ['bauen', 'krone'].includes(runde.spiel)); $('antworten').classList.toggle('immer', !!art.komma || ['nebel', 'schleuse', 'fehler'].includes(runde.spiel)); $('antworten').classList.toggle('neben', ['nebel', 'schleuse'].includes(runde.spiel));
  welt.setzeKlasse(programm.klasse?.gegner(nr) || null, nr);
  const plaetze = art.plaetze > 3 ? art.plaetze : art.plaetze === 3 && runde.paare.some(p => p.falsch2) ? 3 : 2;
  let leiste = null; if (runde.spiel === 'zeit') { const jahre = new Set(), wahl = frisch(runde.paare).reverse().filter(p => !jahre.has(p.zahl) && jahre.add(p.zahl)).slice(0, runde.anzahl + 1); runde.anzahl = wahl.length - 1; leiste = { da: [wahl[0]], offen: wahl.slice(1) }; }
  if (runde.spiel === 'paar') runde.anzahl = Math.min(runde.anzahl, new Set(runde.paare.map(p => p.frage)).size);
  const gruppe = ['kipp', 'schleuse'].includes(runde.spiel) && mische(runde.paare)[0].felder.join(); if (gruppe) runde.paare = runde.paare.filter(p => p.felder.join() === gruppe); // die Felder bleiben eine Runde lang gleich
  lauf = { leiste, programm, nr, runde, art, plaetze, satz: runde.satz, n: runde.anzahl, bild: art.baue(runde.anzahl, plaetze), stapel: [], wieder: null, letztes: null, index: 0, zeit: 0, strafen: 0, lesen: 0, frist: 0, stuerze: 0, fehler: new Map(), phase: 'warten' };
  welt.zeigeMenue(false);
  $('anzeige').hidden = false; $('zurueck').textContent = menueText(); $('antworten').replaceChildren();
  $('fortschritt').replaceChildren(...Array.from({ length: lauf.n }, () => el('i')));
  $('runde').textContent = programm.show ? `Runde ${nr + 1} von ${programm.runden.length}: ${SPIELE[runde.spiel]}` : SPIELE[runde.spiel]; $('auftrag').textContent = ''; $('frage').textContent = vorfrage(runde) || runde.satz.kurz || runde.satz.aufgabe; $('platz').hidden = true;
  document.activeElement?.blur?.();
  for (const x of programm.show ? ['3', '2', '1'] : []) { rufe(x, 0.7); await warte(0.6); }
  rufe('Los!', 0.8); if (art.jagd) starteJagd(); else if (art.rennen) starteRennen(); else zeigeAufgabe(); $('springen').hidden = !lauf.bild.springe; if (!['paar', 'fehler', 'nebel'].includes(runde.spiel) || !matchMedia('(orientation: landscape) and (max-height: 520px)').matches) melde(art.tipp, 3); // auf dem Handy im Querformat läge der Tipp über den Wörtern
}
// ---- Eierjagd: läuft ohne einzelne Fragen durch, bis genug Eier im richtigen Nest liegen ----
function starteJagd() {
  const l = lauf, j = mische(l.runde.paare)[0], nester = mische(j.nester).slice(0, 4), zeile = el('span', '', 'nester'), traegt = el('span', 'Hol dir ein Ei!', 'traegt'); l.traegt = traegt; l.bild.starte({ nester });
  nester.forEach((n, i) => { const x = el('span', n.name); x.style.setProperty('--n', '#' + NESTFARBEN[i].toString(16).padStart(6, '0')); zeile.append(x); });
  $('auftrag').textContent = j.frage === l.satz.aufgabe && l.satz.kurz || j.frage; $('frage').replaceChildren(zeile, traegt); $('vorlesen').textContent = `${j.frage} Nester: ${nester.map(n => n.name).join(', ')}.`;
  l.lesen = 0; l.phase = 'waehlen'; zeigeStand();
}
function zeigeStand() {
  $('stand').replaceChildren(...lauf.bild.spieler.map(p => { const z = el('li', p.name); z.style.setProperty('--n', '#' + (p.farbe || welt.figur.userData.haut.color.getHex()).toString(16).padStart(6, '0')); z.append(el('b', p.platz ? `${p.platz}. Platz` : `${p.punkte}/${lauf.n}`)); return z; })); $('stand').hidden = false;
  $('stand').style.setProperty('--unter', $('kopf').getBoundingClientRect().bottom + 12 + 'px');
}
function eiImNest({ wer, gut, text, paar, nest, richtig, platz }) {
  const l = lauf; zeigeStand(); if (!wer.ich) { if (platz) melde(`${wer.name} ist fertig!`, 1.6); return; }
  if (gut) {
    [...$('fortschritt').children][l.index++]?.classList.add('ok'); melde(`${text} → ${nest.name}`, 1.6);
    if (l.index === l.n) { l.platz = platz; stopp(); l.bild.siegerehrung(); ziel(); } return;
  }
  l.stuerze++; l.strafen += l.satz.zeitstrafe; l.fehler.set(paar, (l.fehler.get(paar) || 0) + 1); rufe(l.art.sturz, 0.9); melde(`${text} → ${richtig.name}${paar.hinweis ? '. ' + paar.hinweis : ''}`, 4);
}
// ---- Rennspiele: Alle laufen gleichzeitig durch. Das Spiel meldet, was passiert, und fragt Aufgaben der Reihe nach ab ----
function stelleAufgabe(l, p) {
  const o = mische([{ text: p.richtig, gut: true }, ...(l.plaetze === 3 ? [p.falsch, p.falsch2] : mische([p.falsch, p.falsch2].filter(Boolean)).slice(0, 1)).filter(Boolean).map(text => ({ text }))]); while (o.length < l.plaetze) o.splice(l.runde.spiel === 'irrgarten' ? 1 : Math.floor(Math.random() * (o.length + 1)), 0, null);
  const satz = p.satz || l.satz; return { paar: p, o, frage: p.frage || satz.kurz || satz.aufgabe, auftrag: p.frage ? satz.kurz || satz.aufgabe : '' };
}
function starteRennen() {
  const l = lauf, { spiel, paare, kette, quellen } = l.runde;
  l.aufgaben = spiel === 'steine' ? mische(paare)[0] : spiel === 'krone' ? finaltore(quellen, l.n, mische, frisch) : Array.from({ length: l.n }, (_, i) => stelleAufgabe(l, l.letztes = kette ? paare[i % paare.length] : ziehe()));
  if (spiel === 'krone') l.aufgaben.forEach(a => a.paar && zaehle(a.paar));
  if (spiel === 'krone' && l.aufgaben.length !== l.n) { l.n = l.aufgaben.length; $('fortschritt').replaceChildren(...l.aufgaben.map(() => el('i'))); }
  const gut = l.programm.ergebnisse.filter(e => e.platz && e.platz <= 3).length; l.lesen = 0; l.phase = 'waehlen'; l.bild.starte(l.aufgaben, false, gut); if (spiel === 'steine') zeigeFrage({ frage: l.aufgaben.frage });
}
function zeigeFrage({ frage, auftrag = '', o, bloecke, teile, felder }) {
  lauf.traegt = null; $('auftrag').textContent = auftrag; $('frage').textContent = frage;
  // Sortieren im Kronenturm: Die Felder stehen auf dem Weg und am Tor, hier steht nur, was du gerade trägst
  if (felder) { lauf.traegt = el('span'); $('frage').replaceChildren(lauf.traegt); lauf.traegt.className = 'traegt'; $('auftrag').textContent = frage === 'Wohin gehört das?' ? '' : frage; }
  $('vorlesen').textContent = [auftrag, frage, ...(felder || []), ...(o || bloecke || (teile || []).map(text => ({ text }))).filter(Boolean).map(x => x.text)].join('. '); }
function rennEreignis(e) {
  const l = lauf; if (l?.phase !== 'waehlen') return;
  if (e.art === 'frage') zeigeFrage(e.aufgabe);
  else if (e.art === 'weiter') { [...$('fortschritt').children].forEach((x, i) => x.classList.toggle('ok', i < e.bis)); if (e.text) melde(e.text, 2.2); }
  else if (e.art === 'hinweis') melde(e.text, 2.4);
  else if (e.art === 'falsch') {
    const p = e.paar, erkl = p.hinweis || (p.satz || l.satz)[e.text && e.text === p.falsch ? 'erklaerungFalsch' : 'erklaerungRichtig']; l.stuerze++; l.strafen += l.satz.zeitstrafe; l.fehler.set(p, (l.fehler.get(p) || 0) + 1); rufe(e.ruf || l.art.sturz, 0.9); melde(`${e.loesung || fuelle(p)}${erkl ? ` (${erkl})` : ''}`, 5);
    if (!l.runde.kette && Array.isArray(l.aufgaben) && e.nr + 2 < l.n && l.aufgaben[e.nr].o) l.aufgaben[e.nr + 2] = stelleAufgabe(l, p); // kommt zwei Tore später noch einmal dran
  } else if (e.art === 'ziel') { l.platz = e.platz; l.verpasst = e.verpasst; stopp(); l.bild.siegerehrung(); ziel(); }
}
let standUhr = 0;
function zeigeRang(dt) {
  if ((standUhr -= dt) > 0) return; standUhr = 0.2; const l = lauf, r = l.bild.rang?.(), t = l.bild.traegt?.();
  if (r) { $('platz').hidden = false; $('platz').replaceChildren('Platz ', el('b', String(r.platz)), ` von ${r.von}`, ...(r.quote ? [el('span', `${Math.min(r.drin, r.quote)} von ${r.quote} im Ziel`, 'quote')] : [])); }
  if (t !== undefined && l.traegt && l.traegt.dataset.t !== t.join()) { l.traegt.dataset.t = t.join(); l.traegt.replaceChildren(t[0], ...(t[1] ? [el('b', t[1])] : [])); }
}
// Steuerknüppel: erscheint dort, wo der Finger aufsetzt. Kurzes Tippen läuft zu einer Stelle, am Computer gehen auch Pfeiltasten
let griff = null; const tasten = new Set(), RICHTUNG = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
function stopp() { griff = null; tasten.clear(); $('knueppel').hidden = $('stand').hidden = $('springen').hidden = true; lauf?.bild.lenke?.(0, 0); }
function ziehKnueppel(e) {
  if (!griff || e.pointerId !== griff.id) return; const dx = e.clientX - griff.x, dy = e.clientY - griff.y, l = Math.hypot(dx, dy), k = Math.min(1, 48 / (l || 1)); if (l < 9 && !griff.weit) return; griff.weit = true;
  Object.assign($('knueppel').style, { left: griff.x + 'px', top: griff.y + 'px' }); $('knueppel').hidden = false; $('knueppel').firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  const v = Math.min(1, l / 40); lauf?.bild.lenke?.(dx / (l || 1) * v, dy / (l || 1) * v);
}
function lassLos(e) { if (!griff || e.pointerId !== griff.id) return; const g = griff; griff = null; $('knueppel').hidden = true; lauf?.bild.lenke?.(0, 0); if (!g.weit && e.type === 'pointerup') lauf?.bild.laufe?.(welt.aufBoden(e.clientX, e.clientY, lauf.bild.boden?.() || 0)); }
addEventListener('pointermove', ziehKnueppel); addEventListener('pointerup', lassLos); addEventListener('pointercancel', lassLos); addEventListener('blur', () => { tasten.clear(); lauf?.bild.lenke?.(0, 0); });
const nachTasten = () => { let x = 0, z = 0; tasten.forEach(t => { x += RICHTUNG[t][0]; z += RICHTUNG[t][1]; }); lauf?.bild.lenke?.(x, z); };
addEventListener('keyup', e => { const t = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (tasten.delete(t)) nachTasten(); });
// Merkt sich, was schon dran war. Neue Aufgaben kommen zuerst, auch über die Runden einer Show hinweg
const dran = new Map(), marke_ = p => `${p.frage}|${p.richtig}`, oft = p => dran.get(marke_(p)) || 0, zaehle = p => dran.set(marke_(p), oft(p) + 1), frisch = a => mische(a).sort((x, y) => oft(y) - oft(x));
// Zieht die nächste Aufgabe. Eine verpatzte kommt nach einer anderen Aufgabe noch einmal dran
function ziehe() {
  const l = lauf; if (l.leiste) { zaehle(l.leiste.offen[0]); return l.leiste.offen[0]; } if (l.runde.spiel === 'paar') return naechstesPaar(l); if (l.runde.kette) return l.runde.paare[l.index % l.runde.paare.length];
  if (l.wieder && l.wieder.warten-- <= 0) { const p = l.wieder.paar; l.wieder = null; return p; }
  if (!l.stapel.length) l.stapel = frisch(l.runde.paare);
  const meide = p => l.runde.paare.length > 2 && (p === l.letztes || p === l.wieder?.paar);
  const i = l.stapel.findLastIndex(p => !meide(p)); const p = i < 0 ? mische(l.runde.paare.filter(p => !meide(p)))[0] : l.stapel.splice(i, 1)[0]; if (p) zaehle(p); return p;
}
// Paarsprung: drei Begriffe und vier Gegenstücke, eines davon passt zu nichts. Sind alle verbunden, kommt das nächste Brett
function naechstesPaar(l) {
  if (!l.brett?.offen.size) {
    l.schon ||= new Set(); const paare = [], alle = l.runde.paare, neu = p => !paare.some(x => x.frage === p.frage || x.richtig === p.richtig), dabei = frisch(alle).reverse(), eindeutig = p => !paare.some(x => alle.some(y => y.frage === x.frage && y.richtig === p.richtig) || alle.some(y => y.frage === p.frage && y.richtig === x.richtig));
    for (const p of dabei) if (paare.length < Math.min(3, l.n - l.index) && !l.schon.has(p.frage) && neu(p) && eindeutig(p)) paare.push(p);
    if (!paare.length) paare.push(...dabei.slice(0, 1)); paare.forEach(p => { l.schon.add(p.frage); zaehle(p); }); const rest = mische(alle).find(p => neu(p) && eindeutig(p));
    l.brett = { paare, links: mische(paare).map(p => p.frage), rechts: mische([...paare, ...(rest ? [rest] : [])]).map(p => p.richtig), offen: new Set(paare) };
  }
  return [...l.brett.offen][0];
}
function zeigeAufgabe() {
  const l = lauf, p = l.letztes = l.paar = ziehe(); if (l.art.komma) return zeigeKommasatz(l, p);
  const falsche = [p.falsch, p.falsch2].filter(Boolean).map(text => ({ text }));
  const o = l.runde.spiel === 'bauen' ? gemischteTeile(p) : l.runde.spiel === 'licht' ? behauptung(p) : l.art.wissen ? wissensfrage(l, p) : l.plaetze === 6 ? eisfeld(p) : mische([{ text: p.richtig, gut: true }, ...(l.plaetze === 3 ? falsche : mische(falsche).slice(0, 1))]);
  while (!l.art.frei && !l.art.wissen && o.length < l.plaetze) o.splice(Math.floor(Math.random() * (o.length + 1)), 0, null);
  l.antworten = o; l.richtig = o.findIndex(x => x?.gut); l.bild.zeige(l.index, o);
  const aufgabe = (p.satz || l.satz).kurz || (p.satz || l.satz).aufgabe; $('auftrag').textContent = l.art.auftrag || o.auftrag || (p.frage && !o.aussage ? aufgabe : ''); if (!o.hinweise) $('frage').textContent = o.aussage || p.frage || aufgabe;
  const orte = l.art.wissen ? o.map((_, k) => `${o.wort} ${k + 1}`) : l.art.frei ? o.map((_, k) => `Karte ${k + 1}`) : o.length === 6 ? o.map((_, k) => `Scholle ${k + 1}`) : o.length === 3 ? ['Links', 'Mitte', 'Rechts'] : ['Links', 'Rechts'];
  $('vorlesen').textContent = (o.aussage ? `${o.aussage} ${o.auftrag ? o.auftrag + ' ' : ''}` : p.frage ? p.frage + ' ' : '') + o.map((x, k) => x && `${orte[k]}: ${x.text}.`).filter(Boolean).join(' ');
  // Auf schmalen Handys stehen die Antworten zusätzlich groß unten
  $('antworten').replaceChildren(...(o.hinweise ? [hinweisknopf(l)] : o.knopf ? [o.knopf] : l.art.wissen || l.art.frei || o.length === 6 ? [] : o).map((x, k) => { if (!x || x.nodeType) return x; const b = el('button', x.text, 'schlicht'); b.type = 'button'; b.onclick = () => waehle(k); if (o.length > 2 && x.text.split(/[\s-]/).some(w => w.length > 9)) b.classList.add('eng'); return b; }).filter(Boolean));
  [...$('fortschritt').children].forEach((i, n) => i.classList.toggle('ok', n < l.index));
  l.wart = 0; l.lesen = l.satz.lesezeit + p.frage.length * 0.06; l.frist = l.art.frist || 0; // ganze Sätze bekommen mehr Lesezeit
  l.phase = 'waehlen';
}
// ---- Kommasprung: oben liegt der Steg, unten steht der Satz mit den schon gesetzten Kommas ----
function zeigeKommasatz(l, p) {
  l.antworten = []; l.bild.zeige(l.index, p.worte); $('auftrag').textContent = l.satz.titel; [...$('fortschritt').children].forEach((i, n) => i.classList.toggle('ok', n < l.index));
  l.lesen = l.satz.lesezeit + p.richtig.length * 0.06; l.phase = 'waehlen'; l.gemalt = ''; maleSatz();
}
function maleSatz() {
  const l = lauf, { worte, pos, wahl } = l.bild.stand(), da = worte.filter(w => w.gesetzt).length, stand = [l.index, pos, !!wahl, da].join(); if (stand === l.gemalt) return; l.gemalt = stand;
  $('frage').replaceChildren(...worte.flatMap((w, i) => { const x = el('span', w.wahl && !w.fest ? w.wahl.join('/') : w.wort, i === pos ? 'hier' : i > pos ? 'spaeter' : ''); return [i ? ' ' : '', x, w.gesetzt ? el('b', ',', 'komma') : '', w.ende]; }));
  const knoepfe = wahl ? wahl.map(x => [x, x]) : [['Weiter', false], ['Komma', true]], art = knoepfe.map(x => x[0]).join(); if ($('antworten').dataset.art !== art || !$('antworten').firstChild) { $('antworten').dataset.art = art; $('antworten').replaceChildren(...knoepfe.map(([t, wert]) => { const b = el('button', t, wert === true ? 'mitkomma' : 'schlicht'); b.type = 'button'; b.onclick = () => lauf?.phase === 'waehlen' && lauf.bild.schritt(wert); return b; })); }
  if (pos >= 0) $('vorlesen').textContent = wahl ? `Welche Schreibung? ${wahl.join(' oder ')}` : pos < worte.length - 1 ? `${worte[pos].wort}, danach ${worte[pos + 1].wahl && !worte[pos + 1].fest ? worte[pos + 1].wahl.join(' oder ') : worte[pos + 1].wort}. Komma oder weiter?` : '';
}
function kommaEreignis(e) {
  const l = lauf, p = l?.paar; if (l?.phase !== 'waehlen') return; if (e.art === 'fertig') return waehle({ gut: true, meldung: p.richtig });
  l.stuerze++; l.strafen += l.satz.zeitstrafe; l.fehler.set(p, (l.fehler.get(p) || 0) + 1); l.wieder = { paar: p, warten: 1 }; rufe({ fehlt: 'Komma fehlt!', zuviel: 'Kein Komma!', wort: l.art.sturz }[e.grund], 1);
  melde(`${{ fehlt: `Nach „${e.wort}“ steht ein Komma.`, zuviel: `Nach „${e.wort}“ steht kein Komma.`, wort: `Hier schreibt man „${e.wort}“.` }[e.grund]}${p.hinweis ? ' ' + p.hinweis : ''}`, 5.5);
}
// Wissensspiele: Lücken der Zeitleiste, Felder der Kippinsel oder Tore mit Namen im Nebel
function wissensfrage(l, p) {
  if (l.leiste) { const da = l.leiste.da, j_ = x => x.richtig.replace(/^um /, ''), k = da.filter(x => x.zahl < p.zahl).length; return Object.assign(Array.from({ length: da.length + 1 }, (_, j) => ({ text: !j ? `vor ${j_(da[0])}` : j === da.length ? `nach ${j_(da.at(-1))}` : `zwischen ${j_(da[j - 1])} und ${j_(da[j])}`, gut: j === k })), { wort: 'Lücke', auftrag: 'Wann war das?', leiste: da.map(x => ({ was: x.frage, wann: x.richtig })), neu: { was: p.frage, wann: p.richtig } }); }
  if (p.gehoert) { const b = el('button', 'Wasser marsch!', ''); b.type = 'button'; b.onclick = () => { if (lauf === l && l.phase === 'waehlen' && !l.bild.los()) melde('Öffne erst eine Schleuse', 1.6); }; return Object.assign(p.felder.map(text => ({ text, gut: p.gehoert.includes(text) })), { wort: 'Becken', auftrag: p.auftrag, knopf: b }); }
  if (l.brett) return Object.assign([...l.brett.links, ...l.brett.rechts].map(text => ({ text })), { wort: 'Scholle', aussage: 'Was gehört zusammen?', auftrag: l.satz.kurz || l.satz.titel, brett: l.brett, gewaehlt: t => { $('frage').textContent = `„${t}“ gehört zu …`; } });
  if (p.worte) return Object.assign(p.worte.map(w => ({ text: w.zeigt })), { wort: 'Wort', worte: p.worte, aussage: p.worte.filter(w => w.falsch).length > 1 ? `Finde ${p.worte.filter(w => w.falsch).length} Fehler` : 'Finde den Fehler', auftrag: l.satz.titel, rest: n => { $('frage').textContent = n > 1 ? `Finde ${n} Fehler` : n ? 'Finde den Fehler' : 'Alles richtig!'; },
    waehle: (worte, fertig) => { $('frage').textContent = 'Was ist richtig?'; $('antworten').replaceChildren(...mische(worte).map(w => { const b = el('button', w, 'schlicht'); b.type = 'button'; b.onclick = () => { if (lauf !== l || l.phase !== 'waehlen') return; $('antworten').replaceChildren(); fertig(w); }; return b; })); } });
  if (p.felder) return Object.assign(p.felder.map(text => ({ text, gut: text === p.richtig })), { wort: 'Feld', auftrag: p.auftrag });
  return Object.assign(mische([{ text: p.richtig, gut: true }, ...mische(p.andere).slice(0, 3).map(text => ({ text }))]), { wort: 'Tor', auftrag: 'Wer oder was bin ich?', hinweise: p.hinweise, zeigt: nr => { const h = p.hinweise.map(x => /[.!?…]$/.test(x) ? x : x + '.'); $('frage').textContent = h[nr]; $('auftrag').textContent = nr ? h.slice(0, nr).join(' ') : 'Wer oder was bin ich?'; $('vorlesen').textContent = `Hinweis ${nr + 1}: ${p.hinweise[nr]}`; if (nr === p.hinweise.length - 1) $('antworten').replaceChildren(); } });
}
function hinweisknopf(l) { const b = el('button', 'Nächster Hinweis', 'schlicht'); b.type = 'button'; b.onclick = () => lauf === l && l.phase === 'waehlen' && l.bild.weiter(); return b; }
function gemischteTeile(p) { const o = p.teile.map((text, nr) => ({ text, nr })); let m; do m = mische(o); while (m.every((x, i) => x.nr === i)); return m; }
// Aus einem Aufgabenpaar wird eine Aussage, die stimmt oder nicht
function behauptung(p) {
  const stimmt = Math.random() < 0.5, a = stimmt ? p.richtig : p.falsch2 && Math.random() < 0.5 ? p.falsch2 : p.falsch, f = jaNeinFrage(p.satz || lauf.satz, p, a), o = [{ text: f.felder[0], gut: !stimmt, still: true }, { text: f.felder[1], gut: stimmt, still: true }];
  o.aussage = f.satz; o.auftrag = f.frage; return o;
}
// Sechs Schollen: ohne eigene Frage drei richtige und drei falsche Wörter aus verschiedenen Aufgaben, sonst zwei richtige und vier falsche
function eisfeld(p) {
  const r = x => ({ text: x.richtig, loesung: x.richtigLoesung, gut: true, paar: x }), f = (x, text = x.falsch) => ({ text, paar: x }), da = new Set([p.richtig, p.falsch]);
  const mehr = p.frage ? [] : mische(lauf.runde.paare).filter(x => x !== p && !x.frage && ![x.richtig, x.falsch].some(t => da.has(t)) && da.add(x.richtig) && da.add(x.falsch)).slice(0, 2);
  if (mehr.length === 2) return mische([p, ...mehr].flatMap(x => [r(x), f(x)]));
  const g = p.falsch2 || p.falsch; return mische([r(p), r(p), f(p), f(p, g), f(p), f(p, g)]);
}
// Wie mulmig ist der Figur beim Nachdenken? Läuft die Frist ab, bekommt sie überall Angst
const BANGE = { zeit: 0.3, kipp: 0.2, nebel: 0.35, schleuse: 0.25, paar: 0.2, fehler: 0.2, bruecke: 0.6, turm: 0.3, licht: 0.2, bauen: 0.15, inseln: 0.15 };
function bange(dt) {
  const l = lauf, q = l.art.frist ? l.frist / l.art.frist : 1; if (l.art.jagd || l.art.rennen) return; l.wart = (l.wart || 0) + dt;
  welt.aengstige(welt.figur, Math.max((BANGE[l.runde.spiel] ?? 0.3) * Math.min(1, Math.max(0, l.wart - 1) / 3), (0.45 - q) * 2.2), !['inseln', 'kipp'].includes(l.runde.spiel) && !l.art.komma);
}
async function waehle(k) { // k = -1: Frist abgelaufen. Freie Spiele melden statt einer Nummer ihr Ergebnis
  if (lauf?.phase !== 'waehlen' || (k >= 0 && !lauf.antworten[k])) return;
  const l = lauf, p = l.paar, loesung = p.richtigLoesung || p.richtig, gewaehlt = typeof k === 'object' ? k : l.antworten[k]; l.phase = 'springen'; $('antworten').replaceChildren(); welt.beruhige(welt.figur);
  if (gewaehlt?.gut) {
    await l.bild.gut(l.index, k, loesung, () => { melde(gewaehlt.meldung || fuelle(gewaehlt.paar || p)); [...$('fortschritt').children][l.index]?.classList.add('ok'); });
    if (l.leiste) { l.leiste.offen.shift(); l.leiste.da.push(p); l.leiste.da.sort((a, b) => a.zahl - b.zahl); }
    if (l.brett) l.brett.offen.delete(gewaehlt.paar);
    if (++l.index === l.n) return ziel();
    if (l.runde.spiel in BANGE) welt.fuehle(welt.figur, 'froh', 0.95);
    return zeigeAufgabe();
  }
  const q = gewaehlt?.paar || p; // auf dem Eis kann ein Wort aus einer anderen Aufgabe stammen
  l.stuerze++; l.strafen += l.satz.zeitstrafe; l.fehler.set(q, (l.fehler.get(q) || 0) + 1);
  if (l.leiste) l.leiste.offen.splice(1, 0, l.leiste.offen.shift());
  const ruf = k < 0 && l.frist <= 0 ? 'Zu langsam!' : l.art.sturz; setTimeout(() => lauf === l && rufe(ruf, 1.1), 900);
  await l.bild.schlecht(l.index, k, l.richtig, loesung);
  if (zeitUm()) return zeitAbgelaufen();
  const paarung = el('div', '', 'paarung'); if (q.worte) paarung.append(el('p', gewaehlt?.stimmt ? `„${gewaehlt.text.replace(/[„“.,!?;:]/g, '')}“ stimmt hier.` : `„${gewaehlt?.text}“ passt hier nicht.`), el('p', q.richtig, 'loesungstext')); else paarung.append(
    ...(gewaehlt && !gewaehlt.still ? [wortkasten(gewaehlt.text, gewaehlt.text === q.falsch ? q.falschLoesung : '', (q.satz || l.satz).erklaerungFalsch, false)] : []),
    wortkasten(l.leiste || l.brett ? q.frage : q.richtig, l.leiste || l.brett ? q.richtig : q.richtigLoesung, (q.satz || l.satz).erklaerungRichtig, true));
  dialog(ruf, [paarung,
    ...(q.frage && !l.leiste && !l.brett ? [el('p', l.art.frei || l.art.wissen ? q.frage : fuelle(q))] : []), ...(q.hinweis ? [el('p', q.hinweis)] : []),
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
  const l = lauf, { programm } = l; l.phase = 'ende'; const r = l.bild.rang?.(); l.platz ??= r?.platz; if (r?.quote && l.platz > r.quote) { l.strafen += l.satz.zeitstrafe; l.zuspaet = r.quote; }
  const s = Math.round(gesamt() * 10) / 10; programm.ergebnisse[l.nr] = { spiel: l.runde.spiel, zeit: s, stuerze: l.stuerze, fehler: l.fehler, platz: l.platz };
  const fertig = l.nr === programm.runden.length - 1, summe = Math.round(programm.ergebnisse.reduce((a, e) => a + e.zeit, 0) * 10) / 10;
  rufe(l.verpasst ? 'Krone verpasst!' : l.platz ? `${l.platz}. Platz!` : 'Geschafft!', fertig ? 1.9 : 1.2); welt.zeigeZiel(l.bild.ziel); welt.konfetti(l.bild.ziel.z, l.bild.ziel.y);
  const f = welt.figur, y = l.bild.ziel.y; f.rotation.y = 0;
  await bewege(fertig ? 2 : 1.3, p => juble(f, raum.jubel(), p, y));
  const kl = programm.klasse, lohn = probe ? [] : raum.belohne(Math.round(3 * Math.max(0, l.n - l.fehler.size) / l.n) + (l.stuerze ? 0 : 1) + (fertig && !l.verpasst && bestzeit(programm.schluessel) !== null && summe < bestzeit(programm.schluessel) ? 1 : 0));
  const tabelle = kl ? [kl.tabelle(kl.melde({ runde: l.nr + 1, zeit: summe, fehler: programm.ergebnisse.reduce((a, e) => a + e.stuerze, 0), fertig }))] : [];
  const nochmal = !kl && l.verpasst && ['Noch einmal klettern', () => starteRunde(programm, l.nr)], zusatz = l.zuspaet ? [el('p', `Nur die ersten ${l.zuspaet} kommen ohne Strafe weiter: ${l.satz.zeitstrafe} Strafsekunden.`)] : l.verpasst ? [el('p', 'Ein anderer war schneller. Hol dir die Krone im nächsten Versuch!')] : [];
  if (!fertig) return dialog('Runde geschafft!', [werte([[`${zahl(s)} s`, 'Diese Runde'], [`${zahl(summe)} s`, 'Gesamtzeit'], ...(l.platz ? [[`${l.platz}.`, 'Platz']] : [])]), ...zusatz, ...lohn, ...tabelle, el('p', `Als Nächstes: ${SPIELE[programm.runden[l.nr + 1].spiel]}`)], [['Nächste Runde', () => starteRunde(programm, l.nr + 1)], ...(nochmal ? [[...nochmal, true]] : [])]);
  const alt = bestzeit(programm.schluessel), rekord = alt === null || summe < alt; if (rekord && !probe && !l.verpasst) merke(programm.schluessel, summe);
  const stuerze = programm.ergebnisse.reduce((a, e) => a + e.stuerze, 0), teile = [werte([[`${zahl(summe)} s`, l.verpasst ? 'Gesamtzeit' : rekord ? 'Neue Bestzeit' : `Bestzeit ${zahl(alt)} s`], [String(stuerze), 'Fehler'], ...(!programm.show && l.platz ? [[`${l.platz}.`, 'Platz']] : [])])];
  if (programm.show) { const t = el('ol', '', programm.ergebnisse.length > 6 ? 'runden viele' : 'runden'); programm.ergebnisse.forEach(e => { const z = el('li'); z.append(marke(e.spiel), SPIELE[e.spiel], el('strong', `${e.platz ? e.platz + '. Platz\n' : ''}${zahl(e.zeit)} s`)); t.append(z); }); teile.push(t); }
  dialog(l.verpasst ? 'Krone verpasst!' : programm.show ? 'Show geschafft!' : 'Geschafft!', [...teile, ...zusatz, ...lohn, ...tabelle, ...uebungsliste(programm.ergebnisse.map(e => e.fehler))],
    kl ? [['Zur Bestenliste', kl.weiter]] : [...(nochmal && programm.show ? [nochmal] : []), ...(programm.weiter ? [programm.weiter] : []), [programm.show ? 'Neue Show' : 'Noch einmal', programm.nochmal, !!programm.weiter || !!(nochmal && programm.show)], [menueText(), zeigeMenue, true]]);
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
  stopp(); raum.verlasse(); lauf = demo = null; bewegungen = []; probe = false; editorOffen = true; $('leiste').hidden = true;
  $('start').hidden = $('ueben').hidden = $('karten').hidden = $('ansage').hidden = $('anzeige').hidden = true; $('editor').hidden = false;
  if (!editor) {
    if (!$('editorstil')) await new Promise(f => { const l = el('link'); Object.assign(l, { id: 'editorstil', rel: 'stylesheet', href: 'editor.css?v=38', onload: f, onerror: f }); document.head.append(l); });
    const { erstelleEditor } = await import('./editor.js?v=38');
    editor = erstelleEditor({
      wurzel: $('editor'), sammlung, dialog, marke,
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
  probe = false; const direkt = sammlung.saetze.find(x => frei(x) && '#' + x.id === location.hash);
  ladeWahl(); if (direkt) inhalt = direkt;
  zeigeMenue();
  const code = location.hash.match(/^#raum-(\w{4})$/)?.[1]; if (code) { history.replaceState(null, '', '#'); raum.frageRaum(code.toUpperCase()); }
}

// ---- Eingabe ----
$('welt').addEventListener('pointerdown', e => {
  if (lauf?.bild.lenke) { if (lauf.phase !== 'ende' && !griff) { griff = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { $('welt').setPointerCapture(e.pointerId); } catch {} } return; }
  if (lauf?.phase !== 'waehlen' || !e.isPrimary) return;
  const k = welt.getroffen(e.clientX, e.clientY, lauf.bild.treffer); if (k < 0) return;
  if (lauf.bild.zieh) { zug = { id: e.pointerId, k, x: e.clientX, y: e.clientY, an: false }; try { $('welt').setPointerCapture(e.pointerId); } catch {} } else lauf.bild.tippe ? lauf.bild.tippe(k) : waehle(k);
});
let zug = null; // ein Teil, das gerade mit dem Finger gezogen wird
addEventListener('pointermove', e => { if (zug?.id !== e.pointerId) return; zug.an ||= Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 14; if (zug.an && lauf?.phase === 'waehlen') lauf.bild.zieh?.(zug.k, welt.aufBoden(e.clientX, e.clientY)); });
['pointerup', 'pointercancel'].forEach(art => addEventListener(art, e => { if (zug?.id !== e.pointerId) return; const z = zug; zug = null; if (lauf?.phase !== 'waehlen' || !lauf.bild.zieh) return; if (z.an) lauf.bild.ablegen(z.k, art === 'pointerup' && welt.aufBoden(e.clientX, e.clientY)); else lauf.bild.tippe(z.k); }));
addEventListener('keydown', e => {
  if (lauf?.bild.lenke && $('dialog').hidden) { const t = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (t === ' ') { e.preventDefault(); if (!e.repeat) lauf.bild.springe?.(); } if (RICHTUNG[t]) { e.preventDefault(); if (!e.repeat) { tasten.add(t); nachTasten(); } } return; }
  if (e.repeat || lauf?.phase !== 'waehlen') return; const letzter = lauf.plaetze - 1;
  if (lauf.art.komma) { const nr = { ArrowLeft: 0, Enter: 0, ' ': 0, 1: 0, ArrowRight: 1, ArrowUp: 1, ',': 1, 2: 1 }[e.key]; if (nr !== undefined) { e.preventDefault(); $('antworten').children[nr]?.click(); } return; }
  if (lauf.bild.tippe) { // freies Laufen: Pfeile bewegen, Zahlen laufen zur Scholle
    const pfeil = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0.2, -1], ArrowDown: [-0.2, 1] }[e.key]; if (pfeil) { e.preventDefault(); lauf.bild.pfeil?.(...pfeil); } else if (e.key >= 1 && e.key <= 6) (lauf.bild.laufe || lauf.bild.tippe)(e.key - 1); else if (e.key === 'Enter') lauf.bild.tippe(lauf.antworten.length); return;
  }
  const k = { ArrowLeft: 0, ArrowRight: letzter, ArrowUp: letzter === 2 ? 1 : undefined, 1: 0, 2: 1, 3: 2 }[e.key]; if (k !== undefined) { e.preventDefault(); waehle(k); }
});
$('zurueck').onclick = zeigeMenue; $('springen').addEventListener('pointerdown', e => { e.preventDefault(); lauf?.bild.springe?.(); });
const raender = new ResizeObserver(() => { const u = $('aufgabe').offsetHeight && $('unten').offsetHeight; welt?.rand(u ? $('kopf').getBoundingClientRect().bottom : 0, u ? u + 18 : 0); document.documentElement.style.setProperty('--unten', u + 'px'); document.documentElement.style.setProperty('--oben', $('kopf').getBoundingClientRect().bottom + 12 + 'px'); }); ['unten', 'kopf'].forEach(x => raender.observe($(x)));
$('klassenwahl').onclick = waehleKlasse; $('figurknopf').onclick = () => raum.zeigeGarderobe(); $('raumknopf').onclick = () => raum.frageRaum(); $('uebenknopf').onclick = () => zeigeUeben(); $('showknopf').onclick = zeigeMenue;

// Nach dem Start merkt sich das Gerät alle Dateien (sw.js), damit beim nächsten Mal fast nichts mehr übertragen wird
async function merkeDateien() {
  try { await navigator.serviceWorker.register('sw.js'); const w = (await navigator.serviceWorker.ready).active; w.postMessage({ dateien: [location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map(x => x.name)] }); } catch { /* ohne Zwischenspeicher geht es auch */ }
}

// ---- Bildschleife ----
let letzte = 0; const vorherige = l => l.programm.ergebnisse.reduce((a, e, i) => a + (i < l.nr ? e.stuerze : 0), 0);
function bild(ms) {
  requestAnimationFrame(bild); if (ms - letzte < 10) return; // Bildschirme mit 120 Bildern pro Sekunde zeigen jedes zweite, das schont den Akku
  const echt = Math.min((ms - letzte) / 1000, 1), dt = Math.min(echt, 0.1); letzte = ms; // Uhr in Echtzeit, Bewegung begrenzt
  for (const b of [...bewegungen]) {
    if (!bewegungen.includes(b)) continue;
    b.t += dt; const p = Math.min(1, b.t / b.dauer); b.fn(p);
    if (p === 1) { bewegungen = bewegungen.filter(x => x !== b); b.fertig(); }
  }
  if (lauf?.programm.klasse) raum.verfolge(lauf.nr + (lauf.phase === 'ende' ? 1 : $('fortschritt').querySelectorAll('.ok').length / lauf.n), vorherige(lauf) + lauf.stuerze);
  raum?.sende();
  if (lauf) {
    // Die Uhr läuft nur beim Auswählen, beim Üben erst nach der freien Lesezeit
    if (lauf.phase === 'waehlen') {
      const liest = lauf.lesen > 0, show = lauf.programm.show; if (liest) lauf.lesen -= echt;
      if (!liest || show) lauf.zeit += echt; // in der Show zählt jede Sekunde, sonst hätten alle Schnellen 0,0 s
      if (zeitUm()) zeitAbgelaufen();
      else if (lauf.art.frist) { if (!liest) lauf.frist -= echt; lauf.bild.takt(dt, Math.max(0, lauf.frist / lauf.art.frist), waehle); if (lauf?.frist <= 0) waehle(lauf.bild.stand()); }
      else lauf.bild.takt?.(dt, 1, lauf.art.jagd ? eiImNest : lauf.art.komma ? kommaEreignis : lauf.art.rennen ? rennEreignis : waehle);
    }
    if (lauf.phase === 'waehlen') bange(dt);
    if (lauf.art.komma && lauf.phase === 'waehlen') maleSatz();
    if (lauf.phase === 'waehlen' || lauf.phase === 'springen' && $('dialog').hidden) { lauf.bild.immer?.(dt); zeigeRang(dt); }
    const grenze = lauf.runde.limit, rest = grenze ? Math.max(0, grenze - gesamt()) : gesamt() + vorher(), liest = !lauf.programm.show && lauf.phase === 'waehlen' && lauf.lesen > 0;
    $('zeit').textContent = zahl(rest);
    $('uhrtext').textContent = liest ? 'Lesezeit' : grenze ? 'Sekunden übrig' : lauf.programm.show ? 'Gesamtzeit' : 'Sekunden';
    $('uhr').className = 'reiter-s ' + (liest ? 'liest' : grenze && rest < 10 ? 'knapp' : '');
  }
  if (demo) { const d = demo; d.spiel.immer?.(dt); if (d.wahl) d.spiel.takt?.(dt, 1, k => d.entscheide?.(k)); } else if (!lauf) spiele.lobbyTakt(ms / 1000);
  if (!editorOffen) welt.zeichne(dt, ms / 1000, !!demo || !!lauf && lauf.phase !== 'ende');
  if (demo) { const c = $('welt'), z = demo.stift, f = Math.min(c.width / 960, c.height / 600); z.drawImage(c, (c.width - 960 * f) / 2, (c.height - 600 * f) / 2, 960 * f, 600 * f, 0, 0, 960, 600); }
}

try {
  const [antwort, modelle] = await Promise.all([hole(INHALT, { cache: 'no-cache' }), ladeModelle('modelle/', '?m=1').catch(f => { console.warn('Modelle fehlen', f); return {}; })]); // m: nur erhöhen, wenn sich die Modelle ändern
  sammlung = normalisiere(await antwort.json());
  if (!sammlung.saetze.length) { sammlung = null; throw new Error('Keine Aufgabensätze gefunden'); }
  ladeWahl();
  welt = erstelleWelt($('welt'), modelle);
  spiele = erstelleSpiele({ welt, bewege, warte, melde: (...x) => lauf && melde(...x) });
  raum = erstelleRaum({ $, el, dialog, chips, zahl, sammlung, frei, klassen, rundenVon, welt, spiele, bewege, starteShow, zeigeMenue, leere: () => { bewegungen = []; } });
  zeigeMenue(); folgeAdresse(); if (!location.hash && raum.imRaum()) raum.zeigeRaum(); addEventListener('hashchange', folgeAdresse); requestAnimationFrame(bild);
  merkeDateien();
} catch (f) {
  console.error(f);
  $('untertitel').textContent = inhalt ? 'Dieses Gerät kann die 3D-Ansicht nicht starten.' : 'Die Aufgaben konnten nicht geladen werden. Prüfe die Datei ' + INHALT + '.';
}

