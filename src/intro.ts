import { logoSvg } from './brand';
import './styles/intro.css';

interface IntroOptions {
  /** Where the mark lands when the intro hands over to the page. */
  markTarget: string;
  /** Where the wordmark lands. Hidden targets make the word fade instead. */
  wordTarget: string;
}

const HOLD_MS = 1800;
const FLY_MS = 720;
const EASE = 'cubic-bezier(.65, 0, .25, 1)';

/**
 * Plays the logo intro once per page load: the lanes draw in, the dot lights up,
 * the name types in, then mark and name fly into the page's own header and the
 * page rises in underneath. Click or press any key to skip.
 * Skipped for reduced motion and for automated browsers (add ?intro to force it).
 */
export function playIntro({ markTarget, wordTarget }: IntroOptions): void {
  const force = /[?&]intro\b/.test(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!force && (navigator.webdriver || reduced)) return;

  const root = document.documentElement;
  const dark = root.dataset.theme === 'dark';
  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--intro-bg', dark ? '#1d2125' : '#ffffff');
  el.style.setProperty('--intro-ink', dark ? '#dee4ea' : '#172b4d');
  el.innerHTML = `<div class="intro__bg"></div>
    <div class="intro__stage">${logoSvg('intro', 'intro__mark')}
      <div class="intro__word">${[...'Tracklane'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</div>
    </div>`;

  // Draw order: lanes first, then the ribbon climbs and loops, the middle lane follows.
  const timing = (sel: string, d: number, dur: number, ease?: string) =>
    el.querySelectorAll<SVGElement>(sel).forEach((p, i) => {
      p.style.setProperty('--d', `${d + i * 80}ms`);
      p.style.setProperty('--dur', `${dur}ms`);
      if (ease) p.style.setProperty('--ease', ease);
    });
  timing('.tl-bar', 0, 460);
  timing('.tl-ribbon', 220, 720, 'cubic-bezier(.5, 0, .7, .9)');
  timing('.tl-tail', 935, 330, 'cubic-bezier(.2, .6, .3, 1)');
  timing('.tl-mid', 380, 640);

  root.classList.add('is-intro');
  document.body.appendChild(el);

  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    window.removeEventListener('keydown', skip, true);
    root.classList.remove('is-intro', 'is-intro-flying');
    el.remove();
    setTimeout(() => root.classList.remove('is-intro-reveal'), 900);
  };

  const flyTo = (node: Element, target: Element | null) => {
    const b = target?.getBoundingClientRect();
    if (!b || !b.width || !b.height) {
      return node.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.9)' }], { duration: FLY_MS / 2, easing: 'ease', fill: 'forwards' });
    }
    const a = node.getBoundingClientRect();
    const s = b.width / a.width;
    const dx = b.left - a.left;
    const dy = b.top + b.height / 2 - (a.top + (a.height * s) / 2);
    (node as HTMLElement).style.transformOrigin = '0 0';
    return node.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${s})` }], { duration: FLY_MS, easing: EASE, fill: 'forwards' });
  };

  const fly = () => {
    if (done) return;
    root.classList.add('is-intro-flying', 'is-intro-reveal');
    el.classList.add('is-leaving');
    flyTo(el.querySelector('.intro__mark')!, document.querySelector(markTarget));
    const word = el.querySelector<HTMLElement>('.intro__word')!;
    const wordEl = document.querySelector(wordTarget);
    if (wordEl) word.animate([{ color: getComputedStyle(word).color }, { color: getComputedStyle(wordEl).color }], { duration: FLY_MS, easing: EASE, fill: 'forwards' });
    flyTo(word, wordEl);
    el.querySelector('.intro__bg')!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, delay: 100, easing: 'ease', fill: 'forwards' });
    setTimeout(cleanup, FLY_MS + 40);
  };

  function skip() {
    if (done || el.classList.contains('is-leaving')) return;
    clearTimeout(timer);
    el.classList.add('is-leaving');
    root.classList.add('is-intro-reveal');
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease', fill: 'forwards' }).finished.then(cleanup, cleanup);
  }

  const timer = setTimeout(fly, HOLD_MS);
  el.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', skip, true);
}
