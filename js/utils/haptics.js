/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// Thin wrapper around the Vibration API. Most iOS browsers and some
// Android browsers don't support navigator.vibrate at all — this simply
// does nothing there rather than throwing.
function canVibrate() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

/** Very short, gentle tap — used for successful actions (save, delete, toggle). */
export function hapticSuccess() {
  if (canVibrate()) navigator.vibrate(12);
}

/** Slightly longer pulse — used for long-press confirmations. */
export function hapticLongPress() {
  if (canVibrate()) navigator.vibrate(18);
}
