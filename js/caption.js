import { reducedMotion } from './typing.js';

// On hover the note waits for the photo's slice burst (js/glitch.js) to settle first, like a channel tuning in.
const HOVER_REVEAL_MS = 280;

/** The city postcard reveals its margin note on hover, keyboard focus, or an explicit toggle. */
export function initCaption() {
  const captionToggle = document.querySelector('.caption-toggle');
  const photoNote = document.querySelector('#photo-note');
  const photoFrame = document.querySelector('.photo-frame');
  if (!captionToggle || !photoNote || !photoFrame) return;

  let pinned = false;
  let hovering = false;
  let keyboardFocused = false;
  let previewDismissed = false;

  const updateCaption = () => {
    const expanded = pinned || (!previewDismissed && (hovering || keyboardFocused));
    photoNote.hidden = !expanded;
    captionToggle.setAttribute('aria-expanded', String(expanded));
    captionToggle.querySelector('.caption-label').textContent = expanded ? 'Close the margin' : 'Read the margin';
  };

  const dismissCaption = () => {
    pinned = false;
    previewDismissed = true;
    updateCaption();
  };

  captionToggle.hidden = false;
  captionToggle.addEventListener('click', () => {
    if (captionToggle.getAttribute('aria-expanded') === 'true') {
      dismissCaption();
    } else {
      pinned = true;
      previewDismissed = false;
      updateCaption();
    }
  });

  let revealTimer = 0;
  photoFrame.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovering = true;
    previewDismissed = false;
    clearTimeout(revealTimer);
    revealTimer = setTimeout(updateCaption, reducedMotion.matches ? 0 : HOVER_REVEAL_MS);
  });
  photoFrame.addEventListener('pointerleave', () => {
    clearTimeout(revealTimer);
    hovering = false;
    if (!keyboardFocused) previewDismissed = false;
    updateCaption();
  });
  captionToggle.addEventListener('focus', () => {
    keyboardFocused = captionToggle.matches(':focus-visible');
    previewDismissed = false;
    updateCaption();
  });
  captionToggle.addEventListener('blur', () => {
    keyboardFocused = false;
    if (!hovering) previewDismissed = false;
    updateCaption();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') dismissCaption();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!photoFrame.contains(event.target)) dismissCaption();
  });
  photoFrame.addEventListener('focusout', (event) => {
    if (!photoFrame.contains(event.relatedTarget)) dismissCaption();
  });
}
