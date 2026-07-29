/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { AttendanceDB } from '../services/db.js';
import { Storage } from '../services/storage.js';
import { Icon } from '../utils/icons.js';
import { getMonthlyBreakdown, DEFAULT_MONTHLY_THRESHOLD } from '../utils/earnings.js';
import { formatHours, formatMoney, formatDateShort } from '../utils/format.js';
import { MONTH_NAMES } from '../utils/date.js';
import { openAttendanceEditor } from '../components/attendanceEditor.js';

let viewYear, viewMonth;

export async function renderEarnings(root, { navigate }) {
  const now = new Date();
  if (viewYear === undefined) { viewYear = now.getFullYear(); viewMonth = now.getMonth(); }

  const profile = Storage.getProfile() || {};
  root.innerHTML = `<div class="topbar"><div class="topbar__title"><h1>Earnings</h1><span>Loading…</span></div></div>`;

  if (!profile.earningsEnabled) {
    root.innerHTML = emptyStateHTML();
    root.querySelector('#er-enable').addEventListener('click', () => navigate('profile-edit'));
    return;
  }

  const records = await AttendanceDB.getAll();
  paint(root, records, profile, navigate);
}

function emptyStateHTML() {
  return `
    <div class="topbar"><div class="topbar__title"><h1>Earnings</h1><span>Regular &amp; overtime pay, in detail</span></div></div>
    <div class="empty-state" style="margin-top:20px;">
      ${Icon.wallet}
      <h3>Earnings tracking is off</h3>
      <p>Turn it on in your Profile to see a detailed monthly breakdown here.</p>
      <button class="btn btn-primary" id="er-enable" style="margin-top:16px;">Go to Profile</button>
    </div>`;
}

function paint(root, records, profile, navigate) {
  const monthlyThreshold = (profile.earnings && profile.earnings.monthlyOvertimeThreshold) || DEFAULT_MONTHLY_THRESHOLD;
  const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const data = getMonthlyBreakdown(records, profile.earnings, monthlyThreshold, monthKey);
  const overtimeDays = data.days.filter((d) => d.overtimeHours > 0);
  const pct = Math.min(100, Math.round((data.regularHours / data.monthlyThreshold) * 100));

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Earnings</h1><span>Regular &amp; overtime pay, in detail</span></div>
    </div>

    <div class="cal-header">
      <button class="icon-btn" id="er-prev" aria-label="Previous month">${Icon.chevronLeft}</button>
      <h2>${MONTH_NAMES[viewMonth]} ${viewYear}</h2>
      <button class="icon-btn" id="er-next" aria-label="Next month">${Icon.chevronRight}</button>
    </div>

    <div class="section" style="padding-top:6px;">
      <div class="card">
        <div class="stat-card__value" style="font-size:28px;">${formatMoney(data.totalPay, profile.currency)}</div>
        <div class="stat-card__label">Total pay this month</div>
        <div class="card-row" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);">
          <span style="font-size:13px;color:var(--ink-soft);">Regular · ${formatHours(data.regularHours)}</span>
          <b class="mono">${formatMoney(data.regularPay, profile.currency)}</b>
        </div>
        <div class="card-row" style="margin-top:8px;">
          <span style="font-size:13px;color:var(--ink-soft);">Overtime · ${formatHours(data.overtimeHours)}</span>
          <b class="mono">${data.overtimeRateSet ? formatMoney(data.overtimePay, profile.currency) : '—'}</b>
        </div>
        ${!data.overtimeRateSet && data.overtimeHours ? `<p style="color:var(--ink-faint);font-size:12px;margin-top:10px;">No Overtime Rate is set — add one in Profile to include overtime above.</p>` : ''}
        <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <p style="color:var(--ink-faint);font-size:11px;line-height:1.4;">Gross salary — exclusive of overtime and deductions.</p>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section__head"><h2>Toward Auto-Overtime</h2></div>
      <div class="card">
        <div class="card-row" style="margin-bottom:8px;">
          <span style="font-size:12.5px;color:var(--ink-faint);font-weight:600;">Regular hours this month</span>
          <span class="mono" style="font-size:12.5px;color:var(--ink-faint);">${formatHours(data.regularHours)} / ${data.monthlyThreshold}h</span>
        </div>
        <div class="progress-track"><div class="progress-fill ${pct >= 100 ? 'is-complete' : ''}" style="width:${pct}%;"></div></div>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-card__icon" style="background:var(--color-night-light);color:var(--color-night-ink);">${Icon.check}</div>
        <div class="stat-card__value">${formatHours(data.manualOvertimeHours)}</div>
        <div class="stat-card__label">Manually Marked</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__icon" style="background:var(--color-primary-light);color:var(--color-primary-ink);">${Icon.refresh}</div>
        <div class="stat-card__value">${formatHours(data.autoOvertimeHours)}</div>
        <div class="stat-card__label">Auto-Detected</div>
      </div>
    </div>

    <div class="section" style="padding-bottom:24px;">
      <div class="section__head"><h2>Overtime Days</h2></div>
      ${overtimeDays.length ? overtimeDays.map(dayRow).join('') : emptyOvertimeDays()}
    </div>
  `;

  root.querySelector('#er-prev').addEventListener('click', () => shiftMonth(-1, root, records, profile, navigate));
  root.querySelector('#er-next').addEventListener('click', () => shiftMonth(1, root, records, profile, navigate));
  root.querySelectorAll('.list-item[data-date]').forEach((item) => {
    item.addEventListener('click', () => openAttendanceEditor(item.dataset.date, async () => {
      const fresh = await AttendanceDB.getAll();
      paint(root, fresh, profile, navigate);
    }));
  });
}

function shiftMonth(delta, root, records, profile, navigate) {
  let m = viewMonth + delta;
  let y = viewYear;
  if (m < 0) { m = 11; y -= 1; }
  if (m > 11) { m = 0; y += 1; }
  viewMonth = m; viewYear = y;
  paint(root, records, profile, navigate);
}

function dayRow(d) {
  const badges = [];
  if (d.manualOvertime > 0) badges.push(`<span class="badge badge-manual">Manual ${formatHours(d.manualOvertime)}</span>`);
  if (d.autoOvertime > 0) badges.push(`<span class="badge badge-auto">Auto ${formatHours(d.autoOvertime)}</span>`);
  return `
    <div class="list-item" data-date="${d.date}" role="button" tabindex="0">
      <div class="list-item__icon" style="background:var(--color-day-light);color:var(--color-day-ink);">${Icon.streak}</div>
      <div>
        <div class="list-item__title">${formatDateShort(d.date)} · ${d.shift === 'night' ? 'Night' : 'Day'}</div>
        <div class="list-item__sub" style="display:flex;gap:6px;margin-top:4px;">${badges.join('')}</div>
      </div>
      <div class="list-item__meta">${formatHours(d.overtimeHours)}</div>
    </div>`;
}

function emptyOvertimeDays() {
  return `<div class="empty-state">${Icon.streak}<h3>No overtime this month</h3><p>Days you mark or that pass your threshold will show up here.</p></div>`;
}
