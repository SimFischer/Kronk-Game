// Wandelt ausgewählte glTF/GLB-Modelle in zwei kompakte Dateien um (modelle.json + modelle.bin).
// Texturfarben werden in die Eckpunkte übernommen: ein Material für alles, keine Bilddateien im Spiel.
// Aufruf: node werkzeuge/modelle-bauen.mjs <Ordner mit entpackten Paketen> <Liste.json> <Zielordner>
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
const [, , quelle, listendatei, ziel] = process.argv;
const liste = JSON.parse(fs.readFileSync(listendatei, 'utf8'));
const alle = new Map();
for (const f of fs.readdirSync(quelle, { recursive: true })) if (/\.(glb|gltf)$/i.test(f)) alle.set(path.basename(f).replace(/\.\w+$/, ''), path.join(quelle, f));

function png(b) {
  let p = 8, w, h, tiefe, art, palette, alpha; const teile = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); p += n + 12;
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); tiefe = d[8]; art = d[9]; if (d[12]) throw Error('Interlaced PNG'); }
    if (t === 'PLTE') palette = d; if (t === 'tRNS') alpha = d; if (t === 'IDAT') teile.push(d);
  }
  const k = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[art], bpp = Math.max(1, k * tiefe / 8), zeile = Math.ceil(w * k * tiefe / 8), roh = zlib.inflateSync(Buffer.concat(teile)), aus = Buffer.alloc(zeile * h);
  for (let y = 0; y < h; y++) for (let x = 0, f = roh[y * (zeile + 1)]; x < zeile; x++) {
    const a = x >= bpp ? aus[y * zeile + x - bpp] : 0, o = y ? aus[(y - 1) * zeile + x] : 0, c = x >= bpp && y ? aus[(y - 1) * zeile + x - bpp] : 0, q = a + o - c;
    const pa = Math.abs(q - a), po = Math.abs(q - o), pc = Math.abs(q - c);
    aus[y * zeile + x] = roh[y * (zeile + 1) + 1 + x] + [0, a, o, (a + o) >> 1, pa <= po && pa <= pc ? a : po <= pc ? o : c][f];
  }
  return (u, v) => {
    const x = Math.min(w - 1, Math.floor((u - Math.floor(u)) * w)), y = Math.min(h - 1, Math.floor((v - Math.floor(v)) * h));
    if (art === 3) { const bit = x * tiefe, i = aus[y * zeile + (bit >> 3)] >> (8 - tiefe - (bit & 7)) & ((1 << tiefe) - 1); return [palette[i * 3], palette[i * 3 + 1], palette[i * 3 + 2]]; }
    const i = y * zeile + x * bpp, s = tiefe / 8; return k < 3 ? [aus[i], aus[i], aus[i]] : [aus[i], aus[i + s], aus[i + 2 * s]];
  };
}
const linear = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const srgb = c => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));
const mal = (a, b) => { const r = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], [p, q, r] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1];
}
function lies(datei) {
  let j, bin; const b = fs.readFileSync(datei), ordner = path.dirname(datei);
  if (datei.endsWith('.glb')) { const n = b.readUInt32LE(12); j = JSON.parse(b.toString('utf8', 20, 20 + n)); bin = b.subarray(28 + n); } else j = JSON.parse(b.toString('utf8'));
  const nah = u => { const p = path.resolve(ordner, decodeURIComponent(u)); if (!p.startsWith(path.resolve(quelle))) throw Error('Pfad außerhalb: ' + u); return fs.readFileSync(p); };
  const puffer = j.buffers.map(x => !x.uri ? bin : x.uri.startsWith('data:') ? Buffer.from(x.uri.split(',')[1], 'base64') : nah(x.uri));
  const bilder = (j.images || []).map(x => { if (x.uri) return png(x.uri.startsWith('data:') ? Buffer.from(x.uri.split(',')[1], 'base64') : nah(x.uri)); const v = j.bufferViews[x.bufferView]; return png(puffer[v.buffer].subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); });
  const zugriff = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [g, f] = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'], 5120: [1, 'readInt8'], 5122: [2, 'readInt16LE'] }[a.componentType];
    const teiler = a.normalized ? { 5123: 65535, 5121: 255, 5120: 127, 5122: 32767 }[a.componentType] : 1, schritt = v.byteStride || k * g, start = (v.byteOffset || 0) + (a.byteOffset || 0), r = [];
    for (let n = 0; n < a.count; n++) for (let m = 0; m < k; m++) r.push(puffer[v.buffer][f](start + n * schritt + m * g) / teiler);
    return r;
  };
  const e = { pos: [], nor: [], col: [], idx: [] };
  (function geh(nr, eltern) {
    const n = j.nodes[nr], m = mal(eltern, matrix(n));
    if (n.mesh !== undefined) for (const t of j.meshes[n.mesh].primitives) {
      const P = zugriff(t.attributes.POSITION), N = zugriff(t.attributes.NORMAL), U = t.attributes.TEXCOORD_0 !== undefined ? zugriff(t.attributes.TEXCOORD_0) : null, mat = j.materials?.[t.material]?.pbrMetallicRoughness || {}, fa = mat.baseColorFactor || [1, 1, 1, 1], bild = mat.baseColorTexture ? bilder[j.textures[mat.baseColorTexture.index].source] : null, basis = e.pos.length / 3;
      for (let i = 0; i < P.length / 3; i++) {
        const [x, y, z] = P.slice(i * 3, i * 3 + 3), [a, b2, c] = N.slice(i * 3, i * 3 + 3);
        for (let r = 0; r < 3; r++) e.pos.push(m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
        const nn = [0, 1, 2].map(r => m[r] * a + m[4 + r] * b2 + m[8 + r] * c), l = Math.hypot(...nn) || 1; e.nor.push(...nn.map(v => v / l));
        // Ohne Textur speichern die Kenney-Pakete ihre Farben direkt als sRGB
        e.col.push(...(bild && U ? bild(U[i * 2], U[i * 2 + 1]).map((v, r) => srgb(linear(v) * fa[r])) : fa.slice(0, 3).map(v => Math.round(v * 255))));
      }
      (t.indices !== undefined ? zugriff(t.indices) : P.map((_, i) => i).slice(0, P.length / 3)).forEach(i => e.idx.push(basis + i));
    }
    (n.children || []).forEach(c => geh(c, m));
  })(0, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return e;
}
const teile = [], verzeichnis = {}; let ort = 0;
const schreibe = b => { const start = ort; teile.push(b); ort += b.length; const rest = (4 - ort % 4) % 4; if (rest) { teile.push(Buffer.alloc(rest)); ort += rest; } return start; };
for (const name of liste) {
  const d = alle.get(name); if (!d) { console.error('fehlt:', name); process.exitCode = 1; continue; }
  const e = lies(d), n = e.pos.length / 3, s = Math.max(...e.pos.map(Math.abs)) || 1, v = Buffer.alloc(n * 16);
  if (n > 65535) throw Error(name + ' ist zu groß');
  for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { v.writeInt16LE(Math.round(e.pos[i * 3 + r] / s * 32767), i * 16 + r * 2); v.writeInt8(Math.round(e.nor[i * 3 + r] * 127), i * 16 + 8 + r); v[i * 16 + 12 + r] = e.col[i * 3 + r]; }
  const x = Buffer.alloc(e.idx.length * 2); e.idx.forEach((i, k) => x.writeUInt16LE(i, k * 2));
  verzeichnis[name] = { s: +s.toFixed(5), v: schreibe(v), n, i: schreibe(x), k: e.idx.length };
}
fs.mkdirSync(ziel, { recursive: true });
fs.writeFileSync(path.join(ziel, 'modelle.bin'), Buffer.concat(teile)); fs.writeFileSync(path.join(ziel, 'modelle.json'), JSON.stringify(verzeichnis));
console.log(Object.keys(verzeichnis).length, 'Modelle,', Math.round(ort / 1024), 'KB,', Object.values(verzeichnis).reduce((a, m) => a + m.k / 3, 0), 'Dreiecke');
