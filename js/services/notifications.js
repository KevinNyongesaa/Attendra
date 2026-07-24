/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// Best-effort local reminder. Browsers only reliably fire notifications
// while a tab/service-worker is alive, so this checks once per minute
// while Attendra is open and skips the reminder if today is already logged.

import { Storage } from './storage.js';
import { AttendanceDB } from './db.js';
import { todayISO } from '../utils/date.js';

let intervalId = null;
let lastFiredDate = null;

export async function requestPermission() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.requestPermission();
}

export function startReminderWatcher() {
  if (intervalId) clearInterval(intervalId);
  intervalId = setInterval(checkReminder, 60 * 1000);
  checkReminder();
}

export function stopReminderWatcher() {
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
}

async function checkReminder() {
  const settings = Storage.getSettings();
  if (!settings.remindersEnabled) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (hhmm !== settings.reminderTime) return;

  const today = todayISO();
  if (lastFiredDate === today) return;

  const record = await AttendanceDB.getByDate(today);
  if (record) { lastFiredDate = today; return; }

  lastFiredDate = today;
  new Notification('Attendra reminder', {
    body: "You haven't logged today's attendance yet.",
    icon: 'assets/icons/icon-192.png',
    tag: 'attendra-daily-reminder'
  });
}
