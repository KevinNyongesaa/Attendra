/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';
import { todayISO, parseISODate, toISODate } from '../utils/date.js';
import { formatDateLong } from '../utils/format.js';
import { openAttendanceEditor } from '../components/attendanceEditor.js';

export function renderAddAttendance(root, { navigate }) {
  const today = todayISO();
  const yesterday = toISODate(new Date(Date.now() - 86400000));

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Add Attendance</h1><span>Log a day in a few taps</span></div>
    </div>

    <div class="section" style="padding-top:6px;">
      <div class="card" id="add-today" role="button" tabindex="0" style="display:flex;align-items:center;gap:14px;">
        <div class="list-item__icon" style="background:var(--color-primary-light);color:var(--color-primary-ink);">${Icon.clock}</div>
        <div>
          <h3>Log Today</h3>
          <p style="color:var(--ink-faint);font-size:12.5px;margin-top:2px;">${formatDateLong(today)}</p>
        </div>
        <span style="margin-left:auto;color:var(--ink-faint);">${Icon.chevronRight}</span>
      </div>
    </div>

    <div class="section" style="padding-top:0;">
      <div class="card" id="add-yesterday" role="button" tabindex="0" style="display:flex;align-items:center;gap:14px;">
        <div class="list-item__icon" style="background:var(--color-secondary-light);color:var(--color-secondary-ink);">${Icon.calendar}</div>
        <div>
          <h3>Log Yesterday</h3>
          <p style="color:var(--ink-faint);font-size:12.5px;margin-top:2px;">${formatDateLong(yesterday)}</p>
        </div>
        <span style="margin-left:auto;color:var(--ink-faint);">${Icon.chevronRight}</span>
      </div>
    </div>

    <div class="section">
      <div class="section__head"><h2>Choose a Date</h2></div>
      <div class="card">
        <input type="date" id="add-date-picker" max="${today}" value="${today}">
        <button class="btn btn-primary btn-block" id="add-date-go" style="margin-top:14px;">Open Entry</button>
      </div>
    </div>
  `;

  const refresh = () => {};
  root.querySelector('#add-today').addEventListener('click', () => openAttendanceEditor(today, refresh));
  root.querySelector('#add-yesterday').addEventListener('click', () => openAttendanceEditor(yesterday, refresh));
  root.querySelector('#add-date-go').addEventListener('click', () => {
    const val = root.querySelector('#add-date-picker').value;
    if (val) openAttendanceEditor(val, refresh);
  });
}
