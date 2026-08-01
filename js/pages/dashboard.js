/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { AttendanceDB } from '../services/db.js';
import { Storage } from '../services/storage.js';
import { Icon } from '../utils/icons.js';
import { todayISO, isToday, isFuture, buildMonthGrid, DOW_SHORT, parseISODate } from '../utils/date.js';
import { formatDateLong, formatHours, formatMoney, formatTime12, formatDateShort } from '../utils/format.js';
import { openAttendanceEditor } from '../components/attendanceEditor.js';
import { computeEarnings, DEFAULT_MONTHLY_THRESHOLD } from '../utils/earnings.js';
import { exportJSONBackup } from '../services/export.js';
import { showToast } from '../utils/toast.js';
import { runCountUps } from '../utils/animateNumber.js';

export async function renderDashboard(root, { navigate }) {
  const profile = Storage.getProfile() || {};
  const settings = Storage.getSettings();
  const firstName = (profile.fullName || '').split(' ')[0] || 'there';
  const today = todayISO();
  const monthlyThreshold = (profile.earnings && profile.earnings.monthlyOvertimeThreshold) || DEFAULT_MONTHLY_THRESHOLD;

  root.innerHTML = skeletonHTML(firstName);

  const [todayRecord, allRecords] = await Promise.all([
    AttendanceDB.getByDate(today),
    AttendanceDB.getAll()
  ]);

  const stats = computeStats(allRecords, today);
  const recent = [...allRecords].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);

  root.innerHTML = contentHTML({ profile, firstName, today, todayRecord, stats, allRecords, recent, settings, monthlyThreshold });
  runCountUps(root, {
    int: (n) => String(Math.round(n)),
    hours: (n) => formatHours(n),
    money: (n) => formatMoney(n, profile.currency || settings.currency)
  });
  wireEvents(root, { navigate, today, refresh: () => renderDashboard(root, { navigate }) });
}

function skeletonHTML(firstName) {
  return `
    <div class="topbar">
      <div class="topbar__title"><h1>Hi, ${firstName}</h1><span>Loading your record…</span></div>
    </div>
    <div class="stat-grid" style="margin-top:8px;">
      ${Array.from({ length: 4 }).map(() => '<div class="skel" style="height:96px;"></div>').join('')}
    </div>`;
}

function computeStats(records, today) {
  const map = new Map(records.map((r) => [r.date, r]));
  const thisMonth = today.slice(0, 7);
  let daysWorked = 0, daysAbsent = 0, totalHours = 0, dayShifts = 0, nightShifts = 0;
  const monthRecords = [];
  records.forEach((r) => {
    if (r.date.slice(0, 7) !== thisMonth) return;
    if (r.reported) {
      daysWorked++;
      totalHours += r.hoursWorked || 0;
      if (r.shift === 'day') dayShifts++;
      if (r.shift === 'night') nightShifts++;
      monthRecords.push(r);
    } else if (r.reported === false) {
      daysAbsent++;
    }
  });

  // streak: consecutive reported days ending today (or yesterday if today not logged yet)
  let streak = 0;
  let cursor = parseISODate(today);
  if (!map.get(today) || map.get(today).reported !== true) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i++) {
    const iso = toKey(cursor);
    const rec = map.get(iso);
    if (rec && rec.reported === true) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else break;
  }

  return { daysWorked, daysAbsent, totalHours, dayShifts, nightShifts, streak, map, monthRecords };
}

function toKey(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function shouldShowBackupReminder(allRecords) {
  const settings = Storage.getSettings();
  if (settings.backupReminderSnoozedUntil && Date.now() < settings.backupReminderSnoozedUntil) return false;
  const lastBackup = Storage.getLastBackupAt();
  if (!lastBackup) return allRecords.length >= 5;
  return (Date.now() - lastBackup) > THIRTY_DAYS_MS;
}

function heatmapHTML(map, today) {
  const [y, m] = today.split('-').map(Number);
  const grid = buildMonthGrid(y, m - 1);
  const dowRow = DOW_SHORT.map((d) => `<div class="heatmap__dow">${d}</div>`).join('');
  const cells = grid.map((iso) => {
    if (!iso) return '<div></div>';
    const rec = map.get(iso);
    const day = Number(iso.split('-')[2]);
    let cls = '';
    if (isFuture(iso)) cls = 'is-future';
    else if (rec && rec.reported === true) cls = rec.shift === 'night' ? 'is-night' : 'is-day';
    else if (rec && rec.reported === false) cls = 'is-absent';
    if (isToday(iso)) cls += ' is-today';
    return `<div class="heatmap__cell ${cls}" data-date="${iso}">${day}</div>`;
  }).join('');
  return `<div class="heatmap">${dowRow}${cells}</div>`;
}

function contentHTML({ profile, firstName, today, todayRecord, stats, allRecords, recent, settings, monthlyThreshold }) {
  const punchStatus = !todayRecord
    ? { label: 'Not logged yet', sub: 'Tap to log today\u2019s attendance' }
    : todayRecord.reported
      ? { label: `${todayRecord.shift === 'night' ? 'Night' : 'Day'} Shift · ${formatHours(todayRecord.hoursWorked)}`, sub: `${formatTime12(todayRecord.startTime)} – ${formatTime12(todayRecord.endTime)}` }
      : { label: 'Marked Absent', sub: todayRecord.notes || 'No notes added' };

  // Always compute the real hours breakdown (manual + auto-detected overtime),
  // independent of whether earnings/pay tracking is turned on — overtime is
  // an hours concept, not a pay concept, so the stat card must reflect it
  // even when the user never enabled earnings.
  const monthBreakdown = computeEarnings(stats.monthRecords, allRecords, profile.earnings || {}, monthlyThreshold, true);
  const earnings = profile.earningsEnabled && profile.earnings ? monthBreakdown : null;

  return `
    <div class="topbar">
      <div class="topbar__title"><h1>Hi, ${firstName}</h1><span>${formatDateLong(today)}</span></div>
      <button class="topbar__action" id="dash-settings" aria-label="Settings">${Icon.settings}</button>
    </div>

    <div class="punchcard" id="dash-punch" role="button" tabindex="0">
      <div class="punchcard__row">
        <div>
          <div style="font-size:12.5px;opacity:.8;font-weight:600;">TODAY'S ATTENDANCE</div>
          <div style="font-family:var(--font-display);font-size:20px;font-weight:700;margin-top:4px;">${punchStatus.label}</div>
        </div>
        <span class="punchcard__badge">${Icon.streak} ${stats.streak}</span>
      </div>
      <div class="punchcard__stub">
        <span style="font-size:12.5px;opacity:.85;">${punchStatus.sub}</span>
        <span class="mono punchcard__chevron" style="opacity:.85;">${Icon.chevronRight}</span>
      </div>
    </div>

    <div class="stat-grid stagger-in">
      <div class="stat-card"><div class="stat-card__icon" style="background:var(--color-secondary-light);color:var(--color-secondary-ink);">${Icon.check}</div><div class="stat-card__value" data-countup data-countup-value="${stats.daysWorked}" data-countup-format="int">0</div><div class="stat-card__label">Days Worked</div></div>
      <div class="stat-card"><div class="stat-card__icon" style="background:var(--color-danger-light);color:var(--color-danger-ink);">${Icon.x}</div><div class="stat-card__value" data-countup data-countup-value="${stats.daysAbsent}" data-countup-format="int">0</div><div class="stat-card__label">Days Absent</div></div>
      <div class="stat-card"><div class="stat-card__icon" style="background:var(--color-primary-light);color:var(--color-primary-ink);">${Icon.clock}</div><div class="stat-card__value" data-countup data-countup-value="${stats.totalHours}" data-countup-format="hours">0h</div><div class="stat-card__label">Hours This Month</div></div>
      <div class="stat-card"><div class="stat-card__icon" style="background:var(--color-day-light);color:var(--color-day-ink);">${Icon.streak}</div><div class="stat-card__value" data-countup data-countup-value="${monthBreakdown.overtimeHours}" data-countup-format="hours">0h</div><div class="stat-card__label">Overtime This Month</div></div>
    </div>

    ${shouldShowBackupReminder(allRecords) ? `
    <div class="section">
      <div class="card reminder-card">
        <button class="icon-btn reminder-card__dismiss" id="dash-backup-dismiss" aria-label="Dismiss">${Icon.x}</button>
        <div class="card-row" style="align-items:flex-start;">
          <div class="settings-item__icon" style="background:var(--color-day-light);color:var(--color-day-ink);flex-shrink:0;">${Icon.download}</div>
          <div style="padding-right:24px;">
            <h3 style="font-size:14px;">Back up your data</h3>
            <p style="color:var(--ink-faint);font-size:12.5px;margin-top:2px;">Your records live only on this device. A quick backup keeps them safe.</p>
          </div>
        </div>
        <button class="btn btn-primary btn-block" id="dash-backup-now" style="margin-top:14px;">Back Up Now</button>
      </div>
    </div>` : ''}

    <div class="section">
      <div class="section__head"><h2>Shift Split</h2></div>
      <div class="card card-row">
        <div style="display:flex;align-items:center;gap:10px;"><span style="width:10px;height:10px;border-radius:3px;background:var(--color-day);display:inline-block;"></span> Day <b class="mono">${stats.dayShifts}</b></div>
        <div style="display:flex;align-items:center;gap:10px;"><span style="width:10px;height:10px;border-radius:3px;background:var(--color-night);display:inline-block;"></span> Night <b class="mono">${stats.nightShifts}</b></div>
      </div>
    </div>

    ${earnings !== null ? `
    <div class="section">
      <div class="section__head"><h2>Estimated Earnings</h2></div>
      <div class="card">
        <div class="stat-card__value" style="font-size:26px;" data-countup data-countup-value="${earnings.totalPay}" data-countup-format="money">${formatMoney(0, profile.currency || settings.currency)}</div>
        <div class="stat-card__label">This month, based on your saved rates</div>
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
        <p style="color:var(--ink-faint);font-size:12px;margin-top:8px;">You have ${formatHours(earnings.overtimeHours)} of overtime this month, but no Overtime Rate is set — add one in Profile to include it above.</p>
        ` : ''}
        <div class="card-row" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <span style="font-size:12.5px;color:var(--ink-faint);">Hours worked toward auto-overtime</span>
          <span class="mono" style="font-size:12.5px;color:var(--ink-faint);">${formatHours(stats.totalHours)} / ${earnings.monthlyThreshold}h</span>
        </div>
      </div>
    </div>` : ''}

    <div class="section">
      <div class="section__head"><h2>This Month</h2><a href="#/calendar" class="section__link">Full calendar</a></div>
      <div class="card">${heatmapHTML(stats.map, today)}</div>
    </div>

    <div class="section">
      <div class="section__head"><h2>Recent Attendance</h2><a href="#/reports" class="section__link">Reports</a></div>
      ${recent.length ? recent.map(recentItem).join('') : emptyRecent()}
    </div>
  `;
}

function recentItem(r) {
  const reported = r.reported === true;
  const iconBg = reported ? (r.shift === 'night' ? 'var(--color-night-light)' : 'var(--color-day-light)') : 'var(--color-danger-light)';
  const iconColor = reported ? (r.shift === 'night' ? 'var(--color-night-ink)' : 'var(--color-day-ink)') : 'var(--color-danger-ink)';
  const icon = reported ? Icon.check : Icon.x;
  return `
    <div class="list-item" data-date="${r.date}" role="button" tabindex="0">
      <div class="list-item__icon" style="background:${iconBg};color:${iconColor};">${icon}</div>
      <div>
        <div class="list-item__title">${formatDateShort(r.date)}</div>
        <div class="list-item__sub">${reported ? `${r.shift === 'night' ? 'Night Shift' : 'Day Shift'}` : 'Absent'}</div>
      </div>
      <div class="list-item__meta">${reported ? formatHours(r.hoursWorked) : '—'}</div>
    </div>`;
}

function emptyRecent() {
  return `<div class="empty-state">${Icon.calendar}<h3>No attendance yet</h3><p>Log your first day to see it appear here.</p></div>`;
}

function wireEvents(root, { navigate, today, refresh }) {
  const punch = root.querySelector('#dash-punch');
  punch.addEventListener('click', () => openAttendanceEditor(today, refresh));
  root.querySelector('#dash-settings').addEventListener('click', () => navigate('settings'));
  root.querySelectorAll('.heatmap__cell[data-date]').forEach((cell) => {
    cell.addEventListener('click', () => openAttendanceEditor(cell.dataset.date, refresh));
  });
  root.querySelectorAll('.list-item[data-date]').forEach((item) => {
    item.addEventListener('click', () => openAttendanceEditor(item.dataset.date, refresh));
  });

  const dismissBtn = root.querySelector('#dash-backup-dismiss');
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      Storage.snoozeBackupReminder(7);
      refresh();
    });
  }
  const backupBtn = root.querySelector('#dash-backup-now');
  if (backupBtn) {
    backupBtn.addEventListener('click', async () => {
      await exportJSONBackup();
      showToast('Backup downloaded');
      refresh();
    });
  }

  initPullToRefresh(refresh);
}

let pullIndicatorEl = null;
let pullListenersAttached = false;
let currentOnRefresh = null;

function initPullToRefresh(onRefresh) {
  currentOnRefresh = onRefresh;
  if (!pullIndicatorEl) {
    pullIndicatorEl = document.createElement('div');
    pullIndicatorEl.className = 'pull-indicator';
    pullIndicatorEl.innerHTML = Icon.refresh;
    document.body.appendChild(pullIndicatorEl);
  }
  // Attach the actual DOM listeners exactly once — re-renders just update
  // currentOnRefresh above, since ES modules are singletons and this state
  // persists across calls without needing to re-wire anything.
  if (pullListenersAttached) return;
  pullListenersAttached = true;

  const indicator = pullIndicatorEl;
  const threshold = 64;
  let startY = null;
  let pulling = false;

  function isDashboardActive() {
    return !!document.getElementById('dash-punch');
  }
  function scrollTop() {
    return document.scrollingElement ? document.scrollingElement.scrollTop : window.scrollY;
  }

  document.addEventListener('touchstart', (e) => {
    if (!isDashboardActive() || scrollTop() > 4) { startY = null; pulling = false; return; }
    startY = e.touches[0].clientY;
    pulling = true;
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!pulling || startY === null) return;
    const delta = e.touches[0].clientY - startY;
    if (delta <= 0) { indicator.style.opacity = '0'; return; }
    const pulled = Math.min(threshold * 1.4, delta * 0.5);
    indicator.style.transition = 'none';
    indicator.style.transform = `translateX(-50%) translateY(${pulled}px) rotate(${pulled * 3}deg)`;
    indicator.style.opacity = String(Math.min(1, pulled / threshold));
  }, { passive: true });

  document.addEventListener('touchend', () => {
    if (!pulling) return;
    pulling = false;
    const m = /translateY\(([\d.]+)px\)/.exec(indicator.style.transform || '');
    const pulled = m ? parseFloat(m[1]) : 0;
    indicator.style.transition = 'transform 250ms ease, opacity 250ms ease';
    indicator.style.transform = 'translateX(-50%) translateY(0) rotate(0deg)';
    if (pulled >= threshold * 0.9 && isDashboardActive()) {
      indicator.classList.add('is-spinning');
      indicator.style.opacity = '1';
      if (currentOnRefresh) currentOnRefresh();
      setTimeout(() => { indicator.classList.remove('is-spinning'); indicator.style.opacity = '0'; }, 700);
    } else {
      indicator.style.opacity = '0';
    }
    startY = null;
  }, { passive: true });
}
