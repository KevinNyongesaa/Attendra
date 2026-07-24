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
import { renderSettings, renderAbout } from './pages/settings.js';
import { startReminderWatcher } from './services/notifications.js';

const app = document.getElementById('app');

const FULL_PAGE_ROUTES = new Set(['onboarding', 'profile-setup', 'profile-edit', 'settings', 'about']);

function navigate(route) {
  location.hash = `#/${route}`;
}

export function applyTheme() {
  const { theme } = Storage.getSettings();
  document.documentElement.setAttribute('data-theme', theme);
}

function hideSplash() {
  const splash = document.getElementById('splash');
  if (splash) {
    splash.classList.add('is-hidden');
    setTimeout(() => splash.remove(), 400);
  }
}

async function router() {
  const hash = location.hash.replace('#/', '') || '';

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
      renderProfileEdit(app, { navigate });
      break;
    case 'dashboard':
      renderBottomNav('dashboard');
      renderDashboard(app, { navigate });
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

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', init);

// Safety net: if DOMContentLoaded already fired (e.g. module loaded late), init immediately.
if (document.readyState !== 'loading') {
  init();
}
