/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

let stack = null;

function ensureStack() {
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}

/** Shows a short-lived toast message. type: 'default' | 'success' | 'error' */
export function showToast(message, duration = 2400) {
  const container = ensureStack();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 250);
  }, duration);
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
