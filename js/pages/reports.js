/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { AttendanceDB } from '../services/db.js';
import { Storage } from '../services/storage.js';
import { Icon } from '../utils/icons.js';
import { exportCSV } from '../services/export.js';
import { weekOf, todayISO, daysInMonth, DOW_SHORT, MONTH_NAMES, toISODate, parseISODate } from '../utils/date.js';
import { formatHours, formatMoney, formatDateShort } from '../utils/format.js';
import { showToast } from '../utils/toast.js';
import { openAttendanceEditor } from '../components/attendanceEditor.js';
import { computeEarnings, getDailyOvertimeBreakdown, DEFAULT_MONTHLY_THRESHOLD } from '../utils/earnings.js';
import { openSheet, closeSheet } from '../components/sheet.js';
import { buildReportPDF, isPdfLibraryAvailable } from '../services/pdfReport.js';
import { animateNumber, runCountUps } from '../utils/animateNumber.js';

let period = 'weekly';
let searchQuery = '';
let filterShift = 'all';
let filterStatus = 'all';

export async function renderReports(root) {
  root.innerHTML = `
    <div class="topbar"><div class="topbar__title"><h1>Reports</h1><span>Loading…</span></div></div>
    <div style="padding:0 20px 14px;"><div class="skel" style="height:48px;border-radius:999px;"></div></div>
    <div class="stat-grid">
      ${Array.from({ length: 4 }).map(() => '<div class="skel" style="height:80px;"></div>').join('')}
    </div>
  `;
  const records = await AttendanceDB.getAll();
  paint(root, records);
}

function paint(root, records) {
  const profile = Storage.getProfile() || {};
  const settings = Storage.getSettings();
  const monthlyThreshold = (profile.earnings && profile.earnings.monthlyOvertimeThreshold) || DEFAULT_MONTHLY_THRESHOLD;
  const data = computePeriod(period, records, undefined, monthlyThreshold);
  const earnings = profile.earningsEnabled && profile.earnings
    ? computeEarnings(data.relevantRecords, records, profile.earnings, monthlyThreshold, period !== 'weekly')
    : null;

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Reports</h1><span>Your attendance, summarized</span></div>
    </div>

    <div style="padding:0 20px 14px;">
      <button class="btn btn-primary btn-block" id="rp-download-report">${Icon.download} Download Report</button>
    </div>

    <div class="report-tabs">
      <div class="segmented">
        <button data-period="weekly" class="${period === 'weekly' ? 'is-active' : ''}">Weekly</button>
        <button data-period="monthly" class="${period === 'monthly' ? 'is-active' : ''}">Monthly</button>
        <button data-period="yearly" class="${period === 'yearly' ? 'is-active' : ''}">Yearly</button>
      </div>
    </div>

    <div class="stat-grid stagger-in">
      <div class="stat-card"><div class="stat-card__value" data-countup data-countup-value="${data.totalHours}" data-countup-format="hours">0h</div><div class="stat-card__label">Hours Worked</div></div>
      <div class="stat-card"><div class="stat-card__value" data-countup data-countup-value="${data.attendancePct}" data-countup-format="pct">0%</div><div class="stat-card__label">Attendance Rate</div></div>
      <div class="stat-card"><div class="stat-card__value" data-countup data-countup-value="${data.avgDailyHours}" data-countup-format="hours">0h</div><div class="stat-card__label">Avg Daily Hours</div></div>
      <div class="stat-card"><div class="stat-card__value" id="rp-days-reported" data-countup-value="${data.daysWorked}">0/${data.totalDays}</div><div class="stat-card__label">Days Reported</div></div>
      <div class="stat-card"><div class="stat-card__value" data-countup data-countup-value="${data.overtimeHours}" data-countup-format="hours">0h</div><div class="stat-card__label">Overtime Hours</div></div>
    </div>

    <div class="section">
      <div class="section__head"><h2>Hours Breakdown</h2></div>
      <div class="card">
        <div class="bar-chart">
          ${data.bars.map((b) => `
            <div class="bar-chart__col">
              <div class="bar-chart__bar" data-grow-height="${b.pct}" style="height:0%;background:${b.hours > 0 ? 'var(--color-primary)' : 'var(--border)'};"></div>
              <div class="bar-chart__label">${b.label}</div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section__head"><h2>Shift Breakdown</h2></div>
      <div class="card">
        <div class="card-row" style="margin-bottom:10px;">
          <span style="display:flex;align-items:center;gap:8px;font-size:14px;"><span style="width:10px;height:10px;border-radius:3px;background:var(--color-day);display:inline-block;"></span>Day Shifts</span>
          <b class="mono">${data.dayShifts}</b>
        </div>
        <div class="card-row">
          <span style="display:flex;align-items:center;gap:8px;font-size:14px;"><span style="width:10px;height:10px;border-radius:3px;background:var(--color-night);display:inline-block;"></span>Night Shifts</span>
          <b class="mono">${data.nightShifts}</b>
        </div>
      </div>
    </div>

    ${profile.earningsEnabled && earnings ? `
    <div class="section">
      <div class="section__head"><h2>Estimated Earnings</h2></div>
      <div class="card">
        <div class="stat-card__value" style="font-size:26px;" data-countup data-countup-value="${earnings.totalPay}" data-countup-format="money">${formatMoney(0, profile.currency || settings.currency)}</div>
        ${earnings.overtimeRateSet && earnings.overtimePay ? `
        <div class="card-row" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <span style="font-size:13px;color:var(--ink-soft);">Regular · ${formatHours(earnings.regularHours)}</span>
          <b class="mono">${formatMoney(earnings.regularPay, profile.currency || settings.currency)}</b>
        </div>
        <div class="card-row" style="margin-top:8px;">
          <span style="font-size:13px;color:var(--ink-soft);">Overtime · ${formatHours(earnings.overtimeHours)}</span>
          <b class="mono">${formatMoney(earnings.overtimePay, profile.currency || settings.currency)}</b>
        </div>` : ''}
        <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <p style="color:var(--ink-faint);font-size:11px;line-height:1.4;">Gross salary — exclusive of overtime and deductions.</p>
        </div>
        ${!earnings.overtimeRateSet && earnings.overtimeHours ? `
        <p style="color:var(--ink-faint);font-size:12px;margin-top:8px;">${formatHours(earnings.overtimeHours)} of this period is overtime, but no Overtime Rate is set — add one in Profile to include it above.</p>
        ` : ''}
      </div>
    </div>` : ''}

    <div class="section" style="padding-bottom:24px;">
      <div class="section__head"><h2>Search History</h2></div>
      <div class="search-bar" style="margin:0 0 10px;">
        ${Icon.search}
        <input type="text" id="rp-search" placeholder="Search notes…" value="${searchQuery}">
      </div>
      <div class="chip-row" style="padding:0 0 12px;">
        ${chip('all', filterStatus, 'status', 'All')}
        ${chip('reported', filterStatus, 'status', 'Reported')}
        ${chip('absent', filterStatus, 'status', 'Absent')}
        ${chip('day', filterShift, 'shift', 'Day Shift')}
        ${chip('night', filterShift, 'shift', 'Night Shift')}
      </div>
      <div id="rp-results">${searchResultsHTML(records)}</div>
    </div>
  `;

  runCountUps(root, {
    hours: (n) => formatHours(n),
    pct: (n) => `${Math.round(n)}%`,
    money: (n) => formatMoney(n, profile.currency || settings.currency)
  });
  const daysReportedEl = root.querySelector('#rp-days-reported');
  if (daysReportedEl) {
    animateNumber(daysReportedEl, 0, data.daysWorked, 700, (n) => `${Math.round(n)}/${data.totalDays}`);
  }
  // Bars start at height:0 in the markup above; nudging to the target on
  // the next frame lets the existing CSS `transition: height` animate the
  // grow-upward effect instead of just appearing at final height.
  requestAnimationFrame(() => {
    root.querySelectorAll('.bar-chart__bar[data-grow-height]').forEach((bar) => {
      bar.style.height = `${bar.dataset.growHeight}%`;
    });
  });

  root.querySelectorAll('[data-period]').forEach((btn) => {
    btn.addEventListener('click', () => { period = btn.dataset.period; paint(root, records); });
  });
  root.querySelector('#rp-download-report').addEventListener('click', () => openDownloadReportMenu(records, profile, settings, monthlyThreshold));

  const resultsEl = root.querySelector('#rp-results');
  root.querySelector('#rp-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    resultsEl.innerHTML = searchResultsHTML(records);
    wireResultClicks(resultsEl, root, records);
  });
  root.querySelectorAll('[data-chip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { chipGroup, chipValue } = btn.dataset;
      if (chipGroup === 'status') filterStatus = chipValue; else filterShift = chipValue;
      paint(root, records);
    });
  });
  wireResultClicks(resultsEl, root, records);
}

function wireResultClicks(resultsEl, root, records) {
  resultsEl.querySelectorAll('.list-item[data-date]').forEach((item) => {
    item.addEventListener('click', () => openAttendanceEditor(item.dataset.date, () => paint(root, records)));
  });
}

function chip(value, active, group, label) {
  const isActive = value === active;
  return `<button type="button" class="chip ${isActive ? 'is-active' : ''}" data-chip data-chip-group="${group}" data-chip-value="${value}">${label}</button>`;
}

function openDownloadReportMenu(records, profile, settings, monthlyThreshold) {
  const today = todayISO();

  const sheet = openSheet({
    title: 'Download Report',
    bodyHTML: `
      <p style="color:var(--ink-soft);font-size:13.5px;margin-bottom:14px;">Get a PDF report, or the raw data as a spreadsheet.</p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button type="button" class="btn btn-secondary btn-block" data-download="weekly">This Week</button>
        <button type="button" class="btn btn-secondary btn-block" data-download="monthly">This Month</button>
        <button type="button" class="btn btn-secondary btn-block" data-download="yearly">This Year</button>
      </div>
      <div style="border-top:1px solid var(--border);margin:18px 0 14px;"></div>
      <button type="button" class="btn btn-ghost btn-block" data-download="csv">Download as Spreadsheet (CSV)</button>
    `
  });

  sheet.querySelectorAll('[data-download]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const kind = btn.dataset.download;
      if (kind === 'csv') {
        await exportCSV();
        closeSheet();
        showToast('Spreadsheet downloaded');
        return;
      }
      downloadPeriodReport(kind, today, records, profile, settings, monthlyThreshold);
    });
  });
}

function downloadPeriodReport(kind, anchorISO, records, profile, settings, monthlyThreshold) {
  if (!isPdfLibraryAvailable()) {
    showToast('Downloading a report needs an internet connection the first time it\u2019s used');
    return;
  }

  let periodInfo;
  if (kind === 'monthly') {
    const [y, m] = anchorISO.split('-').map(Number);
    periodInfo = { kind: 'monthly', monthName: MONTH_NAMES[m - 1], year: y };
  } else if (kind === 'yearly') {
    periodInfo = { kind: 'yearly', year: Number(anchorISO.split('-')[0]) };
  } else {
    periodInfo = { kind: 'weekly', weekStart: weekOf(anchorISO)[0] };
  }

  const data = computePeriod(kind, records, anchorISO, monthlyThreshold);
  const earnings = profile.earningsEnabled && profile.earnings
    ? computeEarnings(data.relevantRecords, records, profile.earnings, monthlyThreshold, kind !== 'weekly')
    : null;

  const map = new Map(records.map((r) => [r.date, r]));
  const overtimeByDate = getDailyOvertimeBreakdown(records, monthlyThreshold);
  const dayRows = data.dates.map((date) => {
    const record = map.get(date) || null;
    const overtimeHours = overtimeByDate.get(date)?.overtimeHours || 0;
    return { date, record, overtimeHours };
  });

  try {
    const doc = buildReportPDF({ periodInfo, data, earnings, profile, settings, dayRows });
    doc.save(`attendra-${kind}-report-${anchorISO}.pdf`);
    closeSheet();
    showToast('Report downloaded');
  } catch (err) {
    showToast(err.message || 'Could not download report');
  }
}

function searchResultsHTML(records) {
  const q = searchQuery.trim().toLowerCase();
  let filtered = records.filter((r) => {
    if (filterStatus === 'reported' && r.reported !== true) return false;
    if (filterStatus === 'absent' && r.reported !== false) return false;
    if (filterShift === 'day' && r.shift !== 'day') return false;
    if (filterShift === 'night' && r.shift !== 'night') return false;
    if (q && !(r.notes || '').toLowerCase().includes(q) && !r.date.includes(q)) return false;
    return true;
  }).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);

  if (!filtered.length) {
    return `<div class="empty-state">${Icon.search}<h3>No matches</h3><p>Try a different search or filter.</p></div>`;
  }

  return filtered.map((r) => {
    const reported = r.reported === true;
    const bg = reported ? (r.shift === 'night' ? 'var(--color-night-light)' : 'var(--color-day-light)') : 'var(--color-danger-light)';
    const color = reported ? (r.shift === 'night' ? 'var(--color-night-ink)' : 'var(--color-day-ink)') : 'var(--color-danger-ink)';
    return `
      <div class="list-item" data-date="${r.date}" role="button" tabindex="0">
        <div class="list-item__icon" style="background:${bg};color:${color};">${reported ? Icon.check : Icon.x}</div>
        <div>
          <div class="list-item__title">${formatDateShort(r.date)}</div>
          <div class="list-item__sub">${r.notes || (reported ? `${r.shift === 'night' ? 'Night' : 'Day'} Shift` : 'Absent')}</div>
        </div>
        <div class="list-item__meta">${reported ? formatHours(r.hoursWorked) : '—'}</div>
      </div>`;
  }).join('');
}

export function computePeriod(kind, records, anchorISO, monthlyThreshold) {
  const map = new Map(records.map((r) => [r.date, r]));
  const today = todayISO();
  const anchor = anchorISO || today;
  let dates = [];
  let bars = [];

  if (kind === 'weekly') {
    dates = weekOf(anchor);
    bars = dates.map((iso, i) => {
      const r = map.get(iso);
      return { label: DOW_SHORT[i], hours: r?.hoursWorked || 0 };
    });
  } else if (kind === 'monthly') {
    const [y, m] = anchor.split('-').map(Number);
    const total = daysInMonth(y, m - 1);
    dates = Array.from({ length: total }, (_, i) => `${y}-${String(m).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
    // condense to weekly buckets for the bar chart (max ~5 bars)
    const weeks = [[], [], [], [], []];
    dates.forEach((iso, i) => weeks[Math.min(4, Math.floor(i / 7))].push(iso));
    bars = weeks.filter((w) => w.length).map((w, i) => ({
      label: `W${i + 1}`,
      hours: w.reduce((sum, iso) => sum + (map.get(iso)?.hoursWorked || 0), 0)
    }));
  } else {
    const y = Number(anchor.split('-')[0]);
    const jan1 = new Date(y, 0, 1);
    const dec31 = new Date(y, 11, 31);
    const todayDate = parseISODate(today);
    // Cap at Dec 31 for a fully-past year, or at today for the current
    // (partial-so-far) year — whichever is earlier.
    const endDate = dec31 < todayDate ? dec31 : todayDate;
    dates = [];
    for (let d = new Date(jan1); d <= endDate; d.setDate(d.getDate() + 1)) {
      dates.push(toISODate(d));
    }
    bars = MONTH_NAMES.map((name, i) => {
      const monthKey = `${y}-${String(i + 1).padStart(2, '0')}`;
      const hours = records.filter((r) => r.date.startsWith(monthKey)).reduce((sum, r) => sum + (r.hoursWorked || 0), 0);
      return { label: name.slice(0, 1), hours };
    });
  }

  const maxHours = Math.max(1, ...bars.map((b) => b.hours));
  bars = bars.map((b) => ({ ...b, pct: Math.max(4, Math.round((b.hours / maxHours) * 100)) }));

  // Only count days up to and including today when computing rates — future
  // dates in the period haven't happened yet and shouldn't dilute the percentage.
  const elapsedDates = dates.filter((iso) => iso <= today);
  const relevantRecords = elapsedDates.map((iso) => map.get(iso)).filter(Boolean);

  const daysWorked = relevantRecords.filter((r) => r.reported === true).length;
  const daysAbsent = relevantRecords.filter((r) => r.reported === false).length;
  const totalHours = relevantRecords.reduce((sum, r) => sum + (r.reported ? (r.hoursWorked || 0) : 0), 0);
  // Same fix as Dashboard: overtime must include auto-detected hours, not
  // just ones the user manually marked, or it silently shows 0 for anyone
  // who crossed the threshold without ever tapping the overtime toggle.
  const overtimeHours = computeEarnings(relevantRecords, records, {}, monthlyThreshold, false).overtimeHours;
  const totalDays = elapsedDates.length || 1;
  const attendancePct = totalDays ? Math.round((daysWorked / totalDays) * 100) : 0;
  const avgDailyHours = daysWorked ? Math.round((totalHours / daysWorked) * 100) / 100 : 0;
  const dayShifts = relevantRecords.filter((r) => r.reported && r.shift === 'day').length;
  const nightShifts = relevantRecords.filter((r) => r.reported && r.shift === 'night').length;

  return { totalHours, overtimeHours, attendancePct, avgDailyHours, daysWorked, totalDays, dayShifts, nightShifts, bars, relevantRecords, dates: elapsedDates };
}
