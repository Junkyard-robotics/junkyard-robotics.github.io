import './styles.css';
import './v2.css';
import { $, loadDog, reduced } from './util.js';
import { initHero } from './hero.js';
import { initShift, initChecks, initLoop, initToday, initPrinciples, initNav } from './sections.js';
import { initBricks, initGraph } from './bricks.js';
import { initPathway, initDemo } from './agents.js';
import { initMarket, initComposition, initCodesign, initPlatform, initCapabilities, initRealBrick, initParam, initWW } from './v2.js';

const safe = (name, fn) => Promise.resolve().then(fn).catch((e) => console.error(`[junkyard] ${name}:`, e));

safe('nav', initNav);
safe('hero', initHero);
safe('shift', initShift);
safe('market', initMarket);
safe('checks', initChecks);
safe('composition', initComposition);
safe('codesign', initCodesign);
safe('platform', initPlatform);
safe('capabilities', initCapabilities);
safe('bricks', initBricks);
safe('graph', initGraph);
safe('realbrick', initRealBrick);
safe('pathway', initPathway);
safe('demo', initDemo);
safe('param', initParam);
safe('ww', initWW);
safe('loop', initLoop);
safe('today', initToday);
safe('principles', initPrinciples);

// Three.js and the 3D dog load only when the showcase section comes near the viewport.
const dog = $('#showcase');
const io = new IntersectionObserver(async (es) => {
  if (!es.some((e) => e.isIntersecting)) return;
  io.disconnect();
  safe('dog', async () => {
    const [{ initDog3D }, D] = await Promise.all([import('./dog3d.js'), loadDog()]);
    await initDog3D(D);
  });
}, { rootMargin: reduced ? '400px' : '800px' });
io.observe(dog);
