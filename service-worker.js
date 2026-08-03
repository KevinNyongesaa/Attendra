/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

const CACHE_NAME = 'attendra-cache-v10';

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
  './js/services/pdfReport.js',
  './js/utils/date.js',
  './js/utils/format.js',
  './js/utils/icons.js',
  './js/utils/toast.js',
  './js/utils/earnings.js',
  './js/utils/whatsNew.js',
  './js/utils/attendanceSearch.js',
  './js/utils/animateNumber.js',
  './js/utils/haptics.js',
  './js/components/bottomNav.js',
  './js/components/sheet.js',
  './js/components/attendanceEditor.js',
  './js/components/topBanner.js',
  './js/components/updateBanner.js',
  './js/components/installPrompt.js',
  './js/components/whatsNewSheet.js',
  './js/components/ripple.js',
  './js/pages/onboarding.js',
  './js/pages/profile.js',
  './js/pages/dashboard.js',
  './js/pages/calendar.js',
  './js/pages/addAttendance.js',
  './js/pages/reports.js',
  './js/pages/earnings.js',
  './js/pages/settings.js',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png'
];

// External libraries (PDF generation) are cached best-effort and separately
// from the core app shell — if the CDN is unreachable at install time, the
// app must still install and work offline; only the PDF feature would be
// affected until the library is successfully fetched once.
const EXTERNAL_URLS = [
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() =>
        caches.open(CACHE_NAME).then((cache) =>
          Promise.all(EXTERNAL_URLS.map((url) =>
            cache.add(url).catch(() => {
              // Non-fatal: PDF export just won't work offline until this
              // succeeds on a later, connected load.
            })
          ))
        )
      )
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
          if (response && response.status === 200 && (response.type === 'basic' || response.type === 'cors')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
    })
  );
});
