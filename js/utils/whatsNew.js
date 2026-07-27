/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// APP_BUILD is an internal counter used only to detect "there's something
// new since you last opened this" and to show the right What's New entries.
// It is never shown to the user — the displayed version in Settings/About
// is set independently and intentionally stays fixed.
export const APP_BUILD = 6;

// Each entry's `build` is the APP_BUILD value it shipped in. When a user's
// last-seen build is behind APP_BUILD, every entry with build > lastSeen
// is shown, most recent first.
const ENTRIES = [
  {
    build: 6,
    title: 'Shift Templates & a detailed Earnings view',
    bullets: [
      'Set default Day/Night shift times once in Profile — logging attendance now auto-fills them (still fully editable).',
      'New Earnings tab with a month-by-month breakdown of regular vs. overtime hours, including which days were manually marked vs. automatically detected.',
      'Undo button on delete, a backup reminder, and a Report a Problem option in Settings.'
    ]
  },
  {
    build: 5,
    title: 'PDF report export',
    bullets: [
      'Export a polished PDF report for any week, month, or year — with a summary, chart, shift breakdown, earnings, and a full daily record table.'
    ]
  },
  {
    build: 4,
    title: 'Smarter, fairer overtime',
    bullets: [
      'Overtime is now detected automatically once your monthly hours pass your threshold, in addition to marking it manually.',
      'No more assumed 1.5x overtime rate — earnings are shown exclusive of overtime unless you set an explicit rate.'
    ]
  }
];

export function getUnseenEntries(lastSeenBuild) {
  const last = typeof lastSeenBuild === 'number' ? lastSeenBuild : 0;
  return ENTRIES.filter((e) => e.build > last).sort((a, b) => b.build - a.build);
}
