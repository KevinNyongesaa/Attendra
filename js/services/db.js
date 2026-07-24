/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// IndexedDB wrapper. All attendance records live in one object store,
// keyed by ISO date string ("YYYY-MM-DD") so lookups and edits are O(1).

const DB_NAME = 'attendra-db';
const DB_VERSION = 1;
const STORE = 'attendance';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'date' });
        store.createIndex('reported', 'reported', { unique: false });
        store.createIndex('shift', 'shift', { unique: false });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
  return dbPromise;
}

function tx(storeName, mode) {
  return openDb().then((db) => db.transaction(storeName, mode).objectStore(storeName));
}

/**
 * Record shape:
 * {
 *   date: 'YYYY-MM-DD',
 *   reported: boolean,
 *   shift: 'day' | 'night' | null,
 *   startTime: 'HH:MM' | null,
 *   endTime: 'HH:MM' | null,
 *   breakMinutes: number,
 *   hoursWorked: number,
 *   overtimeMode: 'none' | 'full' | 'partial',  // manually declared, per day
 *   overtimeHours: number,                       // 0 if none; = hoursWorked if 'full'
 *   notes: string,
 *   updatedAt: ISOString
 * }
 */

export const AttendanceDB = {
  async getByDate(date) {
    const store = await tx(STORE, 'readonly');
    return new Promise((resolve, reject) => {
      const req = store.get(date);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },

  async getAll() {
    const store = await tx(STORE, 'readonly');
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async getRange(startDate, endDate) {
    const store = await tx(STORE, 'readonly');
    return new Promise((resolve, reject) => {
      const range = IDBKeyRange.bound(startDate, endDate);
      const req = store.getAll(range);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async upsert(record) {
    record.updatedAt = new Date().toISOString();
    const store = await tx(STORE, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  },

  async remove(date) {
    const store = await tx(STORE, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.delete(date);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  },

  async clearAll() {
    const store = await tx(STORE, 'readwrite');
    return new Promise((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  },

  async bulkImport(records) {
    const store = await tx(STORE, 'readwrite');
    return new Promise((resolve, reject) => {
      records.forEach((r) => store.put(r));
      store.transaction.oncomplete = () => resolve(true);
      store.transaction.onerror = () => reject(store.transaction.error);
    });
  }
};
