/**
 * Custom cursor: a terminal caret that changes shape with what it is over.
 *   default  small block, like the typing caret
 *   text     thin bar caret
 *   link     rounded frame plus a mono label (jump, open, ext ↗ ...)
 *   image    crosshair plus live x / y coordinates inside the image
 * Fine pointers only. Forced-colors users and touch devices keep the native cursor,
 * and CSS hands the native cursor back while a dialog is open.
 */
const INTERACTIVE = 'a[href], button, summary, label, [role="button"], [data-cursor]';
const IMAGE = '.photo-frame, .portrait';
const TEXT = 'p, h1, h2, h3, figcaption, dd, dt, li, .topic-name, .about-name, .signature';

const pad = (value) => String(Math.max(0, value)).padStart(3, '0');

function labelFor(element) {
  if (element.dataset.cursor) return element.dataset.cursor;
  if (element.matches('summary')) return element.parentElement?.open ? 'close' : 'open';
  if (element.matches('a[target="_blank"]')) return 'ext ↗';
  if (element.matches('a[href^="#"]')) return 'jump';
  if (element.matches('a')) return 'go';
  return 'run';
}

function resolve(target) {
  if (!(target instanceof Element)) return { mode: 'default' };
  const interactive = target.closest(INTERACTIVE);
  if (interactive) return { mode: 'link', label: labelFor(interactive) };
  if (target.closest('.photo-note')) return { mode: 'text' }; // the note covers the photo: read it, don't aim at it
  const image = target.closest(IMAGE);
  if (image) return { mode: 'image', image };
  if (target.closest(TEXT)) return { mode: 'text' };
  return { mode: 'default' };
}

export function initCursor() {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (!finePointer.matches || matchMedia('(forced-colors: active)').matches) return;

  const cursor = document.createElement('div');
  cursor.className = 'cursor';
  cursor.setAttribute('aria-hidden', 'true');
  const shape = document.createElement('span');
  shape.className = 'cursor-shape';
  const label = document.createElement('span');
  label.className = 'cursor-label';
  cursor.append(shape, label);
  document.body.append(cursor);

  let pointerX = -100;
  let pointerY = -100;
  let frame = 0;
  let lastTarget = null;
  let imageTarget = null;

  const render = () => {
    frame = 0;
    cursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
    if (imageTarget) {
      const bounds = imageTarget.getBoundingClientRect();
      label.textContent = `x ${pad(Math.round(pointerX - bounds.left))}  y ${pad(Math.round(pointerY - bounds.top))}`;
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };

  const applyMode = (target) => {
    const next = resolve(target);
    cursor.dataset.mode = next.mode;
    imageTarget = next.image ?? null;
    if (next.mode === 'link') label.textContent = next.label;
    schedule();
  };

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!document.documentElement.classList.contains('has-cursor')) {
      render();
      document.documentElement.classList.add('has-cursor');
    }
    cursor.classList.remove('is-hidden');
    schedule();
  }, { passive: true });

  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    lastTarget = event.target;
    applyMode(lastTarget);
  }, { passive: true });

  // A click can change what the target means (open → close on a summary).
  document.addEventListener('click', () => requestAnimationFrame(() => applyMode(lastTarget)));
  document.addEventListener('pointerdown', () => cursor.classList.add('is-pressed'), { passive: true });
  document.addEventListener('pointerup', () => cursor.classList.remove('is-pressed'), { passive: true });
  document.documentElement.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
}
