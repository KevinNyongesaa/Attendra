/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';

let currentBackdrop = null;
let currentSheet = null;
let lastFocusedEl = null;
let keydownHandler = null;

/**
 * Opens a bottom sheet with the given title and innerHTML body.
 * Returns the sheet element so callers can attach listeners to its contents.
 */
export function openSheet({ title, bodyHTML, onClose }) {
  closeSheet();

  lastFocusedEl = document.activeElement;

  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';

  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', title);
  sheet.setAttribute('tabindex', '-1');
  sheet.innerHTML = `
    <div class="sheet__handle"></div>
    <button class="icon-btn sheet__close" aria-label="Close" data-sheet-close>${Icon.x}</button>
    <h2 class="sheet__title">${title}</h2>
    <div class="sheet__body">${bodyHTML}</div>
  `;

  document.body.appendChild(backdrop);
  document.body.appendChild(sheet);
  currentBackdrop = backdrop;
  currentSheet = sheet;

  requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
    sheet.focus();
  });

  function handleClose() {
    closeSheet();
    if (onClose) onClose();
  }
  backdrop.addEventListener('click', handleClose);
  sheet.querySelector('[data-sheet-close]').addEventListener('click', handleClose);

  keydownHandler = (e) => {
    if (e.key === 'Escape') {
      handleClose();
    } else if (e.key === 'Tab') {
      trapFocus(e, sheet);
    }
  };
  document.addEventListener('keydown', keydownHandler);

  return sheet;
}

function trapFocus(e, container) {
  const focusable = container.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

export function closeSheet() {
  if (keydownHandler) {
    document.removeEventListener('keydown', keydownHandler);
    keydownHandler = null;
  }
  if (currentSheet) {
    currentSheet.classList.remove('is-open');
    currentBackdrop.classList.remove('is-open');
    const s = currentSheet, b = currentBackdrop;
    setTimeout(() => { s.remove(); b.remove(); }, 300);
    currentSheet = null;
    currentBackdrop = null;
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }
}
