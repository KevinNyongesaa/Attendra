/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { hapticSuccess } from './haptics.js';

let stack = null;

function ensureStack() {
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}

/**
 * Shows a short-lived toast message.
 * Call as showToast('message') or showToast('message', { duration, actionLabel, onAction, type }).
 * `type` is one of 'success' | 'error' | 'warning' | 'info' and adds a
 * subtle accent border; omit it for the plain neutral style. Success toasts
 * also trigger a very light haptic tap where supported.
 * If an actionLabel/onAction pair is given, the toast stays until the action
 * is tapped, the duration elapses, or another toast is dismissed — tapping
 * the action fires onAction() and dismisses immediately.
 */
export function showToast(message, options = 2400) {
  const opts = typeof options === 'number' ? { duration: options } : (options || {});
  const { duration = 2400, actionLabel, onAction, type } = opts;

  const container = ensureStack();
  const el = document.createElement('div');
  el.className = 'toast';
  if (type) el.classList.add(`toast--${type}`);

  const text = document.createElement('span');
  text.textContent = message;
  el.appendChild(text);

  let timeoutId;
  function dismiss() {
    clearTimeout(timeoutId);
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 250);
  }

  if (actionLabel && onAction) {
    el.classList.add('toast--with-action');
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'toast__action';
    actionBtn.textContent = actionLabel;
    actionBtn.addEventListener('click', () => {
      onAction();
      dismiss();
    });
    el.appendChild(actionBtn);
  }

  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  timeoutId = setTimeout(dismiss, duration);
  if (type === 'success') hapticSuccess();
}

/** Simple promise-based confirmation dialog. Returns true/false. */
export function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const lastFocusedEl = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'dialog-backdrop';
    backdrop.innerHTML = `
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
        <h3 id="dlg-title">${title}</h3>
        <p style="margin-top:8px;color:var(--ink-soft);font-size:14px;">${message}</p>
        <div class="dialog__actions">
          <button class="btn btn-ghost" data-action="cancel">${cancelLabel}</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${confirmLabel}</button>
        </div>
      </div>`;
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      backdrop.querySelector('[data-action="cancel"]').focus();
    });

    function close(result) {
      document.removeEventListener('keydown', onKeydown);
      backdrop.classList.remove('is-open');
      setTimeout(() => backdrop.remove(), 220);
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') lastFocusedEl.focus();
      resolve(result);
    }
    function onKeydown(e) {
      if (e.key === 'Escape') close(false);
    }
    document.addEventListener('keydown', onKeydown);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close(false);
      const action = e.target.closest('[data-action]');
      if (action) close(action.dataset.action === 'confirm');
    });
  });
}
