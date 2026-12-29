// 電波がない所でも開けるように、アプリのファイルを端末にしまっておく。
// ファイルを直したら VERSION を上げる(古いしまい場所は自動で消える)。
var VERSION = "v9";
var CACHE = "puzzle-" + VERSION;
var FILES = [
  "./", "index.html", "css/style.css", "manifest.webmanifest",
  "js/core.js", "js/figures.js", "js/ruby.js", "js/figures-kids.js", "js/figures-adult.js", "js/texts.js", "js/app.js",
  "js/types/logic.js", "js/types/fit.js", "js/types/count.js", "js/types/space.js",
  "js/types/numlogic.js", "js/types/shapes.js", "js/types/split.js", "js/types/rule.js", "js/types/steps.js", "js/types/low.js", "js/types/kinder.js", "js/types/adult.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("puzzle-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// つながっているときは新しいものを取りに行き、だめなら端末にしまったものを使う
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req, { cache: "no-cache" }).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match("index.html"); });
  }));
});
