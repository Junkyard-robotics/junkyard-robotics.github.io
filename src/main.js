import './styles.css';
import './v2.css';
import { $, loadDog, reduced } from './util.js';
import { initHero } from './hero.js';
import { initChecks, initLoop, initToday, initPrinciples, initNav, initLadder } from './sections.js';
import { initBricks, initGraph } from './bricks.js';
import { initPathway } from './agents.js';
import { initWorkflow } from './workflow.js';
import { initScavenger, initScavengerToday } from './scavenger.js';
import { dogStills } from './dogstill.js';
import { initMarket, initComposition, initCodesign, initPlatform, initCapabilities, initRealBrick, initParam } from './v2.js';

// Both pages share this bundle; each part starts only if its section is on the page.
const safe = (name, fn, sel) => { if (sel && !$(sel)) return; Promise.resolve().then(fn).catch((e) => console.error(`[junkyard] ${name}:`, e)); };

safe('nav', initNav);
safe('hero', initHero, '#hero-svg');
safe('market', initMarket, '#stack');
safe('checks', initChecks, '#checks');
safe('composition', initComposition, '#comp-scroll');
safe('codesign', initCodesign, '#ripple');
safe('platform', initPlatform, '#platform-fig');
safe('ladder', initLadder, '#ladder');
safe('capabilities', initCapabilities, '#cap-grid');
safe('bricks', initBricks, '#wall');
safe('graph', initGraph, '#graph');
safe('realbrick', initRealBrick, '#realbrick');
safe('pathway', initPathway, '#path-svg');
safe('workflow', initWorkflow, '#wx');
safe('scavenger', initScavenger, '#scavenger');
safe('scavenger-today', initScavengerToday, '[data-scav], #scav-src');
safe('param', initParam, '#param');
safe('loop', initLoop, '#loop-svg');
safe('today', initToday, '#today, #evidence');
safe('principles', initPrinciples, '.principles');

// Three.js and the 3D dog load only when the test-project section comes near the viewport.
const dog = $('#dog-scroll');
if (dog) {
  const io = new IntersectionObserver(async (es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    safe('dog', async () => {
      try {
        const [{ initDog3D }, D] = await Promise.all([import('./dog3d.js'), loadDog()]);
        await initDog3D(D);
      } catch (e) {
        // no WebGL, or the model or its data did not load: one still per step instead
        console.warn('[junkyard] dog: showing stills:', e.message);
        dogStills();
      }
    });
  }, { rootMargin: reduced ? '400px' : '800px' });
  io.observe(dog);
}
