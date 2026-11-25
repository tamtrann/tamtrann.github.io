import { typeInto } from './typing.js';

/** Fades sections in the first time they scroll into view. Never reverses. */
export function initReveal() {
  document.querySelectorAll('.topic-index > [data-reveal]').forEach((row, index) => row.style.setProperty('--i', index));

  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((element) => revealObserver.observe(element));

  const typedObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      typeInto(entry.target, { speed: 30, jitter: 10, delay: 300 });
      typedObserver.unobserve(entry.target);
    }
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-typed-on-view]').forEach((element) => typedObserver.observe(element));
}

/** Marks the nav link whose section currently sits in the middle of the viewport. */
export function initNavCurrent() {
  const linksById = new Map();
  for (const link of document.querySelectorAll('nav a[href^="#"]')) linksById.set(link.getAttribute('href').slice(1), link);

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const link = linksById.get(entry.target.id);
      if (!link) continue;
      if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-40% 0px -55% 0px' });

  for (const id of linksById.keys()) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
}

/** Compacts the sticky header once the masthead has scrolled out above. */
export function initHeaderScrolled() {
  const masthead = document.querySelector('.masthead');
  if (!masthead) return;
  const observer = new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('is-scrolled', !entry.isIntersecting && entry.boundingClientRect.top < 0);
  }, { threshold: 0 });
  observer.observe(masthead);
}
