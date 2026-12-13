import './styles.css';
import { $, loadDog, reduced } from './util.js';
import { initHero } from './hero.js';
import { initShift, initChecks, initLoop, initToday, initPrinciples, initNav } from './sections.js';
import { initBricks, initGraph } from './bricks.js';
import { initPathway, initDemo } from './agents.js';

const safe = (name, fn) => Promise.resolve().then(fn).catch((e) => console.error(`[junkyard] ${name}:`, e));

safe('nav', initNav);
safe('hero', initHero);
safe('shift', initShift);
safe('checks', initChecks);
safe('bricks', initBricks);
safe('graph', initGraph);
safe('pathway', initPathway);
safe('demo', initDemo);
safe('loop', initLoop);
safe('today', initToday);
safe('principles', initPrinciples);

// Three.js and the 3D dog load only when the flagship section comes near the viewport.
const dog = $('#dog');
const io = new IntersectionObserver(async (es) => {
  if (!es.some((e) => e.isIntersecting)) return;
  io.disconnect();
  safe('dog', async () => {
    const [{ initDog3D }, D] = await Promise.all([import('./dog3d.js'), loadDog()]);
    await initDog3D(D);
  });
}, { rootMargin: reduced ? '400px' : '800px' });
io.observe(dog);
