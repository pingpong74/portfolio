/* =========================================================
   main.js — behaviour: title screen, nav, sound, typewriter,
   content rendering, petals, reveals.
   ========================================================= */
(function () {
  'use strict';

  var SITE = window.SITE || {};
  var reduced = window.matchMedia &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* =======================================================
     1. audio — tiny square-wave blips, off by default
     ======================================================= */
  var SFX = (function () {
    var ctx = null;
    var on = false;
    try { on = localStorage.getItem('px-sfx') === 'on'; } catch (e) {}

    function ensure() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { ctx = new AC(); }
      }
      if (ctx && ctx.state === 'suspended') { ctx.resume(); }
      return ctx;
    }
    function tone(freq, dur, when, vol) {
      if (!on) { return; }
      var c = ensure();
      if (!c) { return; }
      var t = c.currentTime + (when || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.045, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    }
    return {
      hover: function () { tone(680, 0.05, 0, 0.03); },
      click: function () { tone(740, 0.05, 0, 0.04); tone(1180, 0.07, 0.05, 0.04); },
      open:  function () { tone(520, 0.06, 0, 0.04); tone(780, 0.06, 0.06, 0.04); tone(1040, 0.09, 0.12, 0.04); },
      isOn: function () { return on; },
      set: function (v) {
        on = v;
        try { localStorage.setItem('px-sfx', on ? 'on' : 'off'); } catch (e) {}
        if (on) { ensure(); tone(880, 0.06); tone(1320, 0.08, 0.06); }
      }
    };
  })();

  /* =======================================================
     2. title screen
     ======================================================= */
  function boot() {
    var el = $('#boot');
    if (!el) { return; }
    var seen = false;
    try { seen = sessionStorage.getItem('px-boot') === '1'; } catch (e) {}
    if (seen || reduced) { return; }

    el.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    var closed = false;
    function close() {
      if (closed) { return; }
      closed = true;
      el.classList.add('is-out');
      document.documentElement.style.overflow = '';
      try { sessionStorage.setItem('px-boot', '1'); } catch (e) {}
      setTimeout(function () { if (el.parentNode) { el.parentNode.removeChild(el); } }, 600);
    }
    setTimeout(close, 2600);
    el.addEventListener('click', close);
    window.addEventListener('keydown', close, { once: true });
    window.addEventListener('wheel', close, { once: true, passive: true });
    window.addEventListener('touchstart', close, { once: true, passive: true });
  }

  /* =======================================================
     3. navigation
     ======================================================= */
  function nav() {
    var burger = $('#menuToggle');
    var links = $('#navLinks');
    if (burger && links) {
      burger.addEventListener('click', function () {
        var open = links.classList.toggle('is-open');
        burger.setAttribute('aria-expanded', String(open));
        SFX.click();
      });
      $$('.nav__link', links).forEach(function (a) {
        a.addEventListener('click', function () {
          links.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('click', function (e) {
        if (!links.contains(e.target) && !burger.contains(e.target)) {
          links.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
        }
      });
    }

    /* active section marker */
    var sections = $$('main section[id]');
    if ('IntersectionObserver' in window && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) { return; }
          $$('.nav__link').forEach(function (l) {
            l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id);
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      sections.forEach(function (s) { io.observe(s); });
    }

    var sound = $('#soundToggle');
    if (sound) {
      var paint = function () {
        sound.setAttribute('aria-pressed', String(SFX.isOn()));
        sound.textContent = SFX.isOn() ? '♪ SFX ON' : '♪ SFX';
      };
      paint();
      sound.addEventListener('click', function () { SFX.set(!SFX.isOn()); paint(); });
    }
  }

  /* =======================================================
     4. hover / click blips
     ======================================================= */
  function blips() {
    var sel = '.px-btn, .nav__link, .bag__tab, .inv__item, .quest, .cutscene, .tv__screen';
    document.addEventListener('mouseover', function (e) {
      if (!SFX.isOn() || !e.target.closest) { return; }
      var hit = e.target.closest(sel);
      /* only blip when entering the element, not when moving between its children */
      if (hit && !(e.relatedTarget && hit.contains(e.relatedTarget))) { SFX.hover(); }
    });
    document.addEventListener('pointerdown', function () { SFX.click(); });
  }

  /* =======================================================
     5. typewriter
     ======================================================= */
  /* The full text is laid out from the start (the untyped part is invisible),
     so the box never grows and nothing below it shifts while typing. */
  function typewriter(el) {
    if (!el) { return; }
    var full = el.getAttribute('data-text') || '';
    if (reduced) { el.textContent = full; return; }
    var i = 0;
    var typed = document.createTextNode('');
    var caret = document.createElement('span');
    var rest = document.createElement('span');
    caret.className = 'caret';
    rest.className = 'typewriter__rest';
    rest.textContent = full;
    el.textContent = '';
    el.appendChild(typed);
    el.appendChild(caret);
    el.appendChild(rest);
    function step() {
      if (i >= full.length) {
        setTimeout(function () { el.textContent = full; }, 900);
        return;
      }
      var ch = full.charAt(i++);
      typed.data = full.slice(0, i);
      rest.textContent = full.slice(i);
      var wait = 16 + Math.random() * 22;
      if (ch === ',' || ch === '.') { wait += 150; }
      if (ch === '?' || ch === '!') { wait += 220; }
      setTimeout(step, wait);
    }
    setTimeout(step, 700);
  }

  /* =======================================================
     6. renderers
     ======================================================= */
  function statusBadge(status) {
    var map = {
      cleared: ['CLEARED', ''],
      wip: ['IN PROGRESS', ' quest__status--wip'],
      side: ['SIDE QUEST', ' quest__status--side'],
      epic: ['EPIC STORY', ' quest__status--epic']
    };
    var s = map[status] || map.cleared;
    return '<span class="quest__status' + s[1] + '">' + s[0] + '</span>';
  }
  function esc(str) {
    return String(str).replace(/[&<>"]/g, function (m) {
      return '&#' + m.charCodeAt(0) + ';';
    });
  }

  function renderStats() {
    var host = $('#stats');
    if (!host || !SITE.stats) { return; }
    host.innerHTML = SITE.stats.map(function (s) {
      var v = Math.max(0, Math.min(100, Number(s.value) || 0));
      return '<li class="stat" style="--v:' + v + '%">' +
        '<span class="stat__label">' + esc(s.label).toUpperCase() + '</span>' +
        '<span class="stat__bar"><i></i></span>' +
        '<span class="stat__val">' + v + '</span>' +
        '</li>';
    }).join('');
  }

  function renderQuests() {
    var host = $('#questsGrid');
    if (!host) { return; }
    var list = SITE.projects || [];
    if (!list.length) {
      host.innerHTML = '<div class="quest quest--empty">No quests logged yet.<br>Check back soon!</div>';
      return;
    }
    host.innerHTML = list.map(function (p) {
      var tags = (p.tags || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      var links = (p.links || []).map(function (l) {
        return '<a class="px-btn px-btn--sm" href="' + esc(l.url) + '"' +
          (/^https?:/i.test(l.url) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(l.label) + '</a>';
      }).join('');
      return '<article class="quest reveal">' +
        '<div class="quest__top">' +
          '<div class="quest__icon"><canvas data-sprite="' + esc(p.icon || 'scroll') + '"></canvas></div>' +
          '<div class="quest__titles">' +
            '<h3 class="quest__title">' + esc(p.title) + '</h3>' +
            statusBadge(p.status) +
          '</div>' +
        '</div>' +
        '<p class="quest__text">' + esc(p.writeup) + '</p>' +
        (tags ? '<ul class="quest__tags">' + tags + '</ul>' : '') +
        (links ? '<div class="quest__links">' + links + '</div>' : '') +
      '</article>';
    }).join('');
    $$('canvas[data-sprite]', host).forEach(function (c) {
      if (window.PX) { window.PX.mount(c, c.getAttribute('data-sprite')); }
    });
  }

  function videoId(url, kind) {
    if (kind === 'youtube') {
      var m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{6,})/);
      return m ? m[1] : null;
    }
    if (kind === 'vimeo') {
      var v = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      return v ? v[1] : null;
    }
    return null;
  }

  function renderVideos() {
    var host = $('#cutscenesGrid');
    if (!host) { return; }
    var list = SITE.videos || [];
    if (!list.length) {
      host.innerHTML = '<div class="cutscene"><div class="tv">' +
        '<div class="tv__screen" style="cursor:default"><span class="tv__hint">NO TAPES IN THE LIBRARY</span></div>' +
        '</div></div>';
      return;
    }
    host.innerHTML = list.map(function (v, idx) {
      var has = !!v.src;
      return '<article class="cutscene reveal">' +
        '<div class="tv">' +
          (has ? '<span class="tv__rec">REC</span>' : '') +
          '<div class="tv__media" data-media="' + idx + '"></div>' +
          '<button class="tv__screen" type="button" data-play="' + idx + '"' +
            (has ? '' : ' disabled aria-disabled="true"') + '>' +
            '<span class="tv__play' + (has ? '' : ' tv__play--empty') + '">' +
              (has ? '▶' : '<canvas data-sprite="film"></canvas>') + '</span>' +
            '<span class="tv__hint">' + (has ? 'PRESS PLAY · ' + esc(v.duration || '') : 'INSERT TAPE') + '</span>' +
          '</button>' +
          '<div class="tv__scan"></div>' +
        '</div>' +
        '<div class="cutscene__meta">' +
          '<h3 class="cutscene__title">' + esc(v.title) + '</h3>' +
          '<p class="cutscene__desc">' + esc(v.desc) + '</p>' +
        '</div>' +
      '</article>';
    }).join('');

    $$('canvas[data-sprite]', host).forEach(function (c) {
      if (window.PX) { window.PX.mount(c, c.getAttribute('data-sprite')); }
    });

    $$('[data-play]', host).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = list[Number(btn.getAttribute('data-play'))];
        if (!v || !v.src) { return; }
        var slot = $('[data-media="' + btn.getAttribute('data-play') + '"]', host);
        if (!slot) { return; }
        if (v.kind === 'youtube' || v.kind === 'vimeo') {
          var id = videoId(v.src, v.kind);
          if (!id) { return; }
          var src = v.kind === 'youtube'
            ? 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0'
            : 'https://player.vimeo.com/video/' + id + '?autoplay=1';
          slot.innerHTML = '<iframe src="' + src + '" title="' + esc(v.title) +
            '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
        } else {
          slot.innerHTML = '<video controls autoplay playsinline' +
            (v.poster ? ' poster="' + esc(v.poster) + '"' : '') +
            ' src="' + esc(v.src) + '"></video>';
        }
        slot.style.position = 'absolute';
        slot.style.inset = '0';
        btn.style.display = 'none';
        SFX.open();
      });
    });
  }

  function renderInventory() {
    var host = $('#invGrid');
    if (!host || !SITE.skills) { return; }
    host.innerHTML = SITE.skills.map(function (s) {
      return '<li class="inv__item reveal" tabindex="0" data-cat="' + esc(s.cat) + '">' +
        '<canvas data-sprite="' + esc(s.icon || 'gem') + '"></canvas>' +
        '<span class="inv__name">' + esc(s.name).toUpperCase() + '</span>' +
        '<span class="tip"><b>' + esc(s.name) + '</b>' + esc(s.note) + '</span>' +
      '</li>';
    }).join('');
    $$('canvas[data-sprite]', host).forEach(function (c) {
      if (window.PX) { window.PX.mount(c, c.getAttribute('data-sprite')); }
    });

    /* tap support for touch devices */
    $$('.inv__item', host).forEach(function (item) {
      item.addEventListener('click', function () {
        var open = item.classList.contains('is-open');
        $$('.inv__item', host).forEach(function (o) { o.classList.remove('is-open'); });
        if (!open) { item.classList.add('is-open'); }
      });
      item.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.classList.toggle('is-open'); }
      });
    });

    $$('.bag__tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var cat = tab.getAttribute('data-cat');
        $$('.bag__tab').forEach(function (t) {
          t.classList.toggle('is-active', t === tab);
          t.setAttribute('aria-selected', String(t === tab));
        });
        $$('.inv__item', host).forEach(function (item) {
          var show = cat === 'all' || item.getAttribute('data-cat') === cat;
          item.style.display = show ? '' : 'none';
        });
        SFX.click();
      });
    });
  }

  function renderLinks() {
    var host = $('#linkList');
    if (!host || !SITE.links) { return; }
    host.innerHTML = SITE.links.map(function (l) {
      var ext = /^https?:/i.test(l.url);
      return '<li><a class="px-btn" href="' + esc(l.url) + '"' +
        (ext || l.external ? ' target="_blank" rel="noopener"' : '') + '>' +
        esc(l.label) + '</a></li>';
    }).join('');
    host.className = 'links';
  }

  /* =======================================================
     7. reveals
     ======================================================= */
  function reveals() {
    $$('.section__head').forEach(function (h) { h.classList.add('reveal'); });
    var targets = $$('.reveal, .stat');
    if (!('IntersectionObserver' in window) || reduced) {
      targets.forEach(function (t) { t.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* =======================================================
     8. drifting petals + click sparkles (one fixed canvas)
     ======================================================= */
  function petals() {
    var cv = $('#petals');
    if (!cv || reduced) { return; }
    /* Petals are pixel shapes, so the canvas runs at CSS resolution and is
       upscaled with image-rendering:pixelated — 4x fewer pixels to
       composite every frame on high-DPI screens. */
    var ctx = cv.getContext('2d');
    var W = 0, H = 0;
    var parts = [], sparks = [];
    var colors = ['#ff8fc8', '#ffd0e6', '#ff5f9e', '#ffb9dc', '#c9a7ff'];

    function resize() {
      var w = cv.clientWidth, h = cv.clientHeight;
      if (w === W && h === H) { return false; }
      W = w; H = h;
      cv.width = W; cv.height = H;
      ctx.imageSmoothingEnabled = false;
      return true;
    }
    function seed() {
      var n = Math.max(14, Math.round(W / 60));
      /* keep existing petals so mobile toolbar resizes don't make them jump */
      parts.length = Math.min(parts.length, n);
      parts.forEach(function (p) { p.x = Math.min(p.x, W); p.y = Math.min(p.y, H); });
      for (var i = parts.length; i < n; i++) {
        parts.push({
          x: Math.random() * W,
          y: Math.random() * H,
          s: 0.3 + Math.random() * 0.7,          /* speed, px per 60th of a second */
          drift: Math.random() * 6.28,
          size: Math.random() < 0.35 ? 3 : 2,
          color: colors[i % colors.length],
          alpha: 0.45 + Math.random() * 0.45
        });
      }
    }
    /* Dirty rectangles: only erase where something was drawn last frame,
       instead of wiping the whole screen-sized canvas 60 times a second. */
    var dirty = [];
    function mark(x, y, w, h) { dirty.push(x, y, w, h); }
    function drawPetal(p) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      var x = Math.round(p.x), y = Math.round(p.y), s = p.size;
      if (s === 3) {
        ctx.fillRect(x, y, 3, 2);
        ctx.fillRect(x + 1, y - 1, 1, 1);
        ctx.fillRect(x + 1, y + 2, 1, 1);
        mark(x, y - 1, 3, 4);
      } else {
        ctx.fillRect(x, y, 2, 1);
        ctx.fillRect(x + 1, y + 1, 1, 1);
        mark(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    var last = 0;
    function tick(now) {
      requestAnimationFrame(tick);
      /* 30fps is plenty for pixel petals and halves the canvas uploads */
      if (last && now - last < 1000 / 30 - 2) { return; }
      /* time-based steps: same speed on 60Hz, 120Hz and throttled screens */
      var k = last ? Math.min(3, (now - last) / (1000 / 60)) : 1;
      last = now;
      for (var d = 0; d < dirty.length; d += 4) {
        ctx.clearRect(dirty[d], dirty[d + 1], dirty[d + 2], dirty[d + 3]);
      }
      dirty.length = 0;
      var t = now / 1000;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.s * k;
        p.x += Math.sin(t * 0.8 + p.drift) * 0.55 * k;
        if (p.y > H + 8) { p.y = -8; p.x = Math.random() * W; }
        if (p.x > W + 8) { p.x = -8; }
        if (p.x < -8) { p.x = W + 8; }
        drawPetal(p);
      }
      /* click sparkles */
      for (i = sparks.length - 1; i >= 0; i--) {
        var sp = sparks[i];
        sp.life -= k;
        sp.x += sp.vx * k; sp.y += sp.vy * k; sp.vy += 0.18 * k;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, sp.life / sp.max);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
        mark(Math.round(sp.x), Math.round(sp.y), 2, 2);
        ctx.globalAlpha = 1;
      }
    }
    resize(); seed();
    var rt = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (resize()) { seed(); } }, 120);
    });
    document.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('a,button,input,textarea')) { return; }
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        sparks.push({
          x: e.clientX, y: e.clientY,
          vx: Math.cos(a) * (1.4 + Math.random()),
          vy: Math.sin(a) * (1.4 + Math.random()) - 1,
          life: 22, max: 22,
          color: i % 2 ? '#ffd76e' : '#ffd0e6'
        });
      }
    });
    requestAnimationFrame(tick);
  }

  /* =======================================================
     9. character-sheet portrait: the hero breathes and blinks
        (only redraws when the frame changes, only while visible)
     ======================================================= */
  function portrait(cv) {
    if (!cv) { return; }
    PX.mount(cv, 'hero');
    if (reduced) { return; }
    var shown = 'hero', timer = 0, t0 = performance.now();
    function tick() {
      var f = PX.heroFrame((performance.now() - t0) / 1000);
      if (f !== shown) { shown = f; PX.mount(cv, f); }
      timer = setTimeout(tick, 80);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var on = entries[entries.length - 1].isIntersecting;
        clearTimeout(timer); timer = 0;
        if (on) { tick(); }
      }).observe(cv);
    } else {
      tick();
    }
  }

  /* =======================================================
     10. boot it all up
     ======================================================= */
  function init() {
    var year = $('#year');
    if (year) { year.textContent = String(new Date().getFullYear()); }

    if (window.PX) {
      portrait($('#avatar'));
      PX.mount($('#crystal'), 'crystal');
    }

    renderStats();
    renderQuests();
    renderVideos();
    renderInventory();
    renderLinks();

    if (window.Scene) { Scene.init($('#scene')); }

    boot();
    nav();
    blips();
    reveals();
    petals();
    typewriter($('#heroText'));

    var hint = $('.footer__hint');
    if (hint) {
      hint.style.cursor = 'pointer';
      hint.setAttribute('title', 'Back to the title screen');
      hint.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(); 
