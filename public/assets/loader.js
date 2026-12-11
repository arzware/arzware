/* arzware.net intro loader (home page). Runs in <head>, before the page paints.
   When it plays:
   - once per visit (browser session): the first time the home page opens;
   - not again in the same session, reloads included;
   - not when the visitor clicks through to Home from another page of this site;
   - add ?loader to the URL to force it (handy for testing).
   How it ends: it plays the logo animation (about 0.75 s), waits for the web fonts
   (not for the whole page) and fades out, capped at MAX_MS (1.5 s).
   A click, tap or key press skips it. With reduced motion the logo shows still, and the
   loader is removed as soon as the fonts are ready. Without JavaScript, the CSS timeline
   hides it after about 1.5 s. */
(function () {
  var root = document.documentElement, MAX_MS = 1500, start = Date.now();
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var force = /[?&]loader\b/.test(location.search), internal = false;
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var reload = nav && nav.type === 'reload';
    var ref = document.referrer ? new URL(document.referrer) : null;
    internal = !reload && !!ref && ref.origin === location.origin && ref.pathname !== location.pathname;
  } catch (e) {}
  var seen = false;   // once per visit: skip it if it already played in this browser session
  try { seen = sessionStorage.getItem('azl-seen') === '1'; sessionStorage.setItem('azl-seen', '1'); } catch (e) {}
  if ((internal || seen) && !force) root.classList.add('azl-skip');
  else root.classList.add('azl-on');

  // Ready = web fonts loaded, checked when run() starts (DOM parsed, font requests under way).
  // It no longer waits for the whole page (images, map, analytics).
  function fontsReady() {
    return new Promise(function (resolve) {
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(resolve, resolve);
    });
  }

  function run() {
    var el = document.getElementById('azl');
    var finished = false;
    function cleanup() {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      root.classList.remove('azl-on');
      removeEventListener('pointerdown', skip, true);
      removeEventListener('keydown', skip, true);
    }
    function skip() { if (reduce) return cleanup(); finished = true; el.classList.add('azl-leave'); }
    if (!el || root.classList.contains('azl-skip')) return cleanup();

    function finish() {
      if (finished) return; finished = true;
      if (reduce) return cleanup();          // no fade with reduced motion
      el.classList.add('azl-done');           // CSS fades it out; animationend removes it
    }
    el.addEventListener('animationend', function (e) {
      if (e.target === el && (el.classList.contains('azl-done') || el.classList.contains('azl-leave'))) cleanup();
    });
    addEventListener('pointerdown', skip, true);
    addEventListener('keydown', skip, true);

    var speed = parseFloat(getComputedStyle(root).getPropertyValue('--azl-speed')) || 1;
    var introMs = reduce ? 400 : 800 * speed;   // the logo animation ends at about 0.75 s
    var introDone = new Promise(function (r) { setTimeout(r, Math.max(0, introMs - (Date.now() - start))); });
    Promise.all([introDone, fontsReady()]).then(finish);
    setTimeout(finish, Math.max(0, MAX_MS - (Date.now() - start)));
    setTimeout(cleanup, MAX_MS + 600);        // safety net
  }
  // Works even if the script was delayed past DOMContentLoaded (e.g. by Cloudflare Rocket Loader).
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
