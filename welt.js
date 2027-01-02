// Alles Sichtbare: Himmel, Wasser, Inseln, Brücke und Spielfigur. Keine Spielregeln.
import * as THREE from './vendor/three.module.js';
import { baueFigur, zieheAn, juble } from './figur.js?v=37';
import { teileWort } from './aufgaben.js?v=37';
import { erstelleGefuehle } from './gefuehl.js?v=37';
import { hautzeit } from './oberflaechen.js?v=37';
import { kronkform, KRONKFARBEN, SCHNABEL, SCHULTER, HUEFTE, klappe, schwinge } from './kronk.js?v=37';
import { verschmelze } from './modelle.js?v=37';

export const FARBEN = { gelb: 0xffc531, koralle: 0xff5d73, lila: 0x7a4ad8, orange: 0xff7a1a, weiss: 0xffffff, tinte: 0x1c2350, gruen: 0x35c987 };
const WASSER_Y = -9;
const PLATTE = { b: 3.3, t: 2.9 };
const zufall = (a, b) => a + Math.random() * (b - a);
const stoff = (farbe, rau = 0.55) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rau });
const M = Object.fromEntries(Object.entries(FARBEN).map(([k, f]) => [k, stoff(f)]));

function rundkasten(b, h, t, r = 0.25) {
  const f = 0.08, x = b / 2 - f, z = t / 2 - f, s = new THREE.Shape();
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z);
  s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * f, bevelSize: f, bevelThickness: f, bevelSegments: 3, curveSegments: 6 });
  return g.rotateX(-Math.PI / 2).translate(0, -h + f, 0); // Oberkante liegt bei y = 0
}
function netz(geo, mat, x = 0, y = 0, z = 0, eltern) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  eltern?.add(m);
  return m;
}

// Gibt einer einfarbigen Form Eckpunktfarben, damit sie mit den Modellen verschmolzen werden kann
function farbig(geo, hex) {
  const n = geo.attributes.position.count, f = new THREE.Color(hex), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) f.toArray(col, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!geo.index) geo.setIndex([...Array(n).keys()]);
  return geo;
}
const lage = (x, y, z, dreh = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dreh), new THREE.Vector3(sx, sy, sz));

// modelle: Formen aus modelle.js. Fehlen sie, bleibt das Spiel mit schlichterer Landschaft spielbar.
export function erstelleWelt(canvas, modelle = {}) {
  const bunt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const buntBeidseitig = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Sammelt Teile und macht daraus ein einziges Netz: wenig Arbeit für ältere iPads
  const sammler = () => { const teile = []; return {
    form: (geo, hex, m) => teile.push({ geo: farbig(geo, hex), matrix: m }),
    modell: (name, ...l) => { if (modelle[name]) teile.push({ geo: modelle[name], matrix: lage(...l) }); },
    netz: (mat = bunt) => new THREE.Mesh(verschmelze(teile), mat)
  }; };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(50, 1, 0.1, 260);

  // Himmel
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const k = c.getContext('2d'), v = k.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, '#2585d0'); v.addColorStop(0.45, '#8ed6ee'); v.addColorStop(0.7, '#ffe8c4'); v.addColorStop(1, '#ffe8c4');
  k.fillStyle = v; k.fillRect(0, 0, 4, 256);
  const himmel = new THREE.CanvasTexture(c); himmel.colorSpace = THREE.SRGBColorSpace;
  szene.background = himmel;
  szene.fog = new THREE.Fog(0xcdebe6, 45, 170);

  szene.add(new THREE.HemisphereLight(0xe8f7ff, 0x3a9aa5, 2.1));
  const sonne = new THREE.DirectionalLight(0xfff0d0, 2.6);
  sonne.castShadow = true; sonne.shadow.mapSize.set(1024, 1024); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.04;
  Object.assign(sonne.shadow.camera, { left: -14, right: 14, top: 18, bottom: -18, near: 1, far: 60 });
  szene.add(sonne, sonne.target);

  // Wasser mit wandernden Lichtlinien
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, tief: { value: new THREE.Color() }, hell: { value: new THREE.Color() }, linie: { value: new THREE.Color() }, fern: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 tief, hell, linie, fern;
      void main(){
        vec2 p=w.xz*.38; p+=vec2(sin(p.y*1.3+t*.6),cos(p.x*1.1+t*.5))*.7;
        float l=abs(sin(p.x*1.2+t*.25)*cos(p.y*1.5-t*.2));
        float d=distance(w,cameraPosition);
        vec3 f=mix(tief,hell,smoothstep(.1,.9,l));
        f=mix(f,linie,smoothstep(.07,.0,l)*.5*smoothstep(90.,15.,d));
        f=mix(f,fern,smoothstep(40.,165.,d));
        gl_FragColor=vec4(f,1.);
        #include <colorspace_fragment>
      }`
  }));
  const wasserfarbe = (...f) => ['tief', 'hell', 'linie', 'fern'].forEach((n, i) => { const c = wasser.material.uniforms[n].value; if (f[i] === undefined) c.setRGB(...[[0.01, 0.30, 0.42], [0.03, 0.48, 0.55], [0.55, 0.92, 0.90], [0.61, 0.83, 0.79]][i]); else c.set(f[i]); });
  wasserfarbe(); wasser.position.y = WASSER_Y; szene.add(wasser);

  // Themeninseln am Rand. Fester Startwert: die Landschaft sieht jedes Mal gleich aus
  let saat = 11; const z01 = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + z01() * (b - a), eines = l => l[Math.floor(z01() * l.length)];
  function baueInsel(thema, r) {
    const s = sammler(), sand = thema === 'strand';
    const rund = (oben, unten, h, seiten, y, hex, wellig) => {
      const g = new THREE.CylinderGeometry(oben, unten, h, seiten, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const w = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + wellig * (Math.sin(w * 3 + r) + 0.6 * Math.sin(w * 5 + 2 * r)); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
      g.computeVertexNormals(); s.form(g, hex, lage(0, y, 0));
    };
    rund(r, r * 1.03, 0.7, 28, -0.35, sand ? 0xffdf9a : 0x5fce62, 0.05);
    rund(r * 1.0, r * 0.93, 0.8, 28, -1.1, sand ? 0xf0bf72 : 0x3fa653, 0.05);
    rund(r * 0.9, r * 0.72, 3.4, 14, -3.1, 0xb9785a, 0.06); rund(r * 0.7, r * 0.5, 6, 11, -7.4, 0x935a49, 0.06);
    const rand = (name, n, gr, a = 0.55, b = 0.85) => { for (let i = 0; i < n; i++) { const w = zw(0, 6.28), d = r * zw(a, b), q = gr * zw(0.85, 1.2); s.modell(Array.isArray(name) ? eines(name) : name, Math.cos(w) * d, 0, Math.sin(w) * d, zw(0, 6.28), q); } };
    const blumen = ['flower_purpleA', 'flower_redA', 'flower_yellowC'];
    if (thema === 'wald') {
      const baeume = ['tree_default', 'tree_fat', 'tree_oak', 'tree_detailed', 'tree_plateau', 'tree_pineRoundC', 'tree_oak_fall', 'tree_default_fall'];
      for (let i = 0; i < 7; i++) { const w = i * 0.9 + zw(-0.2, 0.2), d = r * (i ? 0.58 : 0.05); s.modell(eines(baeume), Math.cos(w) * d, 0, Math.sin(w) * d, zw(0, 6.28), zw(2.6, 3.9)); }
      rand(blumen, 9, 3); rand('grass_large', 7, 2.2); rand(['mushroom_redGroup', 'mushroom_redTall'], 4, 3.2); rand(['rock_largeA', 'stone_largeB'], 3, 2);
    } else if (thema === 'lager') {
      s.modell('tent_detailedOpen', -r * 0.3, 0, -r * 0.15, 0.5, 4); s.modell('campfire_logs', r * 0.25, 0, r * 0.25, 0, 3); s.modell('log_stack', r * 0.55, 0, -r * 0.2, 0.7, 2.6);
      for (let i = 0; i < 5; i++) s.modell(eines(['tree_pineRoundC', 'tree_default', 'tree_oak']), Math.cos(3.4 + i * 0.55) * r * 0.68, 0, Math.sin(3.4 + i * 0.55) * r * 0.68, zw(0, 6), zw(3, 4.2));
      rand(blumen, 7, 3); rand('plant_bushDetailed', 4, 2.6);
    } else if (sand) {
      for (let i = 0; i < 5; i++) { const w = i * 1.3; s.modell(eines(['tree_palmDetailedTall', 'tree_palmDetailedShort', 'tree_palmBend']), Math.cos(w) * r * 0.45, 0, Math.sin(w) * r * 0.45, zw(0, 6.28), zw(3.4, 4.6)); }
      s.modell('statue_head', -r * 0.1, 0, 0, 0.4, 3.4); s.modell('ball_red', r * 0.55, 0.8, r * 0.45, 0.4, 0.8); s.modell('canoe', -r * 0.5, 0.1, r * 0.5, 0.9, 2.4); rand('plant_bushLarge', 5, 2.6); rand('stone_largeB', 3, 1.8);
    } else if (thema === 'burg') {
      const g = r * 0.36; // eine Burgkachel
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { s.modell('tower-square-base', x * g, 0, z * g, 0, g); s.modell('tower-square-mid-windows', x * g, g, z * g, 0, g); s.modell('tower-square-roof', x * g, 2 * g, z * g, 0, g); });
      s.modell('wall', 0, 0, -g, Math.PI / 2, g); s.modell('wall', -g, 0, 0, 0, g); s.modell('wall', g, 0, 0, Math.PI, g); s.modell('wall-doorway', 0, 0, g, -Math.PI / 2, g);
      s.modell('tower-hexagon-base', 0, 0, 0, 0, g * 1.1); s.modell('tower-hexagon-mid', 0, g * 1.43, 0, 0, g * 1.1); s.modell('tower-hexagon-roof', 0, g * 1.98, 0, 0, g * 1.1);
      s.modell('siege-catapult', -r * 0.35, 0, r * 0.7, 0.5, 1.5); s.modell('flag-wide', r * 0.35, 0, r * 0.7, Math.PI / 2, 2.6); rand('plant_bushDetailed', 5, 2.2, 0.72, 0.88);
    } else { // Show-Parcours
      s.modell('platform_4x4x2_blue', -r * 0.3, 0, -r * 0.2, 0, 1); s.modell('platform_2x2x2_yellow', r * 0.3, 0, -r * 0.1, 0.3, 1); s.modell('hoop_red', r * 0.3, 2, -r * 0.1, 0.4, 0.9);
      s.modell('structure_C', -r * 0.3, 2, -r * 0.2, 0, 1.4); s.modell('star_yellow', -r * 0.3, 5.6, -r * 0.2, 0.4, 1.7); s.modell('pipe_180_A_green', r * 0.15, 0, r * 0.45, Math.PI / 2, 0.8);
      s.modell('ball_yellow', -r * 0.45, 1, r * 0.5, 0, 1); s.modell('spring_pad_yellow', r * 0.65, 0, r * 0.25, 0, 1.2); s.modell('barrier_1x1x4_red', -r * 0.72, 0, 0, 0.3, 0.8); s.modell('flag_C_red', r * 0.55, 0, -r * 0.5, 0.5, 1.2); s.modell('flag_A_yellow', -r * 0.1, 0, r * 0.7, 0, 1.2); rand('cone', 5, 1.5);
    }
    return s.netz();
  }
  ['wald', 'show', 'strand', 'burg', 'lager', 'wald', 'show', 'strand', 'wald', 'lager', 'burg', 'wald', 'strand', 'show', 'lager', 'wald', 'wald', 'burg'].forEach((thema, i) => {
    const nah = i % 4 < 2, r = thema === 'burg' ? 7 : nah ? zw(4.6, 5.6) : zw(5.5, 7.5), insel = baueInsel(thema, r);
    insel.position.set((i % 2 ? 1 : -1) * (nah ? zw(14.5, 17) + (thema === 'burg' ? 4 : 0) : zw(27, 33)), WASSER_Y + zw(3.2, 5.2), 2 - i * 6.6);
    insel.rotation.y = (i % 2 ? -1 : 1) * 0.35; szene.add(insel);
  });
  // Treibgut, das auf den Wellen schaukelt
  const treibgut = [];
  if (modelle.ball_red) for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(modelle[['ball_red', 'lily_large', 'ball_yellow', 'lily_large', 'ball_blue', 'canoe'][i % 6]], bunt), klein = i % 6 === 1 || i % 6 === 3 || i % 6 === 5;
    m.scale.setScalar(klein ? 5 : 0.85); m.position.set((i % 2 ? 1 : -1) * zw(6.5, 11), WASSER_Y + (klein ? 0.1 : 0.3), -3 - i * 6.5); m.rotation.y = zw(0, 6); m.userData.y = m.position.y; szene.add(m); treibgut.push(m);
  }

  const kugel = new THREE.IcosahedronGeometry(1, 2), wolkenstoff = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xbfd8e8, emissiveIntensity: 0.35 });
  const wolken = new THREE.Group(); szene.add(wolken);
  for (let i = 0; i < 9; i++) {
    const w = sammler(); [[0, 0, 2.6], [2.6, -0.5, 1.9], [-2.7, -0.6, 1.8], [4.5, -0.9, 1.1]].forEach(([x, y, r]) => w.form(kugel, 0xffffff, lage(x, y, 0, 0, r * 1.2, r * 0.8, r)));
    const g = w.netz(wolkenstoff);
    g.position.set((i % 2 ? 1 : -1) * zufall(16, 60), zufall(9, 19), -25 - i * 12);
    wolken.add(g);
  }

  const figur = baueFigur(FARBEN.orange); szene.add(figur);

  // ---- Brücke ----
  let bruecke = null, boegen = [], zuschauer = [], teilchen = [], effekte = [], beben = 0, kameraFn = null, feier = null, schnitt = true;
  const textur = text => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 448;
    const k = c.getContext('2d');
    const v = k.createLinearGradient(0, 0, 512, 448);
    v.addColorStop(0, '#f4feff'); v.addColorStop(0.5, '#c9f0fa'); v.addColorStop(1, '#eafcff');
    k.fillStyle = v; k.fillRect(0, 0, 512, 448);
    k.fillStyle = 'rgba(255,255,255,.55)';
    k.beginPath(); k.moveTo(60, 0); k.lineTo(150, 0); k.lineTo(0, 210); k.lineTo(0, 90); k.fill();
    if (text) {
      // Schrift hochziehen, weil die Platte schräg gesehen wird
      let px = 150; const schrift = () => { k.font = `900 ${px}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif`; };
      let zeilen = [text];
      if (text.length > 11 && text.includes(' ')) { // an der Lücke trennen, die der Mitte am nächsten liegt
        const m = [...text.matchAll(/ /g)].map(x => x.index).sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2))[0];
        zeilen = [text.slice(0, m), text.slice(m + 1)];
      }
      schrift(); while (Math.max(...zeilen.map(z => k.measureText(z).width)) > 455 && px > 30) { px -= 4; schrift(); }
      k.translate(256, 230); const hoch = Math.min(2.2, 290 / px / zeilen.length * (zeilen.length > 1 ? 1.3 : 1)); k.scale(1, hoch); k.textAlign = 'center'; k.textBaseline = 'middle';
      k.fillStyle = '#1c2350'; zeilen.forEach((z, i) => k.fillText(z, 0, (i - (zeilen.length - 1) / 2) * px));
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  // Schild mit gut lesbarer Schrift: lange Antworten werden an Leerzeichen auf bis zu drei Zeilen verteilt
  const leer = stoff(0xffffff);
  function schild(b, h) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), leer); m.visible = false;
    m.setze = (text, gut) => {
      if (m.material !== leer) { m.material.map.dispose(); m.material.dispose(); m.material = leer; } m.visible = !!text; if (!text) return;
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / b); const k = c.getContext('2d');
      k.fillStyle = '#17182e'; k.beginPath(); k.roundRect(14, 14, 496, c.height - 16, 30); k.fill(); // harter Schatten, weißer Rand, Farbfläche
      k.fillStyle = '#ffffff'; k.beginPath(); k.roundRect(2, 2, 496, c.height - 16, 30); k.fill(); k.fillStyle = gut ? '#0c7f4c' : '#1b5fd9'; k.beginPath(); k.roundRect(13, 13, 474, c.height - 38, 20); k.fill();
      const w = text.split(' '), schrift = px => { k.font = `900 ${px}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif`; }; let best = { px: 0 };
      for (let n = 1; n <= Math.min(3, w.length); n++) {
        const ziel = text.length / n, zeilen = [w[0]]; w.slice(1).forEach(x => { const a = zeilen.at(-1); if (zeilen.length < n && (a + ' ' + x).length > ziel + 1) zeilen.push(x); else zeilen[zeilen.length - 1] = a + ' ' + x; });
        schrift(100); const px = Math.min(150, 436 / Math.max(...zeilen.map(z => k.measureText(z).width)) * 100, (c.height - 62) / zeilen.length / 1.08); if (px > best.px) best = { px, zeilen };
      }
      schrift(best.px); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#ffffff'; best.zeilen.forEach((z, i) => k.fillText(z, 250, c.height / 2 - 3 + (i - (best.zeilen.length - 1) / 2) * best.px * 1.08));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      m.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4, alphaTest: 0.5 });
    };
    return m;
  }
  // Schrift ohne Kasten, die direkt auf einem Gegenstand liegt. px() nennt die größte passende Schriftgröße, damit gleich() alle Antworten gleich groß macht
  const SCHRIFT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif', messer = document.createElement('canvas').getContext('2d');
  function umbruch(text, breit, hoch, zeilenMax = 3) {
    const w = text.split(' '), ganz = ordne(w, text, breit, hoch, zeilenMax), t = w.flatMap(x => { const t = teileWort(x); return t ? [t[0] + '-\u00ad', t[1]] : [x]; }); if (t.length === w.length) return ganz;
    const geteilt = ordne(t, text, breit, hoch, zeilenMax); return geteilt.px > ganz.px * 1.25 ? geteilt : ganz; // nur trennen, wenn die Schrift dadurch deutlich größer wird
  }
  function ordne(w, text, breit, hoch, zeilenMax) {
    let best = { px: 0, zeilen: [text] };
    for (let n = 1; n <= Math.min(zeilenMax, w.length); n++) {
      const ziel = text.length / n, zeilen = [w[0]]; w.slice(1).forEach(x => { const a = zeilen.at(-1); if (zeilen.length < n && (a + ' ' + x).length > ziel + 1) zeilen.push(x); else zeilen[zeilen.length - 1] = a.endsWith('\u00ad') ? a.slice(0, -2) + x : a + ' ' + x; });
      messer.font = `900 100px ${SCHRIFT}`; const px = Math.min(190, breit / Math.max(...zeilen.map(z => messer.measureText(z).width)) * 100, hoch / zeilen.length / 1.06); if (px > best.px) best = { px, zeilen };
    }
    return best;
  }
  function aufschrift(b, h, { farbe = '#14205c', rand = '', grund = '' } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), leer), H = Math.round(512 * h / b), innen = grund ? 0.86 : 0.97; m.visible = false; m.renderOrder = 2;
    m.px = text => umbruch(text, 512 * innen, H * innen).px;
    m.setze = (text, gut, hoechstens = 999) => {
      if (m.material !== leer) { m.material.map.dispose(); m.material.dispose(); m.material = leer; } m.visible = !!text; if (!text) return;
      const c = document.createElement('canvas'); c.width = 512; c.height = H; const k = c.getContext('2d'), { zeilen, px: p0 } = umbruch(text, 512 * innen, H * innen), px = Math.min(p0, hoechstens);
      if (grund) { k.fillStyle = gut ? '#0c7f4c' : grund; k.beginPath(); k.roundRect(4, 4, 504, H - 8, H * 0.3); k.fill(); }
      k.font = `900 ${px}px ${SCHRIFT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round';
      const um = gut && !grund ? '#ffffff' : rand; zeilen.forEach((z, i) => { const y = H / 2 + px * 0.04 + (i - (zeilen.length - 1) / 2) * px * 1.06; if (um) { k.strokeStyle = um; k.lineWidth = px * 0.2; k.strokeText(z, 256, y); } k.fillStyle = gut ? (grund ? '#ffffff' : '#0a7a45') : farbe; k.fillText(z, 256, y); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.material = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    };
    return m;
  }
  const gleich = liste => { const px = Math.min(...liste.map(([m, t]) => t ? m.px(t) : 999)); liste.forEach(([m, t]) => m.setze(t || '', false, px)); };
  // Namensschild mit Spitze über einer Figur, immer zur Kamera gedreht
  function namen(figur, text, farbe = '#17182e', hoch = 2.75) {
    const c = document.createElement('canvas'), k = c.getContext('2d'), gr = Math.min(62, 62 * 22 / (text.length * 1.9)), schrift = `900 ${gr}px ${SCHRIFT}`; k.font = schrift; const b = k.measureText(text).width + 52, W = Math.max(256, Math.ceil(b + 12)), X = W / 2; c.width = W; c.height = 128; k.font = schrift;
    k.fillStyle = '#ffffff'; k.beginPath(); k.roundRect(X - b / 2, 2, b, 88, 24); k.fill(); k.beginPath(); k.moveTo(X - 30, 84); k.lineTo(X + 30, 84); k.lineTo(X, 124); k.fill(); k.fillStyle = farbe; k.beginPath(); k.roundRect(X - b / 2 + 7, 9, b - 14, 74, 18); k.fill(); k.beginPath(); k.moveTo(X - 20, 80); k.lineTo(X + 20, 80); k.lineTo(X, 110); k.fill();
    k.fillStyle = '#ffffff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, X, 48);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); m.renderOrder = 5; m.scale.set(1.7 * W / 256, 0.85, 1).divideScalar(figur.scale.x); m.position.y = hoch; figur.add(m); return m;
  }
  const duPfeil = namen(figur, 'Du', '#e6127a'); duPfeil.visible = false;
  const hexText = f => '#' + f.toString(16).padStart(6, '0');
  // Publikum: ein grober Kronk mit Flügeln, vielfach wiederholt. plaetze: [x, y, z, Drehung]
  function publikum(plaetze, eltern) {
    const t = kronkform(2), K = KRONKFARBEN, form = teile => { const s = sammler(); teile.forEach(([g, c, ...o]) => s.form(g, c, lage(...(o.length ? o : [0, 0, 0])))); return s.netz().geometry.rotateY(Math.PI).scale(0.84, 0.84, 0.84); };
    const koerper = form([[t.leib, 0xffffff], [t.schopf, 0xffffff]]), gesicht = form([[t.bauch, K.weiss], [t.augen, K.weiss], [t.pupillen, K.pupille], [t.oben.clone().rotateX(0.2), K.rot, ...SCHNABEL.oben], [t.unten.clone().rotateX(-0.18), K.rot, ...SCHNABEL.unten], ...[-1, 1].map(s => [t.bein, K.rot, s * HUEFTE[0], HUEFTE[1], HUEFTE[2]])]), arm = t.fluegel.clone().rotateX(Math.PI).scale(0.84, 0.84, 0.84);
    const farben = [0xff5d73, 0xffc531, 0x35c987, 0x2f9df0, 0x9a71ef, 0xff8a2b, 0xff8fc0].map(c => new THREE.Color(c)), n = plaetze.length, glatt = stoff(0xffffff, 0.6);
    const netze = [new THREE.InstancedMesh(koerper, glatt, n), new THREE.InstancedMesh(gesicht, bunt, n), new THREE.InstancedMesh(arm, glatt, n * 2)]; netze.forEach(m => { m.frustumCulled = false; eltern.add(m); });
    plaetze.forEach((_, i) => { const c = farben[(i * 5 + (i >> 2)) % 7]; netze[0].setColorAt(i, c); netze[2].setColorAt(i * 2, c); netze[2].setColorAt(i * 2 + 1, c); });
    const basis = new THREE.Object3D(), a = new THREE.Object3D(); basis.add(a); let jubel = 0;
    return { juble() { jubel = 2.2; }, takt(dt, t) {
      jubel = Math.max(0, jubel - dt); const j = Math.min(1, jubel);
      plaetze.forEach(([x, y, z, d], i) => {
        const w = t * (2 + (i % 3) * 0.35) + i * 1.7, welle = Math.max(0, Math.sin(t * 1.1 - i * 0.22)) ** 8, hoch = Math.max(j, welle); basis.position.set(x, y + Math.abs(Math.sin(w * (1 + j))) * (0.08 + 0.35 * hoch), z); basis.rotation.set(0, d, Math.sin(w) * 0.06); basis.updateMatrix(); netze[0].setMatrixAt(i, basis.matrix); netze[1].setMatrixAt(i, basis.matrix);
        [-1, 1].forEach((s, k) => { a.position.set(s * 0.27, 0.86, -0.04); a.rotation.set(0, 0, -s * (2.35 - 1.95 * hoch + Math.sin(w * 2 + k) * 0.22)); a.updateMatrix(); a.matrixWorld.multiplyMatrices(basis.matrix, a.matrix); netze[2].setMatrixAt(i * 2 + k, a.matrixWorld); });
      }); netze.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    } };
  }
  const geo = {
    rahmen: rundkasten(PLATTE.b + 0.3, 0.34, PLATTE.t + 0.3), glas: new THREE.PlaneGeometry(PLATTE.b - 0.1, PLATTE.t - 0.1).rotateX(-Math.PI / 2),
    treffer: new THREE.BoxGeometry(3.75, 0.5, 3.9), insel: rundkasten(8.4, 1.1, 4.6, 0.8), stufe: rundkasten(7.4, 0.9, 3.8, 0.7),
    scherbe: new THREE.CircleGeometry(0.34, 3), tropfen: new THREE.SphereGeometry(0.16, 6, 5), brett: new THREE.BoxGeometry(0.55, 1.3, 0.14)
  };
  const unsichtbar = new THREE.MeshBasicMaterial({ visible: false });
  const scherbenstoff = new THREE.MeshStandardMaterial({ color: 0xd8f7ff, emissive: 0x6fc6dc, emissiveIntensity: 0.4, side: THREE.DoubleSide, roughness: 0.2 });
  const tropfenstoff = new THREE.MeshBasicMaterial({ color: 0xe8ffff });
  const beidseitig = [FARBEN.gelb, FARBEN.koralle, FARBEN.weiss, FARBEN.lila].map(f => new THREE.MeshStandardMaterial({ color: f, side: THREE.DoubleSide }));

  function neuePlatte(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const rahmen = netz(geo.rahmen, M.gelb, 0, -0.02, 0, g); rahmen.castShadow = false;
    const glas = netz(geo.glas, new THREE.MeshStandardMaterial({ map: textur(''), roughness: 0.18 }), 0, 0.012, 0, g); glas.castShadow = false;
    const treffer = new THREE.Mesh(geo.treffer, unsichtbar); g.add(treffer);
    bruecke.add(g);
    return { g, rahmen, glas, treffer, x, z };
  }
  function beschrifte(p, text) { p.glas.material.map.dispose(); p.glas.material.map = textur(text); p.text = text; }
  function faerbe(p, gut) { p.rahmen.material = gut ? M.gruen : M.gelb; }
  function setzeGanz(p) { p.rahmen.visible = p.glas.visible = true; faerbe(p, false); beschrifte(p, ''); }

  function bauPlattform(z, art, y = 0, stuetzen = true) {
    const g = new THREE.Group(), s = sammler(), fest = sammler(), tor = art === 'ziel' ? s : sammler(); g.position.set(0, y, z);
    netz(geo.insel, M.lila, 0, 0, 0, g);
    // Aufgemalte Pfeile in Laufrichtung
    if (art !== 'ziel') [-1.1, 0.2].forEach(dz => [-1, 1].forEach(sx => {
      const p = new THREE.Shape(); p.moveTo(0, 0); p.lineTo(1.5, -0.75); p.lineTo(1.5, -1.2); p.lineTo(0, -0.45); p.closePath();
      const f = new THREE.ShapeGeometry(p).rotateX(-Math.PI / 2); if (sx < 0) { f.scale(-1, 1, 1); f.index.array.reverse(); }
      fest.form(f, 0x9a71ef, lage(0, 0.012, dz - 0.35));
    }));
    fest.form(geo.stufe.clone(), FARBEN.koralle, lage(0, -1.0, 0));
    [-3.9, 3.9].forEach(x => { tor.form(new THREE.CylinderGeometry(0.36, 0.36, 3.9, 14), FARBEN.weiss, lage(x, 1.95, -1.3)); tor.form(new THREE.SphereGeometry(0.42, 16, 12), FARBEN.gelb, lage(x, 0.25, -1.3)); });
    const farben = art === 'ziel' ? [FARBEN.gelb, FARBEN.weiss] : [FARBEN.koralle, FARBEN.weiss];
    for (let i = 0; i < 10; i++) tor.form(new THREE.TorusGeometry(3.9, 0.36, 12, 5, Math.PI / 10).rotateZ(i * Math.PI / 10), farben[i % 2], lage(0, 3.9, -1.3));
    // Pfeiler bis ins Wasser, Geländer, Fahnen
    if (stuetzen) [-2.6, 2.6].forEach(x => { s.modell('pillar_2x2x8', x, WASSER_Y - 0.6, 0, 0, 1); s.form(new THREE.TorusGeometry(1.35, 0.2, 8, 22).rotateX(Math.PI / 2), 0xd9fbff, lage(x, WASSER_Y + 0.05, 0)); });
    const gel = art === 'ziel' ? 'railing_straight_padded_yellow' : 'railing_straight_padded_blue';
    [-3.75, 3.75].forEach(x => [-0.1, 1.1].forEach(dz => s.modell(gel, x, 0, dz, Math.PI / 2, 0.6)));
    [-5, 5].forEach((x, i) => { s.modell(art === 'ziel' ? 'flag_C_yellow' : 'flag_C_red', x * 0.79, 0, -2, i ? -0.5 : 0.5 + Math.PI, 1); });
    if (art === 'ziel') { s.modell('signage_finish_wide', 0, 4.1, -1.25, 0, 0.92); [-1.9, 0, 1.9].forEach((x, i) => s.modell('star_yellow', x, 8.35 - Math.abs(x) * 0.32, -1.3, 0, i === 1 ? 1.5 : 1)); }
    const oben = s.netz(), unten = fest.netz(); unten.receiveShadow = oben.receiveShadow = true; g.add(oben, unten);
    // Torbögen auf der Strecke sind ein eigenes Netz: Hinter der Figur stünden sie direkt vor der Kamera, deshalb blenden sie dort aus
    if (tor !== s) { const m = tor.netz(bunt.clone()); m.receiveShadow = true; g.add(m); boegen.push({ m, z: z - 1.3, da: 1 }); }
    bruecke.add(g);
    if (art === 'ziel') [[-2.6, FARBEN.lila], [2.6, FARBEN.gruen], [-1.2, FARBEN.koralle], [1.3, 0x2f9df0]].forEach(([x, f], i) => {
      const z2 = baueFigur(f); z2.userData.y = y; z2.position.set(x, y, z - (i > 1 ? 1.1 : 0.2)); z2.rotation.y = Math.PI; z2.scale.setScalar(0.8); bruecke.add(z2); zuschauer.push(z2);
    });
  }
  function balken(z1, z2) {
    const l = z1 - z2, mitte = (z1 + z2) / 2, s = sammler(), w = sammler(), bunte = [FARBEN.gelb, FARBEN.koralle, FARBEN.weiss, FARBEN.lila];
    [-3.85, 0, 3.85].forEach(x => s.form(new THREE.BoxGeometry(0.28, 0.3, l), FARBEN.koralle, lage(x, -0.24, mitte)));
    [-4.5, 4.5].forEach((x, k) => {
      const n = Math.round(l / 1.15), hoch = h => 1.1 + 1.5 * h * h;
      s.form(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map(h => new THREE.Vector3(x, hoch(h) + 0.36, mitte + h * (l / 2 - 0.2)))), 20, 0.04, 5), FARBEN.weiss, lage(0, 0, 0));
      for (let i = 0; i < n; i++) { const h = i / (n - 1) * 2 - 1; w.form(new THREE.CircleGeometry(0.42, 3).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), bunte[(i + k) % 4], lage(x, hoch(h), mitte + h * (l / 2 - 0.5))); }
    });
    const u = s.netz(); u.receiveShadow = true; bruecke.add(u, w.netz(buntBeidseitig));
  }

  // ---- Mitschüler: Figuren aus dem Klassenraum mit ihrer Kleidung. Was sich nicht bewegt, wird zu einem Netz verschmolzen ----
  let kollegen = [], klasse = null, rundennr = 0;
  function kollege(stil, lebendig) { // lebendig: Die Augen bleiben beweglich
    const m = baueFigur(0xffffff, 1), v = m.userData, k = v.koerper; zieheAn(m, stil); m.updateMatrixWorld(true); const s = sammler(), fest = [];
    k.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position || !o.geometry.attributes.normal || o.material.map || o.material.transparent || o.material.userData.besonders || !o.material.isMeshStandardMaterial) return; let sichtbar = true; for (let e = o; e !== k; e = e.parent) { if (v.beweglich.includes(e) || lebendig && (e === v.augen || e === v.pupillen)) return; sichtbar &&= e.visible; } if (sichtbar) fest.push(o); });
    fest.forEach(o => { s.form(o.geometry.clone(), o.material.color.getHex(), o.matrixWorld.clone()); o.visible = false; });
    const glatt = s.netz(kollegenstoff); k.add(glatt); k.traverse(o => { o.castShadow = o === glatt; }); kollegen.push({ m, glatt }); if (!lebendig) v.augen = null; return m;
  }
  const kollegenstoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  function raeumeKollegen() { kollegen.forEach(({ m, glatt }) => { glatt.geometry.dispose(); zieheAn(m, [0, 0, 0, 0, 0, 0]); m.userData.eigen.forEach(x => x.dispose()); }); kollegen = []; }
  // Gegner Nummer nr: ein Mitschüler, wenn im Klassenraum gespielt wird, sonst eine Computerfigur. schild 0: ohne Namen, wo alle mitten im Feld herumlaufen
  function gegner(nr, name, farbe, gross = 1, schild = 1) {
    const k = klasse?.[nr], m = gefuehle.belebe(k ? kollege(k.stil, true) : kleineFigur(farbe, sammler, true)); m.scale.setScalar(gross); if (k) { name = k.name; farbe = k.farbe; }
    if (name && schild) { const t = namen(m, name, hexText(farbe)); t.scale.multiplyScalar(k ? 0.6 * schild : 1); if (k) t.position.y -= 0.18; } return { m, name, farbe, k };
  }
  // Wie weit ist dieser Mitschüler gerade in der Runde? 0 bis 1, null: unbekannt oder Computerfigur
  const anteil = k => k?.live ? Math.max(0, Math.min(1, k.weit - rundennr)) : null;
  const zug = (k, da) => { const a = anteil(k); return a === null ? 1 : Math.max(0.55, Math.min(1.12, 1 + (a - da) * 3)); }; // Laufspiele: Wer weiter ist, läuft schneller, aber nie so schnell, dass Langsamere keine Chance auf einen guten Platz haben

  // Räumt das vorige Spiel weg und liefert eine leere Gruppe für das nächste
  function buehne() {
    gefuehle.vergiss(); raeumeKollegen(); if (bruecke) { szene.remove(bruecke); boegen.forEach(b => { b.m.geometry.dispose(); b.m.material.dispose(); }); bruecke.traverse(o => { if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } if (o.material === bunt || o.material === buntBeidseitig) o.geometry.dispose(); }); }
    effekte.forEach(e => e.objekt && szene.remove(e.objekt)); effekte = []; teilchen.forEach(m => szene.remove(m)); teilchen = []; duPfeil.visible = false;
    bruecke = new THREE.Group(); szene.add(bruecke); zuschauer = []; boegen = []; wasserfarbe(); kameraFn = null; feier = null; schnitt = true; return bruecke;
  }

  // abschnitte: [4, 4] = zwei Abschnitte mit je vier Reihen
  function baueBruecke(abschnitte) {
    buehne();
    let z = 0; const reihen = [], inseln = [0];
    bauPlattform(0, 'start');
    abschnitte.forEach((n, a) => {
      const von = z; z -= 4.5;
      for (let i = 0; i < n; i++) { reihen.push({ z, abschnitt: a, platten: [neuePlatte(-1.92, z), neuePlatte(1.92, z)] }); z -= i < n - 1 ? 3.9 : 4.5; }
      balken(von - 2.1, z + 2.1);
      inseln.push(z); bauPlattform(z, a === abschnitte.length - 1 ? 'ziel' : 'halt');
    });
    return { reihen, inseln };
  }

  function streue(x, y, z, n, art, kraft = 1) {
    for (let i = 0; i < n; i++) {
      const glas = art === 'glas', brett = art === 'bretter', m = new THREE.Mesh(glas ? geo.scherbe : brett ? geo.brett : geo.tropfen, glas ? scherbenstoff : art === 'wasser' ? tropfenstoff : beidseitig[i % 4]);
      if (glas) m.position.set(x + zufall(-1.5, 1.5), y, z + zufall(-1.3, 1.3)); else if (brett) m.position.set(x + zufall(-1.3, 1.3), y + zufall(-1.5, 1.7), z); else m.position.set(x, y, z);
      if (art === 'konfetti') m.scale.set(1.2, 0.4, 1.2); else m.scale.setScalar(zufall(0.6, 1.7));
      m.userData = { v: brett ? new THREE.Vector3(zufall(-4, 4), zufall(1, 7), zufall(-12, -4)) : glas ? new THREE.Vector3(zufall(-2, 2), zufall(-1, 3), zufall(-2, 2)) : new THREE.Vector3(zufall(-4, 4), zufall(6, 12), zufall(-4, 4)), d: new THREE.Vector3(zufall(-6, 6), zufall(-6, 6), 0), rest: 1.8 }; if (kraft !== 1) { m.userData.v.multiplyScalar(kraft); m.scale.multiplyScalar(kraft); m.userData.rest *= kraft; }
      szene.add(m); teilchen.push(m);
    }
  }
  // Kurze Effekte: fn(p) läuft von 0 bis 1, danach verschwindet das Objekt
  function effekt(objekt, dauer, fn) { szene.add(objekt); fn(0); effekte.push({ objekt, dauer, fn, t: 0 }); }
  const ringform = new THREE.TorusGeometry(1, 0.07, 8, 36).rotateX(Math.PI / 2), staubform = new THREE.IcosahedronGeometry(0.22, 1);
  function ring(x, y, z, farbe, bis, dauer = 0.6) {
    const mat = new THREE.MeshBasicMaterial({ color: farbe, transparent: true }), m = new THREE.Mesh(ringform, mat); m.position.set(x, y, z);
    effekt(m, dauer, p => { const q = 1 - (1 - p) ** 2; m.scale.set(0.3 + q * bis, 1, 0.3 + q * bis); mat.opacity = 1 - p; if (p === 1) mat.dispose(); });
  }
  function staub(x, z, y = 0) {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }); g.position.set(x, y + 0.12, z);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(staubform, mat); m.userData.w = i * 0.7 + zufall(-0.2, 0.2); m.userData.d = zufall(0.7, 1.2); g.add(m); }
    effekt(g, 0.45, p => { const q = 1 - (1 - p) ** 3; g.children.forEach(m => { const { w, d } = m.userData; m.position.set(Math.cos(w) * (0.35 + q * d), q * 0.3, Math.sin(w) * (0.35 + q * d)); m.scale.setScalar(Math.max(0.01, 1.1 - p)); }); mat.opacity = 0.85 * (1 - p); if (p === 1) mat.dispose(); });
  }
  function belohne(p) { // Die Platte federt, ein Ring breitet sich aus, ein Stern steigt auf
    const y = p.y || 0; ring(p.x, y + 0.15, p.z, 0xffffff, 2.3);
    if (modelle.star_yellow) { const m = new THREE.Mesh(modelle.star_yellow, bunt), seite = Math.sign(p.x); effekt(m, 1, q => { m.position.set(p.x + seite * 1.5, y + 0.6 + 2.6 * (1 - (1 - q) ** 3), p.z); m.rotation.y = q * 7; m.scale.setScalar(Math.max(0.01, 0.95 * Math.min(1, q * 6) * Math.min(1, (1 - q) * 4))); }); }
  }
  const federn = p => effekte.push({ objekt: null, dauer: 0.5, t: 0, fn: q => { p.g.position.y = -0.22 * Math.sin(q * Math.PI * 2.5) * (1 - q); if (q === 1) p.g.position.y = 0; } });
  const scherben = p => { p.rahmen.visible = p.glas.visible = false; streue(p.x, 0, p.z, 34, 'glas'); if (!ruhig) beben = 0.35; };
  const platsch = (x, z) => { streue(x, WASSER_Y, z, 30, 'wasser'); ring(x, WASSER_Y + 0.15, z, 0xe8ffff, 4.5, 1.1); ring(x, WASSER_Y + 0.15, z, 0xe8ffff, 2.6, 0.8); };
  const konfetti = (z, y = 0) => { streue(-3, y + 1, z, 30, 'konfetti'); streue(3, y + 1, z, 30, 'konfetti'); };
  const erschuettere = s => { if (!ruhig) beben = s; };
  function sterne(x, y, z) { // kreisende Sternchen nach einem Zusammenstoß
    if (!modelle.star_yellow) return; const g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(modelle.star_yellow, bunt); m.position.set(Math.cos(i * 1.57) * 0.8, 0, Math.sin(i * 1.57) * 0.8); m.scale.setScalar(0.35); g.add(m); }
    effekt(g, 1.1, p => { g.rotation.y = p * 9; g.scale.setScalar(Math.max(0.01, Math.min(1, (1 - p) * 5))); });
  }

  // ---- Kamera und Bild ----
  const blick = new THREE.Vector3(0, 0, -6), ort = new THREE.Vector3(0, 7, 9);
  let rueck = 1, menue = true, schaerfe = 2, langsam = 0, zaeh = 0, oben = 0, unten = 0, schub = 0;
  function groesse() {
    const b = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, schaerfe)); renderer.setSize(b, h, false);
    kamera.aspect = b / h; kamera.fov = b > h ? 48 : 58; kamera.updateProjectionMatrix();
    rueck = Math.max(1, 0.98 / kamera.aspect); // im Hochformat weiter weg, damit beide Platten ins Bild passen
  }
  addEventListener('resize', groesse); groesse();

  const gefuehle = erstelleGefuehle({ streue, ruhig }); figur.userData.bleibt = true; gefuehle.belebe(figur);
  function zeichne(dt, t, spielt = false) {
    gefuehle.takt(dt, t, spielt); hautzeit.value = t % 3600;
    if (wartend.length) fotografiere();
    // Ruckelt es länger (unter etwa 35 Bilder/s), wird die Auflösung schrittweise gesenkt
    langsam = dt > 0.028 ? langsam + (dt > 0.05 ? 3 : 1) : Math.max(0, langsam - 1);
    if (langsam > 45 && schaerfe > 1) { schaerfe = Math.max(1, schaerfe - (dt > 0.05 ? 0.5 : 0.25)); langsam = 0; groesse(); }
    zaeh = schaerfe > 1 || dt < 0.045 ? Math.max(0, zaeh - 1) : zaeh + 1; if (zaeh > 60 && sonne.castShadow) sonne.castShadow = false; // letzte Stufe für sehr alte Geräte: keine Schatten
    const f = figur.position, weich = 1 - Math.exp(-dt * 5);
    let zielOrt, zielBlick;
    if (feier) { zielOrt = new THREE.Vector3(1.2, feier.y + 3 * rueck, feier.z + 11.5 * rueck); zielBlick = new THREE.Vector3(0, feier.y + 3.9, feier.z - 1.5); }
    else if (menue === 'podium') { const quer = kamera.aspect > 1, d = weite(quer ? 8.9 : 4.1, 8.2); zielOrt = new THREE.Vector3(Math.sin(t * 0.25) * 0.4, 1.6, 0.6 + d); zielBlick = new THREE.Vector3(0, quer ? 0.8 : 1.4, 0); }
    else if (menue === 'garderobe' && kamera.aspect <= 1) { const d = weite(2.4, 8.7); zielOrt = new THREE.Vector3(0, -0.9, 0.6 + d); zielBlick = new THREE.Vector3(0, -1.3, 0); }
    else if (menue) { const d = weite(kamera.aspect > 1 ? 3.9 : 2.9, kamera.aspect > 1 ? 8.2 : 9.8), y = kamera.aspect > 1 ? 1 : -0.4; const x = kamera.aspect > 1 ? 0.75 : 0; zielOrt = new THREE.Vector3(x + Math.sin(t * 0.25) * 0.4, y + 0.7, 0.6 + d); zielBlick = new THREE.Vector3(x, y, 0); }
    else if (kameraFn) { const k = kameraFn(); zielOrt = new THREE.Vector3(k[0], k[1], k[2]); zielBlick = new THREE.Vector3(k[3], k[4], k[5]); }
    else { zielOrt = new THREE.Vector3(f.x * 0.35, (kamera.aspect > 1 ? 8.6 : 7.8) * rueck, f.z + 7.6 * rueck); zielBlick = new THREE.Vector3(f.x * 0.2, Math.max(-2.5, Math.min(0, f.y) * 0.4), f.z - 4.2); }
    if (schnitt) { schnitt = false; blick.copy(zielBlick); ort.copy(zielOrt); if (!menue) ort.add(new THREE.Vector3(3, 4, 5)); } // kurzer Anflug statt Flug durch die ganze Lagune
    ort.lerp(zielOrt, weich); blick.lerp(zielBlick, weich);
    kamera.position.copy(ort);
    if (beben > 0) { beben -= dt; const w = beben * 0.7; kamera.position.x += Math.sin(t * 71) * w; kamera.position.y += Math.sin(t * 93) * w; }
    kamera.lookAt(blick);
    { const b = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, ziel = feier || menue ? 0 : (unten - oben) / 2; schub = Math.abs(ziel - schub) < 1 ? ziel : schub + (ziel - schub) * weich; if (schub) kamera.setViewOffset(b, h, 0, schub, b, h); else if (kamera.view?.enabled) kamera.clearViewOffset(); } // das Spielfeld rückt in den freien Bereich über der Frage
    for (const e of effekte) { e.t += dt; e.fn(Math.min(1, e.t / e.dauer)); if (e.t >= e.dauer && e.objekt) szene.remove(e.objekt); }
    effekte = effekte.filter(e => e.t < e.dauer);
    treibgut.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(t * 1.3 + i) * 0.16; m.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.08; m.rotation.y += dt * 0.08; });
    boegen.forEach(b => { const soll = f.z < b.z + 0.4 ? 0 : 1; if (b.da === soll) return; b.da = soll > b.da ? Math.min(1, b.da + dt * 4) : Math.max(0, b.da - dt * 5); b.m.visible = b.da > 0; b.m.material.transparent = b.da < 1; b.m.material.opacity = b.da; b.m.material.needsUpdate = true; });
    const hoch = Math.max(0, f.y); const quer = Math.abs(f.x) > 9 ? Math.round(f.x / 4) * 4 : 0, sz = quer ? 0 : -6; sonne.position.set(quer - 9, 20 + hoch, f.z + 13 + sz); sonne.target.position.set(quer, hoch, f.z + sz);
    wasser.material.uniforms.t.value = t; wasser.position.z = f.z - 60;
    wolken.position.z = f.z * 0.8;
    zuschauer.forEach((z, i) => { z.position.y = z.userData.y + Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 0.5; z.userData.arme(2.6); });
    teilchen = teilchen.filter(m => {
      const u = m.userData; u.rest -= dt; u.v.y -= 16 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.d.x * dt; m.rotation.y += u.d.y * dt;
      if (u.rest <= 0) szene.remove(m);
      return u.rest > 0;
    });
    renderer.render(szene, kamera);
  }

  const strahl = new THREE.Raycaster();
  const boden = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function aufBoden(x, y, hoch = 0) { boden.constant = -hoch; const r = canvas.getBoundingClientRect(); strahl.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), kamera); return strahl.ray.intersectPlane(boden, new THREE.Vector3()); }
  function getroffen(x, y, platten) {
    const r = canvas.getBoundingClientRect();
    strahl.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), kamera);
    const t = strahl.intersectObjects(platten.map(p => p.treffer).filter(Boolean), false)[0];
    return t ? platten.findIndex(p => p.treffer === t.object) : -1;
  }
  // Abstand, aus dem eine halbe Breite ins Bild passt, mindestens aber min
  const weite = (halb, min) => Math.max(min, halb / (Math.tan(kamera.fov * Math.PI / 360) * kamera.aspect));
  // Kleine Bilder der Figur für Kleiderschrank und Listen: kurz in eine Ecke der Spielfläche gezeichnet und abfotografiert
  const bilder = new Map(), atelier = new THREE.Scene(), linse = new THREE.PerspectiveCamera(20, 1, 0.1, 50), BILD = 168;
  atelier.add(new THREE.HemisphereLight(0xf4fbff, 0x8fb4d8, 2.3)); { const l = new THREE.DirectionalLight(0xfff2dd, 2.5); l.position.set(-3, 6, -7).multiplyScalar(-1).setY(6); atelier.add(l); }
  const SICHT = { voll: [1.02, 2.3, 0.5], muster: [1.02, 2.1, 0.6], kopf: [1.72, 1.75, 0.45], brille: [1.5, 1.3, 0.35], ruecken: [1.05, 2.9, 2.55], liste: [1.5, 2.15, 0.35], pose: [1.2, 2.75, 0.5] };
  const MOMENT = [[0.17, 1.95], [0.14, 2.2], [0.5, 1.6], [0.15, 2.65], [0.5, 1.2], [0.19, 1.3], [0.26, 1], [0.25, 2.3], [0.3, 1], [0.25, 1.15], [0.3, 1.1], [0.5, 0.75], [0.5, 0.8], [0.07, 1.45], [0.4, 2.3]]; // der schönste Augenblick jeder Jubelpose und seine Höhe
  const wartend = [];
  function portraet(stil, art = 'liste', grund = '#d5ecff') {
    const b = document.createElement('canvas'), k = [stil.join(), art, grund].join('/'), da = bilder.get(k); b.width = b.height = BILD; b.className = 'bildchen'; b.setAttribute('aria-hidden', 'true');
    if (da) b.getContext('2d').drawImage(da, 0, 0); else wartend.push({ b, k, stil: [...stil], art, grund }); return b;
  }
  // Höchstens drei neue Bilder je Bildwechsel, damit nichts ruckelt
  function fotografiere() {
    for (let n = 0; n < 3 && wartend.length;) {
      const { b, k, stil, art, grund } = wartend.shift(); if (!b.isConnected) continue; let c = bilder.get(k); if (c) { b.getContext('2d').drawImage(c, 0, 0); continue; } n++;
      const [mitte, spanne, dreh] = SICHT[art], y = art === 'pose' ? MOMENT[stil[5]]?.[1] ?? mitte : mitte, m = baueFigur(0xffffff), q = renderer.getPixelRatio(), alt = renderer.getScissorTest(), sicht = renderer.getViewport(new THREE.Vector4()); zieheAn(m, stil); m.rotation.y = Math.PI - dreh; if (art === 'pose') juble(m, stil[5], MOMENT[stil[5]]?.[0] ?? 0.3, 0); atelier.add(m); atelier.background = new THREE.Color(grund);
      const d = spanne / 2 / Math.tan(Math.PI / 18); linse.position.set(0, y + d * 0.1, d); linse.lookAt(0, y, 0); renderer.setScissorTest(true); renderer.setScissor(0, 0, BILD / q, BILD / q); renderer.setViewport(0, 0, BILD / q, BILD / q); renderer.render(atelier, linse);
      c = document.createElement('canvas'); c.width = c.height = BILD; c.getContext('2d').drawImage(canvas, 0, canvas.height - BILD, BILD, BILD, 0, 0, BILD, BILD);
      renderer.setScissorTest(alt); renderer.setViewport(sicht); atelier.remove(m); zieheAn(m, [0, 0, 0, 0, 0, 0]); m.userData.eigen.forEach(x => x.dispose()); m.userData.haut.dispose(); if (bilder.size > 160) bilder.clear(); bilder.set(k, c); b.getContext('2d').drawImage(c, 0, 0);
    }
  }
  return { ...gefuehle, kollege, gegner, anteil, zug, setzeKlasse: (liste, nr = 0) => { klasse = liste; rundennr = nr; }, portraet, wasserfarbe, baueFigur, gruppe: () => bruecke, seite: () => kamera.aspect, lage, sammler, netz, stoff, M, unsichtbar, schild, rundkasten, buehne, plattform: bauPlattform, setzeKamera: fn => { kameraFn = fn; }, weite, streue, sterne, erschuettere, figur, WASSER_Y, baueBruecke, beschrifte, faerbe, setzeGanz, scherben, platsch, konfetti, staub, belohne, federn, aufschrift, gleich, namen, publikum, hexText, kleineFigur: f => kleineFigur(f, sammler), zeigeDu: (an, hoch = 2.75) => { duPfeil.visible = an; duPfeil.position.y = hoch + (figur.userData.mehr || 0) * 0.8; }, rand: (o, u) => { oben = o; unten = u; }, zeichne, getroffen, aufBoden, zeigeMenue: m => { menue = m; feier = null; schnitt = true; }, zeigeZiel: z => { feier = z; } };
}

// Spielfigur: rundlicher Hüpfer mit Kamm, blickt nach -z
// Mitspieler für große Gruppen: gleiche Gestalt, aber aus nur fünf Netzen statt siebzehn
function kleineFigur(farbe, sammler, lebendig) {
  const t = kronkform(1), K = KRONKFARBEN, aussen = new THREE.Group(), seele = new THREE.Group(), g = new THREE.Group(), s = sammler(), haut = stoff(farbe, 0.5), rot = stoff(K.rot, 0.4); aussen.add(seele); seele.add(g); const o = lage(0, 0, 0);
  [[t.leib, farbe], [t.schopf, farbe], [t.schwanz, farbe], [t.bauch, K.weiss], ...(lebendig ? [] : [[t.augen, K.weiss], [t.pupillen, K.pupille]])].forEach(([geo, f]) => s.form(geo, f, o)); [['oben', 1], ['unten', -0.9]].forEach(([n, r]) => s.form(t[n].clone().rotateX(klappe(0.5) * r), K.rot, lage(...SCHNABEL[n])));
  const leib = s.netz(); leib.castShadow = true; g.add(leib);
  const gelenk = ([x, y, z], r, geo, mat) => { const a = new THREE.Group(); a.position.set(r * x, y, z); netz(geo, mat, 0, 0, 0, a).castShadow = false; g.add(a); return a; }, arme = [-1, 1].map(r => gelenk(SCHULTER, r, t.fluegel, haut)), beine = [-1, 1].map(r => gelenk(HUEFTE, r, t.bein, rot));
  const [augen, pupillen] = lebendig ? [netz(t.augen, stoff(K.weiss, 0.5), 0, 0, 0, g), netz(t.pupillen, stoff(K.pupille, 0.25), 0, 0, 0, g)] : []; if (augen) augen.castShadow = pupillen.castShadow = false;
  aussen.userData = { koerper: g, seele, augen, pupillen, stufe: 1, arme: w => { arme[0].rotation.z = -schwinge(w); arme[1].rotation.z = schwinge(w); }, beine: w => { beine[0].rotation.x = w; beine[1].rotation.x = -w; } }; aussen.userData.arme(0.3); return aussen;
}
