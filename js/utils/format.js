/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

const CURRENCY_SYMBOLS = {
  KES: 'KSh', USD: '$', EUR: '€', GBP: '£', NGN: '₦', ZAR: 'R', UGX: 'USh', TZS: 'TSh', INR: '₹'
};

export function currencySymbol(code) {
  return CURRENCY_SYMBOLS[code] || code || '';
}

export function formatMoney(amount, currency) {
  const symbol = currencySymbol(currency);
  const value = Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
  return `${symbol} ${value}`;
}

export function formatHours(hours) {
  const h = Number(hours || 0);
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  if (mins === 0) return `${whole}h`;
  return `${whole}h ${mins}m`;
}

export function formatTime12(hhmm) {
  if (!hhmm) return '--:--';
  const [h, m] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDateLong(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

export function formatDateShort(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function initials(name) {
  if (!name) return '?';
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}
