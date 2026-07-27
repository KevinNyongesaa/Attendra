/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';

const TABS = [
  { route: 'dashboard', label: 'Home', icon: Icon.dashboard },
  { route: 'calendar', label: 'Calendar', icon: Icon.calendar },
  { route: 'add', label: 'Add', icon: Icon.plus, fab: true },
  { route: 'reports', label: 'Reports', icon: Icon.reports },
  { route: 'earnings', label: 'Earnings', icon: Icon.wallet },
  { route: 'profile', label: 'Profile', icon: Icon.profile }
];

export function renderBottomNav(activeRoute) {
  let nav = document.querySelector('.bottom-nav');
  if (!nav) {
    nav = document.createElement('nav');
    nav.className = 'bottom-nav';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', 'Primary');
    document.body.appendChild(nav);
  }
  nav.innerHTML = TABS.map((tab) => {
    if (tab.fab) {
      return `<a href="#/add" class="nav-item--fab" aria-label="${tab.label} attendance">${tab.icon}</a>`;
    }
    const active = activeRoute === tab.route ? 'is-active' : '';
    return `
      <a href="#/${tab.route}" class="nav-item ${active}" aria-current="${activeRoute === tab.route ? 'page' : 'false'}">
        ${tab.icon}
        <span>${tab.label}</span>
      </a>`;
  }).join('');
}

export function hideBottomNav() {
  const nav = document.querySelector('.bottom-nav');
  if (nav) nav.remove();
}
