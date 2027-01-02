// Editor für Lehrkräfte: Aufgabensätze ausfüllen, probespielen und als aufgaben.json speichern.
import { ausKommas, kommasText, normalisiere, neuesPaar, neuesLevel, neuerSatz, vergibKennungen, pruefe, ausTabelle, istLeer, neuerCode, neueShow, neueRunde, pruefeShow, kiAuftrag, ausKi, rundenFuer, rundenPaare, ausFolgen, ausBelegen, ausZeiten, ausRaetseln, folgenText, belegeText, zeitenText, raetselText, ausVergleichen, vergleicheText, ausPartnern, partnerText, ausTexten, texteText, SONDER, klassen, stufenText, OBERSTUFE, SPIELE } from './aufgaben.js?v=36';

const ENTWURF = 'glasbruecke:entwurf', DATEI = 'aufgaben.json', HOCHLADEN = 'https://github.com/SimFischer/Kronk-Game/upload/main/inhalte';
// Fingerabdruck eines Themas oder einer Show. Daran erkennt der Editor, ob jemand etwas geändert hat
const abdruck = x => { const t = JSON.stringify(x); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
// Alles, was bis Version 17 online war. Ältere Entwürfe haben noch nicht gespeichert, worauf sie aufbauen
const FRUEHER = new Set('1l9fin2 kwis04 hxe3uc slut08 xhesfe 154zsct 1r58cqx 71i3d1 3vs74h sxta9k 85nhke 13kpgir oel3ps 1ph80j7 1yuwmep 1ke4q0o 1m500et 2h71p3 8ymbt6 60yed1 1f8x73p 1fpz8nm 8cs2u9 19uuml2 1k8ld10 493eq6 cjpo33 uhepx8 mt33fe e9fqhz 1fvle7w 1b9ynv7 15153ud 1aw30gr a3cbey'.split(' '));
// Führt Entwurf und Online-Stand zusammen: Eigenes bleibt, alles Unveränderte kommt frisch von der Seite
function vereine(entwurf, online, basis) {
  const unveraendert = x => basis ? basis[x.id] === abdruck(x) : FRUEHER.has(abdruck(x)), da = new Map(entwurf.map(x => [x.id, x]));
  const aus = online.flatMap(o => { const d = da.get(o.id); return d ? [unveraendert(d) ? kopie(o) : d] : basis?.[o.id] ? [] : [kopie(o)]; });
  return [...aus, ...entwurf.filter(x => !online.some(o => o.id === x.id) && !unveraendert(x))];
}
const kopie = x => JSON.parse(JSON.stringify(x));
function el(tag, eigenschaften = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eigenschaften)) k in e && !k.startsWith('aria') ? e[k] = v : e.setAttribute(k, v);
  if (tag === 'button') e.type = 'button';
  e.append(...kinder.filter(k => k !== null)); return e;
}
const knopf = (text, onclick, className = 'schlicht', rest = {}) => el('button', { onclick, className, ...rest }, text);

export function erstelleEditor({ wurzel, sammlung, dialog, spiele, spieleShow, zumSpiel, marke }) {
  const original = JSON.stringify(sammlung), basis = Object.fromEntries([...sammlung.saetze, ...sammlung.shows].map(x => [x.id, abdruck(x)]));
  let daten = kopie(sammlung), satzNr = 0, levelNr = 0, showNr = -1, probeSpiel = 'bruecke', verlauf = [], gesichert = true, kasten, stand, zurueckKnopf, linkFeld, hinweis;
  const ort = { seite: 'klassen', klasse: null, fach: '', schritt: 0 }, aufgeklappt = new Set(); // wo man im Editor gerade ist
  const offen = new WeakSet(); // Zeilen mit aufgeklappter Frage
  try { const e = localStorage.getItem(ENTWURF); if (e) { const roh = JSON.parse(e), d = normalisiere(roh); if (d.saetze.length) {
    d.saetze.forEach(s => { const o = sammlung.saetze.find(x => x.id === s.id); s.fach ||= o?.fach || ''; s.jahrgang ||= o?.jahrgang || ''; }); // ältere Entwürfe ergänzen
    roh.saetze?.forEach?.((s, i) => { if (s?.versteckt === undefined && d.saetze[i] && !sammlung.saetze.some(x => x.id === d.saetze[i].id)) d.saetze[i].versteckt = true; }); // Neues bleibt versteckt, bis es jemand freischaltet
    d.saetze = vereine(d.saetze, sammlung.saetze, roh.basis); d.shows = vereine(d.shows, sammlung.shows, roh.basis);
    daten = { ...(sammlung.lehrercode ? { lehrercode: sammlung.lehrercode } : {}), ...d };
  } } } catch { /* kein Entwurf lesbar */ }

  const satz = () => daten.saetze[satzNr], level = () => satz().level[levelNr], show = () => daten.shows[showNr];
  const alle = () => [...daten.saetze, ...daten.shows], fachVon = x => x.fach.trim() || 'Ohne Fach', inKlasse = (x, k) => k ? klassen(x).includes(k) : !klassen(x).length;
  const klassenName = k => k >= OBERSTUFE ? 'Oberstufe' : k ? `${k}. Klasse` : 'Ohne Klasse', faecher = k => [...new Set(alle().filter(x => inKlasse(x, k)).map(fachVon))], hierher = x => fachVon(x) === ort.fach && inKlasse(x, ort.klasse), neuesFach = () => ort.fach === 'Ohne Fach' ? '' : ort.fach;
  const vergib = () => vergibKennungen([...daten.saetze, ...daten.shows]);
  const sauber = () => normalisiere(daten);
  function sichere() {
    const jetzt = JSON.stringify(sauber());
    try { if (jetzt === original) localStorage.removeItem(ENTWURF); else localStorage.setItem(ENTWURF, JSON.stringify({ ...JSON.parse(jetzt), basis })); gesichert = true; } catch { gesichert = false; }
    zeigeStand(jetzt !== original);
  }
  const merke = (vorher = JSON.stringify(daten)) => { if (verlauf.at(-1) !== vorher) verlauf.push(vorher); if (verlauf.length > 60) verlauf.shift(); if (zurueckKnopf) zurueckKnopf.disabled = false; };
  function aendere(fn) { merke(); fn(); zeichne(); sichere(); }
  function zurueck() {
    if (!verlauf.length) return;
    const vorher = daten.saetze.length + daten.shows.length; daten = JSON.parse(verlauf.pop()); if (vorher !== daten.saetze.length + daten.shows.length && ['thema', 'show'].includes(ort.seite)) { ort.seite = ort.fach ? 'fach' : 'klassen'; showNr = -1; }
    satzNr = Math.min(satzNr, daten.saetze.length - 1); showNr = Math.min(showNr, daten.shows.length - 1); levelNr = Math.max(0, Math.min(levelNr, satz().level.length - 1)); zeichne(); sichere();
  }

  // Ein Eingabefeld, das direkt in die Daten schreibt
  function eingabe(objekt, feld, rest = {}) {
    let vorher;
    const zahl = rest.type === 'number';
    return el('input', {
      value: objekt[feld], autocomplete: 'off', ...rest,
      onfocus: () => { vorher = JSON.stringify(daten); },
      oninput: e => { objekt[feld] = zahl ? (Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : 0) : e.target.value; sichere(); pruefen(); },
      onchange: e => {
        if (vorher) merke(vorher); vorher = JSON.stringify(daten);
        if (zahl) { objekt[feld] = Math.min(+rest.max, Math.max(+rest.min, objekt[feld])); if (feld === 'reihen' || feld === 'aufgaben') objekt[feld] = Math.round(objekt[feld]); e.target.value = objekt[feld]; sichere(); pruefen(); }
        rest.nachher?.();
      }
    });
  }
  const feld = (text, hilfe, input, klasse = '') => el('label', { className: klasse }, text, hilfe ? el('small', {}, hilfe) : null, input);

  function pruefen() {
    if (!['thema', 'show'].includes(ort.seite)) return; const { fehler, hinweise } = show() ? pruefeShow(show(), daten.saetze) : pruefe(satz());
    kasten.className = 'pruefung' + (fehler.length ? ' fehlt' : hinweise.length ? ' warnt' : '');
    const alle = [...fehler, ...hinweise];
    kasten.replaceChildren(el('p', {}, el('strong', {}, fehler.length ? 'Das fehlt noch:' : hinweise.length ? 'Spielbar. Tipps:' : 'Alles vollständig und spielbar.')),
      ...(alle.length ? [el('ul', {}, ...alle.slice(0, 6).map(t => el('li', {}, t)), ...(alle.length > 6 ? [el('li', {}, `und ${alle.length - 6} weitere`)] : []))] : []));
  }
  function zeigeStand(geaendert) {
    hinweis.hidden = gesichert && !geaendert; stand.textContent = !gesichert ? 'Dieser Browser sichert keinen Entwurf. Speichere die Datei, bevor du die Seite schließt.'
      : geaendert ? 'Deine Änderungen sind auf diesem Gerät gesichert. Die Klasse sieht sie erst nach dem Hochladen.' : '';
  }

  // Solange etwas noch nicht veröffentlicht ist, folgt der Direktlink dem Titel
  function benenne(x) {
    if ([...sammlung.saetze, ...sammlung.shows].some(y => y.id === x.id)) return;
    const alt = x.id; x.id = ''; vergib(); daten.shows.forEach(y => y.runden.forEach(z => { if (z.thema === alt) z.thema = x.id; })); if (linkFeld) linkFeld.textContent = adresse(x); sichere();
  }
  // ---- Aktionen ----
  function neu() { aendere(() => { showNr = -1; ort.seite = 'thema'; ort.schritt = 0; daten.saetze.push(neuerSatz({ fach: neuesFach(), jahrgang: (ort.klasse ? stufenText([ort.klasse]) : ''), titel: 'Neues Thema', versteckt: true, level: [{ paare: [{}, {}, {}, {}] }] })); satzNr = daten.saetze.length - 1; levelNr = 0; satz().id = ''; }); wurzel.scrollTop = 0; wurzel.querySelector('#e-titel').select(); }
  function spieleLevel() {
    const { fehler } = pruefe(satz());
    if (fehler.length) return zeigeFehler([[satz().titel, fehler]]);
    const s = sauber().saetze[satzNr]; if (!rundenPaare(s, levelNr + 1, probeSpiel).length) return zeigeFehler([[SPIELE[probeSpiel], ['Dieses Level hat keine Aufgaben für dieses Spiel.']]]);
    spiele(s, levelNr, probeSpiel);
  }
  const zeigeFehler = listen => dialog('Das fehlt noch', listen.map(([t, f]) => el('div', { className: 'wort' }, el('strong', {}, t || 'Ohne Titel'), ...f.slice(0, 4).map(x => el('p', {}, x)))), [['Verstanden', () => {}]]);
  async function speichere() {
    vergib(); const offenes = x => !x.versteckt, mangel = [...daten.saetze.filter(offenes).map(s => [s.titel, pruefe(s).fehler]), ...daten.shows.filter(offenes).map(s => [s.titel, pruefeShow(s, daten.saetze).fehler])].filter(([, f]) => f.length);
    if (mangel.length) return zeigeFehler(mangel);
    vergib(); sichere();
    const text = JSON.stringify(sauber(), null, 2) + '\n';
    try {
      if (window.claude?.use) {
        const d = await window.claude.use('downloads'); if (!d) throw 0;
        await d.save({ filename: DATEI, data: text });
      } else {
        const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: DATEI });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
    } catch { zeigeText(text); }
  }
  function zeigeText(text) {
    const t = el('textarea', { value: text, readOnly: true, 'aria-label': 'Inhalt der Datei' });
    dialog('Datei nicht gespeichert', [el('p', {}, `Du kannst den Inhalt stattdessen kopieren und in eine Datei mit dem Namen ${DATEI} einfügen.`), t],
      [['Text kopieren', () => { navigator.clipboard?.writeText(text).catch(() => zeigeText(text)); }], ['Schließen', () => {}, true]]);
  }
  const dateiwahl = el('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'e-datei', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let d; try { d = normalisiere(JSON.parse(await f.text())); } catch { d = { saetze: [] }; }
    if (!d.saetze.length) return dialog('Datei nicht lesbar', [el('p', {}, 'In dieser Datei stehen keine Aufgabensätze. Wähle eine Datei, die hier im Editor gespeichert wurde.')], [['Verstanden', () => {}]]);
    dialog('Datei öffnen', [el('p', {}, `Gefunden: ${d.saetze.map(s => s.titel || 'Ohne Titel').join(', ')}`)], [
      ['Hinzufügen', () => aendere(() => { satzNr = daten.saetze.length; fuegeHinzu(d); levelNr = 0; zuThema(d.saetze[0]); })],
      ['Alles ersetzen', () => aendere(() => { daten = { ...(daten.lehrercode ? { lehrercode: daten.lehrercode } : {}), ...d }; satzNr = levelNr = 0; showNr = -1; Object.assign(ort, { seite: 'klassen', klasse: null, fach: '' }); }), true], ['Abbrechen', () => {}, true]]);
  } });
  const zuThema = x => { if (!inKlasse(x, ort.klasse)) ort.klasse = klassen(x)[0] || 0; ort.fach = fachVon(x); ort.seite = 'fach'; };
  // Neue Themen und Shows anhängen. Kennungen können sich dabei ändern, die Runden ziehen mit
  function fuegeHinzu(d) {
    const alt = d.saetze.map(s => s.id); daten.saetze.push(...d.saetze); daten.shows.push(...d.shows); vergib();
    const neu = new Map(alt.map((id, i) => [id, d.saetze[i].id])); d.shows.forEach(s => s.runden.forEach(x => { x.thema = neu.get(x.thema) || x.thema; }));
  }
  function fuegeEin(paare, abZeile) {
    if (!paare.length) return;
    aendere(() => { const p = level().paare; if (abZeile === undefined) { level().paare = [...p.filter(x => !istLeer(x)), ...paare]; } else p.splice(abZeile, istLeer(p[abZeile]) ? 1 : 0, ...paare); });
  }
  function einfuegen() {
    const t = el('textarea', { id: 'e-tabelle', 'aria-label': 'Zeilen zum Einfügen', placeholder: 'laufen; lief; kaufen; kaufte\nfliegen; flog; siegen; siegte' });
    dialog('Liste einfügen', [el('p', {}, 'Eine Aufgabe pro Zeile, kopiert aus Excel oder Word oder mit Semikolon getrennt. Reihenfolge: richtig; Lösungsform; falsch; Lösungsform; eigene Frage; Hinweis; zweite falsche Antwort. Bei nur zwei Spalten: richtig; falsch.'), t],
      [['Einfügen', () => fuegeEin(ausTabelle(t.value))], ['Abbrechen', () => {}, true]]);
    t.focus();
  }

  const taugt = (t, l, spiel) => rundenPaare(t, l, spiel).length > 0;
  function neueShowAnlegen() {
    vergib(); const da = daten.saetze.filter(hierher), sicht = [...da.filter(t => !t.versteckt), ...da.filter(t => t.versteckt)], fuer = (spiel, i) => { const p = sicht.filter(t => taugt(t, 0, spiel)), w = p.some(t => !t.versteckt) ? p.filter(t => !t.versteckt) : p; return (w[i % w.length] || sicht[0]).id; };
    aendere(() => { daten.shows.push(neueShow({ fach: neuesFach(), jahrgang: (ort.klasse ? stufenText([ort.klasse]) : ''), titel: 'Neue Show', versteckt: true, runden: Object.keys(SPIELE).slice(0, 4).map((spiel, i) => ({ spiel, thema: fuer(spiel, i) })) })); showNr = daten.shows.length - 1; ort.seite = 'show'; ort.schritt = 0; }); wurzel.scrollTop = 0; wurzel.querySelector('#e-stitel').select();
  }
  // ---- Mit KI: Auftrag kopieren, Antwort einfügen ----
  const ki = { fach: '', klasse: '', thema: '', wunsch: '', teile: 4 };
  function kiFenster() {
    if (ort.klasse !== null) { ki.fach = neuesFach(); ki.klasse = (ort.klasse ? stufenText([ort.klasse]) : ''); }
    const f = (k, name, platz) => el('label', { className: 'kifeld' }, name, el('input', { value: ki[k], placeholder: platz, autocomplete: 'off', id: 'ki-' + k, oninput: e => { ki[k] = e.target.value; neu(); } }));
    const auswahl = el('select', { id: 'ki-teile', onchange: e => { ki.teile = +e.target.value; neu(); } }, el('option', { value: 4, selected: ki.teile === 4 }, 'Ganze Show mit 4 Übungen'), el('option', { value: 1, selected: ki.teile === 1 }, 'Nur eine Übung'));
    const auftrag = el('textarea', { readOnly: true, id: 'ki-auftrag', 'aria-label': 'Auftrag für die KI' }), antwort = el('textarea', { id: 'ki-antwort', 'aria-label': 'Antwort der KI', placeholder: 'Antwort der KI hier einfügen' }), info = el('p', { role: 'status' });
    const bereit = () => ki.fach.trim() && ki.klasse.trim() && ki.thema.trim();
    const kopieren = knopf('Auftrag kopieren', async () => { try { await navigator.clipboard.writeText(auftrag.value); info.textContent = 'Kopiert. Füge den Auftrag jetzt in deine KI ein.'; } catch { auftrag.focus(); auftrag.select(); info.textContent = 'Der Auftrag ist markiert. Kopiere ihn mit Strg+C oder über das Menü.'; } }, '');
    function neu() { auftrag.value = bereit() ? kiAuftrag(ki) : 'Trage zuerst Fach, Klasse und Thema ein.'; kopieren.disabled = !bereit(); }
    dialog('Aufgaben mit KI erstellen', [
      el('div', { className: 'kifelder' }, f('fach', 'Fach', 'Deutsch'), f('klasse', 'Klasse', '5'), f('thema', 'Thema', 'Die vier Fälle'), f('wunsch', 'Wunsch (freiwillig)', 'Nur Wörter zum Thema Tiere'), el('label', { className: 'kifeld' }, 'Umfang', auswahl)),
      el('p', {}, el('strong', {}, '1. Auftrag kopieren und einer KI geben')), auftrag, kopieren, info,
      el('p', {}, el('strong', {}, '2. Die ganze Antwort der KI hier einfügen')), antwort,
      el('p', {}, 'Prüfe die Aufgaben danach. Eine KI macht Fehler.')
    ], [['Aufgaben übernehmen', () => uebernimm(antwort.value)], ['Schließen', () => {}, true]]);
    neu(); document.getElementById(ki.thema ? 'ki-antwort' : 'ki-thema').focus({ preventScroll: true });
  }
  function uebernimm(t) {
    const d = ausKi(t, { fach: ki.fach.trim(), klasse: ki.klasse.trim(), thema: ki.thema.trim() || 'Neues Thema' });
    if (!d.saetze.length) return dialog('Keine Aufgaben gefunden', [el('p', {}, 'In dem Text stehen keine Aufgabenzeilen. Kopiere die ganze Antwort der KI. Jede Aufgabe braucht senkrechte Striche (|) zwischen den Antworten.')], [['Zurück', () => { kiFenster(); document.getElementById('ki-antwort').value = t; }]]);
    aendere(() => {
      const anfang = daten.saetze.length; d.saetze.forEach(x => { x.versteckt = true; }); vergib(); vergibKennungen(d.saetze);
      const s = d.saetze.length > 1 ? [neueShow({ fach: ki.fach, jahrgang: ki.klasse, titel: d.titel, versteckt: true, runden: rundenFuer(d.saetze) })] : [];
      fuegeHinzu({ saetze: d.saetze, shows: s }); satzNr = anfang; levelNr = 0; showNr = -1; zuThema(d.saetze[0]);
    });
    wurzel.scrollTop = 0; ki.thema = ki.wunsch = '';
    const n = d.saetze.reduce((a, x) => a + x.level[0].paare.length + SONDER.reduce((b, k) => b + x.level[0][k].length, 0), 0);
    dialog('Übernommen', [el('p', {}, `${n} Aufgaben in ${d.saetze.length === 1 ? 'einem Thema' : d.saetze.length + ' Themen'}${d.verworfen ? `. ${d.verworfen} unvollständige Zeilen wurden ausgelassen` : ''}.`), el('ul', { className: 'ueben' }, ...d.saetze.map(x => el('li', {}, x.titel))), el('p', {}, 'Noch ist alles versteckt. Lies die Aufgaben durch und schalte sie dann frei.')], [['Verstanden', () => {}]]);
  }

  function codeBereich() {
    const f = el('input', { id: 'e-code', type: 'text', autocomplete: 'off', maxLength: 64, 'aria-describedby': 'e-codeinfo' }), info = el('p', { className: 'hilfe', id: 'e-codeinfo', role: 'status' });
    const neu = JSON.stringify(daten.lehrercode) !== JSON.stringify(sammlung.lehrercode);
    info.textContent = neu ? 'Der neue Code gilt, sobald du die Datei gespeichert und hochgeladen hast.' : daten.lehrercode ? 'Der Editor ist mit einem Code geschützt. Hier kannst du ihn ändern.' : 'Der Editor ist noch für alle offen. Lege einen Code fest, speichere die Datei und lade sie hoch.';
    return el('section', { className: 'kasten' }, el('h3', {}, 'Lehrkräftecode'), info,
      el('div', { className: 'felder' }, feld('Neuer Code', 'Mindestens 6 Zeichen, groß oder klein ist egal. Nimm kein Passwort, das du woanders benutzt.', f)),
      el('div', { className: 'leiste', style: 'margin:14px 0 0' }, knopf('Code festlegen', async () => {
        const c = f.value.trim(); if (c.length < 6) { info.textContent = 'Der Code braucht mindestens 6 Zeichen.'; f.focus(); return; }
        let wert; try { wert = await neuerCode(c); } catch { info.textContent = 'Dieser Browser kann keinen Code festlegen.'; return; }
        aendere(() => { daten.lehrercode = wert; });
      })));
  }

  // ---- Darstellung ----
  function zeile(p, i) {
    const auf = offen.has(p) || p.frage || p.hinweis || p.falsch2, n = `Zeile ${i + 1}: `;
    const zelle = (f, klasse, name) => {
      const e = eingabe(p, f, { className: klasse, 'aria-label': n + name });
      e.addEventListener('paste', ev => { const t = ev.clipboardData?.getData('text/plain') || ''; if (/\t|\n./.test(t.trim())) { ev.preventDefault(); fuegeEin(ausTabelle(t), i); } });
      e.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); e.blur(); if (i === level().paare.length - 1) aendere(() => level().paare.push(neuesPaar())); wurzel.querySelectorAll('.paar:not(.kopf)')[i + 1].querySelector('input').focus(); } });
      return e;
    };
    return el('div', { className: 'paar' }, el('span', { className: 'nr' }, String(i + 1)),
      zelle('richtig', 'g', 'richtige Antwort'), zelle('richtigLoesung', 'g', 'Lösungsform der richtigen Antwort'), zelle('falsch', 'f', 'falsche Antwort'), zelle('falschLoesung', 'f', 'Lösungsform der falschen Antwort'),
      knopf('Mehr', () => { offen.has(p) ? offen.delete(p) : offen.add(p); zeichne(); }, 'schlicht', { 'aria-expanded': !!auf, disabled: !!(p.frage || p.hinweis || p.falsch2) }),
      knopf('×', () => aendere(() => level().paare.splice(i, 1)), 'schlicht', { 'aria-label': n + 'löschen' }),
      auf ? el('div', { className: 'extra' }, eingabe(p, 'frage', { placeholder: 'Eigene Frage oder Satz mit ___', 'aria-label': n + 'eigene Frage' }), eingabe(p, 'falsch2', { placeholder: 'Zweite falsche Antwort', className: 'f', 'aria-label': n + 'zweite falsche Antwort' }), eingabe(p, 'hinweis', { placeholder: 'Hinweis nach einem Fehler', 'aria-label': n + 'Hinweis' })) : null);
  }
  // Aufgaben für Brückenbauer und Eierjagd: eine pro Zeile
  function zeilenfeld(l, k, name, hilfe, platz, lesen, schreiben) {
    let vorher; return el('label', { className: 'zeilenfeld' }, name, el('small', {}, hilfe), el('textarea', { id: 'e-' + k, value: schreiben(l[k]), placeholder: platz, rows: 4, spellcheck: false, onfocus: () => { vorher = JSON.stringify(daten); }, oninput: e => { l[k] = lesen(e.target.value); sichere(); pruefen(); }, onchange: () => { if (vorher) merke(vorher); vorher = JSON.stringify(daten); } }));
  }
  // ---- Seiten ----
  const knopfMitBild = (spiel, text, onclick, rest = {}) => el('button', { onclick, className: 'spielkarte', ...rest }, marke(spiel), el('b', {}, text));
  const anzahl = (n, eins, viele) => `${n || 'Keine'} ${n === 1 ? eins : viele}`;
  const aufgabenVon = s => s.level.reduce((a, l) => a + l.paare.filter(p => !istLeer(p)).length + SONDER.reduce((b, k) => b + l[k].length, 0), 0);
  const kopfzeile = (titel, hilfe) => el('div', { className: 'titel' }, el('h2', {}, titel), hilfe ? el('p', { className: 'hilfe' }, hilfe) : null);

  function klassenSeite() {
    const da = [...new Set([5, 6, 7, 8, 9, 10, 11, ...alle().flatMap(klassen)])].sort((a, b) => a - b); if (alle().some(x => !klassen(x).length)) da.push(0);
    return [kopfzeile('Für welche Klasse?', 'Wähle eine Klasse. Danach siehst du nur, was zu ihr gehört.'),
      el('div', { className: 'karten klassen' }, ...da.map(k => {
        const n = daten.saetze.filter(x => inKlasse(x, k)).length, m = daten.shows.filter(x => inKlasse(x, k)).length;
        return el('button', { className: 'karte-k' + (n + m ? '' : ' leer'), onclick: () => gehe('faecher', { klasse: k, fach: '' }) }, el('strong', {}, k >= OBERSTUFE ? '11–13' : k ? String(k) : '?'), el('b', {}, k >= OBERSTUFE ? 'Oberstufe' : k ? 'Klasse' : 'Ohne Klasse'), el('small', {}, n + m ? `${anzahl(n, 'Thema', 'Themen')}, ${anzahl(m, 'Show', 'Shows')}` : 'Noch leer'));
      }))];
  }
  function fachSeite() {
    const hier = faecher(ort.klasse), andere = [...new Set(alle().map(fachVon))].filter(f => !hier.includes(f)), f = el('input', { id: 'e-neufach', placeholder: 'Zum Beispiel Englisch', autocomplete: 'off' });
    const los = () => { const t = f.value.trim(); if (t) gehe('fach', { fach: t }); else f.focus(); }; f.onkeydown = e => { if (e.key === 'Enter') los(); };
    return [kopfzeile(`${klassenName(ort.klasse)}: Welches Fach?`),
      el('div', { className: 'karten' }, ...[...hier, ...andere].map(x => { const n = daten.saetze.filter(s => fachVon(s) === x && inKlasse(s, ort.klasse)).length; return el('button', { className: 'karte-k breit' + (hier.includes(x) ? '' : ' leer'), onclick: () => gehe('fach', { fach: x }) }, el('b', {}, x), el('small', {}, n ? anzahl(n, 'Thema', 'Themen') : 'Noch leer')); })),
      el('section', { className: 'kasten' }, el('label', { for: 'e-neufach' }, 'Anderes Fach', f), el('div', { className: 'leiste' }, knopf('Fach öffnen', los)))];
  }
  function themenSeite() {
    const s = daten.saetze.map((x, i) => [x, i]).filter(([x]) => hierher(x)), w = daten.shows.map((x, i) => [x, i]).filter(([x]) => hierher(x));
    const karte = (x, info, bilder, auf) => el('article', { className: 'eintrag' + (x.versteckt ? ' aus' : '') },
      el('button', { className: 'auf', onclick: auf }, el('b', {}, x.titel || 'Ohne Titel'), el('small', {}, info), bilder), schalter(x));
    return [kopfzeile(`${ort.fach}, ${klassenName(ort.klasse)}`, 'Mit dem Schalter bestimmst du, was die Klasse im Spiel sieht.'),
      el('section', {}, el('h3', {}, 'Themen'), el('div', { className: 'karten' },
        ...s.map(([x, i]) => karte(x, `${anzahl(aufgabenVon(x), 'Aufgabe', 'Aufgaben')}, ${anzahl(x.level.length, 'Level', 'Level')}`, null, () => gehe('thema', { nr: i }))),
        el('button', { className: 'dazu', onclick: () => gehe('neu') }, el('b', {}, 'Neues Thema'), el('small', {}, 'Mit KI, selbst geschrieben oder aus einer Datei')))),
      el('section', {}, el('h3', {}, 'Shows'), el('p', { className: 'hilfe' }, 'Eine Show reiht mehrere Spiele mit deinen Themen aneinander.'), el('div', { className: 'karten' },
        ...w.map(([x, i]) => karte(x, anzahl(x.runden.length, 'Runde', 'Runden'), el('span', { className: 'bilder' }, ...x.runden.slice(0, 6).map(r => marke(r.spiel))), () => gehe('show', { nr: i }))),
        s.length ? el('button', { className: 'dazu', onclick: neueShowAnlegen }, el('b', {}, 'Neue Show'), el('small', {}, 'Aus den Themen dieser Klasse')) : el('p', { className: 'hilfe' }, 'Lege zuerst ein Thema an.')))];
  }
  function neuSeite() {
    const w = (titel, text, fn, art = '') => el('button', { className: 'weg ' + art, onclick: fn }, el('b', {}, titel), el('span', {}, text));
    return [kopfzeile('Wie möchtest du anfangen?', `Das neue Thema kommt zu ${ort.fach}, ${klassenName(ort.klasse)}. Die Klasse sieht es erst, wenn du es freischaltest.`),
      el('div', { className: 'wege' }, w('Mit KI erstellen', 'Du nennst das Thema und bekommst einen fertigen Auftrag für deine KI. Ihre Antwort wird hier zu Aufgaben und einer Show.', kiFenster, 'vorn'),
        w('Selbst schreiben', 'Du trägst Fragen und Antworten in eine Tabelle ein oder fügst eine Liste aus Excel oder Word ein.', neu),
        w('Datei öffnen', 'Du lädst eine Datei, die du früher hier gespeichert hast oder die dir jemand geschickt hat.', () => dateiwahl.click()))];
  }
  // Ein Schalter für die Sichtbarkeit. Unfertiges lässt sich nicht freischalten
  function schalter(x, gross) {
    return el('button', { className: 'schalter' + (gross ? ' gross-s' : ''), role: 'switch', 'aria-checked': String(!x.versteckt), 'aria-label': `${x.titel || 'Ohne Titel'} für die Klasse sichtbar`, onclick: () => {
      if (x.versteckt) { const { fehler } = x.runden ? pruefeShow(x, daten.saetze) : pruefe(x); if (fehler.length) return zeigeFehler([[x.titel, fehler]]); }
      aendere(() => { x.versteckt = !x.versteckt; });
    } }, el('i', {}), el('span', {}, gross ? (x.versteckt ? 'Die Klasse sieht das noch nicht' : 'Für die Klasse sichtbar') : x.versteckt ? 'Versteckt' : 'Sichtbar'));
  }
  const klassenWahl = x => el('div', { className: 'klassenwahl', role: 'group', 'aria-label': 'Klassen' }, ...[...new Set([5, 6, 7, 8, 9, 10, 11, ...klassen(x)])].sort((a, b) => a - b).map(k => knopf(stufenText([k]), () => aendere(() => {
    const d = new Set(klassen(x)); d.has(k) ? d.delete(k) : d.add(k); x.jahrgang = stufenText([...d].sort((a, b) => a - b)); if (!inKlasse(x, ort.klasse)) ort.klasse = klassen(x)[0] || 0;
  }), 'schlicht', { 'aria-pressed': String(klassen(x).includes(k)), 'aria-label': k >= OBERSTUFE ? 'Oberstufe' : `Klasse ${k}` })));
  const fachFeld = x => feld('Fach', '', eingabe(x, 'fach', { nachher: () => { ort.fach = fachVon(x); setTimeout(zeichne, 250); } }));
  // Selten gebrauchte Angaben bleiben zugeklappt, bis sie jemand öffnet
  const klappe = (id, titel, ...inhalt) => el('details', { open: aufgeklappt.has(id), ontoggle: e => { e.target.open ? aufgeklappt.add(id) : aufgeklappt.delete(id); } }, el('summary', {}, titel), ...inhalt);

  // ---- Ein Thema in vier Schritten ----
  const themaSchritte = s => [
    ['Thema', () => [kopfzeile('Worum geht es?'),
      el('section', { className: 'kasten' }, el('div', { className: 'felder' },
        feld('Name des Themas', 'So heißt es im Startmenü.', eingabe(s, 'titel', { id: 'e-titel', nachher: () => { benenne(s); beschrifte(s); } }), 'ganz'),
        feld('Frage für alle Aufgaben', 'Zum Beispiel: Welche Wortart ist das?', eingabe(s, 'aufgabe', { id: 'e-aufgabe' }), 'ganz'),
        el('div', { className: 'ganz' }, el('strong', {}, 'Klassen'), klassenWahl(s)), fachFeld(s))),
      klappe('mehr', 'Weitere Angaben (freiwillig)', el('div', { className: 'felder' },
        feld('Kurze Frage', 'Steht beim Spielen groß unten im Bild.', eingabe(s, 'kurz', { id: 'e-kurz' })),
        feld('Sammelregel', 'Für Rollende Kugeln: Sammle starke Verben', eingabe(s, 'sammeln', { id: 'e-sammeln' })),
        feld('Ja-Nein-Frage', 'Für Rotes Licht: Ist „[Aufgabe]“ ein [Antwort]? Bei Lücken: [Satz] Ist „[Antwort]“ richtig geschrieben? Oder schwerer: [Satz] Ist dieser Satz fehlerfrei? Die Klammern werden im Spiel ersetzt.', eingabe(s, 'jaNein', { id: 'e-janein' }), 'ganz'),
        feld('Erklärung zur richtigen Antwort', 'Erscheint nach einem Fehler.', eingabe(s, 'erklaerungRichtig', { id: 'e-er' })),
        feld('Erklärung zur falschen Antwort', 'Erscheint nach einem Fehler.', eingabe(s, 'erklaerungFalsch', { id: 'e-ef' })),
        feld('Lesezeit in Sekunden', 'Pro Aufgabe, nur beim Üben', eingabe(s, 'lesezeit', { id: 'e-lese', type: 'number', min: 0, max: 30, step: 0.5, inputMode: 'decimal' })),
        feld('Strafzeit in Sekunden', 'Pro Fehler', eingabe(s, 'zeitstrafe', { id: 'e-strafe', type: 'number', min: 0, max: 60, step: 1, inputMode: 'numeric' })))),
      el('div', { className: 'leiste rand' },
        knopf('Thema duplizieren', () => aendere(() => { const k = kopie(s); k.titel += ' (Kopie)'; k.id = ''; k.versteckt = true; daten.saetze.splice(++satzNr, 0, k); levelNr = 0; })),
        knopf('Thema löschen', () => aendere(() => { daten.saetze.splice(satzNr, 1); satzNr = Math.max(0, satzNr - 1); levelNr = 0; ort.seite = 'fach'; }), 'schlicht', { disabled: daten.saetze.length < 2 }))]],
    ['Aufgaben', () => { const l = level(); return [kopfzeile('Aufgaben', 'Grün ist richtig, Rot ist falsch. Unter „Mehr“ bekommt eine Zeile einen eigenen Satz mit Lücke (___), eine zweite falsche Antwort oder einen Hinweis.'),
      el('div', { className: 'reiter' }, ...s.level.map((x, i) => knopf(x.name || `Level ${i + 1}`, () => { levelNr = i; zeichne(); }, 'schlicht', { 'aria-pressed': String(i === levelNr) })),
        knopf('Neues Level', () => aendere(() => { s.level.push(neuesLevel({ paare: [{}, {}, {}, {}] }, s.level.length + 1)); levelNr = s.level.length - 1; }), 'leise')),
      ...(l ? [el('section', { className: 'kasten' },
        el('div', { className: 'paar kopf' }, el('span'), el('span', {}, 'Richtige Antwort'), el('span', {}, 'Lösungsform'), el('span', {}, 'Falsche Antwort'), el('span', {}, 'Lösungsform')),
        ...l.paare.map(zeile),
        el('div', { className: 'leiste' }, knopf('Neue Zeile', () => { aendere(() => l.paare.push(neuesPaar())); [...wurzel.querySelectorAll('.paar:not(.kopf)')].at(-1).querySelector('input').focus(); }, ''), knopf('Liste einfügen', einfuegen)),
        el('p', { className: 'hilfe' }, 'Die Lösungsform ist freiwillig und erscheint nach der Antwort, zum Beispiel „lief“ zu „laufen“.')),
      klappe('folgen', `Reihenfolgen für den Brückenbauer (${l.folgen.length})`, zeilenfeld(l, 'folgen', 'Eine pro Zeile', 'Frage | erster Teil > zweiter Teil > dritter Teil. 3 bis 6 Teile.', 'Ordne das klassische Drama: | Exposition > Höhepunkt > Katastrophe', ausFolgen, folgenText)),
      klappe('kommas', `Sätze für den Kommasprung (${l.kommas.length})`, zeilenfeld(l, 'kommas', 'Ein Satz pro Zeile', 'Satz mit allen Kommas | kurze Erklärung. 4 bis 16 Wörter. Für die Auswahl einer Schreibung steht die richtige vorn: {dass/das}', 'Ich hoffe, {dass/das} du kommst. | Der Nebensatz wird mit Komma abgetrennt.', ausKommas, kommasText)),
      klappe('belege', `Nester für Eierjagd und Kippinsel (${l.belege.length})`, zeilenfeld(l, 'belege', 'Ein Nest pro Zeile', 'Name | Ei; Ei; Ei. Gut sind 2 bis 4 Nester mit je 4 bis 8 Eiern. Bleibt das Feld leer, entstehen die Nester aus den Aufgaben oben.', 'Präpositionen | unter; neben; zwischen; hinter\nKonjunktionen | und; weil; obwohl; sondern', ausBelegen, belegeText)),
      klappe('zeiten', `Ereignisse für den Zeitsprung (${l.zeiten.length})`, zeilenfeld(l, 'zeiten', 'Ein Ereignis pro Zeile', 'Zeit | Ereignis | kurze Erklärung (freiwillig). Mindestens 4 aus verschiedenen Jahren, gut sind 8 bis 12. Auch möglich: um 30, 44 v. Chr., 6. Jahrhundert. Die Jahreszahl darf nicht im Ereignis stehen.', '313 | Mailänder Vereinbarung\n1517 | Luthers 95 Thesen', ausZeiten, zeitenText)),
      klappe('raetsel', `Rätsel für die Nebelinsel (${l.raetsel.length})`, zeilenfeld(l, 'raetsel', 'Ein Rätsel pro Zeile', 'Gesuchter Name | schwerer Hinweis; mittlerer; leichter | falscher Name; falscher Name. Die falschen Namen sind freiwillig, sonst kommen sie aus den anderen Rätseln.', 'Bonifatius | Ich war Mönch; Ich zog als Missionar durch Germanien; Ich fällte die Donareiche | Paulus; Nero; Konstantin', ausRaetseln, raetselText)),
      klappe('vergleiche', `Aussagen für das Schleusenspiel (${l.vergleiche.length})`, zeilenfeld(l, 'vergleiche', 'Eine Aussage pro Zeile', 'Aussage | Becken; Becken | kurze Erklärung (freiwillig). Nenne alle Becken, zu denen die Aussage passt. Insgesamt sind es 2 bis 4 verschiedene Becken.', 'Hat Verse und Strophen | Lyrik\nErzählt eine Handlung | Epik; Dramatik', ausVergleichen, vergleicheText)),
      klappe('partner', `Paare für den Paarsprung (${l.partner.length})`, zeilenfeld(l, 'partner', 'Ein Paar pro Zeile', 'Begriff | was dazugehört | kurze Erklärung (freiwillig). Mindestens 4 Paare, gut sind 8 bis 12. Die zweite Hälfte hat höchstens 45 Zeichen.', 'Metapher | Wüstenschiff\nAlliteration | Milch macht müde Männer munter', ausPartnern, partnerText)),
      klappe('texte', `Texte für den Fehlersucher (${l.texte.length})`, zeilenfeld(l, 'texte', 'Ein kurzer Text pro Zeile', 'Text | kurze Erklärung (freiwillig). 4 bis 20 Wörter mit 1 bis 3 Fehlern. Ein Fehler steht so da: {richtig/falsch}, mit Auswahl beim Verbessern: {richtig/falsch/auch falsch}. Bleibt das Feld leer, entstehen die Texte aus Aufgaben mit Lücke (___).', 'Goethe schrieb das Drama {Faust/Die Räuber/Woyzeck} über einen Gelehrten.', ausTexten, texteText)),
      klappe('level', 'Dieses Level einstellen', el('div', { className: 'felder' },
        feld('Name', '', eingabe(l, 'name', { id: 'e-lname', nachher: () => { wurzel.querySelectorAll('.reiter button')[levelNr].textContent = l.name || `Level ${levelNr + 1}`; } })), feld('Kurzbeschreibung', '', eingabe(l, 'beschreibung', { id: 'e-lbes' })),
        feld('Aufgaben pro Durchgang', '', eingabe(l, 'reihen', { id: 'e-reihen', type: 'number', min: 1, max: 20, step: 1, inputMode: 'numeric' })), feld('Zeitlimit in Sekunden (0 = keins)', '', eingabe(l, 'zeitlimit', { id: 'e-limit', type: 'number', min: 0, max: 900, step: 5, inputMode: 'numeric' }))),
        el('label', { className: 'haken' }, el('input', { type: 'checkbox', id: 'e-kette', checked: l.kette, onchange: e => aendere(() => { l.kette = e.target.checked; }) }), 'Im Irrgarten bauen die Aufgaben aufeinander auf und kommen genau in dieser Reihenfolge'),
        el('div', { className: 'leiste' }, knopf('Level löschen', () => aendere(() => { s.level.splice(levelNr, 1); levelNr = Math.max(0, levelNr - 1); }), 'schlicht', { disabled: s.level.length < 2 })))] : [el('p', { className: 'hilfe' }, 'Lege zuerst ein Level an.')]), kasten]; }],
    ['Ausprobieren', () => [kopfzeile('Ausprobieren', 'Tippe auf ein Spiel. Es startet sofort mit deinen Aufgaben, und „Zum Editor“ bringt dich hierher zurück.'),
      s.level.length > 1 ? el('div', { className: 'reiter' }, ...s.level.map((x, i) => knopf(x.name || `Level ${i + 1}`, () => { levelNr = i; zeichne(); }, 'schlicht', { 'aria-pressed': String(i === levelNr) }))) : null,
      el('div', { className: 'spiele' }, ...Object.entries(SPIELE).map(([k, n]) => knopfMitBild(k, n, () => { probeSpiel = k; spieleLevel(); }, { disabled: !level() || !rundenPaare(sauber().saetze[satzNr], levelNr + 1, k).length }))),
      el('p', { className: 'hilfe' }, 'Blasse Spiele brauchen andere Aufgaben, zum Beispiel Ereignisse für den Zeitsprung, Rätsel für die Nebelinsel oder Paare für den Paarsprung. Du trägst sie unter „Aufgaben“ ein.'), kasten]],
    ['Freigeben', () => freigabe(s)]];

  // ---- Eine Show in drei Schritten ----
  const showSchritte = s => [
    ['Runden', () => {
      const wahl = (x, k, name, liste) => el('select', { 'aria-label': name, onchange: e => aendere(() => { if (k === 'thema') { const [id, l] = e.target.value.split('|'); x.thema = id; x.level = +l; } else x[k] = e.target.value; }) }, ...liste.map(w => w.gruppe ? el('optgroup', { label: w.gruppe }, ...w.liste.map(punkt)) : punkt(w))), punkt = ([wert, text, an, aus]) => el('option', { value: wert, selected: !!an, disabled: !!aus && !an }, text);
      const tausche = (i, j) => aendere(() => { [s.runden[i], s.runden[j]] = [s.runden[j], s.runden[i]]; }), ks = klassen(s);
      const eigene = t => !ks.length || !klassen(t).length || klassen(t).some(k => ks.includes(k));
      // Alle Themen des Fachs, zuerst die der eigenen Klasse. Was nicht zum Spiel passt, ist blass
      const punkte = (t, x) => [[0, t.titel || 'Ohne Titel'], ...(t.level.length > 1 ? t.level.map((l, j) => [j + 1, `${t.titel}: ${l.name}`]) : [])].map(([l, name]) => { const gut = taugt(t, l, x.spiel); return [`${t.id}|${l}`, name + (gut ? '' : taugt(t, l, '') || ['bauen', 'komma', 'jagd', 'zeit', 'nebel', 'schleuse', 'paar', 'fehler'].some(k => taugt(t, l, k)) ? ` (geht nicht bei ${SPIELE[x.spiel]})` : ' (noch leer)'), t.id === x.thema && x.level === l, !gut]; });
      const themen = x => { const da = daten.saetze.filter(t => t.id === x.thema || fachVon(t) === fachVon(s)), g = (gruppe, l) => l.length ? [{ gruppe, liste: l.flatMap(t => punkte(t, x)) }] : []; return [...g(ks.length ? ks.map(klassenName).join(', ') : 'Themen', da.filter(eigene)), ...g('Andere Klassen', da.filter(t => !eigene(t)))]; };
      return [kopfzeile('Welche Spiele kommen nacheinander?', 'Wähle für jede Runde links das Spiel und rechts das Thema. Der Kronenturm passt gut als Finale: Er mischt die Aufgaben aller Runden.'),
        el('section', { className: 'kasten' }, feld('Name der Show', '', eingabe(s, 'titel', { id: 'e-stitel', nachher: () => { benenne(s); beschrifte(s); } })), feld('Beschreibung', 'Steht auf der Karte im Startmenü, am besten ein kurzer Satz. Ohne Beschreibung stehen dort die Themen.', eingabe(s, 'beschreibung', { id: 'e-sbeschreibung' }))),
        ...s.runden.map((x, i) => el('div', { className: 'runde' }, el('span', { className: 'nr' }, String(i + 1)), marke(x.spiel),
          wahl(x, 'spiel', `Runde ${i + 1}: Spiel`, Object.entries(SPIELE).map(([k, n]) => [k, n, k === x.spiel])),
          wahl(x, 'thema', `Runde ${i + 1}: Thema`, [...(daten.saetze.some(t => t.id === x.thema) ? [] : [['|0', 'Thema wählen', true]]), ...themen(x)]),
          el('label', { className: 'anzahl' }, 'Aufgaben', eingabe(x, 'aufgaben', { type: 'number', min: 1, max: 20, step: 1, inputMode: 'numeric' })),
          knopf('↑', () => tausche(i, i - 1), 'schlicht', { 'aria-label': `Runde ${i + 1} nach oben`, disabled: !i }), knopf('↓', () => tausche(i, i + 1), 'schlicht', { 'aria-label': `Runde ${i + 1} nach unten`, disabled: i === s.runden.length - 1 }),
          knopf('×', () => aendere(() => s.runden.splice(i, 1)), 'schlicht', { 'aria-label': `Runde ${i + 1} löschen` }))),
        el('div', { className: 'leiste' }, knopf('Neue Runde', () => aendere(() => s.runden.push(neueRunde({ spiel: Object.keys(SPIELE)[s.runden.length % Object.keys(SPIELE).length], thema: s.runden.at(-1)?.thema || (daten.saetze.find(hierher) || satz()).id }))), '')), kasten,
        klappe('showmehr', 'Klasse und Fach ändern', el('div', { className: 'felder' }, el('div', { className: 'ganz' }, el('strong', {}, 'Klassen'), klassenWahl(s)), fachFeld(s))),
        el('div', { className: 'leiste rand' }, knopf('Show löschen', () => aendere(() => { daten.shows.splice(showNr, 1); showNr = -1; ort.seite = 'fach'; })))];
    }],
    ['Ausprobieren', () => [kopfzeile('Ausprobieren', 'Spiele die ganze Show einmal durch. „Zum Editor“ bringt dich jederzeit hierher zurück.'),
      el('div', { className: 'spiele' }, ...s.runden.map(x => el('div', { className: 'spielkarte still' }, marke(x.spiel), el('b', {}, SPIELE[x.spiel])))), kasten,
      el('div', { className: 'leiste' }, knopf('Show starten', () => { const { fehler } = pruefeShow(s, daten.saetze); if (fehler.length) return zeigeFehler([[s.titel, fehler]]); const d = sauber(); spieleShow(d.shows[showNr], d.saetze); }, 'stark'))]],
    ['Freigeben', () => freigabe(s)]];

  // ---- Letzter Schritt: sichtbar schalten, speichern, hochladen, Link weitergeben ----
  function freigabe(x) {
    const info = el('p', { className: 'hilfe', role: 'status' }); if (x) linkFeld = el('code', {}, adresse(x));
    const schritt = (nr, titel, ...teile) => el('li', {}, el('span', { className: 'nr' }, String(nr)), el('div', {}, el('b', {}, titel), ...teile)); let nr = 0;
    return [kopfzeile(x ? 'Für die Klasse freigeben' : 'Änderungen hochladen', x ? '' : 'So kommt dein aktueller Stand zu den Klassen.'), x ? kasten : null,
      el('ol', { className: 'weg-liste' },
        x ? schritt(++nr, 'Sichtbar schalten', schalter(x, true)) : null,
        schritt(++nr, 'Datei speichern', el('p', {}, 'Die Datei ', el('code', {}, DATEI), ' enthält alle deine Themen und Shows.'), knopf('Datei speichern', speichere, 'stark')),
        schritt(++nr, 'Datei hochladen', el('p', {}, 'Zieh die Datei auf die GitHub-Seite und bestätige dort mit „Commit changes“. Nach wenigen Minuten ist alles online.'), el('a', { className: 'link', href: HOCHLADEN, target: '_blank', rel: 'noopener' }, 'GitHub öffnen')),
        x ? schritt(++nr, 'Link weitergeben', el('p', {}, 'Dieser Link zeigt nur ', el('strong', {}, x.titel || 'dieses Thema'), ':'), linkFeld, knopf('Link kopieren', async () => { try { await navigator.clipboard.writeText(adresse(x)); info.textContent = 'Kopiert.'; } catch { info.textContent = 'Kopieren geht hier nicht. Markiere den Link von Hand.'; } }), info) : null)];
  }
  function einstellungen() {
    return [kopfzeile('Einstellungen'), codeBereich(),
      el('section', { className: 'kasten' }, el('h3', {}, 'Datei öffnen'), el('p', { className: 'hilfe' }, 'Lade eine früher gespeicherte Datei. Du entscheidest danach, ob sie alles ersetzt oder dazukommt.'), el('div', { className: 'leiste' }, knopf('Datei öffnen', () => dateiwahl.click())))];
  }

  // ---- Seitenleiste: Klasse, dann Fach, dann nur dessen Themen und Shows ----
  function leiste() {
    const mit = [...new Set([...alle().flatMap(klassen), ...(ort.klasse ? [ort.klasse] : []), ...(alle().some(x => !klassen(x).length) ? [0] : [])])].sort((a, b) => (a || 99) - (b || 99)), eintrag = (x, i, art) => el('button', { className: 'n-eintrag', 'aria-current': String(ort.seite === art && (art === 'show' ? showNr : satzNr) === i), onclick: () => gehe(art, { nr: i }) }, el('span', {}, x.titel || 'Ohne Titel'), x.versteckt ? el('small', {}, 'versteckt') : null);
    return el('nav', { 'aria-label': 'Klassen, Fächer und Themen' }, ...mit.flatMap(k => { const auf = k === ort.klasse; return [
      el('button', { className: 'n-klasse', 'aria-expanded': String(auf), onclick: () => auf ? gehe('klassen', { klasse: null, fach: '' }) : gehe('faecher', { klasse: k, fach: '' }) }, klassenName(k)),
      ...(auf ? [...new Set([...faecher(k), ...(ort.fach ? [ort.fach] : [])])].flatMap(f => { const an = f === ort.fach; return [
        el('button', { className: 'n-fach', 'aria-expanded': String(an), onclick: () => an && ort.seite === 'fach' ? gehe('faecher', { fach: '' }) : gehe('fach', { fach: f }) }, f),
        ...(an ? [el('div', { className: 'n-liste' }, ...daten.saetze.flatMap((x, i) => hierher(x) ? [eintrag(x, i, 'thema')] : []), daten.shows.some(hierher) ? el('h3', {}, 'Shows') : null, ...daten.shows.flatMap((x, i) => hierher(x) ? [eintrag(x, i, 'show')] : []), el('button', { className: 'n-neu', onclick: () => gehe('neu') }, 'Neues Thema'))] : [])]; }) : [])]; }),
      el('button', { className: 'n-unten', 'aria-current': String(ort.seite === 'klassen'), onclick: () => gehe('klassen', { klasse: null, fach: '' }) }, 'Alle Klassen'));
  }
  function pfad() {
    const w = [['Alle Klassen', () => gehe('klassen', { klasse: null, fach: '' })]]; if (ort.seite === 'einstellungen' || ort.seite === 'hochladen') w.push([ort.seite === 'hochladen' ? 'Hochladen' : 'Einstellungen']);
    else { if (ort.klasse !== null) w.push([klassenName(ort.klasse), () => gehe('faecher', { fach: '' })]); if (ort.fach) w.push([ort.fach, () => gehe('fach')]); if (ort.seite === 'neu') w.push(['Neues Thema']); if (['thema', 'show'].includes(ort.seite)) w.push([(show() || satz()).titel || 'Ohne Titel']); }
    return el('div', { className: 'pfad' }, ...w.map(([t, fn], i) => i === w.length - 1 ? el('strong', {}, t) : el('button', { onclick: fn }, t)));
  }
  // Nach einer Umbenennung ohne Neuzeichnen, damit der Cursor bleibt, wo er ist
  function beschrifte(x) { wurzel.querySelector('nav')?.replaceWith(leiste()); const p = wurzel.querySelector('.pfad strong'); if (p) p.textContent = x.titel || 'Ohne Titel'; }
  const adresse = s => `${location.href.split('#')[0]}#${s.id}`;
  function gehe(seite, { nr, ...rest } = {}) {
    Object.assign(ort, rest, { seite, schritt: 0 }); if (seite === 'thema') { satzNr = nr ?? satzNr; levelNr = 0; } showNr = seite === 'show' ? nr ?? showNr : -1;
    zeichne(); wurzel.scrollTop = 0;
  }
  const schrittAuf = i => { ort.schritt = i; zeichne(); wurzel.scrollTop = 0; };
  function zeichne() {
    vergib(); const oben = wurzel.scrollTop; if (ort.seite === 'show' && !show() || ort.seite === 'thema' && !satz()) ort.seite = 'fach';
    kasten = el('div', { role: 'status' }); stand = el('p', { role: 'status' }); linkFeld = null;
    zurueckKnopf = knopf('Rückgängig', zurueck, 'schlicht', { disabled: !verlauf.length });
    const schritte = ort.seite === 'thema' ? themaSchritte(satz()) : ort.seite === 'show' ? showSchritte(show()) : null; if (schritte) ort.schritt = Math.min(ort.schritt, schritte.length - 1);
    const seite = schritte ? schritte[ort.schritt][1]() : { klassen: klassenSeite, faecher: fachSeite, fach: themenSeite, neu: neuSeite, einstellungen, hochladen: () => freigabe(null) }[ort.seite]();
    hinweis = el('div', { className: 'offen' }, stand, ort.seite === 'hochladen' || schritte && ort.schritt === schritte.length - 1 ? null : knopf('Jetzt hochladen', () => gehe('hochladen'), 'leise'));
    wurzel.replaceChildren(
      el('header', {}, el('h1', {}, 'Aufgaben-Editor'), zurueckKnopf, knopf('Einstellungen', () => gehe('einstellungen')), knopf('Zum Spiel', zumSpiel, 'schlicht'), dateiwahl),
      el('div', { className: 'flaeche' }, leiste(), el('main', {}, pfad(),
        schritte ? el('ol', { className: 'schritte' }, ...schritte.map(([t], i) => el('li', {}, el('button', { 'aria-current': i === ort.schritt ? 'step' : 'false', onclick: () => schrittAuf(i) }, el('i', {}, String(i + 1)), el('span', {}, t))))) : null,
        ...seite.filter(x => x !== null),
        schritte ? el('div', { className: 'weiter' }, ort.schritt ? knopf('Zurück', () => schrittAuf(ort.schritt - 1)) : null, ort.schritt < schritte.length - 1 ? knopf(`Weiter: ${schritte[ort.schritt + 1][0]}`, () => schrittAuf(ort.schritt + 1), 'stark') : knopf('Fertig', () => gehe('fach'), 'schlicht')) : null, hinweis)));
    wurzel.scrollTop = oben; if (schritte) pruefen(); zeigeStand(JSON.stringify(sauber()) !== original);
  }
  return { zeige: () => { zeichne(); } };
}
