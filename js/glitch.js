import { reducedMotion, typeInto } from './typing.js';

/**
 * Hover effects. Fine pointers only, each plays once per hover, nothing outside the Night palette:
 *   night photo   two slices of the photo jump sideways for a moment, then the margin note tunes in
 *   portrait      scan line sweep, viewfinder lock-on, typed mono readout
 *   masthead      backspaces 2–4 characters and retypes them; leaving mid-way pauses with a blinking caret
 *   topic rows    the mono category decodes from noise
 */
const timers = new WeakMap();
const GLYPHS = '!<>-_\\/[]{}=+*^?#%01';

/** Adds a class for `duration` ms, restarting its animation if it is already running. */
function burst(element, className, duration) {
  if (reducedMotion.matches) return;
  clearTimeout(timers.get(element));
  element.classList.remove(className);
  void element.offsetWidth; // reflow so the animation restarts
  element.classList.add(className);
  timers.set(element, setTimeout(() => element.classList.remove(className), duration));
}

const decoding = new WeakSet();

/** Scrambles mono text and resolves it left to right. Screen readers keep the real text throughout. */
function decode(element, duration = 420) {
  if (!element || reducedMotion.matches || decoding.has(element)) return;
  decoding.add(element);
  const original = Array.from(element.childNodes);
  const text = element.textContent;
  const readable = document.createElement('span');
  readable.className = 'sr-only';
  readable.textContent = text;
  const visible = document.createElement('span');
  visible.setAttribute('aria-hidden', 'true');
  element.replaceChildren(readable, visible);
  const start = performance.now();

  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const revealed = Math.floor(progress * text.length);
    let scrambled = '';
    for (let i = 0; i < text.length; i++) {
      scrambled += i < revealed || text[i] === ' ' ? text[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }
    visible.textContent = scrambled;
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      element.replaceChildren(...original);
      decoding.delete(element);
    }
  };
  requestAnimationFrame(step);
}

const isMouse = (event) => event.pointerType === 'mouse';

function initPhotoSignal() {
  const frame = document.querySelector('.photo-frame');
  const base = frame?.querySelector(':scope > img');
  if (!frame || !base) return;

  // Two copies of the photo for the slices; they reuse the cached file and drift with it.
  const slices = ['a', 'b'].map((name) => {
    const slice = document.createElement('div');
    slice.className = `signal-slice slice-${name}`;
    slice.setAttribute('aria-hidden', 'true');
    const copy = base.cloneNode();
    copy.alt = '';
    copy.removeAttribute('fetchpriority');
    slice.append(copy);
    return slice;
  });
  base.after(...slices);

  frame.addEventListener('pointerenter', (event) => {
    if (!isMouse(event)) return;
    frame.classList.add('is-tuned');
    burst(frame, 'is-slicing', 260);
  });
  frame.addEventListener('pointerleave', (event) => {
    if (isMouse(event)) frame.classList.remove('is-tuned');
  });
}

function initPortraitScan() {
  const portrait = document.querySelector('.portrait');
  if (!portrait) return;
  const lines = Array.from(portrait.querySelectorAll('.readout-line'));

  // Pre-scan silhouette: created here so touch and no-JS visitors never see a hidden face.
  const silhouette = document.createElement('span');
  silhouette.className = 'portrait-silhouette';
  silhouette.setAttribute('aria-hidden', 'true');
  portrait.prepend(silhouette);
  portrait.classList.add('has-prescan');

  // One progress value drives the line and both clips. Hover runs it 0 → 1, leave runs it back to 0
  // from wherever it is, at the same speed and through the same easing, so leaving is the hover in reverse.
  const SCAN_MS = 1100;
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2); // ease-in-out, symmetric both ways
  let progress = 0; // linear time 0..1
  let direction = 0;
  let frame = 0;
  let last = 0;

  const paint = () => portrait.style.setProperty('--scan', ease(progress).toFixed(4));
  const tick = (now) => {
    progress = Math.min(1, Math.max(0, progress + (direction * (now - last)) / SCAN_MS));
    last = now;
    paint();
    if ((direction > 0 && progress < 1) || (direction < 0 && progress > 0)) {
      frame = requestAnimationFrame(tick);
    } else {
      frame = 0;
      portrait.classList.remove('is-scanning');
    }
  };
  const run = (to) => {
    direction = to;
    if (reducedMotion.matches) {
      progress = to > 0 ? 1 : 0;
      paint();
      return;
    }
    portrait.classList.add('is-scanning');
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  portrait.addEventListener('pointerenter', async (event) => {
    if (!isMouse(event)) return;
    portrait.classList.add('is-locked');
    run(1);
    for (const line of lines) {
      if (!portrait.classList.contains('is-locked')) break;
      await typeInto(line, { speed: 18, jitter: 6, caret: false, pauses: false }); // data, not prose: no punctuation pauses
    }
  });
  portrait.addEventListener('pointerleave', (event) => {
    if (!isMouse(event)) return;
    portrait.classList.remove('is-locked');
    run(-1);
  });
}

/**
 * Masthead name: while hovered, loop "backspace 2–7 characters, retype to the full name, rest a beat".
 * Leaving stops right there with a blinking caret; the next hover starts a new cycle from that point.
 * Listens on the h1 block, not the text, so the pointer never "falls off" letters as they are deleted.
 * Screen readers always get the full name from a visually hidden copy.
 */
function initNameRetype() {
  const title = document.querySelector('.masthead h1');
  if (!title) return;
  const fullText = title.textContent;
  let visible = null;
  let caret = null;
  let current = fullText;
  let timer = 0;

  const setup = () => {
    if (visible) return;
    const readable = document.createElement('span');
    readable.className = 'sr-only';
    readable.textContent = fullText;
    visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    caret = document.createElement('span');
    caret.className = 'name-caret';
    caret.setAttribute('aria-hidden', 'true');
    title.replaceChildren(readable, visible, caret);
    show(current);
  };

  const show = (text) => {
    current = text;
    visible.textContent = text;
    // Park the caret just after the last visible letter (offsetWidth includes the negative tracking).
    caret.style.setProperty('--caret-x', `calc(${visible.offsetWidth}px + .05em)`);
  };
  const after = (ms, next) => { timer = setTimeout(next, ms); };

  let hovering = false;
  const MAX_DELETE = 7;
  const REST_MS = 1100; // full name stays readable this long between loops

  const cycle = () => {
    title.dataset.name = 'typing'; // solid caret while it works
    const count = Math.min(2 + Math.floor(Math.random() * (MAX_DELETE - 1)), current.length - 1); // 2–7, never empty
    after(160, () => backspace(count));
  };

  const typeBack = () => {
    if (current.length >= fullText.length) {
      if (hovering) {
        title.dataset.name = 'paused'; // blink while resting, then go again
        after(REST_MS, cycle);
      } else {
        timer = 0;
        title.dataset.name = 'done'; // three blinks, then the caret goes
      }
      return;
    }
    show(fullText.slice(0, current.length + 1));
    after(90 + Math.random() * 80, typeBack);
  };

  const backspace = (remaining) => {
    if (remaining <= 0) {
      after(280, typeBack);
      return;
    }
    show(current.slice(0, -1));
    after(55 + Math.random() * 25, () => backspace(remaining - 1));
  };

  title.addEventListener('pointerenter', (event) => {
    if (!isMouse(event) || reducedMotion.matches) return;
    hovering = true;
    setup();
    clearTimeout(timer);
    cycle();
  });

  title.addEventListener('pointerleave', (event) => {
    if (!isMouse(event)) return;
    hovering = false;
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    // Mid-cycle: stop where it is, caret blinking like a waiting prompt. Resting on the full name: just finish.
    title.dataset.name = current.length >= fullText.length ? 'done' : 'paused';
  });
}

function initTopicDecode() {
  for (const summary of document.querySelectorAll('.topic-row summary')) {
    summary.addEventListener('pointerenter', (event) => {
      if (isMouse(event)) decode(summary.querySelector('.topic-category'));
    });
  }
}

export function initGlitch() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  initPhotoSignal();
  initPortraitScan();
  initNameRetype();
  initTopicDecode();
}
