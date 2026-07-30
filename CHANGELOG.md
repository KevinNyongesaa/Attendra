# Changelog

All notable changes to Attendra are documented in this file. Note: starting with v1.5.0, the version shown in-app (Settings → About) is intentionally kept fixed rather than incrementing with every release — this file remains the accurate technical history.

## v1.9.0 (displayed in-app as 1.2.0) — Premium splash screen

### Changed
- Rebuilt the splash screen as a sequenced launch moment per the v1.1 enhancement brief (Feature 3): white background (dark-theme aware — a deep near-black is used automatically when the app theme is dark, rather than forcing white regardless of the user's theme preference), the logo icon fades in and scales from 85%→100%, a soft pulse, the checkmark gets a brief glow, then "Attendra" and the tagline fade up in sequence. Full sequence reads in roughly 1–1.1 seconds.
- The splash's minimum display time is capped at 900ms — if the app is ready sooner, the wait is shortened rather than padding it out to force the full sequence, per the brief's explicit instruction not to make users wait for assets that already loaded. If the app takes longer to become ready, the splash simply stays until it's ready with no artificial extension either way.
- Respects `prefers-reduced-motion` automatically via the app's existing global reduced-motion rule — no separate handling needed since all the new animations are standard CSS `animation`/`transition` properties already covered by that rule.

## v1.8.0 (displayed in-app as 1.2.0) — Brand identity redesign

### Changed
- **New logo mark.** Redesigned from scratch per the v1.1 enhancement brief (Feature 4): the letter A remains instantly recognizable at first glance, with a checkmark (attendance) hidden in plain sight as the A's crossbar, and two small calendar "binder tab" notches at the top for anyone who looks closer. Flat solid color instead of the old gradient, matching the brief's request for a mark comparable in restraint to Notion/Linear/GitHub.
- Regenerated every icon asset from the same verified geometry: `icon-192.png`, `icon-512.png`, maskable variants, plus new deliverables — `logo.svg` (master), `logo-dark.svg` (dark-theme variant), `logo-monochrome.svg` (single-color silhouette for Android 13+ themed icons or any one-color context), a compact `favicon.svg` (calendar tabs dropped — too fine to read at favicon size), and Android Adaptive Icon foreground/background layers (`adaptive-foreground.svg`/`.png`, `adaptive-background.svg`/`.png`) for future native/TWA wrapping.
- Added a dedicated 180×180 `apple-touch-icon.png` (was previously reusing the 192px general icon).
- Updated every in-app usage of the logo — About page, install prompt dialog, splash screen — to the new mark.
- Verified the mark holds up at small sizes (32–48px) and confirmed via coordinate math that the maskable/adaptive safe-zone scaling doesn't clip any part of the design.

## v1.7.0 (displayed in-app as 1.2.0)

### Fixed
- **Estimated Earnings bug on Reports (Yearly view).** When a profile's pay basis was Monthly Salary (no hourly/daily rate), the salary was credited only once for the entire report period instead of once per calendar month — a Yearly report for a salaried earner could show roughly 1/12th of their real annual pay. Fixed with a regression test confirming a 3-month span now correctly credits 3x the salary, while a single month still credits exactly once (no regression).
- **PDF report daily table only showing manually-marked overtime.** The table read the raw manually-entered field directly instead of the correctly computed combined (manual + auto-detected) value used everywhere else. Days where overtime accrued automatically by crossing the monthly threshold now show up correctly in the PDF, not just days explicitly marked.

### Changed
- Overtime is now presented as a single combined number throughout the app — the manual-vs-automatically-detected distinction is computed internally but no longer shown in the UI (previously the Earnings tab displayed separate "Manually Marked" / "Auto-Detected" badges and stat cards, which could read as if overtime were being double-counted, even though the underlying math never actually double-counted).
- Report a Problem now offers a direct call option (+254 742 828 133) alongside email.
- PDF report footers now include a contact email in addition to the copyright line.

## v1.6.0 (displayed in-app as 1.2.0)

### Fixed
- **Overtime stat showing 0.** Both the Dashboard's "Overtime This Month" card and the Reports page's "Overtime Hours" stat were only summing manually-marked overtime hours, completely ignoring automatically-detected overtime (hours beyond the monthly threshold that were never explicitly flagged). Anyone relying purely on auto-detection — the more common case — would see 0 even with real overtime that month. Both now use the same correct manual+auto calculation already powering the Earnings tab and PDF reports, which was unaffected by this bug.
- Confirmed (with a regression test) that manual and auto-detected overtime hours are mutually exclusive by construction — auto-detection only ever evaluates hours that weren't already manually marked, so there's no double-counting between the two.

### Changed — Reports downloads simplified
- Replaced the three separate "Export CSV / Backup JSON / Export PDF Report" buttons with a single **Download Report** button at the top of the Reports page. Tapping it opens a short menu: This Week / This Month / This Year (each downloads a PDF for the current period) or Download as Spreadsheet (CSV).
- Removed the JSON backup option from the Reports page specifically — full JSON backup/restore remains in Settings, where it's a better fit as a "protect all my data" action rather than a "reports" action.
- Renamed several buttons to clearer, more standard wording: "Export as CSV" → "Download Spreadsheet (CSV)", "Backup as JSON" → "Download Backup", "Import Backup" → "Restore Backup".
- Every earnings display (Dashboard, Reports, Earnings tab) now includes a persistent note: "Gross salary — exclusive of overtime and deductions."

## v1.5.0 (displayed in-app as 1.2.0)

### Added
- **Backup reminder.** A dismissible Dashboard card nudges you to back up if you never have, or it's been 30+ days since your last JSON export. "Remind me later" snoozes it for a week.
- **Undo on delete.** Deleting an attendance record now shows a 6-second "Undo" toast instead of being immediately final.
- **Update banner.** When a new version has installed in the background, a "New version ready — Refresh" banner appears instead of the update happening silently.
- **What's New sheet.** After an update, a short sheet highlights what changed since you last opened the app (skipped on first-ever launch).
- **Install prompt.** The first time the browser signals the app is installable, a custom "Install Attendra?" dialog appears once (Chromium-based browsers only — Safari/iOS doesn't expose this capability).
- **Shift Templates.** Profile now has a Shift Templates section (next to Earnings) for default Day/Night start/end/break times. The attendance form's shift picker is now a pair of cards showing each template's times; selecting one auto-fills the time fields (still fully editable), with a direct link back to the templates section in Profile.
- **Earnings & Overtime tab.** New 6th bottom-nav tab with a month-browsable, detailed breakdown: total/regular/overtime pay, a progress bar toward the monthly auto-overtime threshold, manually-marked vs. automatically-detected overtime hours, and a list of every day that contributed overtime (tap to edit).
- **Report a Problem.** New Settings entry opens a short in-app form that composes an email to nyongesa04@gmail.com via mailto.
- Responsive pass for a wider range of screen sizes: narrow phones (≤380px) get tighter bottom-nav spacing for the now-6-tab layout, short-height landscape phones get a shorter nav bar and capped sheet height.

### Fixed
- **Significant pre-existing bug:** none of the icon-container classes (`.icon-btn`, `.settings-item__icon`, `.stat-card__icon`, `.list-item__icon`, and others) actually constrained the size of the inline SVG icons inside them. Any icon without a specific per-component sizing rule would have rendered at the browser's ~300×150px default replaced-element size instead of fitting its container — a significant, app-wide visual bug. Fixed with a global default SVG size plus targeted overrides for the handful of contexts (badges, pills, the punchcard) that needed something smaller than the default.
- Toast messages now support an optional action button (used by Undo) while remaining backward compatible with plain string calls.

## v1.4.0

### Added — PDF report export
- Reports now has an **Export PDF Report** button that opens a period picker (Weekly / Monthly / Yearly, independent of whichever tab is open) with a matching date picker, then generates a polished PDF containing: an Attendra-branded header, summary stats, a native hours-breakdown chart, shift breakdown, an estimated-earnings section (matching the "exclusive of overtime" note when applicable), and a full day-by-day record table — including unlogged days — with automatic multi-page pagination. Every page carries a "© 2026 Kevin Nyongesa. All Rights Reserved." footer and page numbers.
- PDF generation uses jsPDF + jspdf-autotable, loaded via CDN and cached by the service worker for offline use after the first successful load; if unavailable (e.g. never connected once), the app shows a clear message rather than failing silently, and the rest of the app is unaffected since the app shell now caches independently of the PDF library.

### Fixed
- The Reports "Yearly" view (and any yearly PDF export for the current year) was incorrectly computing its date range through December 31st instead of stopping at today, which would have inflated the denominator used for the attendance-percentage calculation. Fixed to correctly cap at today for the current year and at December 31st for any fully-completed past year.
- Removed two unused imports found during this pass (`formatTime12` in the new PDF service, `parseISODate` in Add Attendance) as general cleanup.

## v1.3.0

### Changed — Overtime detection now automatic + manual, and pay is never guessed
- **Automatic overtime detection.** Once cumulative hours worked in a calendar month (in date order) pass your Monthly Overtime Threshold, any further hours — even ones you never manually marked — are automatically treated as overtime. Manually-marked overtime (whole day / some hours) is still always paid as overtime immediately, regardless of where it falls in the month.
- **No assumed overtime multiplier.** Previously, an unset Overtime Rate defaulted to 1.5× the Hourly Rate. It no longer does — if no Overtime Rate is set, overtime hours are still tracked and shown, but gross earnings are reported exclusive of overtime, with a note explaining why, rather than guessing at a rate you never agreed to.
- Reports' weekly/yearly views now use full attendance history internally to correctly detect auto-overtime even when only viewing a sub-range of a month (e.g. a week that's already past the monthly threshold from earlier weeks).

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
