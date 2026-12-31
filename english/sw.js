var CACHE = "mamdouh-english-v12";
var PREFIX = "mamdouh-english-";
var PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./questions.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable.png",
  "./icons/apple-touch-icon.png",
  "./fonts/plex-sans-400.woff2",
  "./fonts/plex-sans-600.woff2",
  "./fonts/plex-sans-700.woff2",
  "./fonts/plex-ar-400.woff2",
  "./fonts/plex-ar-600.woff2",
  "./fonts/syne-800.woff2",
  "./fonts/kufi-800.woff2",
  "./fonts/montserrat-800.woff2"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(PRECACHE);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.indexOf(PREFIX) === 0 && key !== CACHE;
    }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var scope = new URL(self.registration.scope);
  var url = new URL(event.request.url);
  if (url.origin !== scope.origin || url.pathname.indexOf(scope.pathname) !== 0) return;
  event.respondWith(caches.match(event.request).then(function (cached) {
    if (cached) return cached;
    return fetch(event.request).then(function (response) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
      return response;
    }).catch(function () {
      return caches.match("./index.html");
    });
  }));
});
