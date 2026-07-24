/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

import { Icon } from '../utils/icons.js';

const SLIDES = [
  {
    icon: Icon.logo,
    title: 'Welcome to Attendra',
    body: 'Your Work. Your Record. A private, offline attendance log built for shift workers.'
  },
  {
    icon: Icon.clock,
    title: 'Log attendance in seconds',
    body: 'Mark each day as Reported or Not Reported, pick a shift, and Attendra tracks your hours automatically.'
  },
  {
    icon: Icon.reports,
    title: 'See your record clearly',
    body: 'Weekly, monthly and yearly reports show hours worked, shift breakdown and attendance percentage.'
  },
  {
    icon: Icon.wallet,
    title: 'Optional earnings tracking',
    body: 'Add your rate and Attendra estimates what you have earned. Entirely optional, entirely private.'
  },
  {
    icon: Icon.check,
    title: 'Works completely offline',
    body: 'Everything is stored on your device. No account, no cloud, no internet required after install.'
  }
];

export function renderOnboarding(root, { onFinish }) {
  root.innerHTML = `
    <div class="onboarding">
      <div class="onboarding__slides" id="ob-slides">
        ${SLIDES.map((s) => `
          <div class="onboarding__slide">
            <div class="onboarding__art">${s.icon}</div>
            <h1>${s.title}</h1>
            <p>${s.body}</p>
          </div>`).join('')}
      </div>
      <div class="onboarding__dots" id="ob-dots">
        ${SLIDES.map((_, i) => `<span class="onboarding__dot ${i === 0 ? 'is-active' : ''}"></span>`).join('')}
      </div>
      <div class="onboarding__footer">
        <button class="btn btn-primary btn-block btn-lg" id="ob-cta">Next</button>
      </div>
    </div>`;

  const slidesEl = root.querySelector('#ob-slides');
  const dots = [...root.querySelectorAll('.onboarding__dot')];
  const cta = root.querySelector('#ob-cta');
  let index = 0;

  function goTo(i) {
    index = Math.max(0, Math.min(SLIDES.length - 1, i));
    slidesEl.scrollTo({ left: index * slidesEl.clientWidth, behavior: 'smooth' });
    dots.forEach((d, di) => d.classList.toggle('is-active', di === index));
    cta.textContent = index === SLIDES.length - 1 ? 'Create Profile' : 'Next';
  }

  cta.addEventListener('click', () => {
    if (index === SLIDES.length - 1) {
      onFinish();
    } else {
      goTo(index + 1);
    }
  });

  let scrollTimeout;
  slidesEl.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      const i = Math.round(slidesEl.scrollLeft / slidesEl.clientWidth);
      index = i;
      dots.forEach((d, di) => d.classList.toggle('is-active', di === i));
      cta.textContent = i === SLIDES.length - 1 ? 'Create Profile' : 'Next';
    }, 80);
  });
}
