// Alles Sichtbare: Himmel, Wasser, Inseln, Brücke und Spielfigur. Keine Spielregeln.
import * as THREE from './vendor/three.module.js';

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

export function erstelleWelt(canvas) {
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
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t;
      void main(){
        vec2 p=w.xz*.38; p+=vec2(sin(p.y*1.3+t*.6),cos(p.x*1.1+t*.5))*.7;
        float l=abs(sin(p.x*1.2+t*.25)*cos(p.y*1.5-t*.2));
        float d=distance(w,cameraPosition);
        vec3 f=mix(vec3(.01,.30,.42),vec3(.03,.48,.55),smoothstep(.1,.9,l));
        f=mix(f,vec3(.55,.92,.90),smoothstep(.07,.0,l)*.5*smoothstep(90.,15.,d));
        f=mix(f,vec3(.61,.83,.79),smoothstep(40.,165.,d));
        gl_FragColor=vec4(f,1.);
        #include <colorspace_fragment>
      }`
  }));
  wasser.position.y = WASSER_Y; szene.add(wasser);

  // Inseln und Wolken am Rand
  const gras = stoff(0x4cc36b, 0.9), fels = stoff(0xc98b62, 0.9), stamm = stoff(0x9a5b3c, 0.9), laub = [stoff(0xff8fa8, 0.9), stoff(0x2fae7a, 0.9), stoff(0xffb347, 0.9)];
  const kugel = new THREE.IcosahedronGeometry(1, 2), wolkenstoff = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xbfd8e8, emissiveIntensity: 0.35 });
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(), seite = i % 2 ? 1 : -1, r = zufall(3.5, 7);
    netz(new THREE.CylinderGeometry(r, r * 0.96, 1.3, 18), gras, 0, 0.6, 0, g);
    netz(new THREE.CylinderGeometry(r * 0.95, r * 0.6, 6, 11), fels, 0, -3, 0, g);
    for (let b = 0; b < 3; b++) {
      const x = zufall(-r, r) * 0.55, z = zufall(-r, r) * 0.55, h = zufall(2, 4);
      netz(new THREE.CylinderGeometry(0.18, 0.3, h, 7), stamm, x, 1.2 + h / 2, z, g);
      netz(kugel, laub[(i + b) % 3], x, 1.6 + h, z, g).scale.set(1.5, 1.25, 1.5);
    }
    g.position.set(seite * zufall(17, 42), WASSER_Y + zufall(2, 6), 4 - i * 7.5);
    g.traverse(o => { o.castShadow = o.receiveShadow = false; });
    szene.add(g);
  }
  const wolken = new THREE.Group(); szene.add(wolken);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    [[0, 0, 2.6], [2.6, -0.5, 1.9], [-2.7, -0.6, 1.8], [4.5, -0.9, 1.1]].forEach(([x, y, r]) => { const m = new THREE.Mesh(kugel, wolkenstoff); m.position.set(x, y, 0); m.scale.set(r * 1.2, r * 0.8, r); g.add(m); });
    g.position.set((i % 2 ? 1 : -1) * zufall(16, 60), zufall(9, 19), -25 - i * 12);
    wolken.add(g);
  }

  const figur = baueFigur(FARBEN.orange); szene.add(figur);

  // ---- Brücke ----
  let bruecke = null, zuschauer = [], teilchen = [];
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
  const geo = {
    rahmen: rundkasten(PLATTE.b + 0.3, 0.34, PLATTE.t + 0.3), glas: new THREE.PlaneGeometry(PLATTE.b - 0.1, PLATTE.t - 0.1).rotateX(-Math.PI / 2),
    treffer: new THREE.BoxGeometry(3.75, 0.5, 3.9), insel: rundkasten(8.4, 1.1, 4.6, 0.8), stufe: rundkasten(7.4, 0.9, 3.8, 0.7),
    scherbe: new THREE.CircleGeometry(0.34, 3), tropfen: new THREE.SphereGeometry(0.16, 6, 5), wimpel: new THREE.CircleGeometry(0.42, 3).rotateZ(-Math.PI / 2)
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

  function bauPlattform(z, art) {
    const g = new THREE.Group(); g.position.z = z;
    netz(geo.insel, M.lila, 0, 0, 0, g);
    netz(geo.stufe, M.koralle, 0, -1.0, 0, g);
    [-3.9, 3.9].forEach(x => { netz(new THREE.CylinderGeometry(0.3, 0.3, 4, 14), M.weiss, x, 2, -1.3, g); netz(new THREE.SphereGeometry(0.42, 16, 12), M.gelb, x, 0.25, -1.3, g); });
    const farben = art === 'ziel' ? [M.gelb, M.weiss] : [M.koralle, M.weiss];
    for (let i = 0; i < 10; i++) {
      const b = netz(new THREE.TorusGeometry(3.9, 0.36, 12, 5, Math.PI / 10), farben[i % 2], 0, 3.9, -1.3, g); b.rotation.z = i * Math.PI / 10; b.castShadow = false;
    }
    bruecke.add(g);
    if (art === 'ziel') [[-2.6, FARBEN.lila], [2.6, FARBEN.gruen], [-1.2, FARBEN.koralle], [1.3, 0x2f9df0]].forEach(([x, f], i) => {
      const z2 = baueFigur(f); z2.position.set(x, 0, z - (i > 1 ? 1.1 : 0.2)); z2.rotation.y = Math.PI; z2.scale.setScalar(0.8); bruecke.add(z2); zuschauer.push(z2);
    });
  }
  function balken(z1, z2) {
    const l = z1 - z2, mitte = (z1 + z2) / 2;
    [-3.85, 0, 3.85].forEach(x => netz(new THREE.BoxGeometry(0.28, 0.3, l), M.koralle, x, -0.24, mitte, bruecke));
    [-4.5, 4.5].forEach((x, s) => {
      const n = Math.round(l / 1.15);
      for (let i = 0; i < n; i++) {
        const h = i / (n - 1) * 2 - 1, w = netz(geo.wimpel, beidseitig[(i + s) % 4], x, 1.1 + 1.5 * h * h, mitte + h * (l / 2 - 0.5), bruecke); w.rotation.y = Math.PI / 2; w.castShadow = false;
      }
    });
  }

  // abschnitte: [4, 4] = zwei Abschnitte mit je vier Reihen
  function baueBruecke(abschnitte) {
    if (bruecke) { szene.remove(bruecke); bruecke.traverse(o => { if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); }
    bruecke = new THREE.Group(); szene.add(bruecke); zuschauer = [];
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

  function streue(x, y, z, n, art) {
    for (let i = 0; i < n; i++) {
      const glas = art === 'glas', m = new THREE.Mesh(glas ? geo.scherbe : geo.tropfen, glas ? scherbenstoff : art === 'wasser' ? tropfenstoff : beidseitig[i % 4]);
      if (glas) m.position.set(x + zufall(-1.5, 1.5), y, z + zufall(-1.3, 1.3)); else m.position.set(x, y, z);
      if (art === 'konfetti') m.scale.set(1.2, 0.4, 1.2); else m.scale.setScalar(zufall(0.6, 1.7));
      m.userData = { v: glas ? new THREE.Vector3(zufall(-2, 2), zufall(-1, 3), zufall(-2, 2)) : new THREE.Vector3(zufall(-4, 4), zufall(6, 12), zufall(-4, 4)), d: new THREE.Vector3(zufall(-6, 6), zufall(-6, 6), 0), rest: 1.8 };
      szene.add(m); teilchen.push(m);
    }
  }
  const scherben = p => { p.rahmen.visible = p.glas.visible = false; streue(p.x, 0, p.z, 34, 'glas'); };
  const platsch = (x, z) => streue(x, WASSER_Y, z, 26, 'wasser');
  const konfetti = z => { streue(-3, 1, z, 30, 'konfetti'); streue(3, 1, z, 30, 'konfetti'); };

  // ---- Kamera und Bild ----
  const blick = new THREE.Vector3(0, 0, -6), ort = new THREE.Vector3(0, 7, 9);
  let rueck = 1, menue = true, schaerfe = 2, langsam = 0;
  function groesse() {
    const b = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, schaerfe)); renderer.setSize(b, h, false);
    kamera.aspect = b / h; kamera.fov = b > h ? 48 : 58; kamera.updateProjectionMatrix();
    rueck = Math.max(1, 0.98 / kamera.aspect); // im Hochformat weiter weg, damit beide Platten ins Bild passen
  }
  addEventListener('resize', groesse); groesse();

  function zeichne(dt, t) {
    // Ruckelt es länger (unter etwa 35 Bilder/s), wird die Auflösung schrittweise gesenkt
    if (dt < 0.1) langsam = dt > 0.028 ? langsam + 1 : Math.max(0, langsam - 1);
    if (langsam > 45 && schaerfe > 1) { schaerfe -= 0.25; langsam = 0; groesse(); }
    const f = figur.position, weich = 1 - Math.exp(-dt * 5);
    const zielOrt = menue ? new THREE.Vector3(6.2, 3.6, 9) : new THREE.Vector3(f.x * 0.35, 6.9 * rueck, f.z + 7.6 * rueck);
    const zielBlick = menue ? new THREE.Vector3(0.3, 1.6, -3) : new THREE.Vector3(f.x * 0.2, Math.max(-2.5, Math.min(0, f.y) * 0.4), f.z - 4.2);
    ort.lerp(zielOrt, weich); blick.lerp(zielBlick, weich);
    kamera.position.copy(ort); kamera.lookAt(blick);
    sonne.position.set(-9, 20, f.z + 7); sonne.target.position.set(0, 0, f.z - 6);
    wasser.material.uniforms.t.value = t; wasser.position.z = f.z - 60;
    wolken.position.z = f.z * 0.8;
    zuschauer.forEach((z, i) => { z.position.y = Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 0.5; z.userData.arme(2.6); });
    teilchen = teilchen.filter(m => {
      const u = m.userData; u.rest -= dt; u.v.y -= 16 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.d.x * dt; m.rotation.y += u.d.y * dt;
      if (u.rest <= 0) szene.remove(m);
      return u.rest > 0;
    });
    renderer.render(szene, kamera);
  }

  const strahl = new THREE.Raycaster();
  function getroffen(x, y, platten) {
    const r = canvas.getBoundingClientRect();
    strahl.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), kamera);
    const t = strahl.intersectObjects(platten.map(p => p.treffer), false)[0];
    return t ? platten.findIndex(p => p.treffer === t.object) : -1;
  }
  return { figur, WASSER_Y, baueBruecke, beschrifte, faerbe, setzeGanz, scherben, platsch, konfetti, zeichne, getroffen, zeigeMenue: m => { menue = m; } };
}

// Spielfigur: rundlicher Hüpfer mit Kamm, blickt nach -z
function baueFigur(farbe) {
  const aussen = new THREE.Group(), g = new THREE.Group(), haut = stoff(farbe, 0.4); aussen.add(g);
  netz(new THREE.CapsuleGeometry(0.52, 0.6, 8, 20), haut, 0, 1.06, 0, g);
  const gesicht = netz(new THREE.SphereGeometry(0.4, 20, 14), M.weiss, 0, 1.38, -0.24, g); gesicht.scale.set(1, 0.72, 0.85);
  [-0.15, 0.15].forEach(x => { netz(new THREE.SphereGeometry(0.075, 10, 8), M.tinte, x, 1.42, -0.55, g).scale.y = 1.6; });
  for (let i = 0; i < 4; i++) netz(new THREE.SphereGeometry(0.17 - i * 0.018, 12, 10), M.gelb, 0, 1.9 - i * 0.16, -0.08 + i * 0.17 + (i > 1 ? 0.03 : 0), g);
  const gurt = netz(new THREE.TorusGeometry(0.52, 0.085, 8, 28), M.weiss, 0, 0.82, 0, g); gurt.rotation.x = Math.PI / 2;
  const arme = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.5, 1.18, 0); netz(new THREE.CapsuleGeometry(0.14, 0.34, 6, 12), haut, s * 0.08, -0.24, 0, a); g.add(a); a.userData.s = s; return a; });
  const beine = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * 0.24, 0.46, 0); netz(new THREE.CapsuleGeometry(0.16, 0.16, 6, 12), haut, 0, -0.18, 0, b); g.add(b); return b; });
  aussen.userData = {
    koerper: g,
    arme: w => arme.forEach(a => { a.rotation.z = a.userData.s * w; }),
    beine: w => { beine[0].rotation.x = w; beine[1].rotation.x = -w; }
  };
  aussen.userData.arme(0.3);
  return aussen;
}
