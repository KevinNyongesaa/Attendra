/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { AttendanceDB } from '../services/db.js';
import { Icon } from '../utils/icons.js';
import { buildMonthGrid, addMonths, DOW_SHORT, isToday, isFuture, MONTH_NAMES } from '../utils/date.js';
import { openAttendanceEditor } from '../components/attendanceEditor.js';

let viewYear, viewMonth;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export async function renderCalendar(root, { navigate }) {
  const now = new Date();
  if (viewYear === undefined) { viewYear = now.getFullYear(); viewMonth = now.getMonth(); }

  root.innerHTML = `
    <div class="topbar"><div class="topbar__title"><h1>Calendar</h1><span>Loading…</span></div></div>
    <div class="section" style="padding-top:6px;"><div class="skel" style="height:320px;"></div></div>
  `;

  await paint(root, navigate);
}

async function paint(root, navigate, direction = 0) {
  const records = await AttendanceDB.getAll();
  const map = new Map(records.map((r) => [r.date, r]));
  const grid = buildMonthGrid(viewYear, viewMonth);

  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Calendar</h1><span>Tap any day to log or edit</span></div>
    </div>
    <div class="cal-header">
      <button class="icon-btn" id="cal-prev" aria-label="Previous month">${Icon.chevronLeft}</button>
      <h2>${MONTH_NAMES[viewMonth]} ${viewYear}</h2>
      <button class="icon-btn" id="cal-next" aria-label="Next month">${Icon.chevronRight}</button>
    </div>
    <div class="cal-grid" style="margin-bottom:6px;">
      ${DOW_SHORT.map((d) => `<div class="heatmap__dow">${d}</div>`).join('')}
    </div>
    <div class="cal-grid cal-days-grid" id="cal-days">
      ${grid.map((iso) => cellHTML(iso, map)).join('')}
    </div>
    <div class="cal-legend">
      ${legendItem('var(--color-day)', 'Day Shift')}
      ${legendItem('var(--color-night)', 'Night Shift')}
      ${legendItem('var(--color-danger)', 'Absent')}
      ${legendItem('var(--color-primary)', 'Today', true)}
      ${legendItem('var(--border)', 'Future')}
    </div>
  `;

  if (direction !== 0 && !prefersReducedMotion()) {
    const newGrid = root.querySelector('#cal-days');
    newGrid.style.transition = 'none';
    newGrid.style.opacity = '0';
    newGrid.style.transform = `translateX(${direction * 10}px)`;
    requestAnimationFrame(() => {
      newGrid.style.transition = 'opacity 220ms ease, transform 220ms ease';
      newGrid.style.opacity = '1';
      newGrid.style.transform = 'translateX(0)';
    });
  }

  root.querySelector('#cal-prev').addEventListener('click', () => { shiftMonth(-1, root, navigate); });
  root.querySelector('#cal-next').addEventListener('click', () => { shiftMonth(1, root, navigate); });
  root.querySelectorAll('.cal-cell[data-date]').forEach((cell) => {
    cell.addEventListener('click', () => {
      openAttendanceEditor(cell.dataset.date, () => paint(root, navigate));
    });
  });
}

function shiftMonth(delta, root, navigate) {
  const direction = delta > 0 ? 1 : -1;
  const currentGrid = root.querySelector('#cal-days');

  function goToNextMonth() {
    const next = addMonths(viewYear, viewMonth, delta);
    viewYear = next.year; viewMonth = next.monthIndex;
    paint(root, navigate, direction);
  }

  if (currentGrid && !prefersReducedMotion()) {
    currentGrid.classList.add('is-transitioning');
    setTimeout(goToNextMonth, 140);
  } else {
    goToNextMonth();
  }
}

function cellHTML(iso, map) {
  if (!iso) return '<div class="cal-cell is-empty"></div>';
  const day = Number(iso.split('-')[2]);
  const rec = map.get(iso);
  let cls = '';
  if (isFuture(iso)) cls = 'is-future';
  else if (rec && rec.reported === true) cls = rec.shift === 'night' ? 'is-night' : 'is-day';
  else if (rec && rec.reported === false) cls = 'is-absent';
  if (isToday(iso)) cls += ' is-today';
  return `<div class="cal-cell ${cls}" data-date="${iso}">${day}${rec ? '<span class="cal-cell__dot"></span>' : ''}</div>`;
}

function legendItem(color, label, ring = false) {
  return `<div class="cal-legend__item"><span class="cal-legend__swatch" style="background:${ring ? 'transparent' : color};box-shadow:${ring ? `0 0 0 2px ${color} inset` : 'none'};"></span>${label}</div>`;
}
