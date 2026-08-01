/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// A single delegated pointerdown listener handles ripples for every button
// in the app, including ones rendered after this runs — no per-button
// wiring needed anywhere else.

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initRippleEffect() {
  document.addEventListener('pointerdown', (e) => {
    if (prefersReducedMotion()) return;
    const target = e.target.closest('.btn, .icon-btn, .shift-card, .nav-item, .chip');
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.6;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

    const prevPosition = getComputedStyle(target).position;
    if (prevPosition === 'static') target.style.position = 'relative';
    target.style.overflow = target.style.overflow || 'hidden';
    target.appendChild(ripple);

    ripple.addEventListener('animationend', () => ripple.remove());
    setTimeout(() => ripple.remove(), 700); // safety net if animationend doesn't fire
  }, { passive: true });
}
