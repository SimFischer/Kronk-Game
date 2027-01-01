// Aufbau der Aufgabendatei: einlesen, aufräumen und prüfen. Wird von Spiel und Editor genutzt.
const text = v => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '';
const zahl = (v, standard, min, max) => { const z = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(z) ? Math.min(max, Math.max(min, z)) : standard; };
const liste = v => Array.isArray(v) ? v : [];

export const SPIELE = { bruecke: 'Glasbrücke', tueren: 'Türenlauf', inseln: 'Schrumpfende Inseln', turm: 'Sprungturm' };

export const neuesPaar = (p = {}) => ({ richtig: text(p?.richtig), richtigLoesung: text(p?.richtigLoesung), falsch: text(p?.falsch), falschLoesung: text(p?.falschLoesung), falsch2: text(p?.falsch2), frage: text(p?.frage), hinweis: text(p?.hinweis) });
export const neuesLevel = (l = {}, nr = 1) => ({
  name: text(l?.name) || `Level ${nr}`, beschreibung: text(l?.beschreibung),
  reihen: Math.round(zahl(l?.reihen, 8, 1, 20)), zeitlimit: zahl(l?.zeitlimit, 0, 0, 900), paare: liste(l?.paare).map(neuesPaar)
});
export const neuerSatz = (s = {}) => ({
  id: kennung(text(s?.id)), fach: text(s?.fach), jahrgang: text(s?.jahrgang), titel: text(s?.titel), aufgabe: text(s?.aufgabe),
  erklaerungFalsch: text(s?.erklaerungFalsch), erklaerungRichtig: text(s?.erklaerungRichtig),
  lesezeit: zahl(s?.lesezeit, 1.5, 0, 30), zeitstrafe: zahl(s?.zeitstrafe, 5, 0, 60), level: liste(s?.level).map((l, i) => neuesLevel(l, i + 1))
});
export const istLeer = p => !p.richtig && !p.falsch && !p.richtigLoesung && !p.falschLoesung && !p.falsch2 && !p.frage && !p.hinweis;

// Eine Show reiht Runden aneinander. thema ist die Kennung eines Themas, level 0 mischt alle seine Level
export const neueRunde = (x = {}) => ({ spiel: SPIELE[x?.spiel] ? x.spiel : 'bruecke', thema: text(x?.thema), level: Math.round(zahl(x?.level, 0, 0, 50)), aufgaben: Math.round(zahl(x?.aufgaben, 6, 1, 20)) });
export const neueShow = (s = {}) => ({ id: kennung(text(s?.id)), fach: text(s?.fach), jahrgang: text(s?.jahrgang), titel: text(s?.titel), beschreibung: text(s?.beschreibung), runden: liste(s?.runden).map(neueRunde) });
export const rundenPaare = (satz, level) => (level ? [satz.level[level - 1]].filter(Boolean) : satz.level).flatMap(l => l.paare).filter(p => p.richtig && p.falsch);

// Kennung für den Direktlink, z. B. "das oder dass?" -> das-oder-dass
export function kennung(t) {
  const k = t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
  return /^(editor|settings|sidebar|customize|upgrade|downloads|comment.*)$/.test(k) ? 'satz-' + k : k;
}
export function vergibKennungen(saetze) {
  const da = new Set();
  saetze.forEach(s => {
    const basis = s.id || kennung(s.titel) || 'satz'; let k = basis;
    for (let n = 2; da.has(k); n++) k = `${basis}-${n}`;
    s.id = k; da.add(k);
  });
}
// Nimmt eine ganze Sammlung, eine Liste oder einen einzelnen Aufgabensatz an
export function normalisiere(roh) {
  const r = Array.isArray(roh) ? roh : Array.isArray(roh?.saetze) ? roh.saetze : Array.isArray(roh?.level) ? [roh] : [];
  const saetze = r.map(neuerSatz); saetze.forEach(s => s.level.forEach(l => { l.paare = l.paare.filter(p => !istLeer(p)); }));
  const shows = liste(roh?.shows).map(neueShow);
  vergibKennungen([...saetze, ...shows]);
  const c = roh?.lehrercode, hex = v => typeof v === 'string' && /^[0-9a-f]{32,64}$/.test(v);
  return { ...(hex(c?.salz) && hex(c?.hash) ? { lehrercode: { salz: c.salz, hash: c.hash } } : {}), shows, saetze };
}
// "5", "5, 6" oder "5-7" -> [5, 6, 7]. Ohne Zahl erscheint der Satz in jeder Klasse.
export function klassen(s) {
  const k = new Set();
  for (const [, a, b] of s.jahrgang.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)) for (let n = +a; n <= Math.min(13, +(b || a)); n++) k.add(n);
  return [...k].sort((a, b) => a - b);
}
export const fuelle = p => p.frage ? (/_{2,}/.test(p.frage) ? p.frage.replace(/_{2,}/, () => p.richtig) : `${p.frage}${/[?:]$/.test(p.frage) ? '' : ' →'} ${p.richtig}`) : p.richtigLoesung ? `${p.richtig} → ${p.richtigLoesung}` : p.richtig;

// fehler verhindern Spielen und Speichern, hinweise nicht
export function pruefe(satz) {
  const fehler = [], hinweise = [];
  if (!satz.fach.trim()) fehler.push('Das Fach fehlt.');
  if (!satz.titel.trim()) fehler.push('Das Thema fehlt.');
  if (!klassen(satz).length) hinweise.push('Ohne Klassenstufe erscheint das Thema in allen Klassen.');
  if (!satz.level.length) fehler.push('Es gibt noch kein Level.');
  satz.level.forEach((l, i) => {
    const wo = l.name.trim() || `Level ${i + 1}`, paare = l.paare.map((p, z) => [p, z + 1]).filter(([p]) => !istLeer(p));
    if (!paare.length) { fehler.push(`${wo}: Es gibt noch keine Aufgaben.`); return; }
    paare.forEach(([p, z]) => {
      const a = p.richtig.trim(), b = p.falsch.trim();
      if (!a || !b) fehler.push(`${wo}, Zeile ${z}: Die ${a ? 'falsche' : 'richtige'} Antwort fehlt.`);
      else if (a === b || (p.falsch2.trim() && [a, b].includes(p.falsch2.trim()))) fehler.push(`${wo}, Zeile ${z}: Zwei Antworten sind gleich.`);
      if (!p.frage.trim() && !satz.aufgabe.trim()) fehler.push(`${wo}, Zeile ${z}: Es fehlt eine Frage. Trage oben eine Frage für alle ein oder hier eine eigene.`);
      if (Math.max(a.length, b.length, p.falsch2.length) > 24) hinweise.push(`${wo}, Zeile ${z}: Lange Antworten sind im Spiel schwer zu lesen.`);
    });
    if (paare.length < l.reihen) hinweise.push(`${wo}: ${paare.length} Aufgaben bei ${l.reihen} pro Durchgang. Einige kommen mehrfach vor.`);
    else if (paare.length < l.reihen + 4) hinweise.push(`${wo}: Mit mindestens ${l.reihen + 4} Aufgaben gibt es nach einem Fehler mehr neue.`);
  });
  return { fehler, hinweise };
}

export function pruefeShow(show, saetze) {
  const fehler = [], hinweise = [];
  if (!show.titel.trim()) fehler.push('Der Titel fehlt.');
  if (!show.fach.trim()) fehler.push('Das Fach fehlt.');
  if (!show.runden.length) fehler.push('Es gibt noch keine Runde.');
  show.runden.forEach((x, i) => {
    const satz = saetze.find(s => s.id === x.thema), n = satz ? rundenPaare(satz, x.level).length : 0;
    if (!satz) fehler.push(`Runde ${i + 1}: Wähle ein Thema.`);
    else if (!n) fehler.push(`Runde ${i + 1}: Dieses Thema hat noch keine Aufgaben.`);
    else if (n < x.aufgaben) hinweise.push(`Runde ${i + 1}: Nur ${n} Aufgaben vorhanden. Einige kommen mehrfach vor.`);
  });
  return { fehler, hinweise };
}

// Zeilen aus Excel, Word oder mit Semikolon getrennt. Zwei Spalten: richtig, falsch. Sonst in der Reihenfolge der Felder.
export function ausTabelle(t) {
  return t.split(/\r?\n/).filter(z => z.trim()).map(z => {
    const s = z.split(z.includes('\t') ? '\t' : ';').map(x => x.trim());
    return neuesPaar(s.length <= 2 ? { richtig: s[0], falsch: s[1] } : { richtig: s[0], richtigLoesung: s[1], falsch: s[2], falschLoesung: s[3], frage: s[4], hinweis: s[5], falsch2: s[6] });
  }).filter(p => !istLeer(p));
}

// ---- Aufgaben von einer KI erstellen lassen: Auftrag schreiben und Antwort einlesen ----
export function kiAuftrag({ fach, klasse, thema, teile = 4, anzahl = 14, wunsch = '' }) {
  return `Erstelle Aufgaben für ein Lernspiel im Unterricht.

Fach: ${fach}
Klasse: ${klasse} (Deutschland)
Thema: ${thema}${wunsch ? `\nBesonderer Wunsch: ${wunsch}` : ''}

${teile > 1 ? `Teile das Thema in ${teile} verschiedene Übungen auf. Jede Übung fragt etwas anderes ab und wird in einem eigenen Minispiel gespielt. Die Übungen werden nach und nach etwas schwerer.` : 'Erstelle genau eine Übung.'}
Jede Übung hat ${anzahl} Aufgaben. Zu jeder Aufgabe gehören eine richtige und zwei falsche Antworten.

Antworte nur in diesem Format, ohne Einleitung, ohne Tabelle und ohne Nummerierung:

SHOW: Titel der Show, höchstens 30 Zeichen
${Array.from({ length: Math.min(2, teile) }, (_, i) => `
ÜBUNG: Titel der ${i + 1}. Übung, höchstens 35 Zeichen
FRAGE: Arbeitsauftrag, der für alle Aufgaben dieser Übung gilt, höchstens 60 Zeichen
richtige Antwort | falsche Antwort | falsche Antwort | Satz oder Frage | kurze Erklärung
richtige Antwort | falsche Antwort | falsche Antwort | Satz oder Frage | kurze Erklärung`).join('\n')}${teile > 2 ? '\n\nund so weiter für alle Übungen.' : ''}

Beispiel für eine Aufgabenzeile:
dass | das | weil | Ich glaube, ___ es morgen regnet. | „Dieses“ passt nicht, also „dass“.

Regeln:
- Jede Antwort hat höchstens 20 Zeichen, am besten nur ein bis zwei Wörter.
- Satz oder Frage hat höchstens 80 Zeichen. Eine Lücke schreibst du als ___ (drei Unterstriche).
- Genau eine Antwort ist richtig. Die falschen Antworten sind typische Fehler und eindeutig falsch.
- Die richtige Antwort darf nicht an ihrer Länge erkennbar sein.
- Die Erklärung hat höchstens 90 Zeichen und ist für Klasse ${klasse} verständlich.
- Benutze den senkrechten Strich | nur als Trennzeichen.
- Prüfe am Ende jede Aufgabe noch einmal auf Richtigkeit.`;
}
// Liest die Antwort der KI. Verträgt auch Aufzählungszeichen, Fettschrift und Tabellenrahmen
export function ausKi(t, { fach, klasse, thema }) {
  const saetze = []; let titel = '', satz = null, verworfen = 0;
  const beginne = name => { satz = neuerSatz({ fach, jahrgang: klasse, titel: name, level: [{ beschreibung: 'Ohne Zeitlimit' }] }); saetze.push(satz); };
  for (const roh of t.split(/\r?\n/)) {
    const z = roh.replace(/\*\*|`/g, '').replace(/^\s*(?:[-*•#>]+|\d+[.)])\s+/, '').trim(); if (!z || /^[|\s:-]+$/.test(z)) continue;
    const kopf = z.match(/^(SHOW|ÜBUNG|UEBUNG|FRAGE)(?:\s*\d+)?\s*:\s*(.*)$/i);
    if (kopf) { const art = kopf[1].toUpperCase(); if (art === 'SHOW') titel = text(kopf[2]); else if (art === 'FRAGE') { if (!satz) beginne(thema); satz.aufgabe = text(kopf[2]); } else beginne(text(kopf[2]) || thema); continue; }
    if (!z.includes('|')) continue;
    const s = z.replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim()); if (/^richtige antwort$/i.test(s[0])) continue;
    const p = neuesPaar({ richtig: s[0], falsch: s[1], falsch2: s[2], frage: (s[3] || '').replace(/_{2,}|…{2,}|\.{4,}/g, '___'), hinweis: s[4] });
    if (!p.richtig || !p.falsch || p.richtig === p.falsch) { verworfen++; continue; }
    if ([p.richtig, p.falsch].includes(p.falsch2)) p.falsch2 = '';
    if (!satz) beginne(thema); satz.level[0].paare.push(p);
  }
  const gut = saetze.filter(s => s.level[0].paare.length); gut.forEach(s => { s.level[0].reihen = Math.min(8, s.level[0].paare.length); if (!s.aufgabe) s.aufgabe = 'Welche Antwort ist richtig?'; });
  return { titel: titel || thema, saetze: gut, verworfen };
}

// Lehrkräftecode: gespeichert wird nur ein Prüfwert, nie der Code selbst
const alsHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pruefwert(code, salz) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(code.trim()), 'PBKDF2', false, ['deriveBits']);
  return alsHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(salz), iterations: 300000 }, k, 256));
}
export async function neuerCode(code) { const salz = alsHex(crypto.getRandomValues(new Uint8Array(16))); return { salz, hash: await pruefwert(code, salz) }; }
export const codeStimmt = async (code, c) => await pruefwert(code, c.salz) === c.hash;
