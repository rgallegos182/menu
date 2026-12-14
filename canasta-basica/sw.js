/* Smart Groceries SV — Service worker: guarda la app para abrirla sin conexión. */
var CACHE = "sg-v3";
var FILES = [
  "./", "index.html", "css/styles.css", "manifest.webmanifest",
  "js/icons.js", "js/data.js", "js/planner.js", "js/recipes.js", "js/app.js", "js/pwa.js",
  "js/vendor/jspdf.umd.min.js", "js/vendor/jspdf.plugin.autotable.min.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Archivos propios: primero la red (para recibir precios nuevos), y la copia guardada si no hay conexión.
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (r) { return r || caches.match("index.html"); });
    })
  );
});
