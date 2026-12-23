// Cache básico para que Way App abra rápido y funcione sin señal.
const CACHE = "wayapp-v21";
const SHELL = ["/", "/index.html", "/app.js?v=21", "/gym-data.js?v=21", "/i18n.js?v=21", "/finanzas.js?v=21", "/ux.js?v=21", "/ui.js?v=21", "/pro.css?v=21", "/modules/ingles.js?v=21", "/modules/ingles-data.js?v=21", "/modules/gimnasio.js?v=21", "/modules/gym3d.js?v=21", "/modules/calendario.js?v=21", "/modules/calendario.css?v=21", "/modules/cal-texto.js?v=21", "/modules/cal-puente.js?v=21", "/manifest.webmanifest", "/trabajo/", "/trabajo/index.html", "/way-192.png", "/way-512.png", "/trabajo/plan.js?v=2", "/trabajo/presentar.js?v=2", "/trabajo/presentar.css?v=1"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Primero la red (para recibir cambios); sin señal usa la copia guardada.
    e.respondWith(fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req).then(r => r || caches.match(url.pathname.startsWith("/trabajo") ? "/trabajo/index.html" : "/index.html"))));
  } else if (url.hostname === "www.gstatic.com") {
    // Librerías de Firebase: copia guardada primero.
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
  }
});
