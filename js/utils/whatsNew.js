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
export const APP_BUILD = 12;

// Each entry's `build` is the APP_BUILD value it shipped in. When a user's
// last-seen build is behind APP_BUILD, every entry with build > lastSeen
// is shown, most recent first.
const ENTRIES = [
  {
    build: 12,
    title: 'Search actually understands you now',
    bullets: [
      'Type "Night July", "Absent", "10h", or "2026" — Reports search now understands dates, shifts, status, and hours together, not just notes.',
      'Matched text is highlighted, results animate in, and a clear button appears once you\u2019ve typed something.'
    ]
  },
  {
    build: 11,
    title: 'The app feels a lot more alive',
    bullets: [
      'Numbers now count up instead of just appearing — hours, days, earnings, everything.',
      'Charts grow in, cards fade up in sequence, buttons ripple when tapped, and the calendar slides between months.',
      'A gentle pull-to-refresh on the Dashboard, and skeleton loading everywhere instead of blank screens.',
      'The launch screen now stays up long enough to actually read — a quick first pass was too fast.'
    ]
  },
  {
    build: 10,
    title: 'A premium launch moment',
    bullets: [
      'Redesigned the splash screen with a sequenced fade, scale, pulse, and glow — quick if the app is already loaded, unhurried if it needs a moment.'
    ]
  },
  {
    build: 9,
    title: 'A refreshed look',
    bullets: [
      'New app icon and logo — a bolder, flatter A mark with a hidden checkmark and calendar detail.',
      'Refreshed splash screen and every in-app logo to match.'
    ]
  },
  {
    build: 8,
    title: 'Earnings & overtime fixes',
    bullets: [
      'Fixed Yearly earnings under-counting for Monthly Salary — it now credits your salary once per month, not once total.',
      'PDF reports now show overtime on every day it actually accrued, not just days you manually marked.',
      'Simplified overtime display — no more "manual vs. auto" labels cluttering the numbers, just one clear overtime total.',
      'Report a Problem now includes a call option, and PDF footers include a contact email.'
    ]
  },
  {
    build: 7,
    title: 'Overtime bug fix & simpler downloads',
    bullets: [
      'Fixed the Overtime stat showing 0 when overtime was only auto-detected, not manually marked.',
      'Reports now has one "Download Report" button — pick Weekly, Monthly, or Yearly, or download a spreadsheet (CSV). JSON export moved fully to Settings.',
      'Clearer names throughout: "Download" instead of "Export", "Restore Backup" instead of "Import".',
      'Earnings now always note that totals are gross — exclusive of overtime and deductions.'
    ]
  },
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
