// Zwischenspeicher auf dem Gerät: Nach dem ersten Besuch kommen alle Spieldateien von hier. Gefragt wird nur noch, ob es eine neue Seite oder neue Aufgaben gibt.
// Ist GitHub überlastet oder das WLAN weg, startet das Spiel mit dem letzten bekannten Stand.
const LAGER = 'kronk-1';
const fest = u => /[?&][vpm]=/.test(u.search), frisch = u => u.pathname === new URL(registration.scope).pathname || /\/(index\.html|inhalte\/aufgaben\.json)$/.test(u.pathname);
const schluessel = u => frisch(u) ? u.origin + u.pathname.replace(/index\.html$/, '') : u.href;
const seiteVon = async () => Date.parse((await (await caches.open(LAGER)).match(registration.scope))?.headers.get('last-modified')) || 0; // wann zuletzt hochgeladen wurde
async function lege(u, antwort) {
  const c = await caches.open(LAGER);
  if (fest(u)) { // Direkt nach einem Hochladen kann noch eine alte Datei kommen. Die wird benutzt, aber nicht behalten
    const von = Date.parse(antwort.headers.get('last-modified')) || Infinity; if (von < await seiteVon() - 60000) return;
    for (const k of await c.keys()) { const a = new URL(k.url); if (a.pathname === u.pathname && a.href !== schluessel(u)) await c.delete(k); }
  }
  await c.put(schluessel(u), antwort);
}
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('kronk-') && n !== LAGER) await caches.delete(n); await clients.claim(); })()));
// Die Seite nennt nach dem ersten Start ihre Dateien. Sie liegen dann noch im Browser und werden nicht noch einmal übertragen
addEventListener('message', e => e.waitUntil((async () => {
  const c = await caches.open(LAGER); for (const href of e.data?.dateien || []) { const u = new URL(href); if (u.origin !== location.origin || !fest(u) && !frisch(u) || await c.match(schluessel(u))) continue; try { const a = await fetch(href, { cache: 'force-cache' }); if (a.ok) await lege(u, a); } catch { /* beim nächsten Besuch */ } }
})()));
async function erstNetz(e, u) {
  const alt = await (await caches.open(LAGER)).match(schluessel(u));
  const netz = fetch(u.href, { cache: 'no-cache' }).then(a => { if (a.ok) { const k = a.clone(); e.waitUntil(lege(u, k)); } return a; });
  if (!alt) return netz;
  const bald = new Promise(f => setTimeout(f, 4000)); const a = await Promise.race([netz.catch(() => null), bald]); netz.catch(() => {}); return a?.ok ? a : alt;
}
async function erstLager(e, u) { const alt = await (await caches.open(LAGER)).match(schluessel(u)); if (alt) return alt; const a = await fetch(e.request); if (a.ok) e.waitUntil(lege(u, a.clone())); return a; }
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; if (frisch(u)) e.respondWith(erstNetz(e, u)); else if (fest(u)) e.respondWith(erstLager(e, u)); });
