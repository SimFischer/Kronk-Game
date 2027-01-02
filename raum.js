// Eigene Figur (Name, Sterne, Accessoires) und Klassenraum (Raumcode, Warteraum, Bestenliste, Siegerehrung).
// Die Figur lebt auf dem Gerät. Der Server kommt erst ins Spiel, wenn jemand einen Raum betritt oder einen Spielercode will.
import { SCHRANK, GOLDHUT, LEISTE, WORTE, offen, pruefeStil, imSchrank, erneuere, hatMuster, nickname, wuerfle } from './stil.js?v=37';
import { zieheAn, juble } from './figur.js?v=37';
import { SPIELE } from './aufgaben.js?v=37';

const SERVER = { url: 'https://zqkancfcnprcnbpxqmpw.supabase.co', schluessel: 'sb_publishable_9PamlSvRSVVHw7kGmn57fA_pwJA_Q9q' }; // öffentlicher Schlüssel (publishable), niemals der geheime
const ICH = 'kronk:ich', SITZUNG = 'kronk:raum', TAKT = 2500, VORN = 5; // VORN: so viele zeigt das Smartboard, wenn nur die Vordersten zu sehen sein sollen
const TEAMS = [['Rot', 0xe8344e, 6], ['Blau', 0x2374e1, 7], ['Grün', 0x1f9d55, 4], ['Gelb', 0xffc81f, 9]]; // Teams: Name, Farbe, Figurfarbe aus dem Kleiderschrank
const FEHLER = {
  CODE_FALSCH: 'Der Lehrkräftecode stimmt nicht.', RAUM_FEHLT: 'Diesen Raum gibt es nicht. Prüfe den Code an der Tafel.', RAUM_VOLL: 'Der Raum ist voll.', NAME_GESPERRT: 'Gerade kannst du hier keinen eigenen Namen eingeben.',
  SPIELER_FEHLT: 'Zu diesem Spielercode gibt es keine Figur.', VOLL: 'Gerade können keine neuen Figuren angelegt werden.', NETZ: 'Keine Verbindung zum Klassenraum. Prüfe das WLAN und versuche es noch einmal.'
};
async function rufe(name, daten) {
  let a; const k = SERVER.schluessel;
  try { a = await fetch(`${SERVER.url}/rest/v1/rpc/kronk_${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: k, ...(k.startsWith('eyJ') ? { Authorization: `Bearer ${k}` } : {}) }, body: JSON.stringify(daten), signal: AbortSignal.timeout?.(9000) }); } catch { throw new Error('NETZ'); }
  const text = await a.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { /* keine Daten */ }
  if (!a.ok) throw new Error(FEHLER[j?.message] ? j.message : 'NETZ');
  return j;
}
const meldung = f => FEHLER[f.message] || FEHLER.NETZ;
const lies = (ort, k) => { try { return JSON.parse(ort().getItem(k)); } catch { return null; } };
const schreibe = (ort, k, w) => { try { if (w) ort().setItem(k, JSON.stringify(w)); else ort().removeItem(k); } catch { /* privater Modus */ } };
const dauerhaft = () => localStorage, tab = () => sessionStorage, ganz = (x, max) => Number.isInteger(x) && x >= 0 ? Math.min(x, max) : 0;

export function erstelleRaum({ $, el, dialog, chips, zahl, sammlung, frei, klassen, rundenVon, welt, spiele, bewege, starteShow, zeigeMenue, leere }) {
  const bildchen = welt.portraet, f = welt.figur, alt = lies(dauerhaft, ICH) || {};
  const ich = { ...wuerfle(), ...(WORTE[0][alt.a] && WORTE[1][alt.b] ? { a: alt.a, b: alt.b } : {}), stil: erneuere(pruefeStil(alt.stil)), sterne: ganz(alt.sterne, 9999), gold: !!alt.gold, code: typeof alt.code === 'string' ? alt.code : '', id: alt.id || '' };
  const merke = () => schreibe(dauerhaft, ICH, ich);
  let s = lies(tab, SITZUNG); // { raum, leitung?, gespielt }
  const merkeRaum = () => schreibe(tab, SITZUNG, s);
  const knopf = (text, fn, klasse = '') => { const b = el('button', text, klasse); b.type = 'button'; b.onclick = fn; return b; };
  const werte = () => ({ p_a: ich.a, p_b: ich.b, p_stil: ich.stil, p_sterne: ich.sterne });
  const nimm = j => { ich.sterne = Math.max(ich.sterne, j.sterne); ich.gold ||= j.gold; ich.id = j.id; merke(); };
  // Legt die Figur auf dem Server an oder gleicht sie ab
  async function gleicheAb() {
    if (ich.code) try { return nimm(await rufe('spieler_sichern', { p_code: ich.code, ...werte() })); } catch (x) { if (x.message !== 'SPIELER_FEHLT') throw x; }
    const j = await rufe('spieler_neu', werte()); ich.code = j.code; nimm(j);
  }
  const kleide = () => zieheAn(f, ich.stil);

  // ---- Sterne ----
  function belohne(n) {
    const vorher = ich.sterne; ich.sterne = Math.min(9999, ich.sterne + n); merke();
    if (!n) return [];
    const neu = LEISTE.filter(x => x.ab > vorher && x.ab <= ich.sterne), p = el('p', '', 'sternzeile'); p.append(el('b', `+${n} ★`), ` Du hast ${ich.sterne} Sterne.`);
    return [p, ...(neu.length ? [el('p', `Neu freigeschaltet: ${neu.map(x => x.name).join(', ')}`, 'neuteil')] : [])];
  }

  // ---- Name: zwei Wörter aus festen Listen ----
  function nameWahl(nach = () => {}) {
    const d = el('div', '', 'namewahl'), wahl = WORTE.map((liste, i) => { const w = el('select'); w.setAttribute('aria-label', i ? 'Zweiter Teil des Namens' : 'Erster Teil des Namens'); liste.forEach((t, n) => { const o = el('option', t); o.value = n; w.append(o); }); w.onchange = () => { ich[i ? 'b' : 'a'] = +w.value; merke(); nach(); }; return w; });
    const stelle = () => { wahl[0].value = ich.a; wahl[1].value = ich.b; }; stelle();
    d.append(...wahl, knopf('Würfeln', () => { Object.assign(ich, wuerfle()); merke(); stelle(); nach(); }, 'schlicht')); return d;
  }

  // ---- Kleiderschrank ----
  // Die Figur lässt sich mit dem Finger drehen. Was hinten sitzt, zeigt sie von selbst
  const ANSICHT = [-0.5, 0.9, -0.5, -0.45, 2.5, -0.35].map(w => Math.PI + w); let zug = null;
  $('welt').addEventListener('pointerdown', e => { if (!$('garderobe').hidden) zug = { id: e.pointerId, x: e.clientX, w: f.rotation.y }; });
  addEventListener('pointermove', e => { if (zug?.id === e.pointerId) f.rotation.y = zug.w + (e.clientX - zug.x) * 0.012; }); ['pointerup', 'pointercancel'].forEach(x => addEventListener(x, () => { zug = null; }));
  let art = 0, anprobe = null, posiert = 0, gemalt = -1;
  function verlasse() { clearTimeout(uhr); uhr = 0; f.userData.pose = false; f.rotation.y = 0; f.userData.koerper.rotation.set(0, 0, 0); f.userData.koerper.position.set(0, 0, 0); $('garderobe').hidden = $('raum').hidden = true; anprobe = null; }
  function zeigeGarderobe() {
    $('start').hidden = $('raum').hidden = true; $('leiste').hidden = true; $('garderobe').hidden = false; anprobe = null; f.rotation.y = ANSICHT[art]; welt.zeigeMenue('garderobe'); maleGarderobe();
  }
  async function pose(nr) { const m = ++posiert; f.userData.pose = true; await bewege(1.8, p => { if (m === posiert && f.userData.pose) juble(f, nr, p, 0); }); if (m === posiert) f.userData.pose = false; }
  function maleGarderobe() {
    const naechstes = LEISTE.find(x => x.ab > ich.sterne), davor = LEISTE.filter(x => x.ab <= ich.sterne).at(-1)?.ab || 0, karte = el('div', '', 'tafel schrank'), sterne = el('div', '', 'sternleiste'), balken = el('i');
    balken.style.width = naechstes ? `${Math.max(4, (ich.sterne - davor) / (naechstes.ab - davor) * 100)}%` : '100%'; const schiene = el('span', '', 'schiene'); schiene.append(balken);
    sterne.append(el('b', `${ich.sterne} ★`), schiene, el('span', naechstes ? `Noch ${naechstes.ab - ich.sterne} bis: ${naechstes.name}` : 'Alles freigeschaltet!'));
    const teile = el('div', '', 'teile');
    SCHRANK[art][1].map((x, nr) => [...x.slice(0, 2), nr]).filter(x => imSchrank(art, x[2])).sort((a, b) => a[1] - b[1]).forEach(([name, ab, nr]) => {
      const auf = offen(art, nr, ich), b = knopf('', () => {
        if (auf) { ich.stil[art] = nr; anprobe = null; merke(); } else anprobe = { nr, text: nr === GOLDHUT && art === 2 ? 'Den goldenen Zylinder vergibt deine Lehrkraft.' : `Nur anprobiert. Dir fehlen noch ${ab - ich.sterne} Sterne.` };
        const stil = [...ich.stil]; stil[art] = nr; zieheAn(f, stil); if (art === 5) pose(nr); maleGarderobe();
      }, auf ? '' : 'zu');
      const stil = [ich.stil[0], art ? 0 : ich.stil[1], 0, 0, 0, 0]; stil[art] = nr; b.append(bildchen(stil, ['voll', 'muster', 'kopf', 'brille', 'ruecken', 'pose'][art], auf ? '#d5ecff' : '#a9c3ea'), el('span', name), ...(auf ? [] : [el('small', ab === Infinity ? 'von der Lehrkraft' : `ab ${ab} ★`)]));
      b.setAttribute('aria-pressed', anprobe ? anprobe.nr === nr : ich.stil[art] === nr); teile.append(b);
    });
    const hinweis = el('p', anprobe?.text || (art === 1 && hatMuster(ich.stil) ? 'Diese Farbe hat schon ein eigenes Muster. Wähle eine andere Farbe, um Muster zu sehen.' : '') || 'Zieh an deiner Figur, um sie zu drehen.', 'hinweis'); hinweis.setAttribute('role', 'status'); const fuss = el('div', '', 'fuss');
    fuss.append(...(SERVER.schluessel ? [knopf('Spielercode', zeigeCode, 'schlicht')] : []), knopf('Überrasch mich', () => { ich.stil = SCHRANK.map(([, teile], i) => { const da = teile.map((_, nr) => nr).filter(nr => offen(i, nr, ich) && imSchrank(i, nr)); return da[Math.floor(Math.random() * da.length)]; }); anprobe = null; merke(); kleide(); maleGarderobe(); }, 'schlicht'), knopf('Fertig', zeigeMenue));
    karte.append(el('h2', 'Meine Figur', 'gross'), nameWahl(), sterne, chips(SCHRANK.map(([n], i) => [n, i === art, i]), i => { art = i; f.rotation.y = ANSICHT[i]; if (anprobe) { anprobe = null; kleide(); } maleGarderobe(); }), teile, hinweis, fuss);
    const hoehe = $('garderobe').querySelector('.teile')?.scrollTop || 0, gleich = gemalt === art; gemalt = art; $('garderobe').replaceChildren(karte); teile.scrollTop = gleich ? hoehe : 0;
  }
  const schoen = c => c.replace(/(.{4})(?=.)/, '$1-');
  async function zeigeCode() {
    try { await gleicheAb(); } catch (x) { return dialog('Spielercode', [el('p', meldung(x))], [['Zurück', () => {}]]); }
    dialog('Spielercode', [el('p', schoen(ich.code), 'grosscode'), el('p', 'Schreib ihn auf. Damit holst du deine Figur und deine Sterne auf ein anderes Gerät. Gib ihn nicht weiter.')], [['Fertig', maleGarderobe], ['Anderen Code eingeben', () => holeFigur(), true], ['Meine Daten löschen', fragLoeschen, true]]);
  }
  function holeFigur(text) {
    const i = eingabe('Spielercode', 9), t = el('p', text || 'Gib deinen Spielercode ein. Die Figur auf diesem Gerät wird ersetzt.'); if (text) t.setAttribute('role', 'alert');
    dialog('Figur holen', [t, i], [['Holen', async () => {
      const code = sauber(i.value); try { const j = await rufe('spieler_holen', { p_code: code }); Object.assign(ich, { a: ganz(j.a, WORTE[0].length - 1), b: ganz(j.b, WORTE[1].length - 1), stil: erneuere(pruefeStil(j.stil)), sterne: ganz(j.sterne, 9999), gold: !!j.gold, id: j.id, code }); merke(); kleide(); maleGarderobe(); } catch (x) { holeFigur(meldung(x)); }
    }], ['Abbrechen', () => {}, true]]); mitEnter(i);
  }
  function fragLoeschen() {
    dialog('Alles löschen?', [el('p', 'Deine Figur und alle Sterne werden auf diesem Gerät und auf dem Server gelöscht. Das lässt sich nicht rückgängig machen.')], [['Behalten', () => {}], ['Löschen', async () => {
      try { if (ich.code) await rufe('spieler_loeschen', { p_code: ich.code }); } catch (x) { return dialog('Nicht gelöscht', [el('p', meldung(x))], [['Zurück', () => {}]]); }
      Object.assign(ich, { ...wuerfle(), stil: pruefeStil(), sterne: 0, gold: false, code: '', id: '' }); schreibe(dauerhaft, ICH, null); kleide(); maleGarderobe();
    }, true]]);
  }
  const sauber = t => t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const eingabe = (name, max, typ = 'text') => { const i = el('input', '', 'codefeld'); Object.assign(i, { type: typ, maxLength: max, autocomplete: 'off', spellcheck: false }); i.setAttribute('autocapitalize', 'characters'); i.setAttribute('aria-label', name); return i; };
  const mitEnter = i => { i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('dknoepfe').firstChild.click(); } }; i.focus(); };

  // ---- Raum betreten und öffnen ----
  const NICHT_BEREIT = () => dialog('Klassenraum', [el('p', 'Der Klassenraum ist noch nicht eingerichtet.')], [['Zurück', () => {}]]);
  function frageRaum(vorgabe = '', text) {
    if (!SERVER.schluessel) return NICHT_BEREIT(); if (s && !vorgabe && !text) return zeigeRaum();
    const i = eingabe('Raumcode', 4), t = el('p', text || 'Gib den Raumcode von der Tafel ein.'); i.value = vorgabe; if (text) t.setAttribute('role', 'alert');
    dialog('Klassenraum', [t, i, el('p', 'So heißt du im Raum:'), nameWahl()], [['Beitreten', async () => {
      const raum = sauber(i.value); if (raum.length !== 4) return frageRaum(i.value, 'Der Raumcode hat vier Zeichen.');
      try { await gleicheAb(); await rufe('raum_beitreten', { p_raum: raum, p_code: ich.code }); s = { raum, gespielt: 0 }; merkeRaum(); zeigeRaum(); } catch (x) { frageRaum(raum, meldung(x)); }
    }], ['Abbrechen', () => {}, true], ['Raum öffnen (Lehrkraft)', () => oeffneRaum(), true]]); mitEnter(i);
  }
  function showWahl(jetzt) {
    const w = el('select'); w.setAttribute('aria-label', 'Show'); sammlung.shows.filter(x => frei(x) && rundenVon(x).length).forEach(x => { const k = klassen(x), o = el('option', `${x.titel}${k.length ? ` (${k[0] < 11 ? 'Klasse ' : ''}${k.map(n => n < 11 ? n : 'Oberstufe').join(', ')})` : ''}`); o.value = x.id; w.append(o); }); if (jetzt) w.value = jetzt; return w;
  }
  function teamWahl(jetzt = 0) { const w = el('select'); w.setAttribute('aria-label', 'Teams'); [[0, 'Ohne Teams'], [2, '2 Teams'], [3, '3 Teams'], [4, '4 Teams']].forEach(([n, t]) => { const o = el('option', t); o.value = n; w.append(o); }); w.value = jetzt; return w; }
  function oeffneRaum(text) {
    const i = eingabe('Lehrkräftecode', 64, 'password'), t = el('p', text || 'Gib den Lehrkräftecode ein und wähle die Show.'), w = showWahl(), g = el('input'), l = el('label', '', 'haken'); g.type = 'checkbox'; l.append(g, 'Wer die Show schafft, bekommt den goldenen Zylinder'); const [fl, frei_] = haken('Eigene Namen erlauben'), tw = teamWahl(); if (text) t.setAttribute('role', 'alert');
    if (!w.options.length) return dialog('Raum öffnen', [el('p', 'Es ist noch keine Show freigegeben.')], [['Zurück', () => {}]]);
    dialog('Raum öffnen', [t, i, w, tw, l, fl], [['Öffnen', async () => {
      try { const j = await rufe('raum_oeffnen', { p_lehrercode: i.value, p_show: w.value, p_gold: g.checked }); s = { ...j, gespielt: 0 }; merkeRaum(); if (frei_.checked) await rufe('raum_steuern', { p_raum: s.raum, p_leitung: s.leitung, p_aktion: 'namen_an', p_show: null }).catch(() => {}); if (+tw.value) await rufe('raum_steuern', { p_raum: s.raum, p_leitung: s.leitung, p_aktion: 'teams', p_show: tw.value }).catch(() => {}); zeigeRaum(); } catch (x) { oeffneRaum(meldung(x)); }
    }], ['Abbrechen', () => {}, true]]); mitEnter(i);
  }

  // ---- Eigene Namen: nur wenn die Lehrkraft sie im Raum erlaubt. Sie gelten nur dort ----
  function haken(text, an = false) { const l = el('label', '', 'haken'), i = el('input'); i.type = 'checkbox'; i.checked = an; l.append(i, text); return [l, i]; }
  let nameOffen = false;
  function frageName(text) {
    const i = eingabe('Dein Name im Raum', 16), t = el('p', text || 'Denk dir einen Spitznamen aus. Nimm nicht deinen echten Namen.'); if (text) t.setAttribute('role', 'alert'); i.classList.add('namefeld'); i.setAttribute('autocapitalize', 'words'); i.value = stand?.spieler.find(p => p.id === ich.id)?.name || ''; nameOffen = true;
    const setze = async name => { nameOffen = false; try { await rufe('name_setzen', { p_raum: s.raum, p_code: ich.code, p_name: name }); frage(); } catch (x) { dialog('Eigener Name', [el('p', meldung(x))], [['Zurück', () => {}]]); } };
    dialog('Eigener Name', [t, i, el('p', 'Höchstens 16 Zeichen. Alle im Raum und an der Tafel sehen ihn.', 'klein')], [['Übernehmen', () => i.value.replace(/[^\p{L}\p{N}]/gu, '').length < 2 ? frageName('Der Name braucht mindestens zwei Buchstaben oder Ziffern.') : setze(i.value)], [`Lieber ${nickname(ich)}`, () => setze(''), true]]); mitEnter(i);
  }
  const entferneName = p => dialog('Namen entfernen?', [el('p', `„${p.name}“ heißt dann wieder ${nickname(p)} und kann in diesem Raum keinen eigenen Namen mehr eingeben.`)], [['Entfernen', async () => { try { await rufe('name_entfernen', { p_raum: s.raum, p_leitung: s.leitung, p_spieler: p.id }); frage(); } catch (x) { dialog('Das hat nicht geklappt', [el('p', meldung(x))], [['Zurück', () => {}]]); } }], ['Abbrechen', () => {}, true]]);
  const weg = p => { if (!s?.leitung || !p.name) return []; const b = knopf('×', () => entferneName(p), 'namenweg'); b.setAttribute('aria-label', `Namen ${p.name} entfernen`); return [b]; };

  // ---- Live: Während der Show meldet jedes Gerät seinen Stand und bekommt den der anderen zurück ----
  let sendung = null; const klasse = new Map(); // id -> { id, name, stil, farbe, weit, patzer, fertig, live }
  const dunkel = ton => { if (typeof ton !== 'number') return 0xb07a00; const f = [ton >> 16, ton >> 8 & 255, ton & 255], h = (f[0] * 0.3 + f[1] * 0.59 + f[2] * 0.11) / 150; return h <= 1 ? ton : f.reduce((a, x) => a * 256 + Math.round(x / h), 0); }; // weiße Schrift muss darauf lesbar bleiben
  const teamfarbe = nr => '#' + TEAMS[nr][1].toString(16).padStart(6, '0'), teamname = nr => `Team ${TEAMS[nr][0]}`, meinTeam = st => st?.teams ? st.spieler.find(p => p.id === ich.id)?.team ?? null : null;
  let eigenes = null; // mein Team, damit die Gegner möglichst aus den anderen Teams kommen
  function lerneKlasse(st) {
    eigenes = meinTeam(st);
    const n = namen(st.spieler); klasse.clear(); st.spieler.forEach(p => { if (p.id !== ich.id) klasse.set(p.id, { id: p.id, name: n.get(p.id), stil: pruefeStil(p.stil), team: st.teams ? p.team : null, farbe: dunkel(st.teams && TEAMS[p.team] ? TEAMS[p.team][1] : SCHRANK[0][1][pruefeStil(p.stil)[0]].filter((x, i) => i === 4 || i === 2).at(-1)), weit: +p.weit || p.runden, patzer: p.patzer || 0, fertig: p.fertig, live: !!st.live }); });
  }
  // Gegner für Runde nr: zuerst, wer gerade in derselben Runde ist, dann wer knapp dahinter oder davor liegt
  function gegner(nr) {
    const fern = p => p.weit < nr ? nr - p.weit + 0.5 : p.weit >= nr + 1 ? p.weit - nr : 0; return [...klasse.values()].map(p => [fern(p) + Math.random() * 0.4 + (eigenes !== null && p.team === eigenes ? 0.6 : 0), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  const verfolge = (weit, patzer) => { if (sendung) Object.assign(sendung, { weit, patzer }); };
  async function sende() {
    const x = sendung, jetzt = performance.now(); if (!x || x.laeuft || document.hidden || jetzt < x.ab || jetzt - x.zuletzt < (x.weit !== x.alt?.[0] || x.patzer !== x.alt?.[1] ? 1500 : 5000)) return;
    x.laeuft = true; x.zuletzt = jetzt; const stand_ = [x.weit, x.patzer];
    try {
      const j = await rufe('live', { p_raum: x.raum, p_code: ich.code, p_durchgang: x.durchgang, p_weit: Math.round(x.weit * 1000) / 1000, p_patzer: x.patzer }); x.alt = stand_; if (sendung !== x) return; if (j.durchgang !== x.durchgang) { sendung = null; return; }
      let fremd = false; j.spieler.forEach(([id, weit, patzer, fertig]) => { const p = klasse.get(id); if (p) Object.assign(p, { weit: +weit, patzer, fertig }); else if (id !== ich.id) fremd = true; });
      if (fremd) lerneKlasse(await rufe('raum_stand', { p_raum: x.raum }));
    } catch (f) { if (f.message === 'RAUM_FEHLT') sendung = null; else x.ab = performance.now() + 8000; } finally { x.laeuft = false; }
  }

  // ---- Im Raum: fragt alle paar Sekunden nach dem Stand, aber nur solange die Ansicht offen ist ----
  let uhr = 0, stand = null, buehne = '';
  const showVon = id => sammlung.shows.find(x => x.id === id && frei(x));
  function zeigeRaum() {
    sendung = null; $('start').hidden = $('garderobe').hidden = $('ueben').hidden = $('karten').hidden = $('leiste').hidden = $('dialog').hidden = true; $('raum').hidden = false; $('raum').scrollTop = 0; stand = null; buehne = '';
    $('raum').replaceChildren(el('p', 'Verbinde …', 'verbinde tafel')); frage();
  }
  async function frage() {
    clearTimeout(uhr); const fuer = s, nr = uhr = setTimeout(() => {}, 0); if (!s) return;
    if (!document.hidden) try {
      const j = await rufe('raum_stand', { p_raum: fuer.raum }); if (uhr !== nr || s !== fuer || $('raum').hidden) return;
      stand = j; if (j.status === 'laeuft' && j.noch > 0 && (s.leitung || s.gespielt < j.durchgang && showVon(j.show))) { if (nameOffen) { nameOffen = false; $('dialog').hidden = true; } return zaehle(performance.now() + j.noch * 1000); } if (folge()) return; male();
    } catch (x) {
      if (uhr !== nr || $('raum').hidden) return;
      if (x.message === 'RAUM_FEHLT') { s = null; merkeRaum(); zeigeMenue(); return dialog('Raum geschlossen', [el('p', 'Die Lehrkraft hat den Raum geschlossen.')], [['Zum Menü', () => {}]]); }
      if (stand) $('raum').querySelector('.netz')?.removeAttribute('hidden'); else { const b = el('div', '', 'verbinde tafel'); b.append(el('p', meldung(x)), knopf('Menü', zeigeMenue, 'schlicht')); $('raum').replaceChildren(b); }
    }
    // Wer fertig ist und nur die Bestenliste sieht, fragt seltener. Der Zufall verhindert, dass alle Geräte im selben Moment fragen
    uhr = setTimeout(frage, (stand?.status !== 'laeuft' ? TAKT : s?.leitung ? 1500 : 4000) * (0.85 + Math.random() * 0.3));
  }
  // Gemeinsamer Countdown: Der Server nennt die Sekunden bis zum Start, danach zählt jedes Gerät selbst
  function zaehle(bis) {
    clearTimeout(uhr); const rest = Math.ceil((bis - performance.now()) / 1000); if (rest <= 0) { stand.noch = 0; $('raum').querySelector('.countdown')?.remove(); if (!s.leitung && folge()) return; return frage(); }
    let c = $('raum').querySelector('.countdown'); if (!c) { c = el('div', '', 'countdown'); c.append(...(!s.leitung && meinTeam(stand) !== null ? [teamMarke(meinTeam(stand), `Du spielst für ${teamname(meinTeam(stand))}`)] : []), el('p', showVon(stand.show)?.titel || 'Gleich geht es los'), el('b')); if (s.leitung) { stelleStrecke(); $('raum').replaceChildren(c); } else { stelleBuehne(null); $('raum').replaceChildren(c); } $('raum').dataset.stand = ''; }
    const b = c.lastChild; if (b.textContent !== String(rest)) { b.remove(); c.append(el('b', String(rest))); } uhr = setTimeout(() => zaehle(bis), 100);
  }
  // Startet die Show, sobald die Lehrkraft einen neuen Durchgang beginnt
  function folge() {
    if (s.leitung || stand.status !== 'laeuft' || s.gespielt >= stand.durchgang) return false;
    const show = showVon(stand.show), durchgang = stand.durchgang, raum = s; if (nameOffen) { nameOffen = false; $('dialog').hidden = true; } if (!show || $('dialog').hidden === false) return false;
    lerneKlasse(stand); const mitLive = !!stand.live; verlasse(); kleide(); let kette = Promise.resolve(); sendung = mitLive ? { raum: raum.raum, durchgang, weit: 0, patzer: 0, zuletzt: -1e9, ab: 0 } : null;
    starteShow(show, undefined, {
      gegner,
      // Meldet nach jeder Runde und versucht es bei schlechtem WLAN mehrmals, immer der Reihe nach
      melde: ({ runde, zeit, fehler, fertig }) => { if (fertig) { raum.gespielt = durchgang; merkeRaum(); } kette = kette.then(async () => { for (let i = 0; ; i++) try { await rufe('ergebnis', { p_raum: raum.raum, p_code: ich.code, p_durchgang: durchgang, p_runde: runde, p_zeit: zeit, p_fehler: fehler, p_fertig: fertig }); if (fertig) await gleicheAb(); return true; } catch (x) { if (x.message !== 'NETZ' || i > 3) return false; await new Promise(w => setTimeout(w, 1500 * (i + 1))); } }); return kette; },
      tabelle: gemeldet => { const d = el('div', '', 'zwischen'); d.append(el('p', 'Bestenliste wird geladen …')); gemeldet.then(async ok => { if (!ok) throw new Error('NETZ'); const j = await rufe('raum_stand', { p_raum: raum.raum }); d.replaceChildren(...(j.teams ? [teamTabelle(j)] : []), liste(j.spieler, true)); }).catch(() => d.replaceChildren(el('p', 'Die Bestenliste ist gerade nicht erreichbar. Spiel einfach weiter.'))); return d; },
      weiter: zeigeRaum
    });
    return true;
  }
  // Gleiche Nicknames bekommen eine Nummer, in fester Reihenfolge
  function namen(alle) { const n = new Map(), z = {}; [...alle].sort((a, b) => a.id < b.id ? -1 : 1).forEach(p => { const t = p.name || nickname(p); z[t] = (z[t] || 0) + 1; n.set(p.id, z[t] > 1 ? `${t} ${z[t]}` : t); }); return n; }
  // ---- Teams: Es zählt der Durchschnitt, damit auch ungleich große Teams fair gegeneinander spielen ----
  const teamMarke = (nr, text = teamname(nr)) => { const b = el('strong', text, 'teammarke'); b.style.setProperty('--team', teamfarbe(nr)); if (nr === 3) b.classList.add('hell'); return b; };
  // Zuerst zählt, wie weit das Team im Schnitt ist. Sind alle gleich weit, entscheidet die Durchschnittszeit
  function teamstand(st) {
    const runden = Math.max(1, rundenVon(showVon(st.show) || { runden: [] }).length), schnitt = (l, fn) => l.length ? l.reduce((a, p) => a + fn(p), 0) / l.length : 0;
    return TEAMS.slice(0, st.teams).map((_, nr) => {
      const alle = st.spieler.filter(p => p.team === nr), da = st.status === 'ende' ? alle.filter(p => p.runden || +p.weit) : alle; // wer nie losgespielt hat, zieht das Team am Ende nicht herunter
      return { id: `team${nr}`, nr, name: teamname(nr), farbe: TEAMS[nr][1], stil: [TEAMS[nr][2], 0, 0, 0, 0, 0], zahl: alle.length, weit: schnitt(da, p => p.fertig ? runden : Math.max(+p.weit || 0, p.runden)), patzer: 0, fertig: da.length > 0 && da.every(p => p.fertig), zeit: schnitt(da, p => +p.zeit), teil: schnitt(da, p => (p.fertig ? runden : Math.max(+p.weit || 0, p.runden)) / runden) };
    }).filter(x => x.zahl).sort((a, b) => Math.round((b.weit - a.weit) * 100) || a.zeit - b.zeit);
  }
  function teamTabelle(st) {
    const o = el('ol', '', 'rangliste teamliste'), ich_ = meinTeam(st); teamstand(st).forEach((x, i) => { const li = el('li', '', !s?.leitung && x.nr === ich_ ? 'ich' : ''); li.append(el('b', x.weit ? `${i + 1}.` : '–'), teamMarke(x.nr), el('small', x.fertig ? 'alle im Ziel' : `${Math.round(x.teil * 100)} % geschafft`), el('strong', x.fertig ? `Ø ${zahl(x.zeit)} s` : '')); o.append(li); }); return o;
  }
  function liste(alle, kurz) {
    const n = namen(alle), o = el('ol', '', 'rangliste'), ichNr = alle.findIndex(p => p.id === ich.id), runden = rundenVon(showVon(stand?.show) || { runden: [] }).length;
    alle.forEach((p, i) => {
      if (kurz && i > 2 && Math.abs(i - ichNr) > 1) return; const li = el('li', '', !s?.leitung && p.id === ich.id ? 'ich' : '');
      if (TEAMS[p.team]) { li.classList.add('mitteam'); li.style.setProperty('--team', teamfarbe(p.team)); } li.append(el('b', p.runden ? `${i + 1}.` : '–'), bildchen(p.stil), el('span', n.get(p.id)), el('small', p.fertig ? '' : p.runden ? `Runde ${p.runden}${runden ? `/${runden}` : ''}` : stand?.status === 'laeuft' ? 'spielt' : ''), el('strong', p.runden ? `${zahl(+p.zeit)} s` : ''), ...weg(p)); o.append(li);
    });
    return o;
  }
  function stelleBuehne(sieger) {
    const kennung = sieger ? 'sieg' + sieger.map(p => p.id).join() : 'warten'; if (kennung === buehne) return; buehne = kennung; leere();
    if (!sieger) { spiele.lobby(); welt.zeigeMenue(true); kleide(); return; }
    const n = namen(stand.spieler); spiele.podium(sieger.map(p => ({ stil: p.stil, name: n.get(p.id) })));
  }
  // ---- Live-Strecke: das Bild fürs Smartboard ----
  const laeufer = () => { const n = namen(stand.spieler); return stand.spieler.map(p => ({ id: p.id, name: n.get(p.id), stil: pruefeStil(p.stil), weit: +p.weit || p.runden, patzer: p.patzer || 0, fertig: p.fertig, zeit: +p.zeit, team: stand.teams ? p.team ?? 0 : 0, farbe: stand.teams && TEAMS[p.team] ? TEAMS[p.team][1] : null })); };
  const sicht = () => s.sicht === 'teams' && !stand.teams ? 'alle' : s.sicht || 'alle', nurVorn = () => sicht() === 'vorn' ? VORN : Infinity;
  function stelleStrecke() {
    const alle = sicht() === 'teams' ? teamstand(stand) : laeufer(), kennung = 'strecke' + stand.durchgang + [...alle].sort((a, b) => a.id < b.id ? -1 : 1).map(p => p.id + p.name + p.stil + (p.team ?? '')).join() + (sicht() === 'vorn'); if (kennung === buehne) return spiele.bahn.stand(alle, nurVorn());
    buehne = kennung; leere(); spiele.zeigeStrecke(alle, rundenVon(showVon(stand.show) || { runden: [] }).map(r => SPIELE[r.spiel]), nurVorn()); return spiele.bahn.stand(alle, nurVorn());
  }
  let bandEnde = 0, bandBis = 0;
  function band(text, wichtig) { const b = $('raum').querySelector('.band'), jetzt = performance.now(); if (!b || !wichtig && jetzt < bandBis) return; bandBis = jetzt + 3500; clearTimeout(bandEnde); b.textContent = text; b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; bandEnde = setTimeout(() => { b.hidden = true; }, 3400); }
  function maleStrecke() {
    const { spieler } = stand, neu = stelleStrecke(), fertig = spieler.filter(p => p.fertig).length;
    if (!$('raum').querySelector('.livekopf')) {
      const kopf = el('div', '', 'livekopf tafel'), netz = el('p', 'Keine Verbindung. Neuer Versuch …', 'netz'), fuss = el('div', '', 'livefuss'), b = el('div', '', 'band'); netz.hidden = b.hidden = true; $('raum').dataset.stand = '';
      kopf.append(el('strong', showVon(stand.show)?.titel || 'Live-Show'), el('span', '', 'zielstand'), el('span', `Raum ${s.raum}`)); const wahl = el('div', '', 'sicht'), maleWahl = () => wahl.replaceChildren(chips([['Alle', 'alle'], [`Die ersten ${VORN}`, 'vorn'], ...(stand.teams ? [['Nur Teams', 'teams']] : [])].map(([t, w]) => [t, sicht() === w, w]), w => { s.sicht = w; merkeRaum(); maleWahl(); stelleStrecke(); })); maleWahl();
      if (stand.teams) kopf.append(el('div', '', 'teambalken'));
      fuss.append(siegKnopf(), wahl, knopf('Bestenliste', () => { s.liste = true; merkeRaum(); male(); }, 'schlicht')); $('raum').replaceChildren(kopf, netz, b, fuss);
    }
    $('raum').querySelector('.netz').hidden = true; $('raum').querySelector('.zielstand').textContent = `${fertig} von ${spieler.length} im Ziel`;
    $('raum').querySelector('.teambalken')?.replaceChildren(...teamstand(stand).map(x => { const d = el('div', '', 'balken'), i = el('i'); d.style.setProperty('--team', teamfarbe(x.nr)); i.style.width = `${x.teil * 100}%`; d.append(el('span', x.name), i, el('b', `${Math.round(x.teil * 100)} %`)); return d; }));
    if (spieler.length && fertig === spieler.length) { if (neu.ziel.length) band('Alle sind im Ziel!', true); } else if (neu.ziel.length) band(neu.ziel.length > 2 ? `${neu.ziel.length} sind im Ziel!` : `${neu.ziel.map(p => p.name).join(' und ')} im Ziel!`, true); else if (neu.fuehrt) band(`${neu.fuehrt.name} führt!`);
  }
  const siegKnopf = () => knopf('Siegerehrung', () => { const offen_ = stand.spieler.filter(p => !p.fertig).length; if (offen_) dialog('Schon zur Siegerehrung?', [el('p', `${offen_} spielen noch. Ihre Ergebnisse zählen weiter.`)], [['Ja, anzeigen', () => steuere('ende')], ['Warten', () => {}, true]]); else steuere('ende'); });
  const steuere = async (aktion, show) => { try { await rufe('raum_steuern', { p_raum: s.raum, p_leitung: s.leitung, p_aktion: aktion, p_show: show || null }); if (aktion === 'schliessen') { s = null; merkeRaum(); return zeigeMenue(); } frage(); } catch (x) { dialog('Das hat nicht geklappt', [el('p', meldung(x))], [['Zurück', () => {}]]); } };
  function male() {
    if (s.leitung && stand.status === 'laeuft' && !s.liste) return maleStrecke();
    const { status, spieler } = stand, show = showVon(stand.show), fertig = spieler.filter(p => p.fertig), sieg = status === 'ende' && spieler.some(p => p.runden), karte = el('div', '', 'tafel raumkarte'), seite = el('div', '', 'tafel raumliste'), knoepfe = el('div', '', 'fuss');
    const teams = stand.teams ? teamstand(stand) : null, siegerteam = sieg ? teams?.[0] : null, mein = s.leitung ? null : meinTeam(stand), titel = siegerteam ? `${siegerteam.name} gewinnt!` : 'Siegerehrung';
    stelleBuehne(sieg ? spieler.filter(p => p.runden && (!siegerteam || p.team === siegerteam.nr)).slice(0, 3) : null); // bei Teams stehen die drei Besten des Siegerteams auf dem Podest
    const netz = el('p', 'Keine Verbindung. Neuer Versuch …', 'netz'); netz.hidden = true;
    if (s.leitung) {
      karte.append(el('h2', sieg ? titel : status === 'laeuft' ? 'Die Show läuft' : 'Raumcode', 'gross'), el('p', s.raum, 'grosscode' + (status === 'warten' ? ' riesig' : '')), el('p', status === 'warten' ? `${location.host}${location.pathname}`.replace(/\/$/, '') + ' öffnen, auf „Klassenraum“ tippen und den Code eingeben.' : status === 'laeuft' ? `${fertig.length} von ${spieler.length} sind im Ziel.` : 'Glückwunsch an alle!'));
      if (status === 'laeuft') knoepfe.append(siegKnopf(), knopf('Zur Strecke', () => { s.liste = false; merkeRaum(); male(); }, 'schlicht'));
      else { const w = showWahl(stand.show), b = knopf(status === 'ende' ? 'Neue Show starten' : 'Show starten', async () => { b.disabled = true; await steuere('start'); }); w.onchange = () => steuere('warten', w.value); b.disabled = !spieler.length; karte.append(w); if (stand.teams !== undefined) { const t = teamWahl(stand.teams), stelleTeams = async n => { if (stand.status === 'ende') await steuere('warten'); steuere('teams', String(n)); }; t.onchange = () => stelleTeams(t.value); // erst die Siegerehrung beenden, sonst ändert sich nachträglich der Sieger
        karte.append(t); if (stand.teams && spieler.length) karte.append(knopf('Teams neu mischen', () => stelleTeams(stand.teams), 'schlicht mischen')); } if (stand.frei !== undefined) { const [l, i] = haken('Eigene Namen erlauben', stand.frei); i.onchange = () => steuere(i.checked ? 'namen_an' : 'namen_aus'); karte.append(l); } knoepfe.append(b); }
      knoepfe.append(knopf('Raum schließen', () => dialog('Raum schließen?', [el('p', 'Die Bestenliste wird gelöscht. Figuren und Sterne bleiben erhalten.')], [['Schließen', () => steuere('schliessen')], ['Abbrechen', () => {}, true]]), 'schlicht'));
    } else {
      karte.append(el('h2', sieg ? titel : status === 'laeuft' ? 'Geschafft!' : 'Du bist drin!', 'gross'), ...(mein === null ? [] : [teamMarke(mein, `Du bist in ${teamname(mein)}`)]), el('p', sieg ? 'Gleich geht es vielleicht mit einer neuen Show weiter.' : status === 'laeuft' ? 'Warte, bis alle im Ziel sind.' : show ? `Gleich startet: ${show.titel}. Warte auf deine Lehrkraft.` : 'Warte auf deine Lehrkraft.'), el('p', `Raum ${s.raum}`, 'raumnr'));
      if (!show) karte.append(el('p', 'Diese Show kennt dein Gerät noch nicht. Lade die Seite neu.'));
      if (stand.frei && status !== 'laeuft' && !spieler.find(p => p.id === ich.id)?.gesperrt) knoepfe.append(knopf('Eigener Name', () => frageName()));
      knoepfe.append(knopf('Raum verlassen', () => { s = null; merkeRaum(); zeigeMenue(); }, 'schlicht'));
    }
    karte.append(netz, knoepfe);
    if (status === 'warten') { const n = namen(spieler), gruppe = wer => { const g = el('ul', '', 'warteliste'); wer.forEach(p => { const li = el('li', '', !s.leitung && p.id === ich.id ? 'ich' : ''); li.append(bildchen(p.stil), el('span', n.get(p.id)), ...weg(p)); g.append(li); }); return g; }; seite.append(el('h3', spieler.length === 1 ? '1 Figur ist da' : `${spieler.length} Figuren sind da`), ...(teams ? [...teams].sort((a, b) => a.nr - b.nr).flatMap(x => [teamMarke(x.nr, `${x.name} (${x.zahl})`), gruppe(spieler.filter(p => p.team === x.nr))]) : [gruppe(spieler)])); } else seite.append(...(teams ? [el('h3', 'Teams'), teamTabelle(stand)] : []), el('h3', 'Bestenliste'), liste(spieler));
    // Neu zeichnen nur, wenn sich etwas geändert hat, sonst springen offene Auswahlfelder zu
    const neu = JSON.stringify(stand); if (neu === $('raum').dataset.stand && $('raum').querySelector('.raumkarte')) { $('raum').querySelector('.netz').hidden = true; return; }
    const hoch = $('raum').querySelector('.raumliste')?.scrollTop || 0; $('raum').dataset.stand = neu; $('raum').replaceChildren(karte, seite); seite.scrollTop = hoch;
  }
  return { verfolge, sende, beende: () => { sendung = null; }, ich, kleide, belohne, verlasse, zeigeGarderobe, frageRaum, zeigeRaum, imRaum: () => s?.raum || '', jubel: () => ich.stil[5] };
}
