// The dog section without WebGL (or when the 3D model or its data fail to load): one still per step,
// rendered from the site's own 3D scene, in the same layout as the reduced-motion version.
import { $, $$ } from './util.js';

export const STILL = (stage) => (String(stage) === '1' ? '/assets/dog/dog-video-keypoints.png' : `/assets/dog/dog-stage-${stage}.png`);
export const IMPRESSION = '<div class="hatch on"></div><div class="impression-badge">Artist\'s impression, not built yet</div>';

export function dogStills() {
  $('#dog-loading')?.remove();
  $('.dog-sticky').hidden = true;
  $('#dog-scroll').classList.add('static');
  for (const li of $$('#dog-steps .step')) {
    li.classList.add('on');
    if ($('.keyframe', li)) continue;
    const fig = document.createElement('div');
    fig.className = 'keyframe';
    const img = new Image();
    img.src = STILL(li.dataset.stage); img.alt = li.dataset.alt; img.width = 960; img.height = 600; img.loading = 'lazy';
    fig.appendChild(img);
    if (li.classList.contains('future')) fig.insertAdjacentHTML('beforeend', IMPRESSION);
    li.appendChild(fig);
  }
}
