/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

const CACHE_NAME = 'attendra-cache-v2';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './css/variables.css',
  './css/base.css',
  './css/components.css',
  './css/pages.css',
  './js/app.js',
  './js/services/db.js',
  './js/services/storage.js',
  './js/services/export.js',
  './js/services/notifications.js',
  './js/utils/date.js',
  './js/utils/format.js',
  './js/utils/icons.js',
  './js/utils/toast.js',
  './js/utils/earnings.js',
  './js/components/bottomNav.js',
  './js/components/sheet.js',
  './js/components/attendanceEditor.js',
  './js/pages/onboarding.js',
  './js/pages/profile.js',
  './js/pages/dashboard.js',
  './js/pages/calendar.js',
  './js/pages/addAttendance.js',
  './js/pages/reports.js',
  './js/pages/settings.js',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

// Network-first for navigations (so users get fresh app shell when online),
// cache-first for everything else (fast, offline-friendly static assets).
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
    })
  );
});
