export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const NS = 'http://www.w3.org/2000/svg';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Create an SVG element with attributes, optionally appended to a parent. */
export function svg(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

/** Calls cb(true/false) when el enters or leaves the viewport. */
export function onVisible(el, cb, rootMargin = '0px', threshold = 0) {
  const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting, e)), { rootMargin, threshold });
  io.observe(el);
  return io;
}

/** Calls cb once when el first scrolls into view. */
export function once(el, cb, threshold = 0.3) {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); cb(); }
  }, { threshold });
  io.observe(el);
}

/** A requestAnimationFrame loop that only runs while `el` is on screen and the tab is visible.
 *  fn(t) gets the loop's own running time in seconds (it does not advance while paused). */
export function loop(el, fn) {
  let visible = false, raf = 0, last = 0, t = 0;
  const tick = (now) => {
    t += Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; // the first timestamp can be earlier than performance.now()
    fn(t);
    raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    const run = visible && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  onVisible(el, (v) => { visible = v; sync(); });
  document.addEventListener('visibilitychange', sync);
  return { get running() { return !!raf; } };
}

/** Types text into el, one character at a time. Resolves when done. */
export async function typeText(el, text, cps = 28) {
  el.classList.remove('done');
  if (reduced) { el.textContent = text; el.classList.add('done'); return; }
  el.textContent = '';
  for (let i = 1; i <= text.length; i++) { el.textContent = text.slice(0, i); await sleep(1000 / cps); }
  el.classList.add('done');
}

let dogData;
export const loadDog = () => (dogData ||= fetch('/data/dog-a.json').then((r) => r.json()));
let libData;
export const loadLibrary = () => (libData ||= fetch('/data/library.json').then((r) => r.json()));
