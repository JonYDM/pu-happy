/* Service worker de Pu.
   - La app (HTML, CSS, JS, fotos, Ã­conos) se guarda al instalar y abre desde cachÃ©.
   - Se actualiza en segundo plano: sube VERSION cuando cambies algo.
   - Spotify NO se guarda: es un iframe de otro dominio y necesita internet. */

const VERSION = "pu-v13";
const FONT_CACHE = "pu-fonts-v1";

const PRECACHE = [
  "./",
  "index.html",
  "style.css",
  "script.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "img/pu2.jpg", "img/pu3.jpg", "img/pu4.jpg", "img/pu5.jpg",
  "img/pu6.jpg", "img/pu7.jpg", "img/pu8.jpg", "img/pu9.jpg",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fuentes de Google: cachÃ© con actualizaciÃ³n en segundo plano
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(FONT_CACHE).then(async cache => {
        const hit = await cache.match(req);
        const net = fetch(req).then(res => { cache.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // Todo lo demÃ¡s de otro dominio (Spotify, etc.) pasa directo a la red
  if (url.origin !== self.location.origin) return;

  // Mismo dominio: cachÃ© primero, y se refresca en segundo plano
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const refresh = fetch(req).then(res => {
        if (res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => null);
      if (hit) { e.waitUntil(refresh); return hit; }
      const res = await refresh;
      if (res) return res;
      // Sin red y sin cachÃ©: devuelve la pÃ¡gina principal si era una navegaciÃ³n
      if (req.mode === "navigate") return cache.match("index.html");
      return new Response("", { status: 504 });
    })
  );
});
