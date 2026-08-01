/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Animates a number from `from` to `to`, writing each intermediate frame
 * through `formatter` into `el.textContent`. Used for stat cards (days
 * worked, hours, earnings, percentages, etc.) so figures count up instead
 * of just appearing. Skips straight to the final value if the user prefers
 * reduced motion, or if `el` isn't found.
 */
export function animateNumber(el, from, to, duration = 700, formatter = (n) => String(Math.round(n))) {
  if (!el) return;
  if (prefersReducedMotion() || from === to) {
    el.textContent = formatter(to);
    return;
  }
  const start = performance.now();
  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
    const value = from + (to - from) * eased;
    el.textContent = formatter(value);
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = formatter(to);
  }
  requestAnimationFrame(tick);
}

/**
 * Convenience: finds every element with [data-countup] inside `root`,
 * reads its target value from [data-countup-value], and animates it in
 * using the formatter looked up from `formatters` by [data-countup-format].
 * Call this once right after setting innerHTML with the marked-up numbers.
 */
export function runCountUps(root, formatters) {
  if (!root) return;
  root.querySelectorAll('[data-countup]').forEach((el) => {
    const to = parseFloat(el.dataset.countupValue);
    if (Number.isNaN(to)) return;
    const formatKey = el.dataset.countupFormat || 'int';
    const formatter = formatters[formatKey] || ((n) => String(Math.round(n)));
    animateNumber(el, 0, to, 700, formatter);
  });
}
