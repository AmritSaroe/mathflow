const version = "mathflow-ns-1";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll([
          "./",
          "index.html",
          "app.js",
          "engine.js",
          "style.css",
          "art.svg",
          "dm.ttf",
        ]),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("mathflow-ns-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      ),
  );
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(version)
        .then(
          async (cache) =>
            (await cache.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
};
