import '@fontsource/gloock/400.css';
import '@fontsource-variable/libre-franklin/index.css';
import '@fontsource/chivo-mono/400.css';
import 'lenis/dist/lenis.css';
import './style.css';
import Lenis from 'lenis';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

// ---- tonight's date on the schedule eyebrow ----
const today = document.querySelector('[data-today]');
if (today) {
  const d = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  today.textContent = `On the screens tonight · ${d}`;
}

// ---- headline entrance ----
requestAnimationFrame(() => root.classList.add('is-loaded'));

// ---- scroll reveals ----
const revealer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      revealer.unobserve(e.target);
    }
  },
  { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
);
// stagger siblings that reveal together
document.querySelectorAll('.reveal').forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
  const i = sibs.indexOf(el);
  if (i > 0) el.style.transitionDelay = `${Math.min(i, 4) * 90}ms`;
  revealer.observe(el);
});

// ---- nav background once you leave the hero ----
const nav = document.querySelector('[data-nav]');
const hero = document.querySelector('.hero');
const setNav = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
setNav();

// ---- smooth scroll ----
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, anchors: { offset: -70 } });
  const raf = (t) => {
    lenis.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

// ---- 3D hero (loaded after first paint so text shows immediately) ----
let heroScene = null;
const onScroll = (velocity = 0) => {
  setNav();
  if (!heroScene || !hero) return;
  const p = Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight));
  heroScene.onScroll(p, velocity);
};
if (lenis) lenis.on('scroll', (l) => onScroll(l.velocity));
else window.addEventListener('scroll', () => onScroll(0), { passive: true });

const start = () =>
  import('./scene/hero.js').then(({ initHero }) => {
    heroScene = initHero({ reducedMotion });
    onScroll(0);
  });
if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 600 });
else setTimeout(start, 200);
