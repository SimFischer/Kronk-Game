// Lädt die kompakten 3D-Modelle (gebaut mit werkzeuge/modelle-bauen.mjs)
import * as THREE from './vendor/three.module.js';
// Lädt eine Datei und versucht es bei Überlastung (429) oder wackeligem WLAN noch ein paarmal, jedes Gerät zu einem anderen Zeitpunkt
export async function hole(url, wie) {
  for (let n = 1; ; n++) {
    let a = null, f; try { a = await fetch(url, wie); } catch (x) { f = x; }
    if (a?.ok) return a; if (n > 4 || a && a.status !== 429 && a.status < 500) throw f || new Error(`${url}: ${a.status}`);
    await new Promise(r => setTimeout(r, (1 + Math.random()) * 900 * n));
  }
}
export async function ladeModelle(basis, version = '') {
  const [v, b] = await Promise.all(['modelle.json', 'modelle.bin'].map(async f => { const a = await hole(basis + f + version); return f.endsWith('json') ? a.json() : a.arrayBuffer(); }));
  const geos = {};
  for (const [name, m] of Object.entries(v)) {
    const g = new THREE.BufferGeometry(), p = new Int16Array(b, m.v, m.n * 8), q = new Int8Array(b, m.v, m.n * 16), f = new Uint8Array(b, m.v, m.n * 16);
    const pos = new Float32Array(m.n * 3), nor = new Float32Array(m.n * 3), col = new Float32Array(m.n * 3), farbe = new THREE.Color();
    for (let i = 0; i < m.n; i++) {
      for (let r = 0; r < 3; r++) { pos[i * 3 + r] = p[i * 8 + r] / 32767 * m.s; nor[i * 3 + r] = q[i * 16 + 8 + r] / 127; }
      farbe.setRGB(f[i * 16 + 12] / 255, f[i * 16 + 13] / 255, f[i * 16 + 14] / 255, THREE.SRGBColorSpace); farbe.toArray(col, i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, m.i, m.k), 1)); g.computeBoundingBox(); geos[name] = g;
  }
  return geos;
}
// Fasst viele platzierte Modelle zu einem einzigen Netz zusammen: [{ geo, matrix, farbe? }]
export function verschmelze(teile) {
  let n = 0, k = 0; teile.forEach(t => { n += t.geo.attributes.position.count; k += t.geo.index.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint32Array(k), a = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, oi = 0;
  for (const { geo, matrix } of teile) {
    const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index; nm.getNormalMatrix(matrix);
    for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(matrix).toArray(pos, (o + i) * 3); a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, (o + i) * 3); }
    col.set(geo.attributes.color.array, o * 3); for (let i = 0; i < I.count; i++) idx[oi + i] = I.array[i] + o;
    o += P.count; oi += I.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
