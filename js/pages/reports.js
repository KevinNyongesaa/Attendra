/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { AttendanceDB } from '../services/db.js';
import { Storage } from '../services/storage.js';
import { Icon } from '../utils/icons.js';
import { exportCSV, exportJSONBackup } from '../services/export.js';
import { weekOf, todayISO, daysInMonth, DOW_SHORT, MONTH_NAMES, toISODate, parseISODate } from '../utils/date.js';
import { formatHours, formatMoney, formatDateShort } from '../utils/format.js';
import { showToast } from '../utils/toast.js';
import { openAttendanceEditor } from '../components/attendanceEditor.js';
import { computeEarnings, recordOvertimeHours, DEFAULT_MONTHLY_THRESHOLD } from '../utils/earnings.js';
import { openSheet, closeSheet } from '../components/sheet.js';
import { buildReportPDF, isPdfLibraryAvailable } from '../services/pdfReport.js';

let period = 'weekly';
let searchQuery = '';
let filterShift = 'all';
let filterStatus = 'all';

export async function renderReports(root) {
  root.innerHTML = `<div class="topbar"><div class="topbar__title"><h1>Reports</h1><span>Loading…</span></div></div>`;
  const records = await AttendanceDB.getAll();
  paint(root, records);
}

function paint(root, records) {
  const profile = Storage.getProfile() || {};
  const settings = Storage.getSettings();
  const monthlyThreshold = (profile.earnings && profile.earnings.monthlyOvertimeThreshold) || DEFAULT_MONTHLY_THRESHOLD;
  const data = computePeriod(period, records);
  const earnings = profile.earningsEnabled && profile.earnings
    ? computeEarnings(data.relevantRecords, records, profile.earnings, monthlyThreshold, period !== 'weekly')
    : null;

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Reports</h1><span>Your attendance, summarized</span></div>
      <button class="topbar__action" id="rp-export" aria-label="Export">${Icon.download}</button>
    </div>

    <div class="report-tabs">
      <div class="segmented">
        <button data-period="weekly" class="${period === 'weekly' ? 'is-active' : ''}">Weekly</button>
        <button data-period="monthly" class="${period === 'monthly' ? 'is-active' : ''}">Monthly</button>
        <button data-period="yearly" class="${period === 'yearly' ? 'is-active' : ''}">Yearly</button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="stat-card__value">${formatHours(data.totalHours)}</div><div class="stat-card__label">Hours Worked</div></div>
      <div class="stat-card"><div class="stat-card__value">${data.attendancePct}%</div><div class="stat-card__label">Attendance Rate</div></div>
      <div class="stat-card"><div class="stat-card__value">${formatHours(data.avgDailyHours)}</div><div class="stat-card__label">Avg Daily Hours</div></div>
      <div class="stat-card"><div class="stat-card__value">${data.daysWorked}/${data.totalDays}</div><div class="stat-card__label">Days Reported</div></div>
      <div class="stat-card"><div class="stat-card__value">${formatHours(data.overtimeHours)}</div><div class="stat-card__label">Overtime Hours</div></div>
    </div>

    <div class="section">
      <div class="section__head"><h2>Hours Breakdown</h2></div>
      <div class="card">
        <div class="bar-chart">
          ${data.bars.map((b) => `
            <div class="bar-chart__col">
              <div class="bar-chart__bar" style="height:${b.pct}%;background:${b.hours > 0 ? 'var(--color-primary)' : 'var(--border)'};"></div>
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
        <div class="stat-card__value" style="font-size:26px;">${formatMoney(earnings.totalPay, profile.currency || settings.currency)}</div>
        ${earnings.overtimeHours && !earnings.overtimeRateSet ? `<div class="stat-card__label">Gross — exclusive of overtime</div>` : ''}
        ${earnings.overtimeRateSet && earnings.overtimePay ? `
        <div class="card-row" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <span style="font-size:13px;color:var(--ink-soft);">Regular · ${formatHours(earnings.regularHours)}</span>
          <b class="mono">${formatMoney(earnings.regularPay, profile.currency || settings.currency)}</b>
        </div>
        <div class="card-row" style="margin-top:8px;">
          <span style="font-size:13px;color:var(--ink-soft);">Overtime · ${formatHours(earnings.overtimeHours)}</span>
          <b class="mono">${formatMoney(earnings.overtimePay, profile.currency || settings.currency)}</b>
        </div>` : ''}
        ${!earnings.overtimeRateSet && earnings.overtimeHours ? `
        <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <p style="color:var(--ink-faint);font-size:12px;">${formatHours(earnings.overtimeHours)} of this period is overtime, but no Overtime Rate is set — the total above excludes it. Add an Overtime Rate in Profile to include it.</p>
        </div>` : ''}
      </div>
    </div>` : ''}

    <div class="section">
      <div class="section__head"><h2>Export</h2></div>
      <div style="display:flex;gap:10px;">
        <button class="btn btn-secondary btn-block" id="rp-csv">Export CSV</button>
        <button class="btn btn-secondary btn-block" id="rp-json">Backup JSON</button>
      </div>
      <button class="btn btn-primary btn-block" id="rp-pdf" style="margin-top:10px;">Export PDF Report</button>
    </div>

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

  root.querySelectorAll('[data-period]').forEach((btn) => {
    btn.addEventListener('click', () => { period = btn.dataset.period; paint(root, records); });
  });
  root.querySelector('#rp-csv').addEventListener('click', async () => { await exportCSV(); showToast('CSV exported'); });
  root.querySelector('#rp-json').addEventListener('click', async () => { await exportJSONBackup(); showToast('Backup downloaded'); });
  root.querySelector('#rp-export').addEventListener('click', async () => { await exportJSONBackup(); showToast('Backup downloaded'); });
  root.querySelector('#rp-pdf').addEventListener('click', () => openPdfPeriodPicker(records, profile, settings, monthlyThreshold));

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

function openPdfPeriodPicker(records, profile, settings, monthlyThreshold) {
  const today = todayISO();
  let pdfKind = period;

  function fieldHTML() {
    if (pdfKind === 'monthly') {
      return `<div class="form-group"><label for="pdf-month">Month</label><input type="month" id="pdf-month" max="${today.slice(0, 7)}" value="${today.slice(0, 7)}"></div>`;
    }
    if (pdfKind === 'yearly') {
      const currentYear = Number(today.slice(0, 4));
      const options = Array.from({ length: 5 }, (_, i) => currentYear - i);
      return `<div class="form-group"><label for="pdf-year">Year</label><select id="pdf-year">${options.map((y) => `<option value="${y}">${y}</option>`).join('')}</select></div>`;
    }
    return `<div class="form-group"><label for="pdf-week-date">Any day in the week</label><input type="date" id="pdf-week-date" max="${today}" value="${today}"></div>`;
  }

  const sheet = openSheet({
    title: 'Export PDF Report',
    bodyHTML: `
      <div class="form-group">
        <label>Report Type</label>
        <div class="segmented" data-field="pdf-kind">
          <button type="button" data-value="weekly" class="${pdfKind === 'weekly' ? 'is-active' : ''}">Weekly</button>
          <button type="button" data-value="monthly" class="${pdfKind === 'monthly' ? 'is-active' : ''}">Monthly</button>
          <button type="button" data-value="yearly" class="${pdfKind === 'yearly' ? 'is-active' : ''}">Yearly</button>
        </div>
      </div>
      <div id="pdf-field">${fieldHTML()}</div>
      <button type="button" class="btn btn-primary btn-block" id="pdf-generate" style="margin-top:8px;">Generate PDF</button>
    `
  });

  const body = sheet.querySelector('.sheet__body');
  const fieldContainer = body.querySelector('#pdf-field');

  body.querySelectorAll('[data-field="pdf-kind"] button').forEach((btn) => {
    btn.addEventListener('click', () => {
      pdfKind = btn.dataset.value;
      body.querySelectorAll('[data-field="pdf-kind"] button').forEach((b) => b.classList.toggle('is-active', b === btn));
      fieldContainer.innerHTML = fieldHTML();
    });
  });

  body.querySelector('#pdf-generate').addEventListener('click', () => {
    if (!isPdfLibraryAvailable()) {
      showToast('PDF export needs an internet connection the first time it\u2019s used');
      return;
    }
    let anchorISO = today;
    let periodInfo;
    if (pdfKind === 'monthly') {
      const val = body.querySelector('#pdf-month').value;
      if (!val) { showToast('Choose a month'); return; }
      const [y, m] = val.split('-').map(Number);
      anchorISO = `${val}-01`;
      periodInfo = { kind: 'monthly', monthName: MONTH_NAMES[m - 1], year: y };
    } else if (pdfKind === 'yearly') {
      const y = Number(body.querySelector('#pdf-year').value);
      anchorISO = `${y}-01-01`;
      periodInfo = { kind: 'yearly', year: y };
    } else {
      const val = body.querySelector('#pdf-week-date').value;
      if (!val) { showToast('Choose a date'); return; }
      anchorISO = val;
      periodInfo = { kind: 'weekly', weekStart: weekOf(val)[0] };
    }

    const data = computePeriod(pdfKind, records, anchorISO);
    const earnings = profile.earningsEnabled && profile.earnings
      ? computeEarnings(data.relevantRecords, records, profile.earnings, monthlyThreshold, pdfKind !== 'weekly')
      : null;

    const map = new Map(records.map((r) => [r.date, r]));
    const dayRows = data.dates.map((date) => ({ date, record: map.get(date) || null }));

    try {
      const doc = buildReportPDF({ periodInfo, data, earnings, profile, settings, dayRows });
      const filename = `attendra-${pdfKind}-report-${anchorISO}.pdf`;
      doc.save(filename);
      closeSheet();
      showToast('PDF report downloaded');
    } catch (err) {
      showToast(err.message || 'Could not generate PDF');
    }
  });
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

export function computePeriod(kind, records, anchorISO) {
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
  const overtimeHours = relevantRecords.reduce((sum, r) => sum + recordOvertimeHours(r), 0);
  const totalDays = elapsedDates.length || 1;
  const attendancePct = totalDays ? Math.round((daysWorked / totalDays) * 100) : 0;
  const avgDailyHours = daysWorked ? Math.round((totalHours / daysWorked) * 100) / 100 : 0;
  const dayShifts = relevantRecords.filter((r) => r.reported && r.shift === 'day').length;
  const nightShifts = relevantRecords.filter((r) => r.reported && r.shift === 'night').length;

  return { totalHours, overtimeHours, attendancePct, avgDailyHours, daysWorked, totalDays, dayShifts, nightShifts, bars, relevantRecords, dates: elapsedDates };
}
