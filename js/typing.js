export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const PAUSE_AFTER = { ',': 320, '.': 500, '!': 500, '?': 500, ';': 300, ':': 300, '\n': 260 };
const inProgress = new WeakMap();

function plainText(element) {
  let text = '';
  for (const node of element.childNodes) text += node.nodeName === 'BR' ? '\n' : node.textContent;
  return text;
}

/**
 * Re-plays the element's existing text one character at a time, like a terminal.
 * The caret blinks while it waits (`delay`), stays solid while typing, then blinks three times and fades.
 * The full text never leaves the DOM for assistive tech: it sits in a visually hidden span
 * while an aria-hidden span fills up, then the original nodes are put back.
 */
export function typeInto(element, { speed = 45, jitter = 14, delay = 0, caret = true, pauses = true } = {}) {
  const running = inProgress.get(element);
  if (running) return running;
  if (reducedMotion.matches || element.getClientRects().length === 0) {
    element.classList.add('is-done');
    return Promise.resolve();
  }

  // A previous run leaves its fading caret behind; drop it so carets never stack up.
  const original = Array.from(element.childNodes).filter((node) => !(node instanceof Element && node.classList.contains('typed-caret')));
  const characters = Array.from(plainText(element));
  const { height } = element.getBoundingClientRect();
  if (getComputedStyle(element).display !== 'inline') element.style.minHeight = `${height}px`;

  const readable = document.createElement('span');
  readable.className = 'sr-only';
  readable.textContent = characters.join('').replace(/\n/g, ' ');
  const visible = document.createElement('span');
  visible.className = 'typed-text';
  visible.setAttribute('aria-hidden', 'true');
  const caretElement = caret ? document.createElement('span') : null;
  if (caretElement) {
    caretElement.className = 'typed-caret';
    caretElement.setAttribute('aria-hidden', 'true');
  }
  element.classList.remove('is-done', 'is-typing');
  element.classList.add('is-waiting');
  element.replaceChildren(readable, visible, ...(caretElement ? [caretElement] : []));

  const promise = new Promise((resolve) => {
    let index = 0;
    let textNode = null;
    let timer = 0;

    const finishIfHidden = () => { if (document.hidden) finish(); };

    const finish = () => {
      clearTimeout(timer);
      reducedMotion.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', finishIfHidden);
      element.replaceChildren(...original, ...(caretElement ? [caretElement] : []));
      element.classList.remove('is-waiting', 'is-typing');
      element.classList.add('is-done');
      element.style.minHeight = '';
      inProgress.delete(element);
      resolve();
    };

    const step = () => {
      if (index === 0) element.classList.replace('is-waiting', 'is-typing');
      if (index >= characters.length) {
        finish();
        return;
      }
      const character = characters[index++];
      if (character === '\n') {
        visible.append(document.createElement('br'));
        textNode = null;
      } else {
        if (!textNode) {
          textNode = document.createTextNode('');
          visible.append(textNode);
        }
        textNode.data += character;
      }
      timer = setTimeout(step, speed + Math.random() * jitter + (pauses ? PAUSE_AFTER[character] || 0 : 0));
    };

    // Background tabs throttle timers to a crawl: never type where nobody is watching.
    reducedMotion.addEventListener('change', finish);
    document.addEventListener('visibilitychange', finishIfHidden);
    timer = setTimeout(step, Math.max(delay, speed));
  });

  inProgress.set(element, promise);
  return promise;
}
