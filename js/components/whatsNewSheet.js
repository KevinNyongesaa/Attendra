/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { openSheet, closeSheet } from './sheet.js';
import { Storage } from '../services/storage.js';
import { APP_BUILD, getUnseenEntries } from '../utils/whatsNew.js';

/**
 * Shows a "What's New" sheet listing feature highlights the user hasn't
 * seen yet, based on an internal build counter (separate from the
 * user-facing version shown in Settings/About, which stays fixed).
 * Marks everything as seen once shown, whether or not this is the very
 * first launch (first-time users don't need a changelog for a blank slate).
 */
export function maybeShowWhatsNew() {
  const lastSeen = Storage.getLastSeenBuild();
  const isFirstLaunch = lastSeen === null;

  if (isFirstLaunch) {
    Storage.setLastSeenBuild(APP_BUILD);
    return;
  }

  const entries = getUnseenEntries(lastSeen);
  Storage.setLastSeenBuild(APP_BUILD);
  if (!entries.length) return;

  const bodyHTML = entries.map((entry) => `
    <div style="margin-bottom:18px;">
      <h3 style="font-size:15px;margin-bottom:8px;">${entry.title}</h3>
      <ul style="margin:0;padding-left:18px;color:var(--ink-soft);font-size:13.5px;line-height:1.6;">
        ${entry.bullets.map((b) => `<li>${b}</li>`).join('')}
      </ul>
    </div>
  `).join('');

  openSheet({
    title: "What's New",
    bodyHTML: `${bodyHTML}<button type="button" class="btn btn-primary btn-block" data-whats-new-close>Got it</button>`
  });

  // Wire the close button after the sheet is in the DOM.
  setTimeout(() => {
    const btn = document.querySelector('[data-whats-new-close]');
    if (btn) btn.addEventListener('click', closeSheet);
  }, 0);
}
