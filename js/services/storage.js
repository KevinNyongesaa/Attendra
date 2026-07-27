/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// Thin, defensive wrapper around localStorage for structured JSON values.

const KEYS = {
  PROFILE: 'attendra:profile',
  SETTINGS: 'attendra:settings',
  ONBOARDED: 'attendra:onboarded',
  LAST_BACKUP_AT: 'attendra:lastBackupAt',
  LAST_SEEN_BUILD: 'attendra:lastSeenBuild',
  INSTALL_PROMPT_SHOWN: 'attendra:installPromptShown'
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const DEFAULT_SETTINGS = {
  theme: 'system', // 'light' | 'dark' | 'system'
  currency: 'KES',
  earningsEnabled: false,
  remindersEnabled: false,
  reminderTime: '20:00',
  backupReminderSnoozedUntil: null
};

export const Storage = {
  KEYS,

  getProfile() {
    return read(KEYS.PROFILE, null);
  },
  saveProfile(profile) {
    return write(KEYS.PROFILE, profile);
  },
  hasProfile() {
    const p = read(KEYS.PROFILE, null);
    return !!(p && p.fullName);
  },

  getSettings() {
    return { ...DEFAULT_SETTINGS, ...read(KEYS.SETTINGS, {}) };
  },
  saveSettings(settings) {
    return write(KEYS.SETTINGS, { ...this.getSettings(), ...settings });
  },

  isOnboarded() {
    return read(KEYS.ONBOARDED, false) === true;
  },
  setOnboarded(value) {
    return write(KEYS.ONBOARDED, !!value);
  },

  getLastBackupAt() {
    return read(KEYS.LAST_BACKUP_AT, null);
  },
  markBackupDone() {
    write(KEYS.LAST_BACKUP_AT, Date.now());
    this.saveSettings({ backupReminderSnoozedUntil: null });
  },
  snoozeBackupReminder(days = 7) {
    this.saveSettings({ backupReminderSnoozedUntil: Date.now() + days * 24 * 60 * 60 * 1000 });
  },

  getLastSeenBuild() {
    return read(KEYS.LAST_SEEN_BUILD, null);
  },
  setLastSeenBuild(build) {
    return write(KEYS.LAST_SEEN_BUILD, build);
  },

  hasSeenInstallPrompt() {
    return read(KEYS.INSTALL_PROMPT_SHOWN, false) === true;
  },
  setInstallPromptShown() {
    return write(KEYS.INSTALL_PROMPT_SHOWN, true);
  },

  resetAll() {
    localStorage.removeItem(KEYS.PROFILE);
    localStorage.removeItem(KEYS.SETTINGS);
    localStorage.removeItem(KEYS.ONBOARDED);
    localStorage.removeItem(KEYS.LAST_BACKUP_AT);
    localStorage.removeItem(KEYS.LAST_SEEN_BUILD);
    localStorage.removeItem(KEYS.INSTALL_PROMPT_SHOWN);
  }
};
