/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { openSheet, closeSheet } from './sheet.js';
import { AttendanceDB } from '../services/db.js';
import { Storage } from '../services/storage.js';
import { Icon } from '../utils/icons.js';
import { computeHoursWorked, isFuture, todayISO } from '../utils/date.js';
import { formatDateLong, formatHours, formatTime12 } from '../utils/format.js';
import { showToast, confirmDialog } from '../utils/toast.js';

const NOTE_PRESETS = ['Worked overtime', 'Left early', 'Training', 'Meeting', 'Public holiday', 'Sick leave'];

const DEFAULT_TEMPLATES = {
  day: { startTime: '08:00', endTime: '17:00', breakMinutes: 30 },
  night: { startTime: '20:00', endTime: '06:00', breakMinutes: 30 }
};

function getTemplates() {
  const profile = Storage.getProfile() || {};
  const t = profile.shiftTemplates || {};
  return {
    day: t.day || DEFAULT_TEMPLATES.day,
    night: t.night || DEFAULT_TEMPLATES.night
  };
}

/**
 * Opens the log/edit sheet for a given ISO date.
 * onSaved(record|null) fires after save or delete so the caller can refresh.
 */
export async function openAttendanceEditor(iso, onSaved) {
  const future = isFuture(iso);
  const existing = await AttendanceDB.getByDate(iso);
  const state = existing
    ? { ...existing }
    : {
        date: iso, reported: null, shift: null, startTime: '08:00', endTime: '17:00', breakMinutes: 30,
        notes: '', overtimeMode: 'none', overtimeHours: 0
      };
  if (!state.overtimeMode) state.overtimeMode = state.overtimeHours ? 'partial' : 'none';

  const sheet = openSheet({
    title: formatDateLong(iso),
    bodyHTML: future
      ? `<div class="empty-state" style="padding:24px 4px;">
          <p>You can't log attendance for a future date yet.</p>
        </div>`
      : renderForm(state)
  });

  if (future) return;

  wireForm(sheet, state, iso, onSaved);
}

function renderForm(state) {
  const templates = getTemplates();
  const reportedSeg = `
    <div class="segmented" data-field="reported">
      <button type="button" data-value="true" class="${state.reported === true ? 'is-active' : ''}">Reported</button>
      <button type="button" data-value="false" class="${state.reported === false ? 'is-active' : ''}">Not Reported</button>
    </div>`;

  const totalHours = computeHoursWorked(state.startTime, state.endTime, Number(state.breakMinutes) || 0);
  const overtimeSubChoice = state.overtimeMode !== 'none' ? `
      <div class="form-group" style="margin-top:12px;">
        <div class="segmented" data-field="overtime-mode">
          <button type="button" data-value="full" class="${state.overtimeMode === 'full' ? 'is-active' : ''}">Whole day</button>
          <button type="button" data-value="partial" class="${state.overtimeMode === 'partial' ? 'is-active' : ''}">Some hours</button>
        </div>
      </div>
      <div class="form-group" data-overtime-hours-group style="display:${state.overtimeMode === 'partial' ? 'block' : 'none'};">
        <label for="af-overtime-hours">Overtime Hours</label>
        <input type="number" id="af-overtime-hours" min="0" max="${totalHours}" step="0.25" value="${state.overtimeHours || ''}">
      </div>` : '';

  const shiftPicker = `
    <div class="form-group">
      <label>Shift Type</label>
      <div class="shift-picker" data-field="shift-cards">
        <button type="button" class="shift-card ${state.shift === 'day' ? 'is-active' : ''}" data-value="day">
          <div class="shift-card__icon">☀️</div>
          <div class="shift-card__label">Day Shift</div>
          <div class="shift-card__time">${formatTime12(templates.day.startTime)}–${formatTime12(templates.day.endTime)}</div>
        </button>
        <button type="button" class="shift-card ${state.shift === 'night' ? 'is-active' : ''}" data-value="night">
          <div class="shift-card__icon">🌙</div>
          <div class="shift-card__label">Night Shift</div>
          <div class="shift-card__time">${formatTime12(templates.night.startTime)}–${formatTime12(templates.night.endTime)}</div>
        </button>
      </div>
      <button type="button" class="shift-templates-link" data-edit-templates>${Icon.settings} Edit Shift Templates</button>
    </div>`;

  const reportedDetails = `
    <div data-reported-details style="display:${state.reported ? 'block' : 'none'};margin-top:16px;">
      ${shiftPicker}
      <div class="form-row">
        <div class="form-group">
          <label for="af-start">Start Time</label>
          <input type="time" id="af-start" value="${state.startTime || '08:00'}">
        </div>
        <div class="form-group">
          <label for="af-end">End Time</label>
          <input type="time" id="af-end" value="${state.endTime || '17:00'}">
        </div>
      </div>
      <div class="form-group">
        <label for="af-break">Break (minutes)</label>
        <input type="number" id="af-break" min="0" step="5" value="${state.breakMinutes ?? 30}">
      </div>
      <p style="color:var(--ink-faint);font-size:11.5px;margin:-8px 0 16px;">Picking a shift fills these in from your template — feel free to adjust for today.</p>

      <div class="card" style="margin:4px 0 16px;">
        <div class="card-row">
          <div>
            <h3 style="font-size:14.5px;">Any Overtime Today?</h3>
            <p style="color:var(--ink-faint);font-size:12px;margin-top:2px;">Mark the whole day, or enter specific hours.</p>
          </div>
          <label class="switch">
            <input type="checkbox" id="af-overtime-toggle" ${state.overtimeMode !== 'none' ? 'checked' : ''}>
            <span class="switch__track"></span>
            <span class="switch__thumb"></span>
          </label>
        </div>
        ${overtimeSubChoice}
      </div>

      <div class="form-group">
        <div class="card-row">
          <span style="font-size:13px;color:var(--ink-faint);font-weight:600;">Total worked</span>
          <span class="mono" data-hours-preview style="font-weight:700;font-size:16px;">${formatHours(totalHours)}</span>
        </div>
        <div class="card-row" style="margin-top:6px;">
          <span style="font-size:12px;color:var(--ink-faint);" data-split-preview>${splitPreviewText(state, totalHours)}</span>
        </div>
      </div>
    </div>`;

  const notesSection = `
    <div class="form-group">
      <label>Notes</label>
      <div class="chip-row" style="padding:0 0 10px;">
        ${NOTE_PRESETS.map((n) => `<button type="button" class="chip" data-note-preset="${n}">${n}</button>`).join('')}
      </div>
      <textarea id="af-notes" rows="2" placeholder="Add a note (optional)">${state.notes || ''}</textarea>
    </div>`;

  return `
    <div class="form-group">
      <label>Status</label>
      ${reportedSeg}
    </div>
    ${reportedDetails}
    ${notesSection}
    <div style="display:flex;gap:10px;margin-top:8px;">
      ${state.updatedAt ? '<button type="button" class="btn btn-danger" data-action="delete">Delete</button>' : ''}
      <button type="button" class="btn btn-primary btn-block" data-action="save">Save</button>
    </div>`;
}

function splitPreviewText(state, totalHours) {
  if (state.overtimeMode === 'none' || !totalHours) return `No overtime marked for this day`;
  const ot = state.overtimeMode === 'full' ? totalHours : Math.min(Number(state.overtimeHours) || 0, totalHours);
  const regular = Math.max(0, totalHours - ot);
  if (!ot) return `Enter overtime hours below`;
  return `${formatHours(regular)} regular + ${formatHours(ot)} overtime marked`;
}

function wireForm(sheet, state, iso, onSaved) {
  const body = sheet.querySelector('.sheet__body');

  function rerenderDetails() {
    body.innerHTML = renderForm(state);
    wireEvents();
  }

  function currentTotalHours() {
    return computeHoursWorked(state.startTime, state.endTime, Number(state.breakMinutes) || 0);
  }

  function wireEvents() {
    body.querySelectorAll('[data-field="reported"] button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reported = btn.dataset.value === 'true';
        rerenderDetails();
      });
    });

    body.querySelectorAll('[data-field="shift-cards"] .shift-card').forEach((card) => {
      card.addEventListener('click', () => {
        const value = card.dataset.value;
        state.shift = value;
        const templates = getTemplates();
        const t = templates[value];
        state.startTime = t.startTime;
        state.endTime = t.endTime;
        state.breakMinutes = t.breakMinutes;
        rerenderDetails();
      });
    });

    const editTemplatesBtn = body.querySelector('[data-edit-templates]');
    if (editTemplatesBtn) {
      editTemplatesBtn.addEventListener('click', () => {
        closeSheet();
        location.hash = '#/profile-edit?focus=shift-templates';
      });
    }

    const startEl = body.querySelector('#af-start');
    const endEl = body.querySelector('#af-end');
    const breakEl = body.querySelector('#af-break');
    const preview = body.querySelector('[data-hours-preview]');
    const splitPreview = body.querySelector('[data-split-preview]');

    function updatePreview() {
      state.startTime = startEl.value;
      state.endTime = endEl.value;
      state.breakMinutes = Number(breakEl.value) || 0;
      const total = currentTotalHours();
      if (preview) preview.textContent = formatHours(total);
      if (splitPreview) splitPreview.textContent = splitPreviewText(state, total);
      const otHoursInput = body.querySelector('#af-overtime-hours');
      if (otHoursInput) otHoursInput.max = total;
    }
    [startEl, endEl, breakEl].forEach((el) => el && el.addEventListener('input', updatePreview));

    const overtimeToggle = body.querySelector('#af-overtime-toggle');
    if (overtimeToggle) {
      overtimeToggle.addEventListener('change', () => {
        state.overtimeMode = overtimeToggle.checked ? 'full' : 'none';
        state.overtimeHours = 0;
        rerenderDetails();
      });
    }
    body.querySelectorAll('[data-field="overtime-mode"] button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.overtimeMode = btn.dataset.value;
        if (state.overtimeMode === 'full') state.overtimeHours = currentTotalHours();
        rerenderDetails();
      });
    });
    const otHoursInput = body.querySelector('#af-overtime-hours');
    if (otHoursInput) {
      otHoursInput.addEventListener('input', () => {
        const total = currentTotalHours();
        state.overtimeHours = Math.min(Math.max(0, Number(otHoursInput.value) || 0), total);
        if (splitPreview) splitPreview.textContent = splitPreviewText(state, total);
      });
    }

    body.querySelectorAll('[data-note-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const notesEl = body.querySelector('#af-notes');
        notesEl.value = notesEl.value ? `${notesEl.value}, ${chip.dataset.notePreset}` : chip.dataset.notePreset;
      });
    });

    const deleteBtn = body.querySelector('[data-action="delete"]');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Delete record?',
          message: 'This will remove your attendance entry for this day.',
          confirmLabel: 'Delete', danger: true
        });
        if (!ok) return;
        const deletedRecord = { ...state, date: iso };
        await AttendanceDB.remove(iso);
        closeSheet();
        onSaved && onSaved(null);
        showToast('Record deleted', {
          duration: 6000,
          actionLabel: 'Undo',
          onAction: async () => {
            await AttendanceDB.upsert(deletedRecord);
            onSaved && onSaved(deletedRecord);
            showToast('Restored');
          }
        });
      });
    }

    body.querySelector('[data-action="save"]').addEventListener('click', async () => {
      if (state.reported === null || state.reported === undefined) {
        showToast('Select Reported or Not Reported');
        return;
      }
      const notesEl = body.querySelector('#af-notes');
      state.notes = notesEl ? notesEl.value.trim() : '';
      if (state.reported) {
        if (!state.shift) {
          showToast('Choose a shift type');
          return;
        }
        state.startTime = body.querySelector('#af-start').value;
        state.endTime = body.querySelector('#af-end').value;
        state.breakMinutes = Number(body.querySelector('#af-break').value) || 0;
        state.hoursWorked = computeHoursWorked(state.startTime, state.endTime, state.breakMinutes);
        if (state.overtimeMode === 'full') {
          state.overtimeHours = state.hoursWorked;
        } else if (state.overtimeMode === 'partial') {
          const otEl = body.querySelector('#af-overtime-hours');
          state.overtimeHours = Math.min(Math.max(0, Number(otEl && otEl.value) || 0), state.hoursWorked);
        } else {
          state.overtimeMode = 'none';
          state.overtimeHours = 0;
        }
      } else {
        state.shift = null;
        state.startTime = null;
        state.endTime = null;
        state.breakMinutes = 0;
        state.overtimeMode = 'none';
        state.overtimeHours = 0;
        state.hoursWorked = 0;
      }
      const saved = await AttendanceDB.upsert({ date: iso, ...state });
      closeSheet();
      showToast(iso === todayISO() ? "Today's attendance saved" : 'Attendance saved');
      onSaved && onSaved(saved);
    });
  }

  wireEvents();
}
