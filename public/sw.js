// Minimal service worker: makes the app installable and shows the cached
// shell when offline. API calls always go to the network.
const CACHE = "intuition-v3";
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Network first, so updates show up right away; cache as offline fallback
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("/")))
  );
});

// Web Push (Browser agent): a szerver adat nelkul csenget, mi itt olvassuk ki, melyik kereses lett kesz.
// Az ertesites az app ikonjaval jelenik meg; kattintasra a Web search modul nyilik (#dd-web).
self.addEventListener("push", (e) => {
  e.waitUntil((async () => {
    let cim = "Kész a keresés", szoveg = "A Web search modulban látod az eredményt.", tag = "kereses";
    try {
      const r = await fetch("/api/dd/kereses", { credentials: "same-origin", cache: "no-store" });
      const k = (await r.json()).keresesek.find((x) => x.allapot === "kesz" || x.allapot === "hiba");
      if (k) { cim = k.allapot === "kesz" ? "Kész a keresés" : "A keresés nem sikerült"; szoveg = k.kerdes; tag = `kereses-${k.id}`; }
    } catch { /* nincs belepve: az alap szoveg marad */ }
    await self.registration.showNotification(cim, { body: szoveg, tag, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url: "/#dd-web" } });
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/#dd-web";
  e.waitUntil((async () => {
    const ablakok = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of ablakok) if (new URL(c.url).origin === location.origin) { await c.focus(); c.postMessage({ nyisd: "web" }); return; }
    await self.clients.openWindow(url);
  })());
});
