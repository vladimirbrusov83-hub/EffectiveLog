/* Effective Log service worker — the whole app, stored on the phone.

   The training data already lives on the phone (IndexedDB), so once the app's
   own files are here too it works with no signal at all — a basement gym is
   fine. Unlike IronLogWeb, caching pages is safe now: a page is an empty shell
   that reads the database on the phone, never a copy of the data.

   `npm run build` rewrites out/sw.js from this file (scripts/build-sw.mjs),
   filling in PRECACHE with every file in the build and VERSION with a hash of
   them. A new build therefore means a new sw.js; the browser installs it in the
   background and the page offers "New version — reload" (components/sw-register.tsx).
   Nothing reloads by itself, so a set being typed is never thrown away. */
const VERSION = "dev";
const PRECACHE = [];
const CACHE = `effective-log-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith("effective-log-") && k !== CACHE).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

/* Every address that carries an id (/log/?s=…) is the same page with a
   different query string, so the query is ignored when looking a page up. */
async function fromCache(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  const page = request.mode === "navigate" || url.pathname.endsWith(".txt");
  const hit = await cache.match(request, { ignoreSearch: page });
  if (hit) return hit;
  if (request.mode === "navigate") {
    const dir = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
    const shell = await cache.match(dir);
    if (shell) return shell;
  }
  try {
    return await fetch(request);
  } catch (err) {
    if (request.mode === "navigate") {
      const home = await cache.match("/");
      if (home) return home;
    }
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (PRECACHE.length === 0) return; // an unbuilt copy: stay out of the way
  event.respondWith(fromCache(request));
});
