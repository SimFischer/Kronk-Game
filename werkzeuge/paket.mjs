// Bündelt das Spiel, damit ein Gerät beim Start wenige, kleine Dateien lädt:
//   paket.js  alle eigenen Module (außer dem Editor)
//   drei.js   three.js, nur die benutzten Teile, ohne Kommentare
// Aufruf nach jeder Änderung an einer .js-Datei:  node --expose-internals werkzeuge/paket.mjs
// Die Nummer steht in index.html hinter „spiel.js?v=“. Passt das Paket nicht dazu, lädt die Seite die einzelnen Dateien.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url';
const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn'); // steckt in Node, es muss nichts installiert werden
const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), lies = f => fs.readFileSync(path.join(W, f), 'utf8');
const zerlege = (src) => { const marken = []; return { src, marken, baum: acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', onToken: marken }) }; };
// Lässt Kommentare und überflüssige Leerzeichen weg, sonst bleibt jedes Zeichen gleich
function knapp({ src, marken }, von, bis) {
  let aus = '', vor = null;
  for (const t of marken) {
    if (t.start < von || t.end > bis || t.start === t.end && !t.value && t.type.label !== 'template') continue;
    const text = src.slice(t.start, t.end);
    if (vor && t.start > vor.end) {
      const luecke = src.slice(vor.end, t.start), a = aus.at(-1), b = text[0], wort = c => /[\w$\u0080-\uffff\\]/.test(c);
      if (/[\n\r\u2028\u2029]/.test(luecke) && !/[{(\[,;]/.test(a) && !/[)\],;]/.test(b)) aus += '\n';
      else if (wort(a) && wort(b) || '+-'.includes(a) && '+-'.includes(b) || a === '-' && b === '>' || a === '/' && '/*'.includes(b) || /\d/.test(a) && b === '.' || a === '<' && b === '!') aus += ' ';
    }
    aus += text; vor = t;
  }
  return aus;
}
// Besucht alle Knoten; Namen von Eigenschaften zählen nicht als Benutzung
function namen(knoten, menge = new Set()) {
  if (!knoten || typeof knoten !== 'object') return menge; if (Array.isArray(knoten)) { knoten.forEach(k => namen(k, menge)); return menge; }
  if (knoten.type === 'Identifier') menge.add(knoten.name);
  for (const [k, v] of Object.entries(knoten)) { if (k === 'type' || !v || typeof v !== 'object') continue; if (!knoten.computed && (k === 'property' && knoten.type === 'MemberExpression' || k === 'key' && !knoten.shorthand)) continue; namen(v, menge); }
  return menge;
}
const muster = m => m.type === 'Identifier' ? [m.name] : m.type === 'ObjectPattern' ? m.properties.flatMap(p => muster(p.value || p.argument)) : m.type === 'ArrayPattern' ? m.elements.filter(Boolean).flatMap(muster) : m.type === 'AssignmentPattern' ? muster(m.left) : muster(m.argument);
const erklaert = k => k.type === 'VariableDeclaration' ? k.declarations.flatMap(d => muster(d.id)) : /^(Function|Class)Declaration$/.test(k.type) ? [k.id.name] : [];

// ---- three.js: nur was vom Spiel aus erreichbar ist ----
function kuerze(datei, gebraucht) {
  const z = zerlege(lies(datei)), teile = z.baum.body.filter(k => !/^(Import|Export)/.test(k.type)), export_ = new Map(), import_ = new Map();
  z.baum.body.forEach(k => { if (k.type === 'ExportNamedDeclaration') { if (k.declaration) throw Error('unerwartet: export const'); k.specifiers.forEach(s => export_.set(s.exported.name, { lokal: s.local.name, fremd: !!k.source })); } if (k.type === 'ImportDeclaration') k.specifiers.forEach(s => import_.set(s.local.name, s.imported.name)); });
  const wo = new Map(); teile.forEach(k => erklaert(k).forEach(n => wo.set(n, k)));
  const links = k => { let e = k.type === 'ExpressionStatement' && k.expression.type === 'AssignmentExpression' && k.expression.left; if (!e) return null; while (e.type === 'MemberExpression') e = e.object; return e.type === 'Identifier' && wo.has(e.name) ? e.name : null; };
  const anhang = new Map(), behalte = new Set(), fremd = new Set(), offen = []; const nimm = k => { if (!behalte.has(k)) { behalte.add(k); offen.push(k); } };
  const brauche = n => { if (wo.has(n)) { nimm(wo.get(n)); (anhang.get(n) || []).forEach(nimm); } else if (import_.has(n)) fremd.add(n); };
  teile.forEach(k => { if (erklaert(k).length) return; const n = links(k); if (n) anhang.set(n, [...anhang.get(n) || [], k]); else nimm(k); });
  const raus = []; gebraucht.forEach(n => { const e = export_.get(n); if (!e) return; if (e.fremd) return; raus.push([n, e.lokal]); brauche(e.lokal); });
  while (offen.length) namen(offen.pop()).forEach(brauche);
  return { code: teile.filter(k => behalte.has(k)).map(k => knapp(z, k.start, k.end)).join('\n'), raus, fremd: [...fremd].map(l => [l, import_.get(l)]) };
}
// ---- Eigene Module: jedes bekommt seinen eigenen Raum, das Hauptprogramm steht am Ende ----
const fertig = new Map(), folge = [], ohne = f => f.replace(/^\.\//, '').replace(/\?.*$/, ''), kennung = f => '$' + f.replace(/\W/g, '_'), benutzt = new Set();
function nimmModul(datei, weg = []) {
  if (weg.includes(datei)) throw Error('Kreis: ' + [...weg, datei].join(' > ')); if (fertig.has(datei)) return; fertig.set(datei, true);
  const z = zerlege(lies(datei)), haupt = !weg.length, raus = [], teile = [];
  const suche = k => { if (!k || typeof k !== 'object') return; if (Array.isArray(k)) return k.forEach(suche); if (k.type === 'MemberExpression' && k.object.type === 'Identifier' && k.object.name === 'THREE') { if (k.computed) throw Error(datei + ': THREE[…] geht im Paket nicht'); benutzt.add(k.property.name); } Object.values(k).forEach(suche); }; suche(z.baum);
  for (const k of z.baum.body) {
    if (k.type === 'ImportDeclaration') {
      const von = ohne(k.source.value); if (von === 'vendor/three.module.js') { if (k.specifiers.length !== 1 || k.specifiers[0].local.name !== 'THREE') throw Error(datei + ': three.js bitte als THREE einbinden'); continue; }
      nimmModul(von, [...weg, datei]); if (k.specifiers.some(s => s.type !== 'ImportSpecifier')) throw Error(datei + ': nur import { … } wird unterstützt');
      teile.push(`const{${k.specifiers.map(s => s.imported.name === s.local.name ? s.local.name : `${s.imported.name}:${s.local.name}`)}}=${kennung(von)};`);
    } else if (k.type === 'ExportNamedDeclaration') { if (!k.declaration || k.declaration.kind === 'let') throw Error(datei + ': nur export const/function wird unterstützt'); raus.push(...erklaert(k.declaration)); teile.push(knapp(z, k.declaration.start, k.declaration.end)); }
    else if (/^Export/.test(k.type)) throw Error(datei + ': ' + k.type); else teile.push(knapp(z, k.start, k.end));
  }
  folge.push(haupt ? teile.join('\n') : `const ${kennung(datei)}=(()=>{${teile.join('\n')}\nreturn{${raus}}})();`);
}
nimmModul('spiel.js');
const oben = kuerze('vendor/three.module.js', benutzt), kern = kuerze('vendor/three.core.js', new Set([...benutzt, ...oben.fremd.map(x => x[1])]));
const fehlt = [...benutzt].filter(n => ![...oben.raus, ...kern.raus].some(r => r[0] === n)); if (fehlt.length) throw Error('three.js kennt nicht: ' + fehlt);
const paare = l => l.map(([a, b]) => a === b ? a : `${a}:${b}`).join(','), eigene = new Set(oben.raus.map(r => r[0]));
const drei = `/**\n * @license\n * Copyright 2010-2026 Three.js Authors\n * SPDX-License-Identifier: MIT\n * Gekürzt mit werkzeuge/paket.mjs, Original in vendor/\n */\nconst $k=(()=>{${kern.code}\nreturn{${paare(kern.raus)}}})(),$o=(()=>{const{${oben.fremd.map(([l, i]) => l === i ? l : `${i}:${l}`)}}=$k;\n${oben.code}\nreturn{${paare(oben.raus)}}})();\nexport const{${kern.raus.map(r => r[0]).filter(n => benutzt.has(n) && !eigene.has(n))}}=$k,{${oben.raus.map(r => r[0])}}=$o;\n`;
const nr = lies('index.html').match(/spiel\.js\?v=(\d+)/)[1], kurz = createHash('sha256').update(drei).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(W, 'drei.js'), drei); fs.writeFileSync(path.join(W, 'paket.js'), `// Erzeugt mit werkzeuge/paket.mjs, nicht von Hand ändern\nimport*as THREE from'./drei.js?p=${kurz}';\n${folge.join('\n')}\n`);
fs.writeFileSync(path.join(W, 'index.html'), lies('index.html').replace(/paket\.js\?p=\d+/, `paket.js?p=${nr}`).replace(/drei\.js\?p=\w+/, `drei.js?p=${kurz}`));
for (const f of ['drei.js', 'paket.js']) acorn.parse(lies(f), { ecmaVersion: 'latest', sourceType: 'module' });
console.log(`Paket ${nr}: ${folge.length} Module, ${benutzt.size} Teile aus three.js`);
