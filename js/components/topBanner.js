/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';

let current = null;

/**
 * Shows a persistent banner fixed to the top of the viewport.
 * Only one top banner is shown at a time — a new call replaces the old one.
 */
export function showTopBanner({ icon = Icon.info, message, actionLabel, onAction, dismissible = true }) {
  hideTopBanner();

  const el = document.createElement('div');
  el.className = 'top-banner';
  el.innerHTML = `
    <span class="top-banner__icon">${icon}</span>
    <span class="top-banner__text">${message}</span>
    ${actionLabel ? `<button class="top-banner__action" data-action>${actionLabel}</button>` : ''}
    ${dismissible ? `<button class="top-banner__close" aria-label="Dismiss" data-close>${Icon.x}</button>` : ''}
  `;
  document.body.appendChild(el);
  current = el;

  requestAnimationFrame(() => el.classList.add('is-open'));

  if (actionLabel && onAction) {
    el.querySelector('[data-action]').addEventListener('click', onAction);
  }
  if (dismissible) {
    el.querySelector('[data-close]').addEventListener('click', hideTopBanner);
  }
}

export function hideTopBanner() {
  if (current) {
    const el = current;
    el.classList.remove('is-open');
    setTimeout(() => el.remove(), 300);
    current = null;
  }
}
