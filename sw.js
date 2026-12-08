const CACHE_NAME = "typing-jobs-pwa-v2.01";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./app.js",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Firebase বা বাইরের লাইভ RSS/API রিকোয়েস্ট ক্যাশ না করে নেটওয়ার্কে পাঠানো
  if (
    url.hostname.includes("firebasedatabase.app") ||
    url.hostname.includes("rss2json.com") ||
    url.hostname.includes("allorigins.win") ||
    url.hostname.includes("prothomalo.com") ||
    url.hostname.includes("thedailystar.net")
  ) {
    return;
  }

  // HTML নেভিগেশনের জন্য Network-first, অফলাইনে index.html fallback
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // স্ট্যাটিক ফাইল ও আইকনের জন্য Cache-first + ব্যাকগ্রাউন্ড আপডেট
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});
