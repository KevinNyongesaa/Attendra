/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';
import { Storage } from '../services/storage.js';

let deferredPrompt = null;

/**
 * Listens for the browser's install-eligibility signal and shows a custom
 * "Install Attendra?" dialog the first time it's available. Only ever
 * shown once per device — the browser's own event only fires when the PWA
 * meets installability criteria, so this can't force an install prompt
 * that the browser wouldn't otherwise offer. Chromium-based browsers
 * (Chrome, Edge) support this; Safari/iOS does not expose this event at
 * all, so the popup simply never appears there.
 */
export function initInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(maybeShowInstallPrompt, 1200);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
  });
}

/**
 * Attempts to show the dialog now — no-ops if there's nothing to show,
 * it's already been shown, or the user hasn't finished onboarding yet
 * (so it never competes with the onboarding/profile-setup flow).
 */
export function maybeShowInstallPrompt() {
  if (!deferredPrompt || Storage.hasSeenInstallPrompt()) return;
  if (!Storage.isOnboarded() || !Storage.hasProfile()) return;
  showInstallDialog();
}

function showInstallDialog() {
  if (!deferredPrompt || Storage.hasSeenInstallPrompt()) return;
  Storage.setInstallPromptShown();

  const backdrop = document.createElement('div');
  backdrop.className = 'dialog-backdrop';
  backdrop.innerHTML = `
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="install-dlg-title">
      <div style="display:flex;justify-content:center;margin-bottom:14px;">
        <div class="install-dialog__icon">${Icon.logo}</div>
      </div>
      <h3 id="install-dlg-title" style="text-align:center;">Install Attendra?</h3>
      <p style="margin-top:8px;color:var(--ink-soft);font-size:14px;text-align:center;">
        Add it to your home screen for one-tap access and full offline use — no app store needed.
      </p>
      <div class="dialog__actions">
        <button class="btn btn-ghost" data-action="later">Not Now</button>
        <button class="btn btn-primary" data-action="install">Install Now</button>
      </div>
    </div>`;
  document.body.appendChild(backdrop);
  requestAnimationFrame(() => backdrop.classList.add('is-open'));

  function close() {
    backdrop.classList.remove('is-open');
    setTimeout(() => backdrop.remove(), 220);
  }

  backdrop.addEventListener('click', async (e) => {
    if (e.target === backdrop) { close(); return; }
    const action = e.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'install' && deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
    }
    close();
  });
}
