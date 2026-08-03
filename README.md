# Attendra

**Your Work. Your Record.**

Attendra is a beautiful, offline-first attendance tracking Progressive Web App (PWA) for individuals who want to keep accurate work attendance records — no account, no cloud, no server. Everything lives on your device.

Built with plain HTML5, CSS3, and vanilla JavaScript (ES modules). No frameworks, no build step, no dependencies to install.

---

## Features

- **Onboarding** — a short first-launch walkthrough, revisitable any time from Settings.
- **Install prompt** — a custom "Install Attendra?" dialog appears once, the first time your browser signals the app can be installed (Chromium-based browsers only).
- **Profile** — name, occupation, company, location, currency, Day/Night shift templates (default times used to auto-fill attendance logging), and an optional earnings section (monthly salary, daily/hourly/overtime rate, monthly overtime threshold).
- **Dashboard** — a punch-card style "today" summary, days worked/absent, hours worked, day/night shift split, attendance streak, a monthly heatmap, recent activity, and a backup reminder when it's overdue.
- **Attendance logging** — tap any day to mark Reported or Not Reported. If reported, pick Day or Night from template-driven shift cards (auto-fills start/end/break, still fully editable), or mark the day as overtime (whole day, or a specific number of hours) — see Overtime below. Add free-text or preset notes. Fully editable after the fact, with an Undo option on delete.
- **Calendar** — a full monthly grid, color-coded by day shift, night shift, absence, today, and future dates.
- **Reports** — weekly, monthly, and yearly summaries: total hours, attendance percentage, average daily hours, shift breakdown, and (optionally) estimated earnings. A **smart search** understands dates, months, years, shift type, hours worked, status, and notes together (try "Night July" or "10h Absent"), plus a **Download Report** button (This Week / This Month / This Year, or a CSV spreadsheet).
- **Earnings & Overtime** — a dedicated, month-browsable tab with a detailed regular/overtime pay breakdown, a progress bar toward your monthly auto-overtime threshold, and a list of every day that contributed overtime, split by manually-marked vs. automatically-detected.
- **Backup** — a full JSON backup/restore in Settings, and a Dashboard reminder if it's been a while since your last one.
- **PDF reports** — a branded header, stats, a native chart, shift breakdown, earnings, a full daily record table, and a copyright footer on every page.
- **Reminders** — an optional daily notification if you haven't logged attendance yet that day.
- **Themes** — light, dark, or match system, remembered across sessions.
- **Report a Problem** — in Settings, composes an email to the developer with a description of the issue.
- **Installable PWA** — works fully offline once installed, with a custom splash screen, app icon, and an update banner when a new version is ready.
- **Motion & polish** — count-up statistics, growing charts, staggered card entrances, button ripples, pull-to-refresh on the Dashboard, and skeleton loading throughout. Everything respects `prefers-reduced-motion` automatically.

---

## Folder Structure

```
attendra/
├── index.html
├── manifest.json
├── service-worker.js
├── .nojekyll
├── assets/
│   └── icons/          # logo.svg (master), logo-dark.svg, logo-monochrome.svg,
│   │                   # favicon.svg, app icons, maskable icons, and Android
│   │                   # adaptive icon layers (adaptive-foreground/-background)
├── css/
│   ├── variables.css    # design tokens (color, type, shape, motion)
│   ├── base.css         # resets + base typography
│   ├── components.css   # reusable UI components (cards, nav, sheets, chips…)
│   └── pages.css        # page-specific layout styles
├── js/
│   ├── app.js            # router, theme, splash, onboarding gate
│   ├── services/
│   │   ├── db.js          # IndexedDB wrapper for attendance records
│   │   ├── storage.js     # localStorage wrapper for profile & settings
│   │   ├── export.js      # CSV / JSON backup export & import
│   │   ├── pdfReport.js   # native PDF report generation (jsPDF)
│   │   └── notifications.js
│   ├── components/
│   │   ├── bottomNav.js
│   │   ├── sheet.js
│   │   ├── attendanceEditor.js
│   │   ├── topBanner.js       # reusable dismissible top banner
│   │   ├── updateBanner.js    # service worker update detection
│   │   ├── installPrompt.js   # custom "Install Attendra?" dialog
│   │   └── whatsNewSheet.js   # post-update feature highlights
│   ├── pages/
│   │   ├── onboarding.js
│   │   ├── profile.js
│   │   ├── dashboard.js
│   │   ├── calendar.js
│   │   ├── addAttendance.js
│   │   ├── reports.js
│   │   ├── earnings.js    # detailed Earnings & Overtime tab
│   │   └── settings.js
│   └── utils/
│       ├── date.js, format.js, icons.js, toast.js, earnings.js, whatsNew.js
├── README.md
├── CHANGELOG.md
└── LICENSE
```

---

## Overtime

Overtime in Attendra is declared manually, not guessed automatically:

1. When you log a day, toggle **"Any overtime today?"** and choose **Whole day** or **Some hours** (with a number input).
2. In your Profile's earnings section, set a **Monthly Overtime Threshold** (default 208 hours, resets on the 1st of each calendar month).
3. Marked overtime hours are paid at your **Overtime Rate** only once your *regular* (non-overtime-marked) hours for that month reach the threshold. Until then, marked hours are simply paid at your regular hourly rate — this mirrors policies where you must complete a base number of hours before overtime pay kicks in.
4. If the Overtime Rate is left blank, it defaults to 1.5× your Hourly Rate.

Dashboard and Reports both show how many hours you've marked as overtime, and — if the threshold hasn't been reached yet that month — how many regular hours are still needed before that overtime becomes payable.

---

## Hosting on GitHub Pages

1. Create a new GitHub repository (e.g. `attendra`).
2. Upload the entire contents of this folder to the repository root — keep the `.nojekyll` file, it's required so GitHub Pages serves the `assets`/`js`/`css` folders correctly.
3. In the repository, go to **Settings → Pages**.
4. Under **Source**, choose the branch (usually `main`) and the `/ (root)` folder, then save.
5. Wait a minute for GitHub to publish, then open the provided `https://<username>.github.io/attendra/` URL.
6. On Android (Chrome), open that URL and use **Add to Home screen** / the install prompt to install Attendra as a PWA. On iOS (Safari), use **Share → Add to Home Screen**.

The app uses only relative paths, so it works correctly whether it's hosted at a domain root or in a subpath like `/attendra/`.

---

## Data & Privacy

Attendance records are stored in **IndexedDB**; your profile and preferences are stored in **localStorage**. Nothing is sent anywhere — there is no backend and no analytics. Use **Settings → Backup as JSON** regularly if you'd like a portable copy of your data, and **Import Backup** to restore it (on this device or a new one).

---

## Future Roadmap

- Kenyan public holiday presets for automatic calendar shading
- Roster notes and shift-swap tracking
- Station/role filtering in reports
- Multi-profile support for tracking more than one job
- Richer push-style reminders via a backing service worker sync

---

## Creator

**Kevin Nyongesa**
