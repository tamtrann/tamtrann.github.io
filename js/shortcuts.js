import { reducedMotion } from './typing.js';

const isEditable = (target) =>
  target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') !== null;

/** Single-key navigation: 1 2 j k t g ?  — ignored inside form fields and with modifiers. */
export function initShortcuts() {
  const dialog = document.querySelector('#shortcuts');
  const stops = [
    document.querySelector('#top'),
    ...document.querySelectorAll('main section[id]'),
    document.querySelector('.closing-section'),
  ].filter(Boolean);

  const goTo = (target) => {
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  const currentIndex = () => {
    const headerLine = 90;
    let current = 0;
    stops.forEach((stop, index) => {
      if (stop.getBoundingClientRect().top <= headerLine) current = index;
    });
    return current;
  };

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditable(event.target) || dialog?.open) return;

    switch (event.key) {
      case '1': goTo(document.getElementById('writing')); break;
      case '2': goTo(document.getElementById('about')); break;
      case 'j': goTo(stops[Math.min(currentIndex() + 1, stops.length - 1)]); break;
      case 'k': goTo(stops[Math.max(currentIndex() - 1, 0)]); break;
      case 't': goTo(document.getElementById('top')); break;
      case 'g': document.body.classList.toggle('show-grid'); break;
      case '?': dialog?.showModal(); break;
      default: return;
    }
    event.preventDefault();
  });
}
