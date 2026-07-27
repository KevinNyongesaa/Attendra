/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Storage } from '../services/storage.js';
import { Icon } from '../utils/icons.js';
import { initials } from '../utils/format.js';
import { showToast } from '../utils/toast.js';

const CURRENCIES = ['KES', 'USD', 'EUR', 'GBP', 'NGN', 'ZAR', 'UGX', 'TZS', 'INR'];

function profileForm(profile) {
  const p = profile || {};
  const earnings = p.earnings || {};
  const templates = p.shiftTemplates || {};
  const day = templates.day || { startTime: '08:00', endTime: '17:00', breakMinutes: 30 };
  const night = templates.night || { startTime: '20:00', endTime: '06:00', breakMinutes: 30 };
  return `
    <div class="form-page">
      <div class="form-group">
        <label for="pf-name">Full Name *</label>
        <input id="pf-name" type="text" placeholder="e.g. Amina Wanjiru" value="${p.fullName || ''}">
      </div>
      <div class="form-group">
        <label for="pf-occupation">Occupation</label>
        <input id="pf-occupation" type="text" placeholder="e.g. Machine Operator" value="${p.occupation || ''}">
      </div>
      <div class="form-group">
        <label for="pf-company">Company Name (optional)</label>
        <input id="pf-company" type="text" placeholder="e.g. Chenway Plastics Ltd" value="${p.company || ''}">
      </div>
      <div class="form-group">
        <label for="pf-location">Work Location (optional)</label>
        <input id="pf-location" type="text" placeholder="e.g. Nairobi Industrial Area" value="${p.location || ''}">
      </div>
      <div class="form-group">
        <label for="pf-currency">Currency</label>
        <select id="pf-currency">
          ${CURRENCIES.map((c) => `<option value="${c}" ${p.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </div>

      <div class="card" id="pf-shift-templates-section" style="margin:20px 0 0;">
        <div class="card-row">
          <div>
            <h3>Shift Templates</h3>
            <p style="color:var(--ink-faint);font-size:12.5px;margin-top:2px;">Set default times so logging a shift is one tap.</p>
          </div>
          <span class="settings-item__icon" style="background:var(--color-day-light);color:var(--color-day-ink);">${Icon.sun}</span>
        </div>
        <div style="margin-top:16px;">
          <div class="card-row" style="margin-bottom:8px;">
            <span style="font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:6px;">☀️ Day Shift</span>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="pf-day-start">Start</label>
              <input id="pf-day-start" type="time" value="${day.startTime}">
            </div>
            <div class="form-group">
              <label for="pf-day-end">End</label>
              <input id="pf-day-end" type="time" value="${day.endTime}">
            </div>
          </div>
          <div class="form-group">
            <label for="pf-day-break">Break (minutes)</label>
            <input id="pf-day-break" type="number" min="0" step="5" value="${day.breakMinutes}">
          </div>
        </div>
        <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);">
          <div class="card-row" style="margin-bottom:8px;">
            <span style="font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:6px;">🌙 Night Shift</span>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="pf-night-start">Start</label>
              <input id="pf-night-start" type="time" value="${night.startTime}">
            </div>
            <div class="form-group">
              <label for="pf-night-end">End</label>
              <input id="pf-night-end" type="time" value="${night.endTime}">
            </div>
          </div>
          <div class="form-group">
            <label for="pf-night-break">Break (minutes)</label>
            <input id="pf-night-break" type="number" min="0" step="5" value="${night.breakMinutes}">
          </div>
        </div>
        <p style="color:var(--ink-faint);font-size:12px;margin-top:4px;">These fill in automatically when you pick a shift while logging attendance — you can still adjust the times for any individual day.</p>
      </div>

      <div class="card" style="margin:14px 0 0;">
        <div class="card-row">
          <div>
            <h3>Track Earnings</h3>
            <p style="color:var(--ink-faint);font-size:12.5px;margin-top:2px;">Optional. Estimate pay from hours worked.</p>
          </div>
          <label class="switch">
            <input type="checkbox" id="pf-earnings-toggle" ${p.earningsEnabled ? 'checked' : ''}>
            <span class="switch__track"></span>
            <span class="switch__thumb"></span>
          </label>
        </div>
        <div id="pf-earnings-fields" style="display:${p.earningsEnabled ? 'block' : 'none'};margin-top:16px;">
          <div class="form-row">
            <div class="form-group">
              <label for="pf-monthly">Monthly Salary</label>
              <input id="pf-monthly" type="number" min="0" value="${earnings.monthlySalary || ''}">
            </div>
            <div class="form-group">
              <label for="pf-daily">Daily Rate</label>
              <input id="pf-daily" type="number" min="0" value="${earnings.dailyRate || ''}">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="pf-hourly">Hourly Rate</label>
              <input id="pf-hourly" type="number" min="0" value="${earnings.hourlyRate || ''}">
            </div>
            <div class="form-group">
              <label for="pf-overtime">Overtime Rate</label>
              <input id="pf-overtime" type="number" min="0" value="${earnings.overtimeRate || ''}">
            </div>
          </div>
          <div class="form-group">
            <label for="pf-ot-threshold">Monthly Overtime Threshold (hours)</label>
            <input id="pf-ot-threshold" type="number" min="1" step="1" value="${earnings.monthlyOvertimeThreshold || 208}">
            <p style="color:var(--ink-faint);font-size:12px;margin-top:6px;">You must complete this many regular hours in a calendar month before hours you've marked as overtime are paid at your Overtime Rate. Resets on the 1st of each month. Leave Overtime Rate blank — gross earnings will simply exclude overtime.</p>
          </div>
        </div>
      </div>

      <button class="btn btn-primary btn-block btn-lg" id="pf-save" style="margin-top:24px;">
        ${p.fullName ? 'Save Changes' : 'Create Profile'}
      </button>
    </div>`;
}

function wireForm(root, { onDone }) {
  const toggle = root.querySelector('#pf-earnings-toggle');
  const fields = root.querySelector('#pf-earnings-fields');
  toggle.addEventListener('change', () => {
    fields.style.display = toggle.checked ? 'block' : 'none';
  });

  root.querySelector('#pf-save').addEventListener('click', () => {
    const fullName = root.querySelector('#pf-name').value.trim();
    if (!fullName) {
      showToast('Please enter your full name');
      return;
    }
    const profile = {
      fullName,
      occupation: root.querySelector('#pf-occupation').value.trim(),
      company: root.querySelector('#pf-company').value.trim(),
      location: root.querySelector('#pf-location').value.trim(),
      currency: root.querySelector('#pf-currency').value,
      shiftTemplates: {
        day: {
          startTime: root.querySelector('#pf-day-start').value || '08:00',
          endTime: root.querySelector('#pf-day-end').value || '17:00',
          breakMinutes: Number(root.querySelector('#pf-day-break').value) || 0
        },
        night: {
          startTime: root.querySelector('#pf-night-start').value || '20:00',
          endTime: root.querySelector('#pf-night-end').value || '06:00',
          breakMinutes: Number(root.querySelector('#pf-night-break').value) || 0
        }
      },
      earningsEnabled: toggle.checked,
      earnings: {
        monthlySalary: Number(root.querySelector('#pf-monthly').value) || 0,
        dailyRate: Number(root.querySelector('#pf-daily').value) || 0,
        hourlyRate: Number(root.querySelector('#pf-hourly').value) || 0,
        overtimeRate: Number(root.querySelector('#pf-overtime').value) || 0,
        monthlyOvertimeThreshold: Number(root.querySelector('#pf-ot-threshold').value) || 208
      }
    };
    Storage.saveProfile(profile);
    Storage.saveSettings({ currency: profile.currency, earningsEnabled: profile.earningsEnabled });
    showToast('Profile saved');
    onDone && onDone(profile);
  });
}

export function renderProfileSetup(root, { onDone }) {
  const profile = Storage.getProfile();
  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Create Profile</h1><span>Tell us a little about your work</span></div>
    </div>
    ${profileForm(profile)}`;
  wireForm(root, { onDone });
}

export function renderProfilePage(root, { navigate }) {
  const profile = Storage.getProfile() || {};
  root.innerHTML = `
    <div class="topbar">
      <div class="topbar__title"><h1>Profile</h1><span>Manage your details</span></div>
      <button class="topbar__action" id="pf-settings-btn" aria-label="Settings">${Icon.settings}</button>
    </div>
    <div class="profile-header">
      <div class="avatar">${initials(profile.fullName)}</div>
      <h2>${profile.fullName || 'Your Name'}</h2>
      <p style="color:var(--ink-faint);margin-top:4px;">${[profile.occupation, profile.company].filter(Boolean).join(' · ') || 'Add your occupation'}</p>
    </div>

    <div class="settings-list">
      ${profile.location ? row(Icon.pin, 'Work Location', profile.location) : ''}
      ${row(Icon.wallet, 'Currency', profile.currency || 'KES')}
      ${row(Icon.briefcase, 'Earnings Tracking', profile.earningsEnabled ? 'Enabled' : 'Disabled')}
    </div>

    <div style="padding:8px 20px;">
      <button class="btn btn-primary btn-block" id="pf-edit-btn">Edit Profile</button>
    </div>

    <div class="settings-group-title">App</div>
    <div class="settings-list" id="pf-settings-link">
      ${rowLink(Icon.palette, 'Settings', 'Theme, reminders, backup & more')}
    </div>`;

  function row(icon, title, sub) {
    return `<div class="settings-item"><div class="settings-item__icon">${icon}</div><div class="settings-item__text"><div class="settings-item__title">${title}</div><div class="settings-item__sub">${sub}</div></div></div>`;
  }
  function rowLink(icon, title, sub) {
    return `<button class="settings-item" style="width:100%;text-align:left;" data-goto="settings"><div class="settings-item__icon">${icon}</div><div class="settings-item__text"><div class="settings-item__title">${title}</div><div class="settings-item__sub">${sub}</div></div>${Icon.chevronRight}</button>`;
  }

  root.querySelector('#pf-settings-btn').addEventListener('click', () => navigate('settings'));
  root.querySelector('[data-goto="settings"]').addEventListener('click', () => navigate('settings'));
  root.querySelector('#pf-edit-btn').addEventListener('click', () => navigate('profile-edit'));
}

export function renderProfileEdit(root, { navigate, focus }) {
  const profile = Storage.getProfile();
  root.innerHTML = `
    <div class="topbar">
      <button class="icon-btn" id="pf-back" aria-label="Back">${Icon.chevronLeft}</button>
      <div class="topbar__title"><h1>Edit Profile</h1></div>
      <span style="width:40px"></span>
    </div>
    ${profileForm(profile)}`;
  root.querySelector('#pf-back').addEventListener('click', () => navigate('profile'));
  wireForm(root, { onDone: () => navigate('profile') });

  if (focus === 'shift-templates') {
    const section = root.querySelector('#pf-shift-templates-section');
    if (section) {
      setTimeout(() => {
        section.scrollIntoView({ behavior: 'smooth', block: 'center' });
        section.style.transition = 'box-shadow 0.3s ease';
        section.style.boxShadow = '0 0 0 2px var(--color-primary)';
        setTimeout(() => { section.style.boxShadow = ''; }, 1800);
      }, 150);
    }
  }
}
