# Changelog

All notable changes to Attendra are documented in this file.

## v1.2.0

### Changed — Overtime model redesigned
Replaced the automatic daily-hour-threshold overtime split with fully manual, per-day overtime declaration plus monthly-threshold pay gating:
- When logging a day, you can now mark **"Any overtime today?"** and choose either **Whole day** (all hours worked count as overtime) or **Some hours** (enter a specific number, capped at that day's total).
- Each profile has an editable **Monthly Overtime Threshold** (default 208h, resets on the 1st of each calendar month). Marked overtime hours are only paid at the Overtime Rate once your *non-overtime* hours for that month reach the threshold — until then, marked hours are paid at the regular rate, since the base monthly quota hasn't been completed yet.
- Dashboard and Reports show a "pending overtime" note with the current regular-hours progress whenever marked overtime hasn't been unlocked yet for the month.
- Multi-month report ranges (yearly view, or a week spanning a month boundary) are gated one calendar month at a time and summed, so the threshold is never misapplied across month boundaries.
- CSV export now includes "Overtime Mode" (none/full/partial) and "Overtime Hours" columns in place of the old single Overtime Shift flag.

## v1.1.0

### Added
- **Overtime tracking.** Each profile now has a "Standard Hours per Shift" setting (default 8h). Any hours worked beyond that on a normal day are automatically split into regular vs. overtime. A day can also be manually marked as an "Overtime Shift" (e.g. called in on a day off), in which case the entire day counts as overtime. Overtime is paid at the profile's Overtime Rate, defaulting to 1.5× the hourly rate if left blank.
- Dashboard and Reports now show an "Overtime Hours" stat and a regular/overtime pay breakdown wherever estimated earnings are shown.
- CSV export includes an "Overtime Shift" column.

### Fixed
- Corrected several color combinations (status text on tinted backgrounds, secondary label text) that fell short of WCAG AA contrast; added dedicated high-contrast "ink" color tokens for both light and dark themes.
- Removed `maximum-scale=1` from the viewport meta tag — locking pinch-zoom is a WCAG 1.4.4 failure for users who need to enlarge text.
- Bottom sheets and confirmation dialogs now close on <kbd>Escape</kbd>, trap focus while open, and return focus to the triggering element on close.
- Fixed a CSS bug where the right-hand "punch hole" on the dashboard's punch-card stub had no position and could render off-canvas.
- Long sheet titles no longer overlap the sheet's close button.
- Fixed weekly/monthly/yearly attendance percentages being diluted by future, not-yet-elapsed days in the period; the denominator now only counts days up to today.
- Marked all decorative icons as `aria-hidden` so screen readers don't announce unlabeled SVGs.
- Added a centered, max-width layout for tablet/desktop viewports instead of stretching the mobile-first layout full width.
- Swapped an ambiguous bell icon for a dedicated gear icon on Settings shortcuts.

## v1.0.0 — Initial Release

### Added
- Onboarding flow explaining Attendra, attendance logging, reports, optional earnings tracking, and offline support.
- Profile creation with name, occupation, company, location, currency, and optional earnings (monthly salary, daily/hourly/overtime rate).
- Five-tab bottom navigation: Dashboard, Calendar, Add Attendance, Reports, Profile.
- Dashboard with a punch-card "today" summary, days worked/absent, hours worked, day/night shift split, attendance streak, monthly heatmap, recent activity, and optional estimated earnings.
- Full attendance logging: Reported / Not Reported, shift type, editable start/end time and break duration with automatic hours calculation, notes with quick presets, and full edit/delete support.
- Monthly calendar with color-coded days and quick editing.
- Weekly, monthly, and yearly reports: total hours, attendance percentage, average daily hours, shift breakdown, estimated earnings, and a search/filter tool across full history.
- CSV export, JSON backup export, and JSON backup import.
- Optional daily reminder notification that skips itself if attendance is already logged.
- Light, dark, and system theme support.
- Full PWA support: manifest, service worker with offline caching, splash screen, favicon, and installable app icons.
