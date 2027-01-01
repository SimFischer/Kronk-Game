// Editor für Lehrkräfte: Aufgabensätze ausfüllen, probespielen und als aufgaben.json speichern.
import { normalisiere, neuesPaar, neuesLevel, neuerSatz, vergibKennungen, pruefe, ausTabelle, istLeer, neuerCode } from './aufgaben.js?v=5';

const ENTWURF = 'glasbruecke:entwurf', DATEI = 'aufgaben.json';
const kopie = x => JSON.parse(JSON.stringify(x));
function el(tag, eigenschaften = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eigenschaften)) k in e && !k.startsWith('aria') ? e[k] = v : e.setAttribute(k, v);
  if (tag === 'button') e.type = 'button';
  e.append(...kinder.filter(k => k !== null)); return e;
}
const knopf = (text, onclick, className = 'schlicht', rest = {}) => el('button', { onclick, className, ...rest }, text);

export function erstelleEditor({ wurzel, sammlung, dialog, spiele, zumSpiel }) {
  const original = JSON.stringify(sammlung);
  let daten = kopie(sammlung), satzNr = 0, levelNr = 0, verlauf = [], gesichert = true, kasten, stand, zurueckKnopf, linkFeld;
  const offen = new WeakSet(); // Zeilen mit aufgeklappter Frage
  try { const e = localStorage.getItem(ENTWURF); if (e) { const d = normalisiere(JSON.parse(e)); if (d.saetze.length) {
    d.saetze.forEach(s => { const o = sammlung.saetze.find(x => x.id === s.id); s.fach ||= o?.fach || ''; s.jahrgang ||= o?.jahrgang || ''; }); // ältere Entwürfe ergänzen
    daten = { ...(sammlung.lehrercode ? { lehrercode: sammlung.lehrercode } : {}), ...d };
  } } } catch { /* kein Entwurf lesbar */ }

  const satz = () => daten.saetze[satzNr], level = () => satz().level[levelNr];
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
    daten = JSON.parse(verlauf.pop()); satzNr = Math.min(satzNr, daten.saetze.length - 1); levelNr = Math.max(0, Math.min(levelNr, satz().level.length - 1)); zeichne(); sichere();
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
        if (zahl) { objekt[feld] = Math.min(+rest.max, Math.max(+rest.min, objekt[feld])); if (feld === 'reihen') objekt[feld] = Math.round(objekt[feld]); e.target.value = objekt[feld]; sichere(); pruefen(); }
        rest.nachher?.();
      }
    });
  }
  const feld = (text, hilfe, input, klasse = '') => el('label', { className: klasse }, text, hilfe ? el('small', {}, hilfe) : null, input);

  function pruefen() {
    const { fehler, hinweise } = pruefe(satz());
    kasten.className = 'pruefung' + (fehler.length ? ' fehlt' : hinweise.length ? ' warnt' : '');
    const alle = [...fehler, ...hinweise];
    kasten.replaceChildren(el('p', {}, el('strong', {}, fehler.length ? 'Das fehlt noch:' : hinweise.length ? 'Spielbar. Tipps:' : 'Alles vollständig und spielbar.')),
      ...(alle.length ? [el('ul', {}, ...alle.slice(0, 6).map(t => el('li', {}, t)), ...(alle.length > 6 ? [el('li', {}, `und ${alle.length - 6} weitere`)] : []))] : []));
  }
  function zeigeStand(geaendert) {
    stand.textContent = !gesichert ? 'Dieser Browser sichert keinen Entwurf. Speichere die Datei, bevor du die Seite schließt.'
      : geaendert ? 'Dein Entwurf ist auf diesem Gerät gesichert. Die Klasse sieht ihn erst, wenn du die gespeicherte Datei hochlädst.' : 'Keine Änderungen gegenüber dem veröffentlichten Stand.';
  }

  // ---- Aktionen ----
  function neu() { aendere(() => { daten.saetze.push(neuerSatz({ fach: satz().fach, jahrgang: satz().jahrgang, titel: 'Neues Thema', level: [{ paare: [{}, {}, {}, {}] }] })); satzNr = daten.saetze.length - 1; levelNr = 0; satz().id = ''; }); wurzel.scrollTop = 0; wurzel.querySelector('#e-titel').select(); }
  function spieleLevel() {
    const { fehler } = pruefe(satz());
    if (fehler.length) return zeigeFehler([[satz().titel, fehler]]);
    const s = sauber().saetze[satzNr]; spiele(s, levelNr);
  }
  const zeigeFehler = listen => dialog('Das fehlt noch', listen.map(([t, f]) => el('div', { className: 'wort' }, el('strong', {}, t || 'Ohne Titel'), ...f.slice(0, 4).map(x => el('p', {}, x)))), [['Verstanden', () => {}]]);
  async function speichere() {
    const mangel = daten.saetze.map(s => [s.titel, pruefe(s).fehler]).filter(([, f]) => f.length);
    if (mangel.length) return zeigeFehler(mangel);
    vergibKennungen(daten.saetze); sichere();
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
      ['Hinzufügen', () => aendere(() => { satzNr = daten.saetze.length; daten.saetze.push(...d.saetze); vergibKennungen(daten.saetze); levelNr = 0; })],
      ['Alles ersetzen', () => aendere(() => { daten = { ...(daten.lehrercode ? { lehrercode: daten.lehrercode } : {}), ...d }; satzNr = levelNr = 0; }), true], ['Abbrechen', () => {}, true]]);
  } });
  function fuegeEin(paare, abZeile) {
    if (!paare.length) return;
    aendere(() => { const p = level().paare; if (abZeile === undefined) { level().paare = [...p.filter(x => !istLeer(x)), ...paare]; } else p.splice(abZeile, istLeer(p[abZeile]) ? 1 : 0, ...paare); });
  }
  function einfuegen() {
    const t = el('textarea', { id: 'e-tabelle', 'aria-label': 'Zeilen zum Einfügen', placeholder: 'laufen; lief; kaufen; kaufte\nfliegen; flog; siegen; siegte' });
    dialog('Liste einfügen', [el('p', {}, 'Eine Aufgabe pro Zeile, kopiert aus Excel oder Word oder mit Semikolon getrennt. Reihenfolge: richtig; Lösungsform; falsch; Lösungsform; eigene Frage; Hinweis. Bei nur zwei Spalten: richtig; falsch.'), t],
      [['Einfügen', () => fuegeEin(ausTabelle(t.value))], ['Abbrechen', () => {}, true]]);
    t.focus();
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
    const auf = offen.has(p) || p.frage || p.hinweis, n = `Zeile ${i + 1}: `;
    const zelle = (f, klasse, name) => {
      const e = eingabe(p, f, { className: klasse, 'aria-label': n + name });
      e.addEventListener('paste', ev => { const t = ev.clipboardData?.getData('text/plain') || ''; if (/\t|\n./.test(t.trim())) { ev.preventDefault(); fuegeEin(ausTabelle(t), i); } });
      e.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); e.blur(); if (i === level().paare.length - 1) aendere(() => level().paare.push(neuesPaar())); wurzel.querySelectorAll('.paar:not(.kopf)')[i + 1].querySelector('input').focus(); } });
      return e;
    };
    return el('div', { className: 'paar' }, el('span', { className: 'nr' }, String(i + 1)),
      zelle('richtig', 'g', 'richtige Antwort'), zelle('richtigLoesung', 'g', 'Lösungsform der richtigen Antwort'), zelle('falsch', 'f', 'falsche Antwort'), zelle('falschLoesung', 'f', 'Lösungsform der falschen Antwort'),
      knopf('Frage', () => { offen.has(p) ? offen.delete(p) : offen.add(p); zeichne(); }, 'schlicht', { 'aria-expanded': !!auf, disabled: !!(p.frage || p.hinweis) }),
      knopf('×', () => aendere(() => level().paare.splice(i, 1)), 'schlicht', { 'aria-label': n + 'löschen' }),
      auf ? el('div', { className: 'extra' }, eingabe(p, 'frage', { placeholder: 'Eigene Frage oder Satz mit ___', 'aria-label': n + 'eigene Frage' }), eingabe(p, 'hinweis', { placeholder: 'Hinweis nach einem Sturz', 'aria-label': n + 'Hinweis' })) : null);
  }
  const adresse = s => `${location.href.split('#')[0]}#${s.id}`;
  function zeichne() {
    const s = satz(), l = level(), oben = wurzel.scrollTop;
    kasten = el('div', { role: 'status' }); stand = el('p', { className: 'hilfe' });
    zurueckKnopf = knopf('Rückgängig', zurueck, 'schlicht', { disabled: !verlauf.length });
    linkFeld = el('code', {}, s.id ? adresse(s) : 'entsteht beim Speichern');
    wurzel.replaceChildren(
      el('header', {}, el('h1', {}, 'Aufgaben-Editor'), zurueckKnopf, knopf('Datei öffnen', () => dateiwahl.click()), knopf('Datei speichern', speichere, ''), knopf('Zum Spiel', zumSpiel), dateiwahl),
      el('div', { className: 'flaeche' },
        el('nav', { 'aria-label': 'Themen' }, el('h2', {}, 'Themen'),
          ...daten.saetze.map((x, i) => knopf(x.titel || 'Ohne Titel', () => { satzNr = i; levelNr = 0; zeichne(); wurzel.scrollTop = 0; }, 'satz', { 'aria-current': i === satzNr })), knopf('Neues Thema', neu, '')),
        el('main', {}, stand,
          el('section', {}, el('h2', {}, 'Worum geht es?'),
            el('div', { className: 'felder' },
              feld('Fach', '', eingabe(s, 'fach', { id: 'e-fach' }), 'kurz'),
              feld('Klasse', 'Zum Beispiel 5 oder 5, 6', eingabe(s, 'jahrgang', { id: 'e-klasse' }), 'kurz'),
              feld('Thema', 'Danach wählen die Schüler im Startmenü.', eingabe(s, 'titel', { id: 'e-titel', nachher: () => { wurzel.querySelectorAll('.satz')[satzNr].textContent = s.titel || 'Ohne Titel'; } })),
              feld('Frage für alle Aufgaben', 'Steht beim Spielen oben im Bild.', eingabe(s, 'aufgabe', { id: 'e-aufgabe' })),
              feld('Erklärung zur richtigen Antwort', 'Freiwillig, erscheint nach einem Sturz.', eingabe(s, 'erklaerungRichtig', { id: 'e-er' })),
              feld('Erklärung zur falschen Antwort', 'Freiwillig, erscheint nach einem Sturz.', eingabe(s, 'erklaerungFalsch', { id: 'e-ef' })),
              feld('Freie Lesezeit', 'Sekunden pro Reihe', eingabe(s, 'lesezeit', { id: 'e-lese', type: 'number', min: 0, max: 30, step: 0.5, inputMode: 'decimal' }), 'kurz'),
              feld('Strafzeit', 'Sekunden pro Sturz', eingabe(s, 'zeitstrafe', { id: 'e-strafe', type: 'number', min: 0, max: 60, step: 1, inputMode: 'numeric' }), 'kurz')),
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
                feld('Reihen auf der Brücke', '', eingabe(l, 'reihen', { id: 'e-reihen', type: 'number', min: 1, max: 20, step: 1, inputMode: 'numeric' }), 'kurz'),
                feld('Zeitlimit in Sekunden (0 = keins)', '', eingabe(l, 'zeitlimit', { id: 'e-limit', type: 'number', min: 0, max: 900, step: 5, inputMode: 'numeric' }), 'kurz')),
              el('p', { className: 'hilfe' }, 'Grün trägt, Rot bricht. Die Lösungsform ist freiwillig und erscheint nach dem Sprung, zum Beispiel „lief“ zu „laufen“. Über „Frage“ bekommt eine Zeile einen eigenen Satz mit Lücke (___).'),
              el('div', { className: 'paar kopf' }, el('span'), el('span', {}, 'Richtige Antwort'), el('span', {}, 'Lösungsform'), el('span', {}, 'Falsche Antwort'), el('span', {}, 'Lösungsform')),
              ...l.paare.map(zeile),
              el('div', { className: 'leiste', style: 'margin:14px 0 20px' },
                knopf('Neue Zeile', () => { aendere(() => l.paare.push(neuesPaar())); [...wurzel.querySelectorAll('.paar:not(.kopf)')].at(-1).querySelector('input').focus(); }, ''),
                knopf('Liste einfügen', einfuegen),
                knopf('Level löschen', () => aendere(() => { s.level.splice(levelNr, 1); levelNr = Math.max(0, levelNr - 1); }), 'schlicht', { disabled: s.level.length < 2 }))] : []),
            kasten,
            el('div', { className: 'leiste', style: 'margin:18px 0 0' }, knopf('Dieses Level probespielen', spieleLevel, ''))),
          el('section', {}, el('h2', {}, 'Für die Klasse freigeben'),
            el('ol', {}, el('li', {}, 'Oben auf „Datei speichern“ tippen. Die Datei ', el('code', {}, DATEI), ' enthält alle Themen.'),
              el('li', {}, 'Auf GitHub im Ordner ', el('code', {}, 'inhalte'), ' die vorhandene Datei durch die neue ersetzen.'),
              el('li', {}, 'Die Klasse nutzt immer denselben Link und wählt Fach, Klasse und Thema. Wer nur dieses Thema zeigen will, nimmt den Direktlink: ', linkFeld))),
          codeBereich())));
    wurzel.scrollTop = oben; pruefen(); zeigeStand(JSON.stringify(sauber()) !== original);
  }
  return { zeige: () => { zeichne(); } };
}
