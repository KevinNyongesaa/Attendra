/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { AttendanceDB } from './db.js';
import { Storage } from './storage.js';

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportCSV() {
  const records = (await AttendanceDB.getAll()).sort((a, b) => (a.date < b.date ? -1 : 1));
  const header = ['Date', 'Reported', 'Shift', 'Start Time', 'End Time', 'Break (min)', 'Hours Worked', 'Overtime Mode', 'Overtime Hours', 'Notes'];
  const rows = records.map((r) => [
    r.date,
    r.reported ? 'Yes' : 'No',
    r.shift || '',
    r.startTime || '',
    r.endTime || '',
    r.breakMinutes ?? '',
    r.hoursWorked ?? 0,
    r.overtimeMode || 'none',
    r.overtimeHours ?? 0,
    (r.notes || '').replace(/"/g, '""')
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell)}"`).join(','))
    .join('\n');
  download(`attendra-export-${Date.now()}.csv`, csv, 'text/csv');
}

export async function exportJSONBackup() {
  const records = await AttendanceDB.getAll();
  const payload = {
    app: 'Attendra',
    exportedAt: new Date().toISOString(),
    profile: Storage.getProfile(),
    settings: Storage.getSettings(),
    attendance: records
  };
  download(`attendra-backup-${Date.now()}.json`, JSON.stringify(payload, null, 2), 'application/json');
  Storage.markBackupDone();
}

export function importJSONBackup(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || !Array.isArray(data.attendance)) {
          reject(new Error('This file does not look like an Attendra backup.'));
          return;
        }
        await AttendanceDB.bulkImport(data.attendance);
        if (data.profile) Storage.saveProfile(data.profile);
        if (data.settings) Storage.saveSettings(data.settings);
        resolve(data.attendance.length);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
