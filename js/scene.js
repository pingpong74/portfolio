/* =========================================================
   scene.js — procedural pixel-art hero landscape
   dusk sky · moon · hills · flowery meadow · little hero
   Everything is drawn on a low-res grid, then scaled up.
   ========================================================= */
(function (global) {
  'use strict';

  var cv, ctx, base, W = 0, H = 0, S = 5;
  var stars = [], motes = [], hero = null, rnd = null;
  var raf = 0, t0 = 0, ready = false;
  var reduced = global.matchMedia &&
                global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var SKY = [
    [0.00, [16, 11, 40]],
    [0.30, [26, 17, 66]],
    [0.55, [45, 28, 92]],
    [0.74, [76, 40, 108]],
    [0.88, [128, 60, 106]],
    [1.00, [196, 90, 116]]
  ];
  function skyColor(t) {
    t = Math.max(0, Math.min(1, t));
    for (var i = 1; i < SKY.length; i++) {
      if (t <= SKY[i][0]) {
        var a = SKY[i - 1], b = SKY[i];
        var k = (t - a[0]) / (b[0] - a[0]);
        return 'rgb(' +
          Math.round(a[1][0] + (b[1][0] - a[1][0]) * k) + ',' +
          Math.round(a[1][1] + (b[1][1] - a[1][1]) * k) + ',' +
          Math.round(a[1][2] + (b[1][2] - a[1][2]) * k) + ')';
      }
    }
    return '#100b26';
  }
  function disc(c, cx, cy, r, color) {
    c.fillStyle = color;
    for (var y = -r; y <= r; y++) {
      var span = Math.floor(Math.sqrt(r * r - y * y));
      c.fillRect(cx - span, cy + y, span * 2 + 1, 1);
    }
  }
  function ridge(x, amp, freq, phase) {
    return Math.sin(x * freq + phase) * amp +
           Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.4;
  }

  /* ---------- build the static layers ---------- */
  function build() {
    rnd = mulberry32(20261128);
    base = document.createElement('canvas');
    base.width = W; base.height = H;
    var c = base.getContext('2d');
    c.imageSmoothingEnabled = false;

    var horizon = Math.round(H * 0.56);
    var skyH = horizon;

    /* 1. banded dusk sky */
    var bands = Math.max(10, Math.round(skyH / 4));
    for (var b = 0; b < bands; b++) {
      var y0 = Math.floor(b * skyH / bands);
      var y1 = Math.floor((b + 1) * skyH / bands);
      c.fillStyle = skyColor((b + 0.5) / bands);
      c.fillRect(0, y0, W, y1 - y0);
    }

    /* 2. stars (twinkling copies live in the animated pass) */
    stars = [];
    var starCount = Math.round(W * 0.42);
    for (var i = 0; i < starCount; i++) {
      var sx = Math.floor(rnd() * W);
      var sy = Math.floor(rnd() * skyH * 0.82);
      if (rnd() < 0.06 && sy < skyH * 0.4) { sx = Math.floor(W * 0.55 + rnd() * W * 0.45); }
      stars.push({
        x: sx, y: sy,
        phase: rnd() * 6.28,
        speed: 0.6 + rnd() * 1.6,
        color: rnd() < 0.25 ? '#ffd76e' : (rnd() < 0.3 ? '#ff8fc8' : '#fff3d6'),
        big: rnd() < 0.14
      });
    }

    /* 3. moon + halo */
    var mx = Math.round(W * 0.79), my = Math.round(H * 0.20);
    var mr = Math.max(7, Math.round(H * 0.075));
    c.fillStyle = 'rgba(255,241,207,.10)';
    disc(c, mx, my, mr + 6, 'rgba(255,241,207,.09)');
    disc(c, mx, my, mr + 3, 'rgba(255,241,207,.10)');
    disc(c, mx, my, mr, '#fff3d6');
    c.fillStyle = '#f6dcae';
    c.fillRect(mx - Math.round(mr * 0.45), my - Math.round(mr * 0.2), 2, 2);
    c.fillRect(mx + Math.round(mr * 0.2), my - Math.round(mr * 0.45), 3, 2);
    c.fillRect(mx + Math.round(mr * 0.35), my + Math.round(mr * 0.3), 2, 2);
    c.fillStyle = '#fffdf4';
    c.fillRect(mx - Math.round(mr * 0.5), my - Math.round(mr * 0.55), 2, 2);

    /* 4. far ridge */
    var farTop = horizon - Math.round(H * 0.16);
    c.fillStyle = '#2a1a54';
    for (var x = 0; x < W; x++) {
      var h1 = farTop + Math.round(ridge(x, H * 0.05, 0.045, 1.2));
      c.fillRect(x, h1, 1, horizon - h1);
    }
    /* 5. near ridge */
    var nearTop = horizon - Math.round(H * 0.07);
    c.fillStyle = '#37245f';
    for (x = 0; x < W; x++) {
      var h2 = nearTop + Math.round(ridge(x, H * 0.045, 0.075, 4.1));
      c.fillRect(x, h2, 1, horizon - h2 + 4);
    }
    /* rim light along the near ridge */
    for (x = 0; x < W; x++) {
      var hy = nearTop + Math.round(ridge(x, H * 0.045, 0.075, 4.1));
      c.fillStyle = '#4b3280';
      c.fillRect(x, hy, 1, 1);
    }

    /* 6. meadow — follows the near ridge, so there is no straight horizon */
    var MB = ['#2f7350', '#286446', '#22583d', '#1c4b33', '#17402b', '#123424', '#0e281b'];
    function meadowY(x) {
      return Math.round(nearTop + ridge(x, H * 0.045, 0.075, 4.1)) + 4;
    }
    for (var mxx = 0; mxx < W; mxx++) {
      var topY = meadowY(mxx);
      var depthSpan = Math.max(1, H - topY);
      for (var myy = topY; myy < H; myy++) {
        var dd = (myy - topY) / depthSpan;
        c.fillStyle = MB[Math.min(MB.length - 1, Math.floor(dd * MB.length))];
        c.fillRect(mxx, myy, 1, 1);
      }
      /* crest highlight */
      c.fillStyle = '#5fae7c';
      c.fillRect(mxx, topY, 1, 1);
      c.fillStyle = '#3f9d5a';
      c.fillRect(mxx, topY + 1, 1, 1);
    }

    /* grass tufts */
    for (i = 0; i < Math.round(W * 1.1); i++) {
      var gx = Math.floor(rnd() * W);
      var gTop = meadowY(gx);
      var gyy = gTop + 3 + Math.floor(rnd() * Math.max(1, H - gTop - 3));
      c.fillStyle = rnd() < 0.5 ? '#3f9d5a' : '#2f7a52';
      c.fillRect(gx, gyy, 1, 2);
      if (rnd() < 0.4) { c.fillRect(gx + 1, gyy + 1, 1, 1); }
    }

    /* bushes */
    for (i = 0; i < Math.max(3, Math.round(W / 52)); i++) {
      var bx = 6 + Math.floor(rnd() * (W - 12));
      var bTop = meadowY(bx);
      var by = bTop + 2 + Math.round(rnd() * (H - bTop) * 0.3);
      var bw = 5 + Math.floor(rnd() * 7);
      for (var brow = 0; brow < 5; brow++) {
        var bspan = Math.round(bw / 2 * (brow === 0 ? 0.45 : brow === 1 ? 0.8 : 1));
        c.fillStyle = brow < 2 ? '#2f7a52' : '#1f5b3c';
        c.fillRect(bx - bspan, by + brow, bspan * 2 + 1, 1);
      }
      c.fillStyle = '#5fae7c';
      c.fillRect(bx - 1, by, 2, 1);
    }

    /* flowers — clustered into beds so they read as flowers, not confetti */
    var petalCols = ['#ff8fc8', '#ffd0e6', '#ffd76e', '#ff5f9e', '#c9a7ff'];
    function bloom(x, y, size, color) {
      c.fillStyle = '#2f7a52';
      c.fillRect(x, y + size, 1, size + 1);
      c.fillStyle = color;
      if (size === 1) {
        c.fillRect(x - 1, y, 3, 1);
        c.fillRect(x, y - 1, 1, 1);
        c.fillStyle = '#fff3d6';
        c.fillRect(x, y, 1, 1);
      } else {
        c.fillRect(x - size, y - size + 1, size * 2 + 1, size * 2 - 1);
        c.fillStyle = '#fff3d6';
        c.fillRect(x, y, size, size);
      }
    }
    var clusters = Math.round(W / 9);
    for (i = 0; i < clusters; i++) {
      var seg = W / clusters;
      var cx = Math.round(i * seg + seg * (0.15 + rnd() * 0.7));
      cx = Math.max(6, Math.min(W - 7, cx));
      var cTop = meadowY(cx);
      var cy = cTop + 4 + Math.floor(Math.pow(rnd(), 0.7) * Math.max(1, H - cTop - 10));
      var near = (cy - cTop) / Math.max(1, H - cTop);
      var col = petalCols[Math.floor(rnd() * petalCols.length)];
      var count = 2 + Math.floor(rnd() * 4);
      for (var k = 0; k < count; k++) {
        bloom(
          Math.max(4, Math.min(W - 5, cx + Math.round((rnd() - 0.5) * 12))),
          Math.max(cTop + 3, Math.min(H - 4, cy + Math.round((rnd() - 0.5) * 7))),
          near > 0.6 && rnd() < 0.55 ? 2 : 1,
          rnd() < 0.75 ? col : petalCols[Math.floor(rnd() * petalCols.length)]
        );
      }
    }

    /* foreground silhouette band */
    c.fillStyle = 'rgba(8,6,22,.55)';
    c.fillRect(0, H - 5, W, 5);
    for (i = 0; i < W; i += 3) {
      if (rnd() < 0.45) {
        var fg = 3 + Math.floor(rnd() * 4);
        c.fillStyle = rnd() < 0.5 ? '#0d1f19' : '#12281f';
        c.fillRect(i, H - 5 - fg, 1, fg);
      }
    }

    /* 7. the little hero, standing right of the text block */
    hero = {
      x: Math.round(W * (W < 240 ? 0.84 : 0.86)),
      y: Math.round(H * (W < 240 ? 0.60 : 0.70)),
      sprite: 'avatar'
    };

    /* fireflies */
    motes = [];
    for (i = 0; i < Math.max(10, Math.round(W / 16)); i++) {
      motes.push({
        x: rnd() * W,
        y: horizon + rnd() * (H - horizon),
        vx: (rnd() - 0.5) * 0.14,
        vy: (rnd() - 0.5) * 0.10,
        phase: rnd() * 6.28
      });
    }
    ready = true;
  }

  /* ---------- animated pass ---------- */
  function paint(ts) {
    if (!ready) { return; }
    if (!t0) { t0 = ts; }
    var t = (ts - t0) / 1000;

    ctx.drawImage(base, 0, 0);

    /* twinkling stars */
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = Math.sin(t * s.speed + s.phase);
      if (tw > 0.15) {
        ctx.globalAlpha = Math.min(1, 0.35 + tw * 0.75);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, s.big && tw > 0.75 ? 2 : 1, 1);
        if (s.big && tw > 0.9) {
          ctx.fillRect(s.x - 1, s.y, 1, 1);
          ctx.fillRect(s.x + 1, s.y, 1, 1);
          ctx.fillRect(s.x, s.y - 1, 1, 1);
          ctx.fillRect(s.x, s.y + 1, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;

    /* the hero: idle bob + shadow */
    if (hero) {
      var bob = reduced ? 0 : (Math.floor(t * 2) % 2);
      var hy = Math.round(hero.y) + bob;
      ctx.fillStyle = 'rgba(6,4,16,.45)';
      ctx.fillRect(hero.x - 5, hero.y + 15, 10, 3);
      if (global.PX) { global.PX.draw(ctx, hero.sprite, hero.x - 8, hy); }
    }

    /* fireflies */
    for (i = 0; i < motes.length; i++) {
      var m = motes[i];
      if (!reduced) {
        m.x += m.vx; m.y += m.vy;
        m.x += Math.sin(t * 1.4 + m.phase) * 0.12;
        m.y += Math.cos(t * 1.1 + m.phase) * 0.10;
        if (m.x < 0) { m.x += W; } if (m.x > W) { m.x -= W; }
        if (m.y < H * 0.55) { m.y = H * 0.9; }
        if (m.y > H) { m.y = H * 0.58; }
      }
      var glow = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + m.phase));
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
      if (glow > 0.75) {
        ctx.fillStyle = 'rgba(255,233,168,.5)';
        ctx.fillRect(Math.round(m.x) - 1, Math.round(m.y), 1, 1);
        ctx.fillRect(Math.round(m.x) + 1, Math.round(m.y), 1, 1);
        ctx.fillRect(Math.round(m.x), Math.round(m.y) - 1, 1, 1);
        ctx.fillRect(Math.round(m.x), Math.round(m.y) + 1, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  function frame(ts) {
    paint(ts);
    raf = reduced ? 0 : requestAnimationFrame(frame);
  }
  function start() {
    if (!raf) { raf = requestAnimationFrame(frame); }
  }
  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  /* ---------- sizing ---------- */
  function resize() {
    if (!cv) { return; }
    var rect = cv.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) { return; }
    S = Math.max(3, Math.min(8, Math.round(rect.width / 300) || 4));
    var nW = Math.max(60, Math.ceil(rect.width / S));
    var nH = Math.max(60, Math.ceil(rect.height / S));
    if (nW === W && nH === H) { return; }
    W = nW; H = nH;
    cv.width = W; cv.height = H;
    ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    build();
  }

  function init(canvas) {
    if (!canvas) { return; }
    cv = canvas;
    resize();
    ctx = cv.getContext('2d');
    if (!raf) { raf = requestAnimationFrame(frame); }
    var timer;
    global.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(resize, 180);
    });
    global.addEventListener('orientationchange', function () { setTimeout(resize, 300); });
  }

  global.Scene = { init: init, resize: resize };
})(window);
