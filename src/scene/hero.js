// Wires the two prop layers to the hero: sizing, pointer, scroll, and
// pausing whenever the hero is off screen or the tab is hidden.
import { PropLayer } from './layer.js';

export function initHero({ reducedMotion }) {
  const hero = document.querySelector('.hero');
  const backCanvas = hero?.querySelector('[data-layer="back"]');
  const frontCanvas = hero?.querySelector('[data-layer="front"]');
  if (!backCanvas || !frontCanvas) return null;

  const narrow = window.matchMedia('(max-width: 720px)').matches;
  const layers = [];
  try {
    layers.push(
      new PropLayer(backCanvas, {
        props: ['tumbler', 'baseball', 'tap', 'slip', 'oldFashioned', 'puck', 'remote', 'football'],
        depth: [-5, -1],
        scale: narrow ? 0.62 : 0.85,
        speed: 0.45,
        dpr: 1.75,
        msaa: 4,
        still: reducedMotion,
      }),
    );
    // foreground: fewer, bigger, faster, rendered soft and blurred by CSS
    layers.push(
      new PropLayer(frontCanvas, {
        props: narrow ? ['oldFashioned', 'baseball'] : ['oldFashioned', 'puck', 'slip'],
        depth: [3.2, 4.6],
        scale: narrow ? 0.7 : 0.8,
        speed: 1.1,
        startAtEdges: true,
        dpr: 0.75,
        msaa: 0,
        trail: 0.9,
        still: reducedMotion,
      }),
    );
  } catch (err) {
    // no WebGL: the headline stands on its own
    console.warn('3D hero disabled:', err);
    backCanvas.remove();
    frontCanvas.remove();
    return null;
  }

  const onResize = () => layers.forEach((l) => l.resize());
  window.addEventListener('resize', onResize, { passive: true });

  if (!reducedMotion) {
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        const x = (e.clientX / window.innerWidth) * 2 - 1;
        const y = -((e.clientY / window.innerHeight) * 2 - 1);
        layers.forEach((l, i) => l.pointer.set(x * (i ? 1.6 : 1), y * (i ? 1.6 : 1)));
      },
      { passive: true },
    );
  }

  let visible = true;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) kick();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => !document.hidden && kick());

  let raf = 0;
  let last = performance.now();
  const loop = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    layers.forEach((l) => l.frame(dt));
    if (visible && !document.hidden && !reducedMotion) raf = requestAnimationFrame(loop);
  };
  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  if (reducedMotion) {
    // a single composed still frame
    layers.forEach((l) => l.frame(0));
  } else {
    kick();
  }

  return {
    /** progress: 0 at top, 1 once the hero has scrolled away. velocity: px/frame from Lenis */
    onScroll(progress, velocity) {
      const boost = Math.min(3, Math.abs(velocity) * 0.08);
      layers.forEach((l) => {
        l.scroll = progress;
        l.boost = Math.max(l.boost, boost);
      });
      frontCanvas.style.setProperty('--front-blur', `${5 + Math.min(6, Math.abs(velocity) * 0.25)}px`);
      if (reducedMotion) layers.forEach((l) => l.frame(0));
    },
  };
}
