import { typeInto } from './js/typing.js';
import { initReveal, initNavCurrent, initHeaderScrolled } from './js/reveal.js';
import { initShortcuts } from './js/shortcuts.js';
import { initStatus } from './js/status.js';
import { initCaption } from './js/caption.js';
import { initCursor } from './js/cursor.js';
import { initGlitch } from './js/glitch.js';

document.documentElement.classList.replace('no-js', 'js');

initGlitch(); // first, so the photo's glitch layers exist before the caption wires up hover
initCaption();
initReveal();
initNavCurrent();
initHeaderScrolled();
initShortcuts();
initStatus();
initCursor();

// The one place that types on its own. The caret appears at once and blinks while the masthead settles.
const tagline = document.querySelector('[data-typed]');
const startTagline = () => typeInto(tagline, { delay: 900 });
if (tagline && document.hidden) {
  document.addEventListener('visibilitychange', startTagline, { once: true });
} else if (tagline) {
  startTagline();
}

// Status lines type when the reader opens a subject; they asked for it, so it may repeat.
for (const row of document.querySelectorAll('details.topic-row')) {
  row.addEventListener('toggle', () => {
    const status = row.querySelector('.topic-status');
    if (row.open && status) typeInto(status, { speed: 32, jitter: 12, delay: 250 });
  });
}
