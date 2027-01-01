// Aufbau der Aufgabendatei: einlesen, aufräumen und prüfen. Wird von Spiel und Editor genutzt.
const text = v => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '';
const zahl = (v, standard, min, max) => { const z = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(z) ? Math.min(max, Math.max(min, z)) : standard; };
const liste = v => Array.isArray(v) ? v : [];

export const neuesPaar = (p = {}) => ({ richtig: text(p?.richtig), richtigLoesung: text(p?.richtigLoesung), falsch: text(p?.falsch), falschLoesung: text(p?.falschLoesung), frage: text(p?.frage), hinweis: text(p?.hinweis) });
export const neuesLevel = (l = {}, nr = 1) => ({
  name: text(l?.name) || `Level ${nr}`, beschreibung: text(l?.beschreibung),
  reihen: Math.round(zahl(l?.reihen, 8, 1, 20)), zeitlimit: zahl(l?.zeitlimit, 0, 0, 900), paare: liste(l?.paare).map(neuesPaar)
});
export const neuerSatz = (s = {}) => ({
  id: kennung(text(s?.id)), fach: text(s?.fach), jahrgang: text(s?.jahrgang), titel: text(s?.titel), aufgabe: text(s?.aufgabe),
  erklaerungFalsch: text(s?.erklaerungFalsch), erklaerungRichtig: text(s?.erklaerungRichtig),
  lesezeit: zahl(s?.lesezeit, 1.5, 0, 30), zeitstrafe: zahl(s?.zeitstrafe, 5, 0, 60), level: liste(s?.level).map((l, i) => neuesLevel(l, i + 1))
});
export const istLeer = p => !p.richtig && !p.falsch && !p.richtigLoesung && !p.falschLoesung && !p.frage && !p.hinweis;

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
  vergibKennungen(saetze);
  const c = roh?.lehrercode, hex = v => typeof v === 'string' && /^[0-9a-f]{32,64}$/.test(v);
  return { ...(hex(c?.salz) && hex(c?.hash) ? { lehrercode: { salz: c.salz, hash: c.hash } } : {}), saetze };
}
// "5", "5, 6" oder "5-7" -> [5, 6, 7]. Ohne Zahl erscheint der Satz in jeder Klasse.
export function klassen(s) {
  const k = new Set();
  for (const [, a, b] of s.jahrgang.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)) for (let n = +a; n <= Math.min(13, +(b || a)); n++) k.add(n);
  return [...k].sort((a, b) => a - b);
}
export const fuelle = p => p.frage ? (/_{2,}/.test(p.frage) ? p.frage.replace(/_{2,}/, () => p.richtig) : `${p.frage} ${p.richtig}`) : p.richtigLoesung ? `${p.richtig} → ${p.richtigLoesung}` : p.richtig;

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
      else if (a === b) fehler.push(`${wo}, Zeile ${z}: Beide Antworten sind gleich.`);
      if (!p.frage.trim() && !satz.aufgabe.trim()) fehler.push(`${wo}, Zeile ${z}: Es fehlt eine Frage. Trage oben eine Frage für alle ein oder hier eine eigene.`);
      if (Math.max(a.length, b.length) > 24) hinweise.push(`${wo}, Zeile ${z}: Lange Antworten sind auf dem Glas schwer zu lesen.`);
    });
    if (paare.length < l.reihen) hinweise.push(`${wo}: ${paare.length} Aufgaben für ${l.reihen} Reihen. Einige kommen mehrfach vor.`);
    else if (paare.length < l.reihen + 4) hinweise.push(`${wo}: Mit mindestens ${l.reihen + 4} Aufgaben gibt es nach einem Sturz mehr neue Wörter.`);
  });
  return { fehler, hinweise };
}

// Zeilen aus Excel, Word oder mit Semikolon getrennt. Zwei Spalten: richtig, falsch. Sonst in der Reihenfolge der Felder.
export function ausTabelle(t) {
  return t.split(/\r?\n/).filter(z => z.trim()).map(z => {
    const s = z.split(z.includes('\t') ? '\t' : ';').map(x => x.trim());
    return neuesPaar(s.length <= 2 ? { richtig: s[0], falsch: s[1] } : { richtig: s[0], richtigLoesung: s[1], falsch: s[2], falschLoesung: s[3], frage: s[4], hinweis: s[5] });
  }).filter(p => !istLeer(p));
}

// Lehrkräftecode: gespeichert wird nur ein Prüfwert, nie der Code selbst
const alsHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pruefwert(code, salz) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(code.trim()), 'PBKDF2', false, ['deriveBits']);
  return alsHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(salz), iterations: 300000 }, k, 256));
}
export async function neuerCode(code) { const salz = alsHex(crypto.getRandomValues(new Uint8Array(16))); return { salz, hash: await pruefwert(code, salz) }; }
export const codeStimmt = async (code, c) => await pruefwert(code, c.salz) === c.hash;
