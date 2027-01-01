// Editor für Lehrkräfte: Aufgabensätze ausfüllen, probespielen und als aufgaben.json speichern.
import { normalisiere, neuesPaar, neuesLevel, neuerSatz, vergibKennungen, pruefe, ausTabelle, istLeer, neuerCode, neueShow, neueRunde, pruefeShow, kiAuftrag, ausKi, rundenFuer, rundenPaare, ausFolgen, ausBelegen, folgenText, belegeText, SPIELE } from './aufgaben.js?v=9';

const ENTWURF = 'glasbruecke:entwurf', DATEI = 'aufgaben.json';
const kopie = x => JSON.parse(JSON.stringify(x));
function el(tag, eigenschaften = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eigenschaften)) k in e && !k.startsWith('aria') ? e[k] = v : e.setAttribute(k, v);
  if (tag === 'button') e.type = 'button';
  e.append(...kinder.filter(k => k !== null)); return e;
}
const knopf = (text, onclick, className = 'schlicht', rest = {}) => el('button', { onclick, className, ...rest }, text);

export function erstelleEditor({ wurzel, sammlung, dialog, spiele, spieleShow, zumSpiel }) {
  const original = JSON.stringify(sammlung);
  let daten = kopie(sammlung), satzNr = 0, levelNr = 0, showNr = -1, probeSpiel = 'bruecke', verlauf = [], gesichert = true, kasten, stand, zurueckKnopf, linkFeld;
  const offen = new WeakSet(); // Zeilen mit aufgeklappter Frage
  try { const e = localStorage.getItem(ENTWURF); if (e) { const roh = JSON.parse(e), d = normalisiere(roh); if (d.saetze.length) {
    d.saetze.forEach(s => { const o = sammlung.saetze.find(x => x.id === s.id); s.fach ||= o?.fach || ''; s.jahrgang ||= o?.jahrgang || ''; }); // ältere Entwürfe ergänzen
    if (!roh.shows) { d.shows = kopie(sammlung.shows); d.saetze.push(...kopie(sammlung.saetze.filter(s => !d.saetze.some(x => x.id === s.id)))); } // Entwurf aus der Zeit vor den Shows
    daten = { ...(sammlung.lehrercode ? { lehrercode: sammlung.lehrercode } : {}), ...d };
  } } } catch { /* kein Entwurf lesbar */ }

  const satz = () => daten.saetze[satzNr], level = () => satz().level[levelNr], show = () => daten.shows[showNr];
  const vergib = () => vergibKennungen([...daten.saetze, ...daten.shows]);
  const sauber = () => normalisiere(daten);
  function sichere() {
    const jetzt = JSON.stringify(sauber());
    try { if (jetzt === original) localStorage.removeItem(ENTWURF); else localStorage.setItem(ENTWURF, jetzt); gesichert = true; } catch { gesichert = false; }
    zeigeStand(jetzt !== original);
  }
  const merke = (vorher = JSON.stringify(daten)) => { if (verlauf.at(-1) !== vorher) verlauf.push(vorher); if (verlauf.length > 60) verlauf.shift(); if (zurueckKnopf) zurueckKnopf.disabled = false; };
  function aendere(fn) { merke(); fn(); zeichne(); sichere(); }
  function zurueck() {
    if (!verlauf.length) return;
    daten = JSON.parse(verlauf.pop()); satzNr = Math.min(satzNr, daten.saetze.length - 1); showNr = Math.min(showNr, daten.shows.length - 1); levelNr = Math.max(0, Math.min(levelNr, satz().level.length - 1)); zeichne(); sichere();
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
    const { fehler, hinweise } = show() ? pruefeShow(show(), daten.saetze) : pruefe(satz());
    kasten.className = 'pruefung' + (fehler.length ? ' fehlt' : hinweise.length ? ' warnt' : '');
    const alle = [...fehler, ...hinweise];
    kasten.replaceChildren(el('p', {}, el('strong', {}, fehler.length ? 'Das fehlt noch:' : hinweise.length ? 'Spielbar. Tipps:' : 'Alles vollständig und spielbar.')),
      ...(alle.length ? [el('ul', {}, ...alle.slice(0, 6).map(t => el('li', {}, t)), ...(alle.length > 6 ? [el('li', {}, `und ${alle.length - 6} weitere`)] : []))] : []));
  }
  function zeigeStand(geaendert) {
    stand.textContent = !gesichert ? 'Dieser Browser sichert keinen Entwurf. Speichere die Datei, bevor du die Seite schließt.'
      : geaendert ? 'Dein Entwurf ist auf diesem Gerät gesichert. Die Klasse sieht ihn erst, wenn du die gespeicherte Datei hochlädst.' : 'Keine Änderungen gegenüber dem veröffentlichten Stand.';
  }

  // Solange etwas noch nicht veröffentlicht ist, folgt der Direktlink dem Titel
  function benenne(x) {
    if ([...sammlung.saetze, ...sammlung.shows].some(y => y.id === x.id)) return;
    const alt = x.id; x.id = ''; vergib(); daten.shows.forEach(y => y.runden.forEach(z => { if (z.thema === alt) z.thema = x.id; })); linkFeld.textContent = adresse(x); sichere();
  }
  // ---- Aktionen ----
  function neu() { aendere(() => { showNr = -1; daten.saetze.push(neuerSatz({ fach: satz().fach, jahrgang: satz().jahrgang, titel: 'Neues Thema', level: [{ paare: [{}, {}, {}, {}] }] })); satzNr = daten.saetze.length - 1; levelNr = 0; satz().id = ''; }); wurzel.scrollTop = 0; wurzel.querySelector('#e-titel').select(); }
  function spieleLevel() {
    const { fehler } = pruefe(satz());
    if (fehler.length) return zeigeFehler([[satz().titel, fehler]]);
    const s = sauber().saetze[satzNr]; if (!rundenPaare(s, levelNr + 1, probeSpiel).length) return zeigeFehler([[SPIELE[probeSpiel], ['Dieses Level hat keine Aufgaben für dieses Spiel.']]]);
    spiele(s, levelNr, probeSpiel);
  }
  const zeigeFehler = listen => dialog('Das fehlt noch', listen.map(([t, f]) => el('div', { className: 'wort' }, el('strong', {}, t || 'Ohne Titel'), ...f.slice(0, 4).map(x => el('p', {}, x)))), [['Verstanden', () => {}]]);
  async function speichere() {
    vergib(); const mangel = [...daten.saetze.map(s => [s.titel, pruefe(s).fehler]), ...daten.shows.map(s => [s.titel, pruefeShow(s, daten.saetze).fehler])].filter(([, f]) => f.length);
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
      ['Hinzufügen', () => aendere(() => { satzNr = daten.saetze.length; fuegeHinzu(d); levelNr = 0; })],
      ['Alles ersetzen', () => aendere(() => { daten = { ...(daten.lehrercode ? { lehrercode: daten.lehrercode } : {}), ...d }; satzNr = levelNr = 0; showNr = -1; }), true], ['Abbrechen', () => {}, true]]);
  } });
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

  function neueShowAnlegen() {
    vergib(); const s = satz(), da = daten.saetze.filter(x => x.fach === s.fach && x.jahrgang === s.jahrgang);
    aendere(() => { daten.shows.push(neueShow({ fach: s.fach, jahrgang: s.jahrgang, titel: 'Neue Show', runden: Object.keys(SPIELE).slice(0, 4).map((spiel, i) => ({ spiel, thema: da[i % da.length].id })) })); showNr = daten.shows.length - 1; }); wurzel.scrollTop = 0; wurzel.querySelector('#e-stitel').select();
  }
  // ---- Mit KI: Auftrag kopieren, Antwort einfügen ----
  const ki = { fach: '', klasse: '', thema: '', wunsch: '', teile: 4 };
  function kiFenster() {
    ki.fach ||= (show() || satz()).fach; ki.klasse ||= (show() || satz()).jahrgang;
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
      const anfang = daten.saetze.length; vergib(); vergibKennungen(d.saetze);
      const s = d.saetze.length > 1 ? [neueShow({ fach: ki.fach, jahrgang: ki.klasse, titel: d.titel, runden: rundenFuer(d.saetze) })] : [];
      fuegeHinzu({ saetze: d.saetze, shows: s }); satzNr = anfang; levelNr = 0; showNr = s.length ? daten.shows.length - 1 : -1;
    });
    wurzel.scrollTop = 0; ki.thema = ki.wunsch = '';
    const n = d.saetze.reduce((a, x) => a + x.level[0].paare.length + x.level[0].folgen.length + x.level[0].belege.length, 0);
    dialog('Übernommen', [el('p', {}, `${n} Aufgaben in ${d.saetze.length === 1 ? 'einem Thema' : d.saetze.length + ' Themen'}${d.verworfen ? `. ${d.verworfen} unvollständige Zeilen wurden ausgelassen` : ''}.`), el('ul', { className: 'ueben' }, ...d.saetze.map(x => el('li', {}, x.titel))), el('p', {}, 'Lies die Aufgaben einmal durch, bevor du sie freigibst.')], [['Verstanden', () => {}]]);
  }

  function showBereich(s) {
    const wahl = (x, k, name, liste) => el('select', { 'aria-label': name, onchange: e => aendere(() => { if (k === 'thema') { const [id, l] = e.target.value.split('|'); x.thema = id; x.level = +l; } else x[k] = e.target.value; }) }, ...liste.map(([wert, text, an]) => el('option', { value: wert, selected: an }, text)));
    const tausche = (i, j) => aendere(() => { [s.runden[i], s.runden[j]] = [s.runden[j], s.runden[i]]; });
    return [el('section', {}, el('h2', {}, 'Show'),
      el('div', { className: 'felder' },
        feld('Titel', '', eingabe(s, 'titel', { id: 'e-stitel', nachher: () => { wurzel.querySelectorAll('.show')[showNr].textContent = s.titel || 'Ohne Titel'; benenne(s); } })),
        feld('Fach', '', eingabe(s, 'fach', { id: 'e-sfach' }), 'kurz'), feld('Klasse', '', eingabe(s, 'jahrgang', { id: 'e-sklasse' }), 'kurz')),
      el('div', { className: 'leiste', style: 'margin:16px 0 0' }, knopf('Show löschen', () => aendere(() => { daten.shows.splice(showNr, 1); showNr = -1; })))),
    el('section', {}, el('h2', {}, 'Runden'), el('p', { className: 'hilfe' }, 'Die Runden laufen nacheinander, die Zeiten werden zusammengezählt. Der Kronenturm passt gut als Finale: Er mischt die Aufgaben aller Runden.'),
      ...s.runden.map((x, i) => el('div', { className: 'runde' }, el('span', { className: 'nr' }, String(i + 1)),
        wahl(x, 'spiel', `Runde ${i + 1}: Spiel`, Object.entries(SPIELE).map(([k, n]) => [k, n, k === x.spiel])),
        wahl(x, 'thema', `Runde ${i + 1}: Thema`, [...(daten.saetze.some(t => t.id === x.thema) ? [] : [['|0', 'Thema wählen', true]]), ...daten.saetze.flatMap(t => [[`${t.id}|0`, `${t.titel}${t.jahrgang ? ` (Kl. ${t.jahrgang})` : ''}`, t.id === x.thema && !x.level], ...(t.level.length > 1 ? t.level.map((l, j) => [`${t.id}|${j + 1}`, `${t.titel}: ${l.name}`, t.id === x.thema && x.level === j + 1]) : [])])]),
        el('label', { className: 'anzahl' }, 'Aufgaben', eingabe(x, 'aufgaben', { type: 'number', min: 1, max: 20, step: 1, inputMode: 'numeric' })),
        knopf('↑', () => tausche(i, i - 1), 'schlicht', { 'aria-label': `Runde ${i + 1} nach oben`, disabled: !i }), knopf('↓', () => tausche(i, i + 1), 'schlicht', { 'aria-label': `Runde ${i + 1} nach unten`, disabled: i === s.runden.length - 1 }),
        knopf('×', () => aendere(() => s.runden.splice(i, 1)), 'schlicht', { 'aria-label': `Runde ${i + 1} löschen` }))),
      el('div', { className: 'leiste', style: 'margin:14px 0 20px' }, knopf('Neue Runde', () => aendere(() => s.runden.push(neueRunde({ spiel: Object.keys(SPIELE)[s.runden.length % 10], thema: s.runden.at(-1)?.thema || satz().id }))), '')),
      kasten,
      el('div', { className: 'leiste', style: 'margin:18px 0 0' }, knopf('Show probespielen', () => { const { fehler } = pruefeShow(s, daten.saetze); if (fehler.length) return zeigeFehler([[s.titel, fehler]]); const d = sauber(); spieleShow(d.shows[showNr], d.saetze); }, '')))];
  }

  function codeBereich() {
    const f = el('input', { id: 'e-code', type: 'text', autocomplete: 'off', maxLength: 64, 'aria-describedby': 'e-codeinfo' }), info = el('p', { className: 'hilfe', id: 'e-codeinfo', role: 'status' });
    const neu = JSON.stringify(daten.lehrercode) !== JSON.stringify(sammlung.lehrercode);
    info.textContent = neu ? 'Der neue Code gilt, sobald du die Datei gespeichert und hochgeladen hast.' : daten.lehrercode ? 'Der Editor ist mit einem Code geschützt. Hier kannst du ihn ändern.' : 'Der Editor ist noch für alle offen. Lege einen Code fest, speichere die Datei und lade sie hoch.';
    return el('section', {}, el('h2', {}, 'Lehrkräftecode'), info,
      el('div', { className: 'felder' }, feld('Neuer Code', 'Mindestens 6 Zeichen. Nimm kein Passwort, das du woanders benutzt.', f)),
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
  const adresse = s => `${location.href.split('#')[0]}#${s.id}`;
  function zeichne() {
    vergib(); const s = satz(), l = level(), oben = wurzel.scrollTop;
    kasten = el('div', { role: 'status' }); stand = el('p', { className: 'hilfe' });
    zurueckKnopf = knopf('Rückgängig', zurueck, 'schlicht', { disabled: !verlauf.length });
    linkFeld = el('code', {}, adresse(show() || s));
    wurzel.replaceChildren(
      el('header', {}, el('h1', {}, 'Aufgaben-Editor'), zurueckKnopf, knopf('Mit KI erstellen', kiFenster), knopf('Datei öffnen', () => dateiwahl.click()), knopf('Datei speichern', speichere, ''), knopf('Zum Spiel', zumSpiel), dateiwahl),
      el('div', { className: 'flaeche' },
        el('nav', { 'aria-label': 'Shows und Themen' }, el('h2', {}, 'Shows'),
          ...daten.shows.map((x, i) => knopf(x.titel || 'Ohne Titel', () => { showNr = i; zeichne(); wurzel.scrollTop = 0; }, 'satz show', { 'aria-current': i === showNr })), knopf('Neue Show', neueShowAnlegen, ''), el('h2', { style: 'margin-top:14px' }, 'Themen'),
          ...daten.saetze.map((x, i) => knopf(x.titel || 'Ohne Titel', () => { satzNr = i; levelNr = 0; showNr = -1; zeichne(); wurzel.scrollTop = 0; }, 'satz thema', { 'aria-current': showNr < 0 && i === satzNr })), knopf('Neues Thema', neu, '')),
        el('main', {}, stand, ...(show() ? showBereich(show()) : [
          el('section', {}, el('h2', {}, 'Worum geht es?'),
            el('div', { className: 'felder' },
              feld('Fach', '', eingabe(s, 'fach', { id: 'e-fach' }), 'kurz'),
              feld('Klasse', 'Zum Beispiel 5 oder 5, 6', eingabe(s, 'jahrgang', { id: 'e-klasse' }), 'kurz'),
              feld('Thema', 'Danach wählen die Schüler im Startmenü.', eingabe(s, 'titel', { id: 'e-titel', nachher: () => { wurzel.querySelectorAll('.thema')[satzNr].textContent = s.titel || 'Ohne Titel'; benenne(s); } })),
              feld('Frage für alle Aufgaben', 'Steht vor dem Spiel auf der Erklärseite.', eingabe(s, 'aufgabe', { id: 'e-aufgabe' })),
              feld('Kurze Frage', 'Freiwillig. Steht beim Spielen groß unten im Bild.', eingabe(s, 'kurz', { id: 'e-kurz' })),
              feld('Ja-Nein-Frage', 'Freiwillig, für Rotes Licht. [Antwort] und [Aufgabe] werden ersetzt, zum Beispiel: Ist „[Aufgabe]“ ein [Antwort]?', eingabe(s, 'jaNein', { id: 'e-janein' })),
              feld('Sammelregel', 'Freiwillig, für Rollende Kugeln, zum Beispiel: Sammle starke Verben', eingabe(s, 'sammeln', { id: 'e-sammeln' })),
              feld('Erklärung zur richtigen Antwort', 'Freiwillig, erscheint nach einem Sturz.', eingabe(s, 'erklaerungRichtig', { id: 'e-er' })),
              feld('Erklärung zur falschen Antwort', 'Freiwillig, erscheint nach einem Sturz.', eingabe(s, 'erklaerungFalsch', { id: 'e-ef' })),
              feld('Freie Lesezeit', 'Sekunden pro Aufgabe, nur beim Üben', eingabe(s, 'lesezeit', { id: 'e-lese', type: 'number', min: 0, max: 30, step: 0.5, inputMode: 'decimal' }), 'kurz'),
              feld('Strafzeit', 'Sekunden pro Fehler', eingabe(s, 'zeitstrafe', { id: 'e-strafe', type: 'number', min: 0, max: 60, step: 1, inputMode: 'numeric' }), 'kurz')),
            el('div', { className: 'leiste', style: 'margin:16px 0 0' },
              knopf('Thema duplizieren', () => aendere(() => { const k = kopie(s); k.titel += ' (Kopie)'; k.id = ''; daten.saetze.splice(++satzNr, 0, k); levelNr = 0; })),
              knopf('Thema löschen', () => aendere(() => { daten.saetze.splice(satzNr, 1); satzNr = Math.max(0, satzNr - 1); levelNr = 0; }), 'schlicht', { disabled: daten.saetze.length < 2 }))),
          el('section', {}, el('h2', {}, 'Level und Aufgaben'),
            el('div', { className: 'reiter' }, ...s.level.map((x, i) => knopf(x.name || `Level ${i + 1}`, () => { levelNr = i; zeichne(); }, 'schlicht', { 'aria-pressed': i === levelNr })),
              knopf('Neues Level', () => aendere(() => { s.level.push(neuesLevel({ paare: [{}, {}, {}, {}] }, s.level.length + 1)); levelNr = s.level.length - 1; }), '')),
            ...(l ? [
              el('div', { className: 'felder', style: 'margin-bottom:18px' },
                feld('Name', '', eingabe(l, 'name', { id: 'e-lname', nachher: () => { wurzel.querySelectorAll('.reiter button')[levelNr].textContent = l.name || `Level ${levelNr + 1}`; } }), 'kurz'),
                feld('Kurzbeschreibung', '', eingabe(l, 'beschreibung', { id: 'e-lbes' }), 'kurz'),
                feld('Aufgaben pro Durchgang', '', eingabe(l, 'reihen', { id: 'e-reihen', type: 'number', min: 1, max: 20, step: 1, inputMode: 'numeric' }), 'kurz'),
                feld('Zeitlimit in Sekunden (0 = keins)', '', eingabe(l, 'zeitlimit', { id: 'e-limit', type: 'number', min: 0, max: 900, step: 5, inputMode: 'numeric' }), 'kurz')),
              el('p', { className: 'hilfe' }, 'Grün ist richtig, Rot ist falsch. Die Lösungsform ist freiwillig und erscheint nach dem Sprung, zum Beispiel „lief“ zu „laufen“. Über „Mehr“ bekommt eine Zeile einen eigenen Satz mit Lücke (___) und eine zweite falsche Antwort für Türenlauf und Dünnes Eis.'),
              el('div', { className: 'paar kopf' }, el('span'), el('span', {}, 'Richtige Antwort'), el('span', {}, 'Lösungsform'), el('span', {}, 'Falsche Antwort'), el('span', {}, 'Lösungsform')),
              ...l.paare.map(zeile),
              el('div', { className: 'leiste', style: 'margin:14px 0 20px' },
                knopf('Neue Zeile', () => { aendere(() => l.paare.push(neuesPaar())); [...wurzel.querySelectorAll('.paar:not(.kopf)')].at(-1).querySelector('input').focus(); }, ''),
                knopf('Liste einfügen', einfuegen),
                knopf('Level löschen', () => aendere(() => { s.level.splice(levelNr, 1); levelNr = Math.max(0, levelNr - 1); }), 'schlicht', { disabled: s.level.length < 2 })),
              el('label', { className: 'haken' }, el('input', { type: 'checkbox', id: 'e-kette', checked: l.kette, onchange: e => aendere(() => { l.kette = e.target.checked; }) }), 'Im Irrgarten bauen die Aufgaben aufeinander auf und kommen genau in dieser Reihenfolge'),
              zeilenfeld(l, 'folgen', 'Reihenfolgen für den Brückenbauer', 'Eine pro Zeile: Frage | erster Teil > zweiter Teil > dritter Teil. 3 bis 6 Teile.', 'Ordne das klassische Drama: | Exposition > Höhepunkt > Katastrophe', ausFolgen, folgenText),
              zeilenfeld(l, 'belege', 'Nester für die Eierjagd', 'Ein Nest pro Zeile: Name | Ei; Ei; Ei. Gut sind 2 bis 4 Nester mit je 4 bis 8 Eiern. Bleibt das Feld leer, entstehen die Nester aus den Aufgaben oben.', 'Präpositionen | unter; neben; zwischen; hinter\nKonjunktionen | und; weil; obwohl; sondern', ausBelegen, belegeText)] : []),
            kasten,
            el('div', { className: 'leiste', style: 'margin:18px 0 0' }, el('select', { 'aria-label': 'Spiel zum Probespielen', onchange: e => { probeSpiel = e.target.value; } }, ...Object.entries(SPIELE).map(([k, n]) => el('option', { value: k, selected: k === probeSpiel }, n))), knopf('Dieses Level probespielen', spieleLevel, '')))]),
          el('section', {}, el('h2', {}, 'Für die Klasse freigeben'),
            el('ol', {}, el('li', {}, 'Oben auf „Datei speichern“ tippen. Die Datei ', el('code', {}, DATEI), ' enthält alle Shows und Themen.'),
              el('li', {}, 'Auf GitHub im Ordner ', el('code', {}, 'inhalte'), ' die vorhandene Datei durch die neue ersetzen.'),
              el('li', {}, 'Die Klasse nutzt immer denselben Link und wählt Fach und Klasse. Der Direktlink zeigt nur das, was hier gerade offen ist: ', linkFeld))),
          codeBereich())));
    wurzel.scrollTop = oben; pruefen(); zeigeStand(JSON.stringify(sauber()) !== original);
  }
  return { zeige: () => { zeichne(); } };
}
