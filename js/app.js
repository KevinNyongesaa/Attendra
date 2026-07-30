/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Storage } from './services/storage.js';
import { renderBottomNav, hideBottomNav } from './components/bottomNav.js';
import { renderOnboarding } from './pages/onboarding.js';
import { renderProfileSetup, renderProfilePage, renderProfileEdit } from './pages/profile.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderCalendar } from './pages/calendar.js';
import { renderAddAttendance } from './pages/addAttendance.js';
import { renderReports } from './pages/reports.js';
import { renderEarnings } from './pages/earnings.js';
import { renderSettings, renderAbout } from './pages/settings.js';
import { startReminderWatcher } from './services/notifications.js';
import { initUpdateWatcher } from './components/updateBanner.js';
import { initInstallPrompt, maybeShowInstallPrompt } from './components/installPrompt.js';
import { maybeShowWhatsNew } from './components/whatsNewSheet.js';

const app = document.getElementById('app');

// The splash's CSS animation sequence (icon fade+scale, pulse, checkmark
// glow, name, tagline) takes roughly this long to read as a complete,
// unhurried moment. If the app is ready before this, we still wait out the
// remainder — but never force the full experience beyond it "just because";
// per the brief, an already-loaded app should feel shortened, not padded.
const SPLASH_MIN_MS = 900;
const splashStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

const FULL_PAGE_ROUTES = new Set(['onboarding', 'profile-setup', 'profile-edit', 'settings', 'about']);

/** Navigate to a route, optionally with query params, e.g. navigate('profile-edit', { focus: 'shift-templates' }) */
function navigate(route, params) {
  const query = params ? '?' + new URLSearchParams(params).toString() : '';
  location.hash = `#/${route}${query}`;
}

export function applyTheme() {
  const { theme } = Storage.getSettings();
  document.documentElement.setAttribute('data-theme', theme);
}

function hideSplash() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const elapsed = now - splashStart;
  const remaining = Math.max(0, SPLASH_MIN_MS - elapsed);
  setTimeout(() => {
    splash.classList.add('is-hidden');
    setTimeout(() => splash.remove(), 400);
  }, remaining);
}

async function router() {
  const rawHash = location.hash.replace('#/', '') || '';
  const [hash, queryString] = rawHash.split('?');
  const params = new URLSearchParams(queryString || '');

  // Gate: onboarding first, then profile creation, before any tab is reachable.
  if (!Storage.isOnboarded() && hash !== 'onboarding') {
    location.hash = '#/onboarding';
    return;
  }
  if (Storage.isOnboarded() && !Storage.hasProfile() && hash !== 'profile-setup' && hash !== 'onboarding') {
    location.hash = '#/profile-setup';
    return;
  }

  const route = hash || 'dashboard';
  app.classList.remove('page-enter');
  void app.offsetWidth;
  app.classList.add('page-enter');

  if (FULL_PAGE_ROUTES.has(route)) {
    hideBottomNav();
  }

  switch (route) {
    case 'onboarding':
      hideBottomNav();
      renderOnboarding(app, {
        onFinish: () => { Storage.setOnboarded(true); navigate('profile-setup'); }
      });
      break;
    case 'profile-setup':
      hideBottomNav();
      renderProfileSetup(app, { onDone: () => navigate('dashboard') });
      break;
    case 'profile-edit':
      renderProfileEdit(app, { navigate, focus: params.get('focus') });
      break;
    case 'dashboard':
      renderBottomNav('dashboard');
      renderDashboard(app, { navigate });
      maybeShowInstallPrompt();
      break;
    case 'calendar':
      renderBottomNav('calendar');
      renderCalendar(app, { navigate });
      break;
    case 'add':
      renderBottomNav('add');
      renderAddAttendance(app, { navigate });
      break;
    case 'reports':
      renderBottomNav('reports');
      renderReports(app, { navigate });
      break;
    case 'earnings':
      renderBottomNav('earnings');
      renderEarnings(app, { navigate });
      break;
    case 'profile':
      renderBottomNav('profile');
      renderProfilePage(app, { navigate });
      break;
    case 'settings':
      renderSettings(app, { navigate });
      break;
    case 'about':
      renderAbout(app, { navigate });
      break;
    default:
      renderBottomNav('dashboard');
      renderDashboard(app, { navigate });
  }

  hideSplash();
}

function init() {
  applyTheme();
  window.addEventListener('hashchange', router);
  router();

  if (Storage.getSettings().remindersEnabled && 'Notification' in window && Notification.permission === 'granted') {
    startReminderWatcher();
  }

  initUpdateWatcher();
  initInstallPrompt();

  if (Storage.isOnboarded() && Storage.hasProfile()) {
    maybeShowWhatsNew();
  }
}

document.addEventListener('DOMContentLoaded', init);

// Safety net: if DOMContentLoaded already fired (e.g. module loaded late), init immediately.
if (document.readyState !== 'loading') {
  init();
}
