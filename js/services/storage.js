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
  ONBOARDED: 'attendra:onboarded'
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
  reminderTime: '20:00'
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

  resetAll() {
    localStorage.removeItem(KEYS.PROFILE);
    localStorage.removeItem(KEYS.SETTINGS);
    localStorage.removeItem(KEYS.ONBOARDED);
  }
};
