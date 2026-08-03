/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { MONTH_NAMES } from './date.js';

// Words that map to a reported/absent status, matched by prefix.
const STATUS_WORDS = [
  { word: 'absent', reported: false },
  { word: 'away', reported: false },
  { word: 'reported', reported: true },
  { word: 'present', reported: true },
  { word: 'worked', reported: true }
];

/**
 * Classifies a single search token into a typed filter. Order matters —
 * a 4-digit number is always a year, other numbers are always hours,
 * before falling through to month/shift/status word-prefix matching and
 * finally a plain keyword (matched against notes).
 */
function classifyToken(raw) {
  const token = raw.trim();
  if (!token) return null;
  const lower = token.toLowerCase();

  if (/^\d{4}$/.test(token)) {
    return { type: 'year', value: token, raw: token };
  }

  const hoursMatch = lower.match(/^(\d+(?:\.\d+)?)h?$/);
  if (hoursMatch) {
    return { type: 'hours', value: parseFloat(hoursMatch[1]), raw: token };
  }

  if (lower.length >= 3) {
    const monthIndex = MONTH_NAMES.findIndex((m) => m.toLowerCase().startsWith(lower));
    if (monthIndex !== -1) {
      return { type: 'month', value: monthIndex, raw: token };
    }
  }

  if (lower.length >= 2 && 'day'.startsWith(lower)) {
    return { type: 'shift', value: 'day', raw: token };
  }
  if (lower.length >= 2 && 'night'.startsWith(lower)) {
    return { type: 'shift', value: 'night', raw: token };
  }

  if (lower.length >= 3) {
    const match = STATUS_WORDS.find((s) => s.word.startsWith(lower));
    if (match) return { type: 'status', value: match.reported, raw: token };
  }

  return { type: 'keyword', value: lower, raw: token };
}

/** Splits a free-text query into classified tokens, dropping empty ones. */
export function parseSearchQuery(query) {
  return (query || '').trim().split(/\s+/).filter(Boolean).map(classifyToken).filter(Boolean);
}

function matchToken(record, token) {
  const [y, m] = record.date.split('-');
  switch (token.type) {
    case 'year':
      return y === token.value;
    case 'month':
      return Number(m) - 1 === token.value;
    case 'shift':
      return record.reported === true && record.shift === token.value;
    case 'status':
      return record.reported === token.value;
    case 'hours':
      return record.reported === true && Math.round(record.hoursWorked || 0) === Math.round(token.value);
    case 'keyword':
      return (record.notes || '').toLowerCase().includes(token.value);
    default:
      return true;
  }
}

/**
 * Filters `records` against a free-text query. Multiple tokens combine
 * with AND — e.g. "Night July" matches only Night Shift records in July,
 * "Day 10h" matches only Day Shift records with ~10 hours worked.
 */
export function searchRecords(records, query) {
  const tokens = parseSearchQuery(query);
  if (!tokens.length) return records;
  return records.filter((r) => tokens.every((t) => matchToken(r, t)));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Escapes `text` for safe HTML insertion, wrapping any substrings that
 * matched a free-text keyword token in <mark> for visual highlighting.
 */
export function highlightText(text, tokens) {
  const escaped = escapeHtml(text || '');
  const keywords = (tokens || []).filter((t) => t.type === 'keyword').map((t) => t.value);
  if (!keywords.length) return escaped;
  let result = escaped;
  keywords.forEach((kw) => {
    if (!kw) return;
    const re = new RegExp(`(${escapeRegex(kw)})`, 'ig');
    result = result.replace(re, '<mark>$1</mark>');
  });
  return result;
}
