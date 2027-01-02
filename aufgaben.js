// Aufbau der Aufgabendatei: einlesen, aufräumen und prüfen. Wird von Spiel und Editor genutzt.
const text = v => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '';
const zahl = (v, standard, min, max) => { const z = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(z) ? Math.min(max, Math.max(min, z)) : standard; };
const liste = v => Array.isArray(v) ? v : [];

export const SPIELE = { bruecke: 'Glasbrücke', tueren: 'Türenlauf', inseln: 'Dünnes Eis', turm: 'Sprungturm', licht: 'Rotes Licht', steine: 'Rollende Kugeln', irrgarten: 'Irrgarten', bauen: 'Brückenbauer', komma: 'Kommasprung', jagd: 'Eierjagd', zeit: 'Zeitsprung', kipp: 'Kippinsel', nebel: 'Nebelinsel', schleuse: 'Schleusenspiel', paar: 'Paarsprung', fehler: 'Fehlersucher', krone: 'Kronenturm' };
// Die meisten Spiele nutzen Paare aus richtiger und falscher Antwort. Zwei Spiele brauchen eigene Aufgaben:
// folgen (Brückenbauer): Teile in der richtigen Reihenfolge. belege (Eierjagd): Name eines Nests mit seinen Eiern. Stehen auch unpassende Eier dabei, ist es eine Aussage mit den Nestern „Passt“ und „Passt nicht“
const teile = (t, zeichen) => Array.isArray(t) ? t.map(text).filter(Boolean) : text(t).split(zeichen).map(x => x.trim()).filter(Boolean);
export const neueFolge = (f = {}) => ({ frage: text(f?.frage), teile: teile(f?.teile, '>').slice(0, 6) });
export const neuerBeleg = (b = {}) => ({ frage: text(b?.frage), passend: teile(b?.passend, ';').slice(0, 8), unpassend: teile(b?.unpassend, ';').slice(0, 8) });
// kommas (Kommasprung): ein Satz mit allen Kommas. {dass/das} lässt zwischen Schreibungen wählen, die richtige steht vorn
export const neuerKommasatz = (k = {}) => ({ satz: text(k?.satz), hinweis: text(k?.hinweis) });
const kommaGut = k => { const w = k.satz.split(' '); return w.length >= 4 && w.length <= 16 && !/[{}]/.test(k.satz.replace(/\{[^{}\s/]+(\/[^{}\s/]+)+\}/g, '')); };
export const kommaWorte = satz => satz.split(' ').map(t => { const [, kern, zeichen] = t.match(/^(.*?)([,.!?;:]*)$/), w = kern.match(/^\{(.+)\}$/)?.[1].split('/'); return { wort: w ? w[0] : kern, wahl: w ? [...w].sort((a, b) => a.length - b.length || a.localeCompare(b)) : null, komma: zeichen === ',', ende: zeichen === ',' ? '' : zeichen }; });
// zeiten (Zeitsprung): Ereignisse mit ihrer Zeitangabe. raetsel (Nebelinsel): gesuchter Name, Hinweise von schwer bis leicht, auf Wunsch eigene falsche Namen
export const neueZeit = (z = {}) => ({ wann: text(z?.wann), was: text(z?.was), hinweis: text(z?.hinweis) });
export const neuesRaetsel = (r = {}) => ({ name: text(r?.name), hinweise: teile(r?.hinweise, ';').slice(0, 5), falsch: teile(r?.falsch, ';').slice(0, 6) });
// vergleiche (Schleusenspiel): eine Aussage und alle Becken, zu denen sie passt. partner (Paarsprung): zwei Dinge, die zusammengehören
// texte (Fehlersucher): ein kurzer Text mit Fehlern. {richtig/falsch} zeigt das falsche Wort, weitere falsche Wörter stehen nur zur Auswahl
export const neuerVergleich = (v = {}) => ({ was: text(v?.was), becken: [...new Set(teile(v?.becken, ';'))].slice(0, 4), hinweis: text(v?.hinweis) });
export const neuerPartner = (p = {}) => ({ eins: text(p?.eins), zwei: text(p?.zwei), hinweis: text(p?.hinweis) });
export const neuerText = (t = {}) => ({ text: text(t?.text), hinweis: text(t?.hinweis) });
export const textWorte = t => (t.match(/[^\s{}]*\{[^{}]+\}[^\s{}]*|\S+/g) || []).map(x => { const m = x.match(/^([^{}]*)\{([^{}]+)\}([^{}]*)$/); if (!m) return { wort: x, zeigt: x }; const wahl = m[2].split('/').map(w => w.trim()), ganz = w => m[1] + w + m[3]; return { wort: ganz(wahl[0]), zeigt: ganz(wahl[1] ?? ''), kern: wahl[0], falsch: wahl.slice(1) }; });
const vergleichGut = v => v.was && v.becken.length > 0, partnerGut = p => p.eins && p.zwei && p.eins !== p.zwei;
const textGut = t => { const w = textWorte(t.text), f = w.filter(x => x.falsch); return w.length >= 4 && w.length <= 20 && f.length >= 1 && f.length <= 3 && f.every(x => x.falsch.length && x.falsch.every(y => y && y !== x.kern)) && !w.some(x => /[{}]/.test(x.zeigt)); };
const beckenVon = l => [...new Set(l.vergleiche.filter(vergleichGut).flatMap(v => v.becken))];
// Macht aus einer Zeitangabe eine Zahl zum Vergleichen: 313, um 30, 44 v. Chr., 6. Jahrhundert, 9.11.1989, 1618–1648 (es zählt der Anfang)
export function jahrZahl(t) {
  const s = String(t).replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2'), vor = /v\. ?(Chr|u\. ?Z)/i.test(s) ? -1 : 1, tag = s.match(/(\d{1,2})\. ?(\d{1,2})\. ?(\d{3,4})/), jh = s.match(/(\d{1,2})\. ?(Jh|Jahrh)/i);
  if (tag) return +tag[3] + (tag[2] - 1) / 12 + tag[1] / 400; if (jh) return vor * (jh[1] * 100 - 50);
  const m = s.match(/\d{3,4}/) || s.match(/\d+/); return m ? vor * m[0] : null;
}
const zeitGut = z => z.was && jahrZahl(z.wann) !== null, raetselGut = r => r.name && r.hinweise.length >= 2;
const folgeGut = f => f.frage && f.teile.length >= 3, belegGut = b => b.frage && b.passend.length >= 2 && b.unpassend.length !== 1;
// Im Editor steht eine Aufgabe pro Zeile, die Felder trennt ein senkrechter Strich
const zeilen = (t, fn) => t.split(/\r?\n/).filter(z => z.trim()).map(z => fn(z.split('|').map(x => x.trim())));
export const ausFolgen = t => zeilen(t, ([frage, teile]) => neueFolge({ frage, teile })), ausBelegen = t => zeilen(t, ([frage, passend, unpassend]) => neuerBeleg({ frage, passend, unpassend }));
export const ausKommas = t => zeilen(t, ([satz, hinweis]) => neuerKommasatz({ satz, hinweis })), kommasText = l => l.map(k => [k.satz, k.hinweis].filter(Boolean).join(' | ')).join('\n');
export const ausZeiten = t => zeilen(t, ([wann, was, hinweis]) => neueZeit({ wann, was, hinweis })), zeitenText = l => l.map(z => [z.wann, z.was, z.hinweis].filter((x, i) => i < 2 || x).join(' | ')).join('\n');
export const ausRaetseln = t => zeilen(t, ([name, hinweise, falsch]) => neuesRaetsel({ name, hinweise, falsch })), raetselText = l => l.map(r => [r.name, r.hinweise.join('; '), r.falsch.join('; ')].filter((x, i) => i < 2 || x).join(' | ')).join('\n');
export const ausVergleichen = t => zeilen(t, ([was, becken, hinweis]) => neuerVergleich({ was, becken, hinweis })), vergleicheText = l => l.map(v => [v.was, v.becken.join('; '), v.hinweis].filter((x, i) => i < 2 || x).join(' | ')).join('\n');
export const ausPartnern = t => zeilen(t, ([eins, zwei, hinweis]) => neuerPartner({ eins, zwei, hinweis })), partnerText = l => l.map(p => [p.eins, p.zwei, p.hinweis].filter((x, i) => i < 2 || x).join(' | ')).join('\n');
export const ausTexten = t => zeilen(t, ([text, hinweis]) => neuerText({ text, hinweis })), texteText = l => l.map(x => [x.text, x.hinweis].filter(Boolean).join(' | ')).join('\n');
export const folgenText = l => l.map(f => `${f.frage} | ${f.teile.join(' > ')}`).join('\n'), belegeText = l => l.map(b => [b.frage, b.passend.join('; '), b.unpassend.join('; ')].filter((x, i) => i < 2 || x).join(' | ')).join('\n');

export const neuesPaar = (p = {}) => ({ richtig: text(p?.richtig), richtigLoesung: text(p?.richtigLoesung), falsch: text(p?.falsch), falschLoesung: text(p?.falschLoesung), falsch2: text(p?.falsch2), frage: text(p?.frage), hinweis: text(p?.hinweis) });
export const neuesLevel = (l = {}, nr = 1) => ({
  name: text(l?.name) || `Level ${nr}`, beschreibung: text(l?.beschreibung),
  reihen: Math.round(zahl(l?.reihen, 8, 1, 20)), zeitlimit: zahl(l?.zeitlimit, 0, 0, 900), paare: liste(l?.paare).map(neuesPaar),
  folgen: liste(l?.folgen).map(neueFolge), belege: liste(l?.belege).map(neuerBeleg), kommas: liste(l?.kommas).map(neuerKommasatz), zeiten: liste(l?.zeiten).map(neueZeit), raetsel: liste(l?.raetsel).map(neuesRaetsel), vergleiche: liste(l?.vergleiche).map(neuerVergleich), partner: liste(l?.partner).map(neuerPartner), texte: liste(l?.texte).map(neuerText), kette: l?.kette === true // kette: feste Reihenfolge im Irrgarten
});
const verstecktes = s => s?.versteckt === true ? { versteckt: true } : {}; // noch nicht für die Klasse freigeschaltet
export const neuerSatz = (s = {}) => ({
  id: kennung(text(s?.id)), fach: text(s?.fach), jahrgang: text(s?.jahrgang), titel: text(s?.titel), aufgabe: text(s?.aufgabe),
  kurz: text(s?.kurz), jaNein: text(s?.jaNein), sammeln: text(s?.sammeln), // kurze Fassungen der Frage für schnelle Spiele, alle freiwillig
  erklaerungFalsch: text(s?.erklaerungFalsch), erklaerungRichtig: text(s?.erklaerungRichtig),
  lesezeit: zahl(s?.lesezeit, 1.5, 0, 30), zeitstrafe: zahl(s?.zeitstrafe, 5, 0, 60), level: liste(s?.level).map((l, i) => neuesLevel(l, i + 1)), ...verstecktes(s)
});
export const istLeer = p => !p.richtig && !p.falsch && !p.richtigLoesung && !p.falschLoesung && !p.falsch2 && !p.frage && !p.hinweis;

export const SONDER = ['folgen', 'belege', 'kommas', 'zeiten', 'raetsel', 'vergleiche', 'partner', 'texte']; // Aufgaben, die nur bestimmte Spiele nutzen

// Eine Show reiht Runden aneinander. thema ist die Kennung eines Themas, level 0 mischt alle seine Level
export const neueRunde = (x = {}) => ({ spiel: SPIELE[x?.spiel] ? x.spiel : 'bruecke', thema: text(x?.thema), level: Math.round(zahl(x?.level, 0, 0, 50)), aufgaben: Math.round(zahl(x?.aufgaben, 6, 1, 20)) });
export const neueShow = (s = {}) => ({ id: kennung(text(s?.id)), fach: text(s?.fach), jahrgang: text(s?.jahrgang), titel: text(s?.titel), beschreibung: text(s?.beschreibung), runden: liste(s?.runden).map(neueRunde), ...verstecktes(s) });
// Alle Aufgaben, die ein Spiel aus einem Thema ziehen kann. Ohne Ergebnis passt das Thema nicht zum Spiel
export function rundenPaare(satz, level, spiel = '') {
  const l = level ? [satz.level[level - 1]].filter(Boolean) : satz.level, paare = l.flatMap(x => x.paare).filter(p => p.richtig && p.falsch);
  if (spiel === 'bauen') return l.flatMap(x => x.folgen).filter(folgeGut).map(f => ({ ...f, richtig: f.teile.join(' → '), falsch: '', hinweis: '' }));
  if (spiel === 'komma') return l.flatMap(x => x.kommas).filter(kommaGut).map(k => ({ worte: kommaWorte(k.satz), richtig: k.satz.replace(/\{([^{}/]+)[^{}]*\}/g, '$1'), falsch: '', frage: '', hinweis: k.hinweis }));
  if (spiel === 'jagd') return jagden(satz, l.flatMap(x => x.belege).filter(belegGut), paare);
  if (spiel === 'zeit') { const z = l.flatMap(x => x.zeiten).filter(zeitGut).map(z => ({ ...z, zahl: jahrZahl(z.wann), frage: z.was, richtig: z.wann, falsch: '' })); return new Set(z.map(x => x.zahl)).size >= 4 ? z : []; }
  if (spiel === 'kipp') return jagden(satz, l.flatMap(x => x.belege).filter(belegGut), paare).flatMap(j => { const felder = j.nester.slice(0, 4).map(n => n.name); return j.nester.slice(0, 4).flatMap(n => n.eier.map(e => ({ frage: e.text, richtig: n.name, falsch: '', hinweis: e.paar.hinweis || '', felder, auftrag: felder.includes('Passt') ? j.frage === satz.aufgabe && satz.kurz || j.frage : 'Wohin gehört das?' }))); });
  if (spiel === 'nebel') { const r = l.flatMap(x => x.raetsel).filter(raetselGut), namen = [...new Set(r.map(x => x.name))]; return r.map(x => ({ richtig: x.name, falsch: '', frage: x.hinweise.at(-1), hinweis: '', hinweise: x.hinweise, andere: (x.falsch.length > 1 ? x.falsch : namen).filter(n => n !== x.name) })).filter(x => x.andere.length > 1); }
  if (spiel === 'schleuse') return l.flatMap(x => { const felder = beckenVon(x), v = x.vergleiche.filter(vergleichGut); return felder.length < 2 || felder.length > 4 ? [] : v.map(v => ({ frage: v.was, gehoert: v.becken, richtig: felder.filter(f => v.becken.includes(f)).join(', '), falsch: '', hinweis: v.hinweis, felder, auftrag: 'Zu wem oder was passt das?' })); });
  if (spiel === 'paar') { const p = l.flatMap(x => x.partner).filter(partnerGut); return new Set(p.map(x => x.eins)).size < 4 || new Set(p.map(x => x.zwei)).size < 4 ? [] : p.map(x => ({ frage: x.eins, richtig: x.zwei, falsch: '', hinweis: x.hinweis })); }
  if (spiel === 'fehler') { // ohne eigene Texte entstehen sie aus Sätzen mit Lücke, in denen dann das falsche Wort steht
    const t = l.flatMap(x => x.texte).filter(textGut), s = t.length ? t : paare.filter(p => p.frage.split(/_{2,}/).length === 2 && !/[{}/]/.test(p.frage + p.richtig + p.falsch + p.falsch2) && Math.max(p.richtig.length, p.falsch.length) <= 18).map(p => ({ text: p.frage.replace(/_{2,}/, () => `{${[p.richtig, p.falsch, p.falsch2].filter(Boolean).join('/')}}`), hinweis: p.hinweis })).filter(textGut);
    return s.map(x => { const worte = textWorte(x.text); return { worte, richtig: worte.map(w => w.wort).join(' '), falsch: '', frage: '', hinweis: x.hinweis }; });
  }
  if (spiel === 'steine') return sammlungen(satz, jagden(satz, l.flatMap(x => x.belege).filter(belegGut), paare));
  return paare;
}
// Eierjagd: Jede Jagd hat eine Frage und 2 bis 4 Nester. Eier, die in mehrere Nester gehören, fallen weg
const jagd = (frage, nester) => ({ frage, nester, richtig: nester.map(n => n.name).join(', '), falsch: '', hinweis: '' });
function jagden(satz, belege, paare) {
  const aus = [], eigene = belege.filter(b => !b.unpassend.length), mehrfach = t => eigene.filter(b => b.passend.includes(t)).length > 1;
  const ei = (text, name, paar) => ({ text, paar: paar || { richtig: name, falsch: '', frage: text, hinweis: '' } });
  const namen = eigene.map(b => ({ name: b.frage, eier: b.passend.filter(t => !mehrfach(t)).map(t => ei(t, b.frage)) })).filter(n => n.eier.length);
  if (namen.length > 1) aus.push(jagd('Wohin gehört das?', namen));
  for (const b of belege) if (b.unpassend.length) aus.push(jagd(b.frage, [{ name: 'Passt', eier: b.passend.map(t => ei(t, 'Passt')) }, { name: 'Passt nicht', eier: b.unpassend.map(t => ei(t, 'Passt nicht')) }]));
  if (aus.length) return aus;
  // Ohne eigene Nester entstehen sie aus den Aufgabenpaaren: jede häufige Antwort wird ein Nest
  const mit = paare.filter(p => p.frage), ohne = paare.filter(p => !p.frage), antworten = [...new Set(mit.map(p => p.richtig))];
  const nester = antworten.map(name => ({ name, eier: mit.filter(p => p.richtig === name && !mit.some(q => q.frage === p.frage && q.richtig !== name)).map(p => ei(p.frage, name, p)) })).filter(n => n.eier.length > 1);
  if (nester.length > 1) aus.push(jagd(satz.aufgabe, nester));
  if (ohne.length > 1) aus.push(jagd(satz.aufgabe, [{ name: 'Passt', eier: ohne.map(p => ei(p.richtig, 'Passt', p)) }, { name: 'Passt nicht', eier: ohne.flatMap(p => [p.falsch, p.falsch2].filter(Boolean).map(t => ei(t, 'Passt nicht', p))) }]));
  return aus;
}

// Rollende Kugeln: eine Regel, dazu kurze Wörter zum Einsammeln und zum Ausweichen. Ganze Sätze passen auf keine Kugel
const KUGEL = 14;
function sammlungen(satz, jagden) {
  return jagden.flatMap(j => { const kurz = j.nester.map(n => ({ ...n, eier: n.eier.filter(e => e.text.length <= KUGEL) })); return kurz.filter(n => n.name !== 'Passt nicht').map(n => {
    const regel = n.name === 'Passt' ? satz.sammeln || `Sammle, was passt: ${j.frage}` : `Sammle: ${n.name}`;
    return { frage: regel, richtig: n.name, falsch: '', hinweis: '', gut: n.eier, schlecht: kurz.filter(x => x !== n).flatMap(x => x.eier) };
  }).filter(x => x.gut.length >= 3 && x.schlecht.length >= 3); });
}
// Rotes Licht: aus Aufgabe und Antwort wird eine Frage, auf die nur Ja oder Nein passt
// Rotes Licht: { satz, frage, felder }. Platzhalter: [Aufgabe], [Antwort] und [Satz], das ist die Aufgabe mit eingesetzter Antwort
export function jaNeinFrage(satz, p, antwort) {
  const voll = p.frage.replace(/_{2,}/, () => antwort).replace(/\s*□/, () => antwort === 'Komma' ? ',' : antwort === 'kein Komma' ? '' : ' ' + antwort);
  const muster = satz.jaNein || (!p.frage ? `„[Antwort]“: Passt das? ${satz.kurz || satz.aufgabe}` : voll !== p.frage ? '[Satz] Ist „[Antwort]“ hier richtig?' : '[Aufgabe] „[Antwort]“: Stimmt das?');
  const fuelle = t => t.replace(/\[(Satz|Aufgabe|Antwort)\]/g, (_, k) => k === 'Satz' ? voll : k === 'Aufgabe' ? p.frage : antwort), teile = p.frage && muster.match(/^(\[(?:Satz|Aufgabe)\])\s+(.+)$/);
  return { satz: fuelle(teile ? teile[1] : muster), frage: teile ? fuelle(teile[2]) : '', felder: /richtig|stimmt/i.test(muster) ? ['Falsch', 'Richtig'] : ['Nein', 'Ja'] };
}
// Kronenturm: Tore mit wechselnden Aufgaben aus allen Quellen [{ satz, level }]
export function finaltore(quellen, anzahl, mische, frisch = mische) {
  const einmal = l => [...new Map(l.map(p => [JSON.stringify([p.satz.id, p.frage, p.richtig, p.falsch]), p])).values()]; // Themen können in mehreren Runden vorkommen
  const alle = spiel => frisch(einmal(quellen.flatMap(q => rundenPaare(q.satz, q.level, spiel).map(p => ({ ...p, satz: q.satz }))))), luecken = alle(''), folgen = alle('bauen').filter(f => f.teile.length <= 4), jagd = alle('jagd').filter(j => j.nester.length > 1 && j.nester.every(n => n.eier.some(e => e.text.length <= 24)));
  const sortiere = j => { const nester = mische(j.nester).slice(0, 3), eier = nester.map((n, feld) => ({ n, feld })); while (eier.length < 3) eier.push({ n: nester[eier.length - 2], feld: eier.length - 2 }); const da = new Set(); return { art: 'sortieren', satz: j.satz, frage: j.nester.some(n => n.name === 'Passt') ? j.frage === j.satz.aufgabe && j.satz.kurz || j.frage : 'Wohin gehört das?', felder: nester.map(n => n.name), bloecke: mische(eier.map(({ n, feld }) => { const e = mische(n.eier.filter(e => e.text.length <= 24 && !da.has(e.text)))[0]; if (e) da.add(e.text); return e && { text: e.text, feld, paar: e.paar }; }).filter(Boolean)) }; };
  const macht = { luecke: () => { const p = luecken.pop(); return p && { art: 'luecke', satz: p.satz, paar: p, frage: p.frage || p.satz.kurz || p.satz.aufgabe, auftrag: p.frage ? p.satz.kurz || p.satz.aufgabe : '', bloecke: mische([{ text: p.richtig, gut: true }, { text: p.falsch }, ...(p.falsch2 ? [{ text: p.falsch2 }] : [])]) }; }, sortieren: () => { const j = jagd.pop(); return j && sortiere(j); }, folge: () => { const f = folgen.pop(); return f && { art: 'folge', satz: f.satz, paar: f, frage: f.frage, teile: f.teile }; } };
  const tore = [], reihe = ['luecke', 'sortieren', 'folge']; for (let i = 0; tore.length < anzahl && i < 40; i++) { const t = macht[reihe[i % 3]](); if (t) tore.push(t); } return tore;
}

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
  return { ...(c?.v === 2 && hex(c.salz) && hex(c.hash) ? { lehrercode: { v: 2, salz: c.salz, hash: c.hash } } : {}), shows, saetze };
}
// "5", "5, 6" oder "5-7" -> [5, 6, 7]. "Oberstufe" und alles ab Klasse 11 gehört zusammen und zählt als 11. Ohne Angabe erscheint der Satz in jeder Klasse.
export const OBERSTUFE = 11, stufenName = k => k >= OBERSTUFE ? 'Oberstufe' : `Klasse ${k}`, stufenText = ks => ks.map(k => k >= OBERSTUFE ? 'Oberstufe' : k).join(', ');
export function klassen(s) {
  const k = new Set(/oberstufe|sek\w*\.? *(2|ii)\b/i.test(s.jahrgang) ? [OBERSTUFE] : []);
  if (!k.size) for (const [, a, b] of s.jahrgang.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)) for (let n = +a; n <= Math.min(13, +(b || a)); n++) k.add(Math.min(n, OBERSTUFE));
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
    l.folgen.forEach((f, z) => { if (!folgeGut(f)) fehler.push(`${wo}, Brückenbauer, Zeile ${z + 1}: Es braucht eine Frage und mindestens 3 Teile.`); });
    l.belege.forEach((b, z) => { if (!belegGut(b)) fehler.push(`${wo}, Eierjagd, Zeile ${z + 1}: Es braucht einen Namen und mindestens 2 Eier. Unpassende Eier sind freiwillig, dann aber auch mindestens 2.`); });
    l.kommas.forEach((k, z) => { if (!kommaGut(k)) fehler.push(`${wo}, Kommasprung, Zeile ${z + 1}: Ein Satz braucht 4 bis 16 Wörter. Auswahlwörter stehen so da: {dass/das}`); });
    l.zeiten.forEach((x, z) => { if (!zeitGut(x)) fehler.push(`${wo}, Zeitsprung, Zeile ${z + 1}: Es braucht eine Zeitangabe mit Zahl und ein Ereignis.`); });
    if (l.zeiten.length && new Set(l.zeiten.map(z => jahrZahl(z.wann))).size < 4) fehler.push(`${wo}, Zeitsprung: Es braucht mindestens 4 Ereignisse aus verschiedenen Jahren.`);
    l.raetsel.forEach((x, z) => { if (!raetselGut(x)) fehler.push(`${wo}, Nebelinsel, Zeile ${z + 1}: Es braucht einen Namen und mindestens 2 Hinweise.`); });
    if (l.raetsel.length && l.raetsel.length < 3 && l.raetsel.some(x => x.falsch.length < 2)) fehler.push(`${wo}, Nebelinsel: Es braucht mindestens 3 Rätsel oder bei jedem Rätsel 2 eigene falsche Namen.`);
    l.vergleiche.forEach((x, z) => { if (!vergleichGut(x)) fehler.push(`${wo}, Schleusenspiel, Zeile ${z + 1}: Es braucht eine Aussage und mindestens ein Becken.`); });
    { const b = beckenVon(l); if (l.vergleiche.length && (b.length < 2 || b.length > 4)) fehler.push(`${wo}, Schleusenspiel: Es braucht 2 bis 4 verschiedene Becken, gerade sind es ${b.length}${b.length ? ` (${b.slice(0, 6).join(', ')})` : ''}. Achte auf die gleiche Schreibung.`); }
    l.partner.forEach((x, z) => { if (!partnerGut(x)) fehler.push(`${wo}, Paarsprung, Zeile ${z + 1}: Es braucht zwei verschiedene Hälften.`); });
    if (l.partner.length && Math.min(...['eins', 'zwei'].map(k => new Set(l.partner.map(x => x[k])).size)) < 4) fehler.push(`${wo}, Paarsprung: Es braucht mindestens 4 verschiedene Paare.`);
    l.texte.forEach((x, z) => { if (!textGut(x)) fehler.push(`${wo}, Fehlersucher, Zeile ${z + 1}: Ein Text braucht 4 bis 20 Wörter und 1 bis 3 Fehler. Ein Fehler steht so da: {richtig/falsch}`); });
    if (l.belege.length === 1 && !l.belege[0].unpassend.length) fehler.push(`${wo}, Eierjagd: Es braucht mindestens 2 Nester.`);
    if (!paare.length) { if (!SONDER.some(k => l[k].length)) fehler.push(`${wo}: Es gibt noch keine Aufgaben.`); return; }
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
    const satz = saetze.find(s => s.id === x.thema), eigen = ['bauen', 'komma', 'jagd', 'steine', 'krone', 'zeit', 'kipp', 'nebel', 'schleuse', 'paar', 'fehler'].includes(x.spiel), n = satz ? rundenPaare(satz, x.level, x.spiel).length : 0;
    if (!satz) fehler.push(`Runde ${i + 1}: Wähle ein Thema.`);
    else if (!n) fehler.push(satz.level.every(l => !l.paare.some(p => !istLeer(p)) && !SONDER.some(k => l[k].length)) ? `Runde ${i + 1}: „${satz.titel}“ ist noch leer. Wähle rechts ein anderes Thema.` : `Runde ${i + 1}: „${satz.titel}“ geht nicht bei ${SPIELE[x.spiel]}. Wähle ein anderes Spiel oder ein anderes Thema.`);
    else if (n < x.aufgaben && !eigen) hinweise.push(`Runde ${i + 1}: Nur ${n} Aufgaben vorhanden. Einige kommen mehrfach vor.`);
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
${/^\d/.test(klasse) ? `Klasse: ${klasse}` : `Stufe: ${klasse}`} (Deutschland)
Thema: ${thema}${wunsch ? `\nBesonderer Wunsch: ${wunsch}` : ''}

${teile > 1 ? `Teile das Thema in ${teile} verschiedene Übungen auf. Jede Übung fragt etwas anderes ab und wird in einem eigenen Minispiel gespielt. Die Übungen werden nach und nach etwas schwerer.` : 'Erstelle genau eine Übung.'}
Jede Übung hat ${anzahl} Aufgaben. Zu jeder Aufgabe gehören eine richtige und zwei falsche Antworten.

Antworte nur in diesem Format, ohne Einleitung, ohne Tabelle und ohne Nummerierung:

SHOW: Titel der Show, höchstens 30 Zeichen
${Array.from({ length: Math.min(2, teile) }, (_, i) => `
ÜBUNG: Titel der ${i + 1}. Übung, höchstens 35 Zeichen
FRAGE: Arbeitsauftrag, der für alle Aufgaben dieser Übung gilt, höchstens 60 Zeichen
KURZ: dieselbe Frage ganz knapp, höchstens 35 Zeichen
JANEIN: Ja-Nein-Frage zu einer einzelnen Aufgabe. [Aufgabe] und [Antwort] sind Platzhalter, [Satz] ist die Aufgabe mit eingesetzter Antwort. Zum Beispiel: Ist „[Aufgabe]“ ein [Antwort]? Oder bei Lücken: [Satz] Ist „[Antwort]“ richtig geschrieben?
richtige Antwort | falsche Antwort | falsche Antwort | Satz oder Frage | kurze Erklärung
richtige Antwort | falsche Antwort | falsche Antwort | Satz oder Frage | kurze Erklärung`).join('\n')}${teile > 2 ? '\n\nund so weiter für alle Übungen.' : ''}
${teile > 1 ? `
Danach folgen Aufgaben zu größeren Zusammenhängen des Themas, je 4 Zeilen:
REIHENFOLGE: Frage | erster Teil > zweiter Teil > dritter Teil > vierter Teil
NEST: Name der Gruppe | Beispiel; Beispiel; Beispiel; Beispiel; Beispiel; Beispiel

Geht es im Thema um Personen, Orte oder Fachbegriffe, folgen 8 Zeilen:
RÄTSEL: gesuchter Name | schwerer Hinweis; mittlerer Hinweis; leichter Hinweis | falscher Name; falscher Name; falscher Name

Nur wenn das Thema feste Jahreszahlen hat, folgen 10 Zeilen:
ZEIT: Jahr | Ereignis | kurze Erklärung

Danach folgen Zeilen für drei weitere Spiele:
VERGLEICH: Aussage | Name; Name | kurze Erklärung (10 Zeilen)
PAAR: Begriff | was dazugehört | kurze Erklärung (8 Zeilen)
FEHLERTEXT: kurzer Text mit Fehlern in geschweiften Klammern | kurze Erklärung (5 Zeilen)
` : ''}
Beispiel für eine Aufgabenzeile:
dass | das | weil | Ich glaube, ___ es morgen regnet. | „Dieses“ passt nicht, also „dass“.

Regeln:
- Jede Antwort hat höchstens 20 Zeichen, am besten nur ein bis zwei Wörter.
- Satz oder Frage hat höchstens 80 Zeichen. Eine Lücke schreibst du als ___ (drei Unterstriche).
${teile > 1 ? '- REIHENFOLGE: 3 bis 6 Teile mit höchstens 30 Zeichen. Nur eine einzige Reihenfolge ist richtig, zum Beispiel ein Ablauf, ein Aufbau oder eine Zeitfolge.\n- NEST: Die 4 Gruppen gehören zusammen und haben Namen mit höchstens 20 Zeichen. Jedes Beispiel hat höchstens 30 Zeichen und passt eindeutig in nur eine der 4 Gruppen.\n- RÄTSEL: Hinweise in der Ich-Form mit höchstens 70 Zeichen, ohne den gesuchten Namen und ohne Strichpunkt im Satz. Die falschen Namen sind von derselben Art, also zum Beispiel lauter Personen.\n- ZEIT: Ereignis mit höchstens 30 Zeichen und ohne Jahreszahl, jedes Jahr nur einmal. Bei Ereignissen vor Christus steht v. Chr. hinter dem Jahr.\n- VERGLEICH: In allen Zeilen kommen dieselben 3 Namen vor, zum Beispiel drei Epochen, Länder oder Gattungen. Genannt werden alle, auf die die Aussage zutrifft, also einer, zwei oder alle drei. Aussage höchstens 70 Zeichen, Name höchstens 16 Zeichen.\n- PAAR: Begriff höchstens 20 Zeichen, zweite Hälfte höchstens 45 Zeichen. Jede Hälfte passt nur zu einer anderen.\n- FEHLERTEXT: 8 bis 18 Wörter mit 1 oder 2 Fehlern. Ein Fehler steht so da: {richtiges Wort/falsches Wort/anderes falsches Wort}. Der Fehler muss ohne weitere Hilfe eindeutig erkennbar sein.\n' : ''}- Genau eine Antwort ist richtig. Die falschen Antworten sind typische Fehler und eindeutig falsch.
- Die richtige Antwort darf nicht an ihrer Länge erkennbar sein.
- Die Erklärung hat höchstens 90 Zeichen und ist für ${/^\d/.test(klasse) ? `Klasse ${klasse}` : `die ${klasse}`} verständlich.
- Benutze den senkrechten Strich | nur als Trennzeichen.
- Prüfe am Ende jede Aufgabe noch einmal auf Richtigkeit.`;
}
// Passende Runden zu den Themen einer KI-Antwort: erst schnelle Spiele, dann Zusammenhänge, am Ende das Finale
export function rundenFuer(saetze) {
  const schnell = ['bruecke', 'tueren', 'inseln', 'turm'], r = saetze.filter(s => s.level[0].paare.length).map((s, i) => ({ spiel: schnell[i % 4], thema: s.id, aufgaben: Math.min(6, s.level[0].paare.length) }));
  saetze.forEach(s => { if (s.level[0].folgen.length) r.push({ spiel: 'bauen', thema: s.id, aufgaben: 3 }); if (s.level[0].belege.length) r.push({ spiel: 'jagd', thema: s.id, aufgaben: 6 }, { spiel: 'kipp', thema: s.id, aufgaben: 5 }); if (rundenPaare(s, 0, 'nebel').length) r.push({ spiel: 'nebel', thema: s.id, aufgaben: 5 }); if (rundenPaare(s, 0, 'zeit').length) r.push({ spiel: 'zeit', thema: s.id, aufgaben: 5 }); [['schleuse', 'vergleiche', 5], ['paar', 'partner', 6], ['fehler', 'texte', 4]].forEach(([spiel, k, aufgaben]) => { if (s.level[0][k].length && rundenPaare(s, 0, spiel).length) r.push({ spiel, thema: s.id, aufgaben }); }); });
  for (const weg of ['jagd', 'zeit', 'bauen', 'kipp']) { const i = r.findIndex(x => x.spiel === weg); if (r.length > 9 && i >= 0) r.splice(i, 1); } // sonst dauert die Show zu lange
  if (r.length > 1 && r[0].spiel === 'bruecke') r.push({ spiel: 'krone', thema: r[0].thema, aufgaben: 6 }); return r;
}
// Liest die Antwort der KI. Verträgt auch Aufzählungszeichen, Fettschrift und Tabellenrahmen
export function ausKi(t, { fach, klasse, thema }) {
  const saetze = [], folgen = [], belege = [], zeiten = [], raetsel = [], neu = { VERGLEICH: [ausVergleichen, vergleichGut, []], PAAR: [ausPartnern, partnerGut, []], FEHLERTEXT: [ausTexten, textGut, []] }; let titel = '', satz = null, verworfen = 0;
  const beginne = name => { satz = neuerSatz({ fach, jahrgang: klasse, titel: name, level: [{ beschreibung: 'Ohne Zeitlimit' }] }); saetze.push(satz); };
  for (const roh of t.split(/\r?\n/)) {
    const z = roh.replace(/\*\*|`/g, '').replace(/^\s*(?:[-*•#>]+|\d+[.)])\s+/, '').trim(); if (!z || /^[|\s:-]+$/.test(z)) continue;
    const gross = z.match(/^(REIHENFOLGE|BELEGE|NEST)(?:\s*\d+)?\s*:\s*(.+)$/i);
    if (gross) { const b = !/^r/i.test(gross[1]), [x] = b ? ausBelegen(gross[2]) : ausFolgen(gross[2]); if (b ? belegGut(x) : folgeGut(x)) (b ? belege : folgen).push(x); else verworfen++; continue; }
    const wissen = z.match(/^(ZEIT|RÄTSEL|RAETSEL)(?:\s*\d+)?\s*:\s*(.+)$/i);
    if (wissen) { const r = /^r/i.test(wissen[1]), [x] = r ? ausRaetseln(wissen[2]) : ausZeiten(wissen[2]); if (r ? raetselGut(x) : zeitGut(x)) (r ? raetsel : zeiten).push(x); else verworfen++; continue; }
    const art = z.match(/^(VERGLEICH|PAAR|FEHLERTEXT)(?:\s*\d+)?\s*:\s*(.+)$/i); if (art) { const [lies, gut, da] = neu[art[1].toUpperCase()], [x] = lies(art[2]); if (gut(x)) da.push(x); else verworfen++; continue; }
    const kopf = z.match(/^(SHOW|ÜBUNG|UEBUNG|FRAGE|KURZ|JANEIN)(?:\s*\d+)?\s*:\s*(.*)$/i);
    if (kopf) { const art = kopf[1].toUpperCase(); if (art === 'SHOW') titel = text(kopf[2]); else if (art === 'FRAGE') { if (!satz) beginne(thema); satz.aufgabe = text(kopf[2]); } else if (art === 'KURZ') { if (satz) satz.kurz = text(kopf[2]); } else if (art === 'JANEIN') { if (satz && /\[(Antwort|Satz)\]/.test(kopf[2])) satz.jaNein = text(kopf[2]); } else beginne(text(kopf[2]) || thema); continue; }
    if (!z.includes('|')) continue;
    const s = z.replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim()); if (/^richtige antwort$/i.test(s[0])) continue;
    const p = neuesPaar({ richtig: s[0], falsch: s[1], falsch2: s[2], frage: (s[3] || '').replace(/_{2,}|…{2,}|\.{4,}/g, '___'), hinweis: s[4] });
    if (!p.richtig || !p.falsch || p.richtig === p.falsch) { verworfen++; continue; }
    if ([p.richtig, p.falsch].includes(p.falsch2)) p.falsch2 = '';
    if (!satz) beginne(thema); satz.level[0].paare.push(p);
  }
  const gut = saetze.filter(s => s.level[0].paare.length); gut.forEach(s => { s.level[0].reihen = Math.min(8, s.level[0].paare.length); if (!s.aufgabe) s.aufgabe = 'Welche Antwort ist richtig?'; });
  if (new Set(zeiten.map(x => jahrZahl(x.wann))).size < 4) { verworfen += zeiten.length; zeiten.length = 0; } if (raetsel.length < 3) { verworfen += raetsel.length; raetsel.length = 0; }
  const [vergleiche, partner, texte] = Object.values(neu).map(x => x[2]), wirf = l => { verworfen += l.length; l.length = 0; }, anzahl = beckenVon({ vergleiche }).length;
  if (anzahl < 2 || anzahl > 4) wirf(vergleiche); if (Math.min(...['eins', 'zwei'].map(k => new Set(partner.map(x => x[k])).size)) < 4) wirf(partner);
  if ([folgen, belege, zeiten, raetsel, vergleiche, partner, texte].some(x => x.length)) gut.push(neuerSatz({ fach, jahrgang: klasse, titel: `${thema}: Zusammenhänge`, level: [{ beschreibung: 'Reihenfolgen, Gruppen, Rätsel, Vergleiche und Paare', reihen: 5, folgen, belege, zeiten, raetsel, vergleiche, partner, texte }] }));
  return { titel: titel || thema, saetze: gut, verworfen };
}

// Lehrkräftecode: gespeichert wird nur ein Prüfwert, nie der Code selbst
const alsHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pruefwert(code, salz) {
  const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(code.trim().toLowerCase()), 'PBKDF2', false, ['deriveBits']);
  return alsHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(salz), iterations: 300000 }, k, 256));
}
export async function neuerCode(code) { const salz = alsHex(crypto.getRandomValues(new Uint8Array(16))); return { v: 2, salz, hash: await pruefwert(code, salz) }; }
export const codeStimmt = async (code, c) => await pruefwert(code, c.salz) === c.hash;

// ---- Lange Wörter ----
// Teilt ein langes Wort an einer Wortfuge oder, wenn keine bekannt ist, nahe der Mitte zwischen zwei Silben. Liefert [vorn, hinten] oder null
const FUGEN = /^(.{4,}?)(evangelium|geschichte|geschichtlich|kritik|religion|jahrhundert|revolution|verfassung|regierung|gesellschaft|gemeinde|bewegung|erklärung|entwicklung|verfolgung|überlieferung|sammlung|schreibung|christlich|strahlung|epoche|abenteuer|kleider|briefe|prediger|priester|schreiber|schau|pronomen|bestimmung|adverbiale|objekt|gruppe|artikel|sprache|priorität)([a-zäöü]{0,2})$/i;
export function teileWort(wort) {
  const kern = wort.replace(/[^A-Za-zÄÖÜäöüß]+$/, ''), rest = wort.slice(kern.length); if (kern.length < 12 || !/^[A-Za-zÄÖÜäöüß]+$/.test(kern)) return null;
  const f = FUGEN.exec(kern); if (f) return [f[1], f[2] + f[3] + rest];
  const silbe = /[a-zäöüß](?=(?:schr|sch|str|st|sp|ch|ph|th|qu|[bfgkp][lr]|[dt]r|[b-df-hj-np-tv-zß])[aeiouyäöü])/gi; let best = 0, t;
  while ((t = silbe.exec(kern))) { const i = t.index + 1; if (i > 3 && kern.length - i > 3 && !/[sc]$/i.test(kern.slice(0, i)) && !/(?:(?:ch|[bdfgkpt])r|[bfgkp]l)$/i.test(kern.slice(0, i + 1)) && Math.abs(i - kern.length / 2) < Math.abs(best - kern.length / 2)) best = i; }
  return best ? [kern.slice(0, best), kern.slice(best) + rest] : null;
}
// Für Texte auf der Seite: unsichtbare Trennstellen, damit ein langes Wort auf dem Handy sauber umbricht
export const weicheTrennung = text => String(text ?? '').split(' ').map(w => teileWort(w)?.join('\u00ad') || w).join(' ');
