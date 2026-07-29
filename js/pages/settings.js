/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Storage } from '../services/storage.js';
import { AttendanceDB } from '../services/db.js';
import { Icon } from '../utils/icons.js';
import { exportCSV, exportJSONBackup, importJSONBackup } from '../services/export.js';
import { showToast, confirmDialog } from '../utils/toast.js';
import { requestPermission, startReminderWatcher, stopReminderWatcher } from '../services/notifications.js';
import { openSheet, closeSheet } from '../components/sheet.js';
import { applyTheme } from '../app.js';

export function renderSettings(root, { navigate }) {
  const settings = Storage.getSettings();

  root.innerHTML = `
    <div class="topbar">
      <button class="icon-btn" id="st-back" aria-label="Back">${Icon.chevronLeft}</button>
      <div class="topbar__title"><h1>Settings</h1></div>
      <span style="width:40px"></span>
    </div>

    <div class="settings-group-title">Appearance</div>
    <div class="settings-list card" style="margin:0 20px;">
      <div class="settings-item">
        <div class="settings-item__icon">${Icon.palette}</div>
        <div class="settings-item__text"><div class="settings-item__title">Theme</div><div class="settings-item__sub">Light, dark, or match system</div></div>
      </div>
      <div class="segmented" style="margin:4px 0 6px;">
        <button data-theme-opt="light" class="${settings.theme === 'light' ? 'is-active' : ''}">${Icon.sun} Light</button>
        <button data-theme-opt="dark" class="${settings.theme === 'dark' ? 'is-active' : ''}">${Icon.moon} Dark</button>
        <button data-theme-opt="system" class="${settings.theme === 'system' ? 'is-active' : ''}">Auto</button>
      </div>
    </div>

    <div class="settings-group-title">Reminders</div>
    <div class="settings-list card" style="margin:0 20px;">
      <div class="settings-item">
        <div class="settings-item__icon">${Icon.bell}</div>
        <div class="settings-item__text"><div class="settings-item__title">Daily Reminder</div><div class="settings-item__sub">Nudge me if I forget to log attendance</div></div>
        <label class="switch">
          <input type="checkbox" id="st-reminder-toggle" ${settings.remindersEnabled ? 'checked' : ''}>
          <span class="switch__track"></span><span class="switch__thumb"></span>
        </label>
      </div>
      <div class="settings-item" id="st-reminder-time-row" style="display:${settings.remindersEnabled ? 'flex' : 'none'};">
        <div class="settings-item__icon">${Icon.clock}</div>
        <div class="settings-item__text"><div class="settings-item__title">Reminder Time</div></div>
        <input type="time" id="st-reminder-time" value="${settings.reminderTime}" style="width:120px;">
      </div>
    </div>

    <div class="settings-group-title">Data</div>
    <div class="settings-list card" style="margin:0 20px;">
      <button class="settings-item" style="width:100%;text-align:left;" id="st-export-csv">
        <div class="settings-item__icon">${Icon.download}</div>
        <div class="settings-item__text"><div class="settings-item__title">Download Spreadsheet (CSV)</div></div>
        ${Icon.chevronRight}
      </button>
      <button class="settings-item" style="width:100%;text-align:left;" id="st-export-json">
        <div class="settings-item__icon">${Icon.download}</div>
        <div class="settings-item__text"><div class="settings-item__title">Download Backup</div><div class="settings-item__sub">Save a full copy of your data</div></div>
        ${Icon.chevronRight}
      </button>
      <button class="settings-item" style="width:100%;text-align:left;" id="st-import-json">
        <div class="settings-item__icon">${Icon.upload}</div>
        <div class="settings-item__text"><div class="settings-item__title">Restore Backup</div><div class="settings-item__sub">Load data from a backup file</div></div>
        ${Icon.chevronRight}
      </button>
      <input type="file" id="st-import-file" accept="application/json" class="visually-hidden">
      <button class="settings-item" style="width:100%;text-align:left;" id="st-reset">
        <div class="settings-item__icon" style="background:var(--color-danger-light);color:var(--color-danger-ink);">${Icon.trash}</div>
        <div class="settings-item__text"><div class="settings-item__title" style="color:var(--color-danger-ink);">Reset All Data</div></div>
      </button>
    </div>

    <div class="settings-group-title">Help</div>
    <div class="settings-list card" style="margin:0 20px;">
      <button class="settings-item" style="width:100%;text-align:left;" id="st-report-problem">
        <div class="settings-item__icon">${Icon.bell}</div>
        <div class="settings-item__text"><div class="settings-item__title">Report a Problem</div><div class="settings-item__sub">Email or call the developer</div></div>
        ${Icon.chevronRight}
      </button>
      <button class="settings-item" style="width:100%;text-align:left;" id="st-onboarding">
        <div class="settings-item__icon">${Icon.info}</div>
        <div class="settings-item__text"><div class="settings-item__title">View Onboarding Again</div></div>
        ${Icon.chevronRight}
      </button>
      <button class="settings-item" style="width:100%;text-align:left;" id="st-about">
        <div class="settings-item__icon">${Icon.logo}</div>
        <div class="settings-item__text"><div class="settings-item__title">About Attendra</div></div>
        ${Icon.chevronRight}
      </button>
    </div>
    <div style="height:20px;"></div>
  `;

  root.querySelector('#st-back').addEventListener('click', () => navigate('profile'));

  root.querySelectorAll('[data-theme-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Storage.saveSettings({ theme: btn.dataset.themeOpt });
      applyTheme();
      root.querySelectorAll('[data-theme-opt]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  const reminderToggle = root.querySelector('#st-reminder-toggle');
  const reminderTimeRow = root.querySelector('#st-reminder-time-row');
  reminderToggle.addEventListener('change', async () => {
    if (reminderToggle.checked) {
      const perm = await requestPermission();
      if (perm !== 'granted') {
        showToast('Enable notifications in your browser settings');
        reminderToggle.checked = false;
        return;
      }
      Storage.saveSettings({ remindersEnabled: true });
      startReminderWatcher();
      reminderTimeRow.style.display = 'flex';
    } else {
      Storage.saveSettings({ remindersEnabled: false });
      stopReminderWatcher();
      reminderTimeRow.style.display = 'none';
    }
  });
  root.querySelector('#st-reminder-time').addEventListener('change', (e) => {
    Storage.saveSettings({ reminderTime: e.target.value });
    showToast('Reminder time updated');
  });

  root.querySelector('#st-export-csv').addEventListener('click', async () => { await exportCSV(); showToast('Spreadsheet downloaded'); });
  root.querySelector('#st-export-json').addEventListener('click', async () => { await exportJSONBackup(); showToast('Backup downloaded'); });

  const fileInput = root.querySelector('#st-import-file');
  root.querySelector('#st-import-json').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
      const count = await importJSONBackup(file);
      showToast(`Restored ${count} records`);
    } catch (err) {
      showToast(err.message || 'Restore failed');
    }
    fileInput.value = '';
  });

  root.querySelector('#st-reset').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset all data?',
      message: 'This permanently deletes your profile, settings and attendance history from this device.',
      confirmLabel: 'Reset', danger: true
    });
    if (!ok) return;
    await AttendanceDB.clearAll();
    Storage.resetAll();
    showToast('All data cleared');
    location.hash = '#/';
    location.reload();
  });

  root.querySelector('#st-report-problem').addEventListener('click', () => openReportProblemSheet());

  root.querySelector('#st-onboarding').addEventListener('click', () => {
    Storage.setOnboarded(false);
    location.hash = '#/onboarding';
    location.reload();
  });

  root.querySelector('#st-about').addEventListener('click', () => navigate('about'));
}

function openReportProblemSheet() {
  const phone = '+254742828133';
  const sheet = openSheet({
    title: 'Report a Problem',
    bodyHTML: `
      <p style="color:var(--ink-soft);font-size:13.5px;margin-bottom:14px;">Describe what happened — this opens your email app addressed to the developer.</p>
      <div class="form-group">
        <label for="rp-desc">What went wrong?</label>
        <textarea id="rp-desc" rows="5" placeholder="e.g. The calendar didn't show my shift from yesterday..."></textarea>
      </div>
      <button type="button" class="btn btn-primary btn-block" id="rp-send" style="margin-top:8px;">Send via Email</button>
      <div style="display:flex;align-items:center;gap:10px;margin:16px 0;">
        <div style="flex:1;height:1px;background:var(--border);"></div>
        <span style="color:var(--ink-faint);font-size:11.5px;">or</span>
        <div style="flex:1;height:1px;background:var(--border);"></div>
      </div>
      <a href="tel:${phone}" class="btn btn-secondary btn-block" style="text-decoration:none;">Call ${phone}</a>
    `
  });
  sheet.querySelector('#rp-send').addEventListener('click', () => {
    const desc = sheet.querySelector('#rp-desc').value.trim();
    const subject = encodeURIComponent('Attendra — Problem Report');
    const body = encodeURIComponent(desc || '(describe the issue here)');
    window.location.href = `mailto:nyongesa04@gmail.com?subject=${subject}&body=${body}`;
    closeSheet();
  });
}

export function renderAbout(root, { navigate }) {
  root.innerHTML = `
    <div class="topbar">
      <button class="icon-btn" id="ab-back" aria-label="Back">${Icon.chevronLeft}</button>
      <div class="topbar__title"><h1>About</h1></div>
      <span style="width:40px"></span>
    </div>
    <div class="profile-header">
      <div class="avatar" style="background:transparent;">${Icon.logo}</div>
      <h2>Attendra</h2>
      <p style="color:var(--ink-faint);margin-top:4px;">Your Work. Your Record.</p>
    </div>
    <div class="settings-list card" style="margin:0 20px;">
      <div class="settings-item"><div class="settings-item__text"><div class="settings-item__title">Version</div><div class="settings-item__sub">1.2.0</div></div></div>
      <div class="settings-item"><div class="settings-item__text"><div class="settings-item__title">Developer</div><div class="settings-item__sub">Kevin Nyongesa</div></div></div>
      <div class="settings-item"><div class="settings-item__text"><div class="settings-item__title">Copyright</div><div class="settings-item__sub">© 2026 Kevin Nyongesa. All Rights Reserved.</div></div></div>
    </div>
  `;
  root.querySelector('#ab-back').addEventListener('click', () => navigate('settings'));
}
