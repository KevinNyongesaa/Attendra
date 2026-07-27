/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';
import { showTopBanner } from './topBanner.js';

/**
 * Registers the service worker and shows a "New version available — tap to
 * refresh" banner when an update has installed and is ready to take over.
 * The current page keeps running the old code until the user reloads —
 * this just makes that moment visible instead of silent.
 */
export function initUpdateWatcher() {
  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker.register('./service-worker.js').then((registration) => {
    // A worker may already be waiting from a previous visit.
    if (registration.waiting && navigator.serviceWorker.controller) {
      announceUpdate();
    }

    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (!newWorker) return;
      newWorker.addEventListener('statechange', () => {
        // 'installed' + an existing controller means this is a genuine
        // update, not the very first install on this device.
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          announceUpdate();
        }
      });
    });
  }).catch(() => {});
}

function announceUpdate() {
  showTopBanner({
    icon: Icon.refresh,
    message: 'A new version of Attendra is ready.',
    actionLabel: 'Refresh',
    onAction: () => window.location.reload(),
    dismissible: true
  });
}
