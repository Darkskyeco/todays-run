const CACHE = "our-dark-sky-holiday-v20261219d";

const PRECACHE = [
  "/todays-run/",
  "/todays-run/favicon.ico",
  "/todays-run/brand/mark-square.png",
  "/todays-run/brand/wordmark.png",
  "/todays-run/photos/milky-way.jpg",
  "/todays-run/photos/warrumbungle-road.jpg",
  "/todays-run/photos/turnoff-signs.jpg",
  "/todays-run/photos/turnoff-signs-2.jpg",
  "/todays-run/photos/map-getting-here.jpg",
  "/todays-run/photos/map-lodges.jpg",
  "/todays-run/photos/map-observatory.jpg",
  "/todays-run/photos/map-estate.jpg",
  "/todays-run/photos/map-banksia.jpg",
  "/todays-run/photos/map-grevillea.jpg",
  "/todays-run/fonts/figtree-400.woff2",
  "/todays-run/fonts/fraunces-500.woff2",
  "/todays-run/icons/apple-touch-icon.png",
  "/todays-run/icons/icon-192.png",
  "/todays-run/icons/icon-512.png",
  "/todays-run/icons/icon-maskable-512.png",
  "/todays-run/icons/favicon-32.png",
  "/todays-run/icons/favicon-48.png",
  "/todays-run/manifest.webmanifest",
  "/todays-run/install-app.js",
];

function isShellAsset(url) {
  const path = url.pathname;
  return (
    path.startsWith("/todays-run/photos/") ||
    path.startsWith("/todays-run/brand/") ||
    path.startsWith("/todays-run/fonts/") ||
    /\.(png|jpe?g|webp|svg|woff2)$/i.test(path)
  );
}

function assetPathsFromHtml(html) {
  var urls = [];
  var re = /(?:src|href)="(\/todays-run\/assets\/[^"]+)"/g;
  var match;
  while ((match = re.exec(html))) {
    if (urls.indexOf(match[1]) === -1) urls.push(match[1]);
  }
  return urls;
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        PRECACHE.map(function (url) {
          return cache.add(url).catch(function () {});
        }),
      ).then(function () {
        return cache.match("/todays-run/").then(function (res) {
          if (!res) return;
          return res.text().then(function (html) {
            return Promise.all(
              assetPathsFromHtml(html).map(function (url) {
                return cache.add(url).catch(function () {});
              }),
            );
          });
        });
      });
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key !== CACHE;
          })
          .map(function (key) {
            return caches.delete(key);
          }),
      );
    }),
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/@") || url.pathname === "/todays-run/sw.js") return;

  if (isShellAsset(url)) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return res;
        });
      }),
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) return cached;
          if (req.mode === "navigate") return caches.match("/todays-run/");
          return new Response("Offline", { status: 503, statusText: "Offline" });
        });
      }),
  );
});
