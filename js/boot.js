/* PocketBasketball: start-up. three.js and its glTF loader come in as modules; the game's own files are classic
   scripts that read window.THREE, so they are added here, in order, once the library is in. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
window.THREE = THREE;
window.THREE_ADDONS = { GLTFLoader, SkeletonUtils };
const files = ['js/data.js', 'js/court.js', 'js/sfxpack.js', 'js/vo.js', 'js/audio.js', 'js/booth.js', 'js/game.js', 'js/career.js', 'js/season.js', 'js/online.js', 'js/net.js', 'js/account.js'];
// Fetch the scripts together on a mobile connection. Execute them in dependency order below.
for (const f of files) {
  const link = document.createElement('link');
  link.rel = 'preload'; link.as = 'script'; link.href = f;
  document.head.appendChild(link);
}
for (const f of files) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.async = false; s.onload = ok; s.onerror = no; document.body.appendChild(s); });
// The Duo cover can keep its physical screen size while Safari's toolbars change the viewport.
function fitCover() {
  const short = Math.min(screen.width, screen.height), long = Math.max(screen.width, screen.height);
  const cover = (w, h) => w >= 350 && w <= 520 && w / h >= 0.64 && w / h <= 0.72;
  const fits = innerHeight > innerWidth && innerWidth <= 520 && (cover(short, long) ||
    (cover(innerWidth, innerHeight) && (innerWidth >= 430 || short / long >= 0.6)));
  document.documentElement.classList.toggle('duo-cover', matchMedia('(pointer: coarse)').matches && fits);
}
fitCover();
let coverTimer;
function refit() {
  fitCover();
  clearTimeout(coverTimer);
  coverTimer = setTimeout(fitCover, 300);
}
window.addEventListener('resize', refit);
window.addEventListener('pageshow', refit);
window.visualViewport?.addEventListener('resize', refit);
PB.boot();
/* offline play: only on the real site, never on a local test server */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
