var CACHE = "mamdouh-physics-v2";
var PREFIX = "mamdouh-physics-";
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
  "./img/g02.png",
  "./img/g04.png",
  "./img/g06.png",
  "./img/g11.png",
  "./img/g14.png",
  "./img/r37.png",
  "./img/r39.png",
  "./img/r40.png",
  "./img/r46.png",
  "./img/m01.png",
  "./img/w11.png",
  "./img/h03.png",
  "./img/r18.png",
  "./img/r23.png",
  "./img/r31.png",
  "./img/r34.png",
  "./img/r35.png",
  "./img/r42.png",
  "./img/r43.png",
  "./img/r44.png",
  "./img/r45.png",
  "./img/r48.png",
  "./img/r49.png",
  "./img/r50.png",
  "./img/r51.png",
  "./img/r52.png",
  "./img/m16.png",
  "./img/m19.png",
  "./img/m20.png",
  "./img/m21.png",
  "./img/m26.png",
  "./img/m35.png",
  "./img/m36.png",
  "./img/m38.png",
  "./img/w6.png",
  "./img/w9.png",
  "./img/w16.png",
  "./img/w20.png",
  "./img/w24.png",
  "./img/w33.png",
  "./img/w41.png",
  "./img/w69.png",
  "./img/w71.png",
  "./img/w72.png",
  "./img/w73.png",
  "./img/p27.png",
  "./img/p32.png",
  "./img/p34.png",
  "./img/p42.png",
  "./img/h21.png",
  "./img/h46.png"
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
