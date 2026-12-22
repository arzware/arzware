/* Arzware site script. No dependencies. Everything here is progressive enhancement:
   the site works without it (content, links and FAQ are plain HTML). */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var AR = root.lang === 'ar';
  var T_OPEN = AR ? 'فتح القائمة' : 'Open menu', T_CLOSE = AR ? 'إغلاق القائمة' : 'Close menu';
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Year in footer */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Header: hairline after scroll, mobile menu */
  var header = document.querySelector('.site-header');
  var menuBtn = document.querySelector('.menu-btn');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  function closeMenu() {
    if (!header || !menuBtn) return;
    header.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', T_OPEN);
  }
  if (menuBtn && header) {
    menuBtn.addEventListener('click', function () {
      var open = header.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? T_CLOSE : T_OPEN);
      // Move keyboard focus into the menu that just opened (the button sits after the nav in the page).
      if (open) { var first = document.querySelector('#site-nav a'); if (first) first.focus(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) closeMenu(); });
  }

  /* Language switch. When this page exists in the other language, slide the thumb across, then open it (at once with
     reduced motion). When it does not yet, the switch (and the menu link on the narrowest phones) opens a short note
     here instead of leaving the page; the note links to the other language's home page. */
  var langSwitch = document.querySelector('.lang-switch');
  var langLink = langSwitch && langSwitch.querySelector('a');
  var langNote = document.getElementById('lang-note');
  if (langLink && langNote) {
    var noteOpeners = [langLink, document.querySelector('.nav .lang-link')].filter(Boolean);
    var noteAnchor = function () { return langSwitch.offsetParent ? langSwitch : menuBtn; };   // the switch is hidden below 360px
    var closeNote = function () {
      langNote.classList.remove('is-open');
      noteOpeners.forEach(function (el) { el.setAttribute('aria-expanded', 'false'); });
    };
    var openNote = function () {
      closeMenu();
      langNote.classList.add('is-open');
      var r = noteAnchor().getBoundingClientRect(), mid = r.left + r.width / 2;
      var w = langNote.offsetWidth, vw = document.documentElement.clientWidth;
      var left = Math.min(Math.max(12, mid - w / 2), vw - 12 - w);
      langNote.style.top = (header.getBoundingClientRect().bottom + 10) + 'px';
      langNote.style.left = left + 'px';
      langNote.style.right = 'auto';
      langNote.style.setProperty('--caret', (mid - left) + 'px');
      noteOpeners.forEach(function (el) { el.setAttribute('aria-expanded', 'true'); });
      langNote.focus({ preventScroll: true });
    };
    noteOpeners.forEach(function (el) {
      el.setAttribute('aria-controls', 'lang-note');
      el.setAttribute('aria-expanded', 'false');
      el.addEventListener('click', function (e) {
        e.preventDefault();
        if (langNote.classList.contains('is-open')) closeNote(); else openNote();
      });
    });
    document.addEventListener('click', function (e) {
      if (!langNote.classList.contains('is-open') || langNote.contains(e.target)) return;
      if (noteOpeners.some(function (el) { return el.contains(e.target); })) return;
      closeNote();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !langNote.classList.contains('is-open')) return;
      closeNote();
      var a = noteAnchor();
      (a === langSwitch ? langLink : a).focus();
    });
    window.addEventListener('resize', closeNote);
  } else if (langLink) {
    langLink.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduceMQ.matches) return;
      e.preventDefault();
      langSwitch.classList.add('is-switching');
      setTimeout(function () { going(true); window.location.href = langLink.href; }, 200);
    });
    // Coming back with the browser's Back button can restore this page as it was left: put the thumb back.
    window.addEventListener('pageshow', function (e) { if (e.persisted) langSwitch.classList.remove('is-switching'); });
  }

  /* Reveal once on scroll (staggered). What is already on screen when the page opens shows at once:
     the page change itself is the entrance, and a second one on top of it feels slow. */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduceMQ.matches) {
    var firstLook = true;
    var io = new IntersectionObserver(function (entries) {
      var i = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        if (firstLook) el.classList.add('rv-now', 'in');
        else { el.style.transitionDelay = Math.min(i++, 5) * 70 + 'ms'; el.classList.add('in'); }
        io.unobserve(el);
      });
      firstLook = false;
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  /* Highlighter: <mark class="sweep"> is painted once, when the words are comfortably in view. */
  if ('IntersectionObserver' in window) {
    var pen = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); pen.unobserve(e.target); } });
    }, { threshold: 1, rootMargin: '-80px 0px -22% 0px' });
    document.querySelectorAll('.sweep').forEach(function (el) { pen.observe(el); });
  } else document.querySelectorAll('.sweep').forEach(function (el) { el.classList.add('on'); });

  /* "We research first. Then we build.": plays once, when its drawing is on screen (styles.css, .scene-t) */
  var scene = document.querySelector('.scene-t');
  if (scene) {
    var act = scene.closest('section');
    if ('IntersectionObserver' in window) {
      var cue = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { act.classList.add('play'); cue.disconnect(); }
      }, { threshold: 0.55 });
      cue.observe(scene);
    } else act.classList.add('play');
  }

  /* Services block: the icons come alive one at a time while it is on screen; the mouse takes over when it is there. */
  var svx = document.querySelector('.svx');
  if (svx && 'IntersectionObserver' in window) {
    var turn = -1, seen = false;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }, { threshold: 0.35 }).observe(svx);
    setInterval(function () {
      var now = svx.children[turn];
      if (now) now.classList.remove('go');
      if (!seen || document.hidden || reduceMQ.matches || svx.matches(':hover')) return;
      turn = (turn + 1) % svx.children.length;
      svx.children[turn].classList.add('go');
    }, 1600);
  }

  /* Going to another page of the site. The change itself is animated by CSS (@view-transition in styles.css).
     This only covers the wait: a line runs under the header at once, and the logo mark appears if the page is slow. */
  var slowTimer = 0;
  function going(on) {
    clearTimeout(slowTimer);
    root.classList.toggle('nav-going', on);
    if (!on) { root.classList.remove('nav-slow'); return; }
    slowTimer = setTimeout(function () {
      if (!document.querySelector('.pg-load')) {
        var d = document.createElement('div'), im = new Image();
        d.className = 'pg-load'; d.setAttribute('role', 'status'); d.setAttribute('aria-label', AR ? 'جارٍ التحميل' : 'Loading');
        im.src = '/brand/arzware-mark.webp'; im.alt = ''; im.width = 58; im.height = 65;
        d.appendChild(im); document.body.appendChild(d); void d.offsetWidth;
      }
      root.classList.add('nav-slow');
      slowTimer = setTimeout(function () { going(false); }, 12000);   // stopped or failed: give the page back
    }, 450);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.origin !== location.origin || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    if (a.pathname === location.pathname && a.search === location.search) return;   // same page (a #section or itself)
    going(true);
  });
  window.addEventListener('pageshow', function () { going(false); });   // also when Back restores this page

  /* Smooth scrolling for a mouse wheel. A wheel moves the page in steps; here each step glides to its place
     instead, over the same distance. Touchpads and touch screens are already smooth, so they are left alone, and
     anything else that scrolls (keys, scroll bar, a link, a click) takes over at once. Off with reduced motion.
     Links to a section of the same page glide there too, slower for longer distances. */
  (function () {
    var goal = 0, pos = 0, set = 0, then = 0, id = 0;
    function stop() { if (id) cancelAnimationFrame(id); id = 0; }
    function max() { return document.documentElement.scrollHeight - window.innerHeight; }
    /* Is the pointer over something with its own scroll that can still move this way (a long message, a menu)? */
    function inner(el, dy) {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) &&
          (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
      }
      return false;
    }
    function step(now) {
      if (Math.abs(window.scrollY - set) > 2) { id = 0; return; }   // something else moved the page
      var dt = Math.min(now - then, 50); then = now;
      pos += (goal - pos) * (1 - Math.exp(-dt / 85));
      var done = Math.abs(goal - pos) < 0.5;
      if (done) pos = goal;
      window.scrollTo({ top: pos, behavior: 'instant' });
      set = window.scrollY;
      id = done ? 0 : requestAnimationFrame(step);
    }
    window.addEventListener('wheel', function (e) {
      var mouse = e.deltaMode === 1 || (e.wheelDeltaY && e.wheelDeltaY % 120 === 0);
      if (!mouse || !e.deltaY || e.deltaX || e.ctrlKey || e.shiftKey || e.defaultPrevented || reduceMQ.matches) { stop(); return; }
      if (getComputedStyle(root).overflowY === 'hidden' || inner(e.target, e.deltaY)) { stop(); return; }
      e.preventDefault();
      if (!id) { pos = goal = set = window.scrollY; }
      goal = Math.max(0, Math.min(max(), goal + e.deltaY * (e.deltaMode === 1 ? 33 : 1)));
      if (!id && Math.abs(goal - pos) >= 0.5) { then = performance.now(); id = requestAnimationFrame(step); }
    }, { passive: false });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { window.addEventListener(t, stop, { passive: true }); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduceMQ.matches) return;
      if (a.classList.contains('skip') || a.target === '_blank' || a.origin !== location.origin || a.pathname !== location.pathname || a.search !== location.search || a.hash.length < 2) return;
      var to = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!to) return;
      if (to.tagName === 'DETAILS') to.open = true;
      e.preventDefault(); stop();
      var from = window.scrollY, margin = parseFloat(getComputedStyle(to).scrollMarginTop) || 0, t0 = performance.now();
      var end = function () { return Math.max(0, Math.min(max(), to.getBoundingClientRect().top + window.scrollY - margin)); };
      var ms = Math.min(1000, 450 + Math.abs(end() - from) * 0.25);
      if (a.hash !== location.hash) history.pushState(null, '', a.hash);   // first, so Back returns to where the visitor was
      set = from;
      id = requestAnimationFrame(function go(now) {
        if (Math.abs(window.scrollY - set) > 2) { id = 0; return; }
        var k = Math.max(0, Math.min(1, (now - t0) / ms)), ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
        window.scrollTo({ top: from + (end() - from) * ease, behavior: 'instant' });
        set = window.scrollY;
        if (k < 1) id = requestAnimationFrame(go);
        else { id = 0; location.replace(a.hash); }   // keyboard focus carries on from here, as with a normal link
      });
    });
  })();

  /* A link such as /about/#steps leads to a closed row: open it. */
  function openRow() {
    var row = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (row && row.tagName === 'DETAILS') row.open = true;
  }
  openRow();
  window.addEventListener('hashchange', openRow);

  /* Tabs (WAI-ARIA tabs pattern with arrow keys) */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) { panel.hidden = !on; panel.classList.toggle('show', on); }
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var rtl = getComputedStyle(list).direction === 'rtl';
        var next = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
        if (next) { e.preventDefault(); select(tabs[(i + next + tabs.length) % tabs.length], true); }
        else if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        else if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  });

  /* Contact form: posts to /api/contact (worker/index.mjs), which emails the team. If that fails,
     the visitor is told so and gets WhatsApp and email links with the message already filled in. */
  var form = document.querySelector('form.f');
  if (form) {
    var err = form.querySelector('.err'), ok = form.querySelector('.ok');
    var get = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
    var links = function () {
      var text = (AR ? 'مرحباً، أنا ' : 'Hi Arzware, I\'m ') + get('name') +
        (get('business') ? (AR ? ' من ' : ' from ') + get('business') : '') +
        (get('country') ? ' (' + get('country') + ')' : '') + '.\n\n' + get('message') +
        (get('reach') ? (AR ? '\n\nأفضل طريقة للتواصل معي: ' : '\n\nBest way to reach me: ') + get('reach') : '');
      return {
        wa: 'https://wa.me/96181901378?text=' + encodeURIComponent(text),
        mail: 'mailto:support@arzware.net?subject=' + encodeURIComponent((AR ? 'استفسار من ' : 'Enquiry from ') + get('name')) + '&body=' + encodeURIComponent(text)
      };
    };
    var link = function (href, text) { var a = document.createElement('a'); a.href = href; a.textContent = text; if (href.indexOf('http') === 0) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true') return;
      var viaWa = e.submitter && e.submitter.value === 'whatsapp';
      ok.hidden = true; err.hidden = true;
      var missing = (viaWa ? ['name', 'message'] : ['name', 'reach', 'message']).filter(function (n) { return !get(n); });
      if (missing.length) {
        err.textContent = viaWa
          ? (AR ? 'يرجى كتابة اسمك ورسالة قصيرة.' : 'Please add your name and a short message.')
          : (AR ? 'يرجى كتابة اسمك، ورقم هاتف أو بريد إلكتروني، ورسالة قصيرة.' : 'Please add your name, a phone number or email, and a short message.');
        err.hidden = false;
        form.elements[missing[0]].focus();
        return;
      }
      if (viaWa) { window.open(links().wa, '_blank', 'noopener'); return; }

      var btn = form.querySelector('button[type="submit"]'), label = btn.textContent;
      var data = { lang: AR ? 'ar' : 'en' };
      ['name', 'business', 'country', 'reach', 'message', 'website'].forEach(function (n) { data[n] = get(n); });
      form.setAttribute('aria-busy', 'true');
      btn.textContent = AR ? 'جارٍ الإرسال…' : 'Sending…';
      var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 15000);
      fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: ctl.signal })
        .then(function (r) { return r.json(); })
        .then(function (r) { if (!r || r.ok !== true) throw new Error('not sent'); form.reset(); ok.hidden = false; })
        .catch(function () {
          var l = links();
          err.textContent = AR ? 'لم نتمكّن من إرسال رسالتك من هنا. لم تضِع: أرسلها عبر ' : 'We couldn\'t send your message from here. It isn\'t lost: send it by ';
          err.appendChild(link(l.wa, AR ? 'واتساب' : 'WhatsApp'));
          err.appendChild(document.createTextNode(AR ? ' أو ' : ' or '));
          err.appendChild(link(l.mail, AR ? 'البريد الإلكتروني' : 'email'));
          err.appendChild(document.createTextNode('.'));
          err.hidden = false;
        })
        .then(function () { clearTimeout(timer); form.removeAttribute('aria-busy'); btn.textContent = label; });
    });
  }

  /* Moving backgrounds: the ribbons behind the home headline and the four small pictures under it.
     An OS-level "reduce motion" setting shows a still frame. */
  function still() { return reduceMQ.matches; }

  var PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  /* Ribbons: 4 flowing bands. Everything that changes only from left to right (where each band runs, the noise that
     bends it, the light travelling along it) is worked out once per column in the vertex shader; each pixel is
     left with a few vector operations. That is what lets it run at the screen's own speed. */
  var RIBBON_V = 'precision highp float;attribute vec2 p;uniform vec2 r;uniform float t;varying vec2 uv;varying float x;varying vec4 c,g;varying float e;' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}' +
    'float fbm(vec2 p){return .5*n(p)+.25*n(p*2.03)+.125*n(p*4.12);}' +
    'void main(){uv=p;x=p.x*r.x/r.y;float tt=t*.55;vec4 K=vec4(0.,1.,2.,3.);' +
    'vec4 f=vec4(fbm(vec2(x*1.2,tt*.4)),fbm(vec2(x*1.2,tt*.4+1.)),fbm(vec2(x*1.2,tt*.4+2.)),fbm(vec2(x*1.2,tt*.4+3.)));' +
    'c=.4+.1*K+.16*sin(x*1.6+tt+K*1.7)+.08*sin(x*3.3-tt*1.3+K)+.028*sin(x*6.5-tt*3.4+K*2.1)+.06*(f-.5);' +   // the last wave is the quick one that whips along the bands
    'vec4 q=(fract(x*.45-t*(.2+.07*K)+K*.37)-.5)*11.;g=exp(-q*q);' +
    'e=n(vec2(x*2.4+tt*.4,tt*1.2));e*=.8+.2*sin(tt*3.2+x*3.);gl_Position=vec4(p*2.-1.,0.,1.);}';
  var RIBBON_F = PREC + 'uniform float t;varying vec2 uv;varying float x;varying vec4 c,g;varying float e;' +
    'void main(){float tt=t*.55;vec3 bg=mix(vec3(.953,.965,.965),vec3(.992,.973,.945),1.-uv.y);vec3 col=bg;' +
    'vec4 y=uv.y-c,d=y*vec4(4.,5.5,7.,8.5),dd=d*d,b=exp(-dd*2.2)*vec4(.9,.9,.6,.55);' +
    'vec4 s=.55+.45*sin(y*14.+x*2.+tt*1.5),l=.86+.14*(.5+.5*sin(y*190.+x*6.-tt*6.)),w=g*exp(-dd*9.)*.6;vec3 k=vec3(1.,.95,.88);' +
    /* energy rising from the bottom edge, in tongues that climb and fall */
    'float top=.24+.62*e,up=smoothstep(top,top*.35,uv.y)*smoothstep(.02,.24,uv.y)*smoothstep(.04,.5,e);col=mix(col,mix(vec3(1.,.42,.3),vec3(1.,.76,.3),clamp(uv.y/top,0.,1.)),up*.6);' +
    'col=mix(col,mix(vec3(1.,.70,.25),vec3(1.,.86,.55),s.x)*l.x,b.x)+k*w.x;' +
    'col=mix(col,mix(vec3(1.,.44,.38),vec3(1.,.72,.62),s.y)*l.y,b.y)+k*w.y;' +
    'col=mix(col,mix(vec3(.43,.36,.99),vec3(.72,.68,1.),s.z)*l.z,b.z)+k*w.z;' +
    'col=mix(col,mix(vec3(.93,.3,.24),vec3(1.,.6,.5),s.w)*l.w,b.w)+k*w.w;' +
    'col=mix(col,bg,(1.-smoothstep(.14,.47,abs(uv.x-.5)))*.66);gl_FragColor=vec4(col,1.);}';
  /* Sparks: soft round dots rising through the ribbons, each at its own speed. */
  var SPARK_V = 'precision highp float;attribute vec4 p;uniform float t,z;varying vec4 k;' +
    'void main(){float y=fract(p.y+t*(.08+.22*p.z*p.z)),x=p.x+.012*sin(t*1.3+p.w*40.)+.02*(y-.5);' +
    'float a=smoothstep(0.,.12,y)*smoothstep(1.,.55,y)*(.65+.35*sin(t*5.+p.w*40.))*(1.-.7*(1.-smoothstep(.14,.47,abs(x-.5))));' +
    'k=vec4(p.w<.25?vec3(.43,.36,.99):(p.w<.6?vec3(1.,.40,.32):vec3(1.,.66,.16)),a);' +
    'gl_PointSize=z*(5.+7.*p.z);gl_Position=vec4(x*2.-1.,y*2.-1.,0.,1.);}';
  var SPARK_F = PREC + 'varying vec4 k;void main(){float a=k.a*smoothstep(.5,.12,length(gl_PointCoord-.5));gl_FragColor=vec4(k.rgb,a);}';
  var ART_V = 'attribute vec2 p;void main(){gl_Position=vec4(p*2.-1.,0.,1.);}';
  var SHADERS = {
    art0: 'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=(uv-.5)*vec2(r.x/r.y,1.);float d=length(p);float w=.5+.5*sin(d*40.-t*2.);vec3 c=mix(vec3(1.,.95,.86),vec3(1.,.72,.3),smoothstep(.6,.0,d)*w);gl_FragColor=vec4(c,1.);}',
    art1: 'void main(){vec2 uv=gl_FragCoord.xy/r;float y=.5+.18*sin(uv.x*12.-t*2.)*exp(-pow((uv.x-.5)*4.,2.))+.04*sin(uv.x*40.+t*3.);float l=smoothstep(.02,.0,abs(uv.y-y));vec3 c=mix(vec3(1.,.93,.92),vec3(1.,.72,.68),uv.y);c=mix(c,vec3(1.,.36,.3),l);gl_FragColor=vec4(c,1.);}',
    art2: 'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 g=floor(uv*vec2(8.,5.));float idx=(4.-g.y)*8.+g.x;float prog=mod(t*4.,52.);float on=step(idx+.5,prog);float hs=fract(sin(dot(g,vec2(12.9,78.2)))*437.5);vec2 f=fract(uv*vec2(8.,5.));float box=step(.08,f.x)*step(.08,f.y)*step(f.x,.92)*step(f.y,.92);vec3 fillc=mix(vec3(1.,.70,.25),vec3(1.,.44,.36),step(.62,hs));vec3 c=mix(vec3(1.,.95,.88),mix(vec3(1.,.88,.74),fillc,on),box);gl_FragColor=vec4(c,1.);}',
    art3: 'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.);vec3 c=mix(vec3(.9,.98,.96),vec3(.7,.93,.87),uv.y);float m=0.;for(int i=0;i<6;i++){float fi=float(i);vec2 q=vec2(.25+.3*fi*.4+.2*sin(t*.5+fi),.5+.3*sin(t*.7+fi*1.3));q.x*=r.x/r.y*.9;m+=smoothstep(.035,.02,length(p-q));for(int j=0;j<6;j++){if(j<=i)continue;float fj=float(j);vec2 s=vec2(.25+.3*fj*.4+.2*sin(t*.5+fj),.5+.3*sin(t*.7+fj*1.3));s.x*=r.x/r.y*.9;vec2 pa=p-q,ba=s-q;float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);m+=.6*smoothstep(.006,.0,length(pa-ba*hh))*step(length(ba),.5);}}c=mix(c,vec3(.06,.42,.39),clamp(m,0.,1.));gl_FragColor=vec4(c,1.);}'
  };

  function program(gl, vs, fs) {
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(pr, 0, 'p');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    return { pr: pr, r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), z: gl.getUniformLocation(pr, 'z') };
  }
  function buffer(gl, data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; }

  var scenes = [], quality = 1;
  function setup(cv) {
    var gl = null, ribbon = /^ribbon/.test(cv.getAttribute('data-gl'));
    /* No real graphics chip: leave the plain background instead of drawing it on the processor, which freezes the page. */
    try { gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true }); } catch (e) {}
    if (!gl) return;
    var main = ribbon ? program(gl, RIBBON_V, RIBBON_F) : program(gl, ART_V, PREC + 'uniform vec2 r;uniform float t;' + SHADERS[cv.getAttribute('data-gl')]);
    if (!main) return;
    var i, grid = [], cols = ribbon ? 160 : 1;
    for (i = 0; i <= cols; i++) grid.push(i / cols, 0, i / cols, 1);
    var gridBuf = buffer(gl, grid), dots = null, dotBuf = null, DOTS = 110;
    if (ribbon && (dots = program(gl, SPARK_V, SPARK_F))) {
      var pts = [];
      for (i = 0; i < DOTS * 4; i++) pts.push(Math.random());
      dotBuf = buffer(gl, pts);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.enableVertexAttribArray(0);
    var sc = { cv: cv, vis: true, lost: false }, scale = 1;
    sc.size = function () {
      /* The ribbons are soft, so half resolution looks the same. "quality" drops further only on slow machines. */
      scale = ribbon ? 0.5 * quality : 1;
      var w = Math.max(1, cv.clientWidth * scale | 0), h = Math.max(1, cv.clientHeight * scale | 0);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
    };
    sc.draw = function (time) {
      if (sc.lost) return;
      var t = ribbon ? time * 1.5 + rush : time;   // the speed of the home animation: 1.5 is lively, 0.7 is calm
      gl.useProgram(main.pr); gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(main.r, cv.width, cv.height); gl.uniform1f(main.t, t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (cols + 1) * 2);
      if (!dots) return;
      gl.enable(gl.BLEND);
      gl.useProgram(dots.pr); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(dots.t, t); gl.uniform1f(dots.z, scale);
      gl.drawArrays(gl.POINTS, 0, DOTS);
      gl.disable(gl.BLEND);
    };
    cv.addEventListener('webglcontextlost', function () { sc.lost = true; cv.classList.remove('gl-on'); });
    sc.size(); sc.draw(clock); cv.classList.add('gl-on');
    new IntersectionObserver(function (e) { sc.vis = e[0].isIntersecting; tick(); }).observe(cv);
    scenes.push(sc);
  }

  /* Keeping time. Screens refresh 60, 120, 144 or 165 times a second; drawing at a fixed rate that doesn't divide
     evenly into that looks jerky. So we measure the screen and draw on every refresh, or on every 2nd or 3rd one
     on fast screens: always evenly spaced, about 60 to 85 frames a second. The map on the home page uses it too. */
  function pacer(onSlow) {
    var prev = 0, n = 0, every = 1, best = 1000, gaps = [], bad = 0;
    return function (now) {
      var gap = now - prev; prev = now;
      if (gap > 2 && gap < 120) {
        gaps.push(gap);
        if (gaps.length === 30) {
          gaps.sort(function (a, b) { return a - b; });
          var mid = gaps[15]; gaps = [];
          best = Math.min(best, mid);
          every = Math.max(1, Math.round(13.9 / best));
          if (mid > Math.max(22, best * 1.7)) { if (++bad >= 2 && onSlow) { bad = 0; onSlow(mid); } } else bad = 0;
        }
      }
      return ++n % every === 0;
    };
  }
  window.arzPacer = pacer;

  /* The home animation opens with a surge (4 times the speed) that settles in about two seconds. */
  var clock = 12, last = null, raf = 0, frozen = false, rush = 0, surge = 4.5;
  /* A machine that can't keep up gets a lighter picture first, and a still one if even that is slow. */
  var due = pacer(function (gap) {
    if (quality > 0.5) { quality *= 0.7; scenes.forEach(function (sc) { sc.size(); }); }
    else if (gap > 45) frozen = true;
  });
  function frame(now) {
    raf = 0;
    if (due(now)) {
      if (last !== null) { var dt = Math.min((now - last) / 1000, 0.1); clock += dt; rush += dt * surge; surge *= Math.exp(-dt / 0.7); }
      last = now;
      scenes.forEach(function (sc) { if (sc.vis) sc.draw(clock); });
    }
    tick();
  }
  function tick() {
    var any = !frozen && scenes.some(function (sc) { return sc.vis && !sc.lost; });
    if (!still() && !document.hidden && any) { if (!raf) raf = requestAnimationFrame(frame); }
    else last = null;
  }
  /* The animations start only once the page has loaded and is idle, and each one only when it is about to be seen:
     preparing the graphics is heavy and would otherwise hold up the first taps and scrolls. */
  function startScenes() {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); setup(e.target); } });
    }, { rootMargin: '200px 0px' });
    document.querySelectorAll('canvas[data-gl]').forEach(function (cv) { io.observe(cv); });
  }
  function whenIdle() { if (window.requestIdleCallback) requestIdleCallback(startScenes, { timeout: 1500 }); else setTimeout(startScenes, 200); }
  if (document.readyState === 'complete') whenIdle(); else window.addEventListener('load', whenIdle);
  function drawAll() { scenes.forEach(function (sc) { sc.draw(clock); }); }
  window.addEventListener('resize', function () { scenes.forEach(function (sc) { sc.size(); }); drawAll(); });
  document.addEventListener('visibilitychange', tick);

  // Rotating word in the home headline
  var words = document.querySelectorAll('.word > span'), wi = 0;
  if (words.length > 1) setInterval(function () {
    if (still() || document.hidden) return;
    var c = words[wi]; wi = (wi + 1) % words.length; var n = words[wi];
    c.classList.remove('on'); c.classList.add('off'); n.classList.remove('off'); n.classList.add('on');
    setTimeout(function () { c.classList.remove('off'); }, 500);
  }, 1700);

  /* Hero cycling word: loops through the words in data-cycle. The page HTML holds the first
     word, so search engines get one clean sentence. An OS "reduce motion" setting shows a still frame. */
  var cyc = document.querySelector('[data-cycle]');
  if (cyc) {
    var list = cyc.getAttribute('data-cycle').split('|'), ci = 0;
    setInterval(function () {
      if (still() || document.hidden) return;
      cyc.classList.remove('cyc-in'); cyc.classList.add('cyc-out');
      setTimeout(function () {
        ci = (ci + 1) % list.length;
        cyc.textContent = list[ci];
        cyc.classList.remove('cyc-out'); void cyc.offsetWidth; cyc.classList.add('cyc-in');
      }, 170);
    }, 1900);
  }

  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { drawAll(); tick(); });
  tick();
})();
