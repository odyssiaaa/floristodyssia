/**
 * Florist Odyssia — Lightweight Network-First Service Worker
 * Ensures fresh Vercel deployments always arrive while keeping core atelier assets installable & fast.
 */
"use strict";

const CACHE_NAME = "fo-atelier-v20261259";
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/style.css",
  "/app.js",
  "/flowers.js",
  "/audio.js",
  "/qr.js",
  "/presets.json",
  "/manifest.webmanifest",
  "/Logo%20floristodyssia.png",
  "/stemp%20floristodyssia.png",
  "/BACKGROUND%20DESK%20Gothic%20Moonlit%20Rose%20Romance.png",
  "/BACKGROUND%20MOBILE%20Moonlit%20Gothic%20Rose%20Romance.png",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((url) =>
          cache.add(url).catch(() => {})
        )
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("fo-atelier-") && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (!req || req.method !== "GET") return;
  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_vercel/")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          if (req.mode === "navigate") return caches.match("/index.html");
          return new Response("Offline", { status: 503, statusText: "Offline" });
        })
      )
  );
});
