/* =========================================================
   scene.js — procedural pixel-art hero landscape
   dithered dusk sky · moon · clouds · mountains · castle ·
   pine hills · flowery meadow · fireflies · the hero
   Drawn on a low-res grid, then scaled up by a whole number
   of device pixels so every art pixel is exactly square.
   ========================================================= */
(function (global) {
  'use strict';

  var doc = global.document;
  var reduced = !!(global.matchMedia &&
                   global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var FRAME_MS = 1000 / 30;          /* pixel art does not need 60fps */
  var cv, ctx, host;                  /* visible canvas + the hero section */
  var skyL, farL, nearL, moonL;       /* static layers (offscreen canvases) */
  var moonPos = null;
  var W = 0, H = 0, PS = 0, DPR = 1;  /* art size, device px per art px */
  var hz = 0, R = 0;                  /* horizon y, vertical scale */
  var stars = [], clouds = [], motes = [], lights = [];
  var hero = null, castle = null, shooter = null, nextShot = 0;
  var midTop = null, backTop = null, nearTop = null;  /* per-column terrain tops */
  var raf = 0, last = 0, t0 = 0, onScreen = true;

  /* ---------- helpers ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  /* 4x4 ordered-dither thresholds (0..1) */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) {
    return (v + 0.5) / 16;
  });
  function bayer(x, y) { return BAYER[(y & 3) * 4 + (x & 3)]; }

  function hex(c) {
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  }
  function layer() {
    var c = doc.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { cv: c, g: g };
  }
  function disc(g, cx, cy, r, color) {
    g.fillStyle = color;
    for (var y = -r; y <= r; y++) {
      var span = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
      g.fillRect(cx - span, cy + y, span * 2 + 1, 1);
    }
  }
  function ridge(x, amp, freq, phase) {
    return Math.sin(x * freq + phase) * amp +
           Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.4;
  }

  /* ---------- palette ---------- */
  var SKY = ['#0e0a24', '#150f33', '#1d1444', '#271a55', '#34205f',
             '#462866', '#5d306c', '#7a3a70', '#9a4673', '#bd5878'].map(hex);
  var MOONLIGHT = hex('#b7a3e6');

  /* =======================================================
     1. sky: dithered gradient, milky way, dim stars
     ======================================================= */
  function buildSky(rnd) {
    var L = layer();
    var img = L.g.createImageData(W, H);
    var d = img.data;
    var n = SKY.length - 1;
    /* milky way: a soft diagonal band */
    var mwA = -0.42, mwB = H * 0.05, mwW = Math.max(10, R * 0.1);

    for (var y = 0; y < H; y++) {
      var t = Math.min(1, y / (hz + 2));
      for (var x = 0; x < W; x++) {
        var th = bayer(x, y);
        var f = Math.pow(t, 1.35) * n;
        var i = Math.floor(f);
        if (f - i > th) { i++; }
        if (i > n) { i = n; }
        var c = SKY[i];
        var r = c[0], g = c[1], b = c[2];

        /* milky way dust */
        var md = Math.abs(y - (mwB + (W - x) * -mwA)) / mwW;
        if (md < 1 && y < hz) {
          var dens = (1 - md) * (1 - md);
          if (rnd() < dens * 0.13) { r += 24; g += 17; b += 32; }
          else if (dens > 0.45 && th < (dens - 0.45) * 0.5) { r += 9; g += 6; b += 14; }
        } else if (y < hz * 0.85 && rnd() < 0.006) {
          r += 30; g += 26; b += 38;               /* faint background stars */
        }
        var o = (y * W + x) * 4;
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
      }
    }
    L.g.putImageData(img, 0, 0);
    return L;
  }

  /* The moon is a sprite (glow + body) so it can be placed in clear sky.
     The glow is three dithered rings of moonlight at 7/14/21% alpha. */
  function buildMoon(mr) {
    var glowR = Math.round(mr * 3.4);
    var size = glowR * 2 + 1;
    var c = doc.createElement('canvas');
    c.width = size; c.height = size;
    var g2 = c.getContext('2d');
    var mx = glowR, my = glowR;
    for (var lvl = 1; lvl <= 3; lvl++) {
      g2.fillStyle = 'rgba(' + MOONLIGHT.join(',') + ',' + (lvl * 0.07).toFixed(2) + ')';
      for (var y = 0; y < size; y++) {
        for (var x = 0; x < size; x++) {
          var dx = x - mx, dy = y - my;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < glowR && Math.floor((1 - dist / glowR) * 3 + bayer(x, y)) === lvl) {
            g2.fillRect(x, y, 1, 1);
          }
        }
      }
    }
    /* body: halo rim, disc, terminator shading, craters, glint */
    disc(g2, mx, my, mr + 1, '#e9d6b4');
    disc(g2, mx, my, mr, '#fff3d6');
    g2.fillStyle = '#f2dfb8';                        /* dithered shade, lower right */
    for (var yy = -mr; yy <= mr; yy++) {
      var span = Math.floor(Math.sqrt(mr * mr - yy * yy + mr * 0.8));
      for (var xx = -span; xx <= span; xx++) {
        var lightness = (xx * 0.6 + yy * 0.8) / mr - 0.25;
        if (lightness > bayer(mx + xx, my + yy) * 0.5) { g2.fillRect(mx + xx, my + yy, 1, 1); }
      }
    }
    function crater(cx, cy, cr) {
      disc(g2, mx + cx, my + cy, cr, '#e6cfa3');
      g2.fillStyle = '#d9bd8e';
      g2.fillRect(mx + cx - cr + 1, my + cy - cr, Math.max(1, cr * 2 - 1), 1);
      g2.fillStyle = '#fffaf0';
      g2.fillRect(mx + cx - cr + 1, my + cy + cr, Math.max(1, cr * 2 - 1), 1);
    }
    crater(-Math.round(mr * 0.35), -Math.round(mr * 0.2), Math.max(1, Math.round(mr * 0.18)));
    crater(Math.round(mr * 0.3), Math.round(mr * 0.35), Math.max(1, Math.round(mr * 0.22)));
    crater(Math.round(mr * 0.38), -Math.round(mr * 0.42), 1);
    g2.fillStyle = '#fffdf6';
    g2.fillRect(mx - Math.round(mr * 0.55), my - Math.round(mr * 0.5), 2, 2);
    return { cv: c, r: mr, glow: glowR };
  }

  /* =======================================================
     2. far layer: moonlit mountains, mist, pine hills
     ======================================================= */
  function buildFar(rnd, moon) {
    var L = layer(), g = L.g;

    /* mountain profile = max of jagged peaks */
    var peaks = [], count = Math.max(3, Math.round(W / 70));
    for (var p = 0; p < count + 2; p++) {
      peaks.push({
        x: (p - 0.5) * W / count + (rnd() - 0.5) * W / count * 0.6,
        h: R * (0.13 + rnd() * 0.12),
        s: 0.55 + rnd() * 0.45
      });
    }
    var noise = [], nv = 0;
    for (var x = 0; x <= W + 1; x++) {
      nv += (rnd() - 0.5) * 2.4; nv *= 0.86;
      noise.push(nv);
    }
    var top = [];
    for (x = 0; x <= W + 1; x++) {
      var h = 0;
      for (p = 0; p < peaks.length; p++) {
        h = Math.max(h, peaks[p].h - Math.abs(x - peaks[p].x) * peaks[p].s);
      }
      top.push(Math.round(hz - h + noise[x]));
    }
    var snowLine = hz - R * 0.19;
    for (x = 0; x < W; x++) {
      var yt = top[x];
      var slope = top[x + 1] - top[Math.max(0, x - 1)];
      var lit = x < moon.x ? slope > 0 : slope < 0;
      g.fillStyle = lit ? '#3a2a6e' : '#291c55';
      g.fillRect(x, yt, 1, hz - yt + 2);
      if (yt < snowLine) {
        var depth = Math.max(1, Math.round((snowLine - yt) * 0.7));
        g.fillStyle = lit ? '#d9ccf5' : '#8c7bc4';
        g.fillRect(x, yt, 1, depth);
        if (rnd() < 0.5) { g.fillRect(x, yt + depth, 1, 1); }
      } else if (lit) {
        g.fillStyle = '#4a3884';
        g.fillRect(x, yt, 1, 1);
      }
    }
    /* mist at the foot of the mountains */
    var mist = Math.max(4, Math.round(R * 0.06));
    for (var y = hz - mist; y <= hz + 1; y++) {
      var k = (y - (hz - mist)) / mist;
      for (x = 0; x < W; x++) {
        if (y >= top[x] && k > bayer(x, y) * 1.25) {
          g.fillStyle = '#4b3276';
          g.fillRect(x, y, 1, 1);
        }
      }
    }

    /* rolling pine hills */
    midTop = [];
    var base = hz - Math.round(R * 0.015);
    for (x = 0; x < W; x++) {
      var ht = Math.round(base + ridge(x, R * 0.025, 0.05, 2.2));
      midTop.push(ht);
      g.fillStyle = '#1f2c56';
      g.fillRect(x, ht, 1, H - ht);
      g.fillStyle = '#2d3f72';
      g.fillRect(x, ht, 1, 1);
    }
    var pines = Math.round(W / 4.5);
    for (var i = 0; i < pines; i++) {
      var px = Math.floor(rnd() * W);
      pine(g, px, midTop[px] + 2, 4 + Math.floor(rnd() * Math.max(3, R * 0.06)), px < moon.x);
    }
    return L;
  }

  function pine(g, x, baseY, h, litRight) {
    for (var r = 0; r < h; r++) {
      var half = Math.floor((r % 3 + r) * 0.38);
      g.fillStyle = '#16213f';
      g.fillRect(x - half, baseY - h + r, half * 2 + 1, 1);
      if (half > 0) {
        g.fillStyle = '#2b3c6c';
        g.fillRect(litRight ? x + half : x - half, baseY - h + r, 1, 1);
      }
    }
  }

  /* =======================================================
     3. near layer: two meadows, flowers, bushes, foreground
     ======================================================= */
  function buildNear(rnd) {
    var L = layer(), g = L.g;
    var backRamp = ['#3c8f5a', '#2f7d52', '#2a6e4b', '#245f43'];
    var frontRamp = ['#2b7a50', '#256b47', '#1f5c3e', '#1a4f36', '#15432e', '#113626', '#0d2a1e'];

    /* back meadow — a thin moonlit band */
    backTop = [];
    for (var x = 0; x < W; x++) {
      var bt = Math.round(hz + R * 0.03 + ridge(x, R * 0.022, 0.035, 0.7));
      backTop.push(bt);
      var span = Math.max(2, Math.round(R * 0.12));
      for (var y = bt; y < H; y++) {
        var f = Math.min(backRamp.length - 1, (y - bt) / span * (backRamp.length - 1));
        var i = Math.floor(f); if (f - i > bayer(x, y)) { i++; }
        g.fillStyle = backRamp[Math.min(i, backRamp.length - 1)];
        g.fillRect(x, y, 1, 1);
      }
      g.fillStyle = '#7fd67f'; g.fillRect(x, bt, 1, 1);
      g.fillStyle = '#56b06f'; g.fillRect(x, bt + 1, 1, 1);
    }
    /* tiny far-off blooms on the back meadow */
    var dots = ['#ffd0e6', '#ffd76e', '#c9a7ff'];
    for (var d = 0; d < W / 3; d++) {
      var dx = Math.floor(rnd() * W);
      g.fillStyle = dots[Math.floor(rnd() * dots.length)];
      g.fillRect(dx, backTop[dx] + 2 + Math.floor(rnd() * R * 0.05), 1, 1);
    }

    /* front meadow — vertical depth gradient so it reads as ground */
    nearTop = [];
    var fTop = hz + R * 0.1;
    for (x = 0; x < W; x++) {
      var ft = Math.round(fTop + ridge(x, R * 0.03, 0.022, 3.1));
      nearTop.push(ft);
      for (y = ft; y < H; y++) {
        var t = (y - ft) / Math.max(1, H - fTop);
        f = Math.min(1, t * 1.15) * (frontRamp.length - 1);
        i = Math.floor(f); if (f - i > bayer(x, y)) { i++; }
        g.fillStyle = frontRamp[Math.min(i, frontRamp.length - 1)];
        g.fillRect(x, y, 1, 1);
      }
      g.fillStyle = '#5fae7c'; g.fillRect(x, ft, 1, 1);
      g.fillStyle = '#3f9d5a'; g.fillRect(x, ft + 1, 1, 1);
    }

    /* grass tufts, denser and taller towards the viewer */
    for (i = 0; i < W * 1.4; i++) {
      var gx = Math.floor(rnd() * W);
      var gy = nearTop[gx] + 3 + Math.floor(rnd() * Math.max(1, H - nearTop[gx] - 3));
      var near = (gy - nearTop[gx]) / Math.max(1, H - nearTop[gx]);
      var tall = near > 0.5 ? 3 : 2;
      g.fillStyle = rnd() < 0.5 ? '#3f9d5a' : '#2f7a52';
      g.fillRect(gx, gy - tall + 1, 1, tall);
      if (rnd() < 0.5) { g.fillRect(gx - 1, gy - tall + 2, 1, tall - 1); }
      if (rnd() < 0.3) { g.fillStyle = '#5fae7c'; g.fillRect(gx, gy - tall + 1, 1, 1); }
    }

    /* round bushes with a moonlit top */
    for (i = 0; i < Math.max(3, Math.round(W / 45)); i++) {
      var bx = 6 + Math.floor(rnd() * (W - 12));
      var by = nearTop[bx] + 2 + Math.round(rnd() * (H - nearTop[bx]) * 0.25);
      var br = 2 + Math.floor(rnd() * 3);
      disc(g, bx, by, br, '#1d5a3c');
      disc(g, bx - 1, by - 1, Math.max(1, br - 1), '#2a7650');
      g.fillStyle = '#5fae7c';
      g.fillRect(bx - Math.max(1, br - 2), by - br, Math.max(2, br - 1), 1);
      g.fillStyle = '#123a28';
      g.fillRect(bx - br + 1, by + br, br * 2 - 1, 1);
    }

    /* flower beds, bigger in the foreground */
    var cols = ['#ff8fc8', '#ffd0e6', '#ffd76e', '#ff5f9e', '#c9a7ff'];
    function bloom(x, y, size, color) {
      g.fillStyle = '#2f7a52';
      g.fillRect(x, y + 1, 1, size + 1);
      if (size >= 2) { g.fillStyle = '#3f9d5a'; g.fillRect(x + 1, y + size, 1, 1); }
      g.fillStyle = color;
      if (size === 1) {
        g.fillRect(x - 1, y, 3, 1);
        g.fillRect(x, y - 1, 1, 1);
        g.fillStyle = '#fff3d6';
        g.fillRect(x, y, 1, 1);
      } else {
        g.fillRect(x - 1, y - 1, 3, 3);
        g.fillRect(x - 2, y, 1, 1); g.fillRect(x + 2, y, 1, 1);
        g.fillRect(x, y - 2, 1, 1); g.fillRect(x, y + 2, 1, 1);
        g.fillStyle = '#ffd76e';
        g.fillRect(x, y, 1, 1);
      }
    }
    var clusters = Math.round(W / 10);
    for (i = 0; i < clusters; i++) {
      var seg = W / clusters;
      var cx = Math.max(4, Math.min(W - 5, Math.round(i * seg + seg * (0.15 + rnd() * 0.7))));
      var cTop = nearTop[cx];
      var cy = cTop + 4 + Math.floor(Math.pow(rnd(), 0.8) * Math.max(1, H - cTop - 10));
      var depth = (cy - cTop) / Math.max(1, H - cTop);
      var col = cols[Math.floor(rnd() * cols.length)];
      var n = 2 + Math.floor(rnd() * 4);
      for (var k = 0; k < n; k++) {
        var fx = Math.max(3, Math.min(W - 4, cx + Math.round((rnd() - 0.5) * (6 + depth * 10))));
        var fy = Math.max(nearTop[fx] + 3, Math.min(H - 4, cy + Math.round((rnd() - 0.5) * 6)));
        bloom(fx, fy, depth > 0.55 && rnd() < 0.6 ? 2 : 1,
              rnd() < 0.75 ? col : cols[Math.floor(rnd() * cols.length)]);
      }
    }

    /* foreground grass silhouette */
    var fgH = Math.max(3, Math.round(R * 0.03));
    g.fillStyle = '#0a1a14';
    g.fillRect(0, H - fgH, W, fgH);
    for (x = 0; x < W; x++) {
      if (rnd() < 0.55) {
        var blade = 1 + Math.floor(rnd() * Math.max(2, R * 0.04));
        g.fillStyle = rnd() < 0.7 ? '#0a1a14' : '#10261d';
        g.fillRect(x, H - fgH - blade, 1, blade);
      }
    }
    return L;
  }

  /* =======================================================
     4. small sprites drawn in the animated pass
     ======================================================= */
  var CASTLE = [
    '......+........',
    '......++.......',
    '......+........',
    '..+..###....+..',
    '.###.###...###.',
    '.###+####.+###.',
    '.#w#+##w#.+#w#.',
    '.###+####.+###.',
    '.###+####.+###.',
    '.#+#+#+#+#+#+#.',
    '.#############.',
    '.#####w##w####.',
    '.#############.',
    '.#####ggg#####.',
    '.#####ggg#####.',
    '###############'
  ];
  var CASTLE_PAL = { '#': '#17123a', '+': '#2a2463', 'w': '#17123a', 'g': '#0c0a22' };
  var castleCanvas = null;
  function castleSprite() {
    if (castleCanvas) { return castleCanvas; }
    var c = doc.createElement('canvas');
    c.width = CASTLE[0].length; c.height = CASTLE.length;
    var g = c.getContext('2d');
    lights = [];
    CASTLE.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (!CASTLE_PAL[ch]) { continue; }
        g.fillStyle = CASTLE_PAL[ch];
        g.fillRect(x, y, 1, 1);
        if (ch === 'w') { lights.push({ x: x, y: y, phase: lights.length * 1.7 }); }
      }
    });
    castleCanvas = c;
    return c;
  }

  /* A classic pixel cloud: a flat-bottomed base with round bumps on top.
     Built per column from a height contour, so the shading is crisp:
     moonlit rim, light band, body, darker flat underside. */
  function makeCloud(rnd, w) {
    var h = Math.max(6, Math.round(w * 0.3));
    var baseH = Math.max(3, Math.round(h * 0.45));
    /* a big central bump flanked by smaller ones, overlapping so there are no gaps */
    var bumps = [{ x: Math.round(w * (0.42 + rnd() * 0.16)), r: Math.max(3, Math.round(h * (0.6 + rnd() * 0.12))) }];
    bumps.push({ x: Math.round(w * (0.24 + rnd() * 0.08)), r: Math.max(2, Math.round(h * (0.36 + rnd() * 0.12))) });
    bumps.push({ x: Math.round(w * (0.68 + rnd() * 0.1)), r: Math.max(2, Math.round(h * (0.4 + rnd() * 0.14))) });
    if (w > 28 && rnd() < 0.6) {
      bumps.push({ x: Math.round(w * (0.82 + rnd() * 0.05)), r: Math.max(2, Math.round(h * 0.26)) });
    }
    var c = doc.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    for (var x = 0; x < w; x++) {
      /* base: a long capsule */
      var ex = Math.min(x, w - 1 - x);
      var top = h - baseH + (ex < baseH ? Math.round(baseH - Math.sqrt(baseH * baseH - (baseH - ex) * (baseH - ex))) : 0);
      for (var b = 0; b < bumps.length; b++) {
        var dx = x - bumps[b].x, r = bumps[b].r;
        if (Math.abs(dx) <= r - 1) {
          top = Math.min(top, h - baseH - Math.floor(Math.sqrt(r * r - dx * dx + r * 0.8) * 0.9) + 1);
        }
      }
      top = Math.max(0, top);
      if (top >= h) { continue; }
      g.fillStyle = '#35255f'; g.fillRect(x, top, 1, h - top);
      g.fillStyle = '#4a3680'; g.fillRect(x, top, 1, Math.min(3, h - top));
      g.fillStyle = '#7a63b0'; g.fillRect(x, top, 1, 1);
      g.fillStyle = '#281c4e'; g.fillRect(x, h - 1, 1, 1);
    }
    return c;
  }

  /* =======================================================
     5. placement — keep the hero clear of the hero text
     ======================================================= */
  function textRects() {
    var out = [];
    if (!host) { return out; }
    var hb = host.getBoundingClientRect();
    var k = DPR / PS;
    var els = host.querySelectorAll('.hero__inner > *, .hero__scroll');
    var range = doc.createRange();
    for (var i = 0; i < els.length; i++) {
      /* boxed things (dialogue) by their box; text lines by the ink they cover */
      var r;
      if (els[i].classList.contains('dialogue')) { r = els[i].getBoundingClientRect(); }
      else { range.selectNodeContents(els[i]); r = range.getBoundingClientRect(); }
      if (r.width < 1 || r.height < 1) { continue; }
      out.push({
        x0: (r.left - hb.left) * k, y0: (r.top - hb.top) * k,
        x1: (r.right - hb.left) * k, y1: (r.bottom - hb.top) * k
      });
    }
    return out;
  }
  function clear(rects, x0, y0, x1, y1) {
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (x0 < r.x1 && x1 > r.x0 && y0 < r.y1 && y1 > r.y0) { return false; }
    }
    return true;
  }

  function place() {
    if (!W || !global.PX) { return; }
    var rects = textRects();
    var hs = global.PX.SPRITES.hero, hw = hs[0].length, hh = hs.length;
    var pad = 3, best = null, bestScore = Infinity;
    var px = W * 0.82, py = H * 0.86;               /* preferred feet position */
    var highest = Math.min.apply(null, nearTop);

    for (var fy = H - 4; fy > highest && fy > hh + 4; fy--) {
      for (var cx = W - Math.ceil(hw / 2) - 2; cx >= Math.ceil(hw / 2) + 2; cx--) {
        if (fy < nearTop[cx] + 3) { continue; }     /* must stand on the meadow */
        var x0 = cx - hw / 2 - pad, x1 = cx + hw / 2 + pad;
        if (!clear(rects, x0, fy - hh - pad, x1, fy + 2)) { continue; }
        var s = Math.abs(cx - px) + Math.abs(fy - py) * 1.4;
        if (s < bestScore) { bestScore = s; best = { x: cx, y: fy }; }
      }
    }
    if (!best) { best = { x: Math.round(px), y: Math.round(Math.max(py, nearTop[Math.round(px)] + 6)) }; }
    hero = { x: Math.round(best.x - hw / 2), feet: best.y, w: hw, h: hh };

    /* moon: upper sky, below the fixed nav, clear of the text */
    var mr = moonL.r, navY = Math.ceil(84 * DPR / PS) + mr + 1;
    var mpx = W * 0.78, mpy = Math.max(navY, H * 0.2);
    moonPos = { x: Math.round(mpx), y: Math.round(mpy) };
    bestScore = Infinity;
    for (var my = navY; my < hz * 0.62; my++) {
      for (var mx = mr + 2; mx < W - mr - 2; mx++) {
        if (!clear(rects, mx - mr - 3, my - mr - 3, mx + mr + 3, my + mr + 3)) { continue; }
        var ms = Math.abs(mx - mpx) + Math.abs(my - mpy) * 1.5 + (mx < W * 0.5 ? W : 0);
        if (ms < bestScore) { bestScore = ms; moonPos = { x: mx, y: my }; }
      }
    }

    /* castle: on the pine hills, clear of text and the hero */
    var cs = castleSprite(), cw = cs.width, ch = cs.height;
    castle = null;
    bestScore = Infinity;
    var heroBox = { x0: hero.x - 4, y0: hero.feet - hh - 4, x1: hero.x + hw + 4, y1: hero.feet + 4 };
    var all = rects.concat([heroBox]);
    for (var x = 2; x < W - cw - 2; x++) {
      var mid = x + (cw >> 1);
      var base = midTop[mid] + 3;
      var hidden = base - backTop[mid];               /* rows lost behind the meadow */
      if (hidden > ch * 0.3) { continue; }
      if (!clear(all, x - 2, base - ch - 2, x + cw + 2, base)) { continue; }
      var sc = Math.abs(x + cw / 2 - W * 0.62) + Math.max(0, hidden) * 6;
      if (sc < bestScore) { bestScore = sc; castle = { x: x, y: base - ch }; }
    }
    if (reduced) { paint(performance.now()); }
  }

  /* =======================================================
     6. build everything for the current size
     ======================================================= */
  function build() {
    var rnd = mulberry32(20261129);
    R = Math.min(H, W * 0.9);
    hz = Math.round(H * 0.6);

    var mr = Math.max(6, Math.round(R * 0.075));
    moonL = buildMoon(mr);
    /* preferred spot; place() may move it to keep it clear of the text.
       The mountains are lit from this side either way. */
    var moon = { x: Math.round(W * 0.78) };

    skyL = buildSky(rnd);
    farL = buildFar(rnd, moon);
    nearL = buildNear(rnd);

    /* twinkling stars (bright ones; the dim ones live in the sky layer) */
    stars = [];
    for (var i = 0, n = Math.round(W * 0.28); i < n; i++) {
      var sx = Math.floor(rnd() * W), sy = Math.floor(rnd() * hz * 0.78);
      stars.push({
        x: sx, y: sy,
        phase: rnd() * 6.28, speed: 0.6 + rnd() * 1.6,
        color: rnd() < 0.25 ? '#ffd76e' : (rnd() < 0.3 ? '#ff8fc8' : '#fff3d6'),
        big: rnd() < 0.12
      });
    }

    /* clouds drift slowly; some cross the moon */
    clouds = [];
    for (i = 0, n = Math.max(3, Math.round(W / 85)); i < n; i++) {
      var cw = Math.round(R * (0.16 + rnd() * 0.16));
      clouds.push({
        img: makeCloud(rnd, Math.max(10, cw)),
        x: rnd() * (W + cw), y: Math.round(hz * (0.18 + rnd() * 0.42)),
        v: 0.6 + rnd() * 1.2           /* art px per second */
      });
    }

    /* fireflies hover over the meadow */
    motes = [];
    for (i = 0, n = Math.max(10, Math.round(W / 14)); i < n; i++) {
      motes.push({
        x: rnd() * W, y: hz + R * 0.06 + rnd() * (H - hz - R * 0.06),
        vx: (rnd() - 0.5) * 2.4, vy: (rnd() - 0.5) * 1.2,
        phase: rnd() * 6.28, spd: 1.6 + rnd() * 1.4
      });
    }
    shooter = null;
    nextShot = 3 + rnd() * 4;
    place();
  }

  /* =======================================================
     7. the animated pass
     ======================================================= */
  function paint(ts) {
    if (!skyL) { return; }
    if (!t0) { t0 = ts; }
    var t = reduced ? 0 : (ts - t0) / 1000;
    var i;

    ctx.drawImage(skyL.cv, 0, 0);

    /* twinkling stars */
    for (i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = reduced ? 0.6 : Math.sin(t * s.speed + s.phase);
      if (tw <= 0.15) { continue; }
      ctx.globalAlpha = Math.min(1, 0.35 + tw * 0.75);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, 1, 1);
      if (s.big && tw > 0.85) {
        ctx.fillRect(s.x - 1, s.y, 3, 1);
        ctx.fillRect(s.x, s.y - 1, 1, 3);
      }
    }
    ctx.globalAlpha = 1;

    /* shooting star */
    if (!reduced) {
      if (!shooter && t > nextShot) {
        shooter = { x: W * (0.2 + Math.random() * 0.6), y: hz * (0.05 + Math.random() * 0.3), t: t,
                    dx: Math.random() < 0.5 ? -1 : 1 };
        nextShot = t + 6 + Math.random() * 9;
      }
      if (shooter) {
        var age = (t - shooter.t) / 0.8;
        if (age >= 1) { shooter = null; }
        else {
          var len = Math.round(Math.min(W, H) * 0.28);
          var hx = shooter.x + shooter.dx * age * len, hy = shooter.y + age * len * 0.45;
          for (var k = 0; k < 8; k++) {
            ctx.globalAlpha = (1 - k / 8) * (1 - age * 0.6);
            ctx.fillStyle = k < 2 ? '#fffdf4' : '#ffd0e6';
            ctx.fillRect(Math.round(hx - shooter.dx * k * 1.6), Math.round(hy - k * 0.72), 1, 1);
          }
          ctx.globalAlpha = 1;
        }
      }
    }

    if (moonPos) { ctx.drawImage(moonL.cv, moonPos.x - moonL.glow, moonPos.y - moonL.glow); }

    /* clouds */
    for (i = 0; i < clouds.length; i++) {
      var c = clouds[i], span = W + c.img.width;
      var cx = ((c.x + t * c.v) % span + span) % span - c.img.width;
      ctx.drawImage(c.img, Math.round(cx), c.y);
    }

    ctx.drawImage(farL.cv, 0, 0);

    /* castle with flickering windows */
    if (castle) {
      ctx.drawImage(castleSprite(), castle.x, castle.y);
      for (i = 0; i < lights.length; i++) {
        var l = lights[i];
        var on = reduced || Math.sin(t * 0.9 + l.phase) > -0.6;
        ctx.fillStyle = on ? (Math.sin(t * 7 + l.phase * 3) > 0.7 ? '#ffe9a8' : '#ffd76e') : '#7a5a2a';
        ctx.fillRect(castle.x + l.x, castle.y + l.y, 1, 1);
      }
    }

    ctx.drawImage(nearL.cv, 0, 0);

    /* the hero: breathing, blinking, glowing staff */
    if (hero && global.PX) {
      var frame = reduced ? 'hero' : global.PX.heroFrame(t);
      var top = hero.feet - hero.h;
      ctx.fillStyle = 'rgba(6,4,16,.45)';
      ctx.fillRect(hero.x + 3, hero.feet, hero.w - 6, 1);
      ctx.fillRect(hero.x + 5, hero.feet + 1, hero.w - 10, 1);
      /* gem glow — two soft dithered rings that pulse */
      var gem = global.PX.HERO.gem;
      var gx = hero.x + gem.x, gy = top + gem.y + (frame === 'hero_breathe' ? 1 : 0);
      var pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.4);
      ctx.fillStyle = 'rgba(127,212,255,' + (0.10 + pulse * 0.08).toFixed(3) + ')';
      ctx.fillRect(gx - 4, gy - 2, 9, 5); ctx.fillRect(gx - 2, gy - 4, 5, 9);
      ctx.fillStyle = 'rgba(127,212,255,' + (0.12 + pulse * 0.10).toFixed(3) + ')';
      ctx.fillRect(gx - 2, gy - 1, 5, 3); ctx.fillRect(gx - 1, gy - 2, 3, 5);
      ctx.drawImage(global.PX.canvas(frame), hero.x, top);
      if (!reduced && pulse > 0.92) {
        ctx.fillStyle = '#eaffff';
        ctx.fillRect(gx + 2, gy - 3, 1, 1);
      }
    }

    /* fireflies (time-based, so speed is frame-rate independent) */
    var mTop = hz + R * 0.06, mH = H - mTop;
    for (i = 0; i < motes.length; i++) {
      var m = motes[i];
      var mx = m.x + m.vx * t + Math.sin(t * 0.7 * m.spd + m.phase) * 3;
      var my = m.y + m.vy * t + Math.cos(t * 0.55 * m.spd + m.phase) * 2;
      mx = ((mx % W) + W) % W;
      my = mTop + (((my - mTop) % mH) + mH) % mH;
      var glow = reduced ? 0.8 : 0.3 + 0.7 * Math.max(0, Math.sin(t * m.spd + m.phase));
      var fx = Math.round(mx), fy = Math.round(my);
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(fx, fy, 1, 1);
      if (glow > 0.75) {
        ctx.globalAlpha = glow * 0.45;
        ctx.fillRect(fx - 1, fy, 3, 1);
        ctx.fillRect(fx, fy - 1, 1, 3);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- loop: 30fps cap, only while visible ---------- */
  function frame(ts) {
    raf = 0;
    if (!onScreen || doc.hidden) { return; }
    raf = requestAnimationFrame(frame);
    if (ts - last < FRAME_MS - 2) { return; }
    last = ts;
    paint(ts);
  }
  function start() {
    if (reduced) { paint(performance.now()); return; }
    if (!raf && onScreen && !doc.hidden) { raf = requestAnimationFrame(frame); }
  }

  /* ---------- sizing: whole device pixels per art pixel ---------- */
  function resize() {
    if (!cv || !host) { return; }
    var rect = host.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) { return; }
    var dpr = global.devicePixelRatio || 1;
    var css = rect.width < 520 ? 3 : rect.width < 900 ? 4 : rect.width < 1600 ? 5 : 6;
    var ps = Math.max(1, Math.round(css * dpr));
    var w = Math.max(60, Math.ceil(rect.width * dpr / ps));
    var h = Math.max(60, Math.ceil(rect.height * dpr / ps));
    if (w === W && h === H && ps === PS && dpr === DPR) { place(); return; }
    W = w; H = h; PS = ps; DPR = dpr;
    cv.width = W; cv.height = H;
    cv.style.width = (W * PS / DPR) + 'px';
    cv.style.height = (H * PS / DPR) + 'px';
    ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    build();
    paint(performance.now());           /* never show an empty frame */
  }

  function init(canvas) {
    if (!canvas) { return; }
    cv = canvas;
    host = canvas.parentNode;
    resize();
    start();

    var timer = 0;
    function later() { clearTimeout(timer); timer = setTimeout(resize, 150); }
    if ('ResizeObserver' in global) {
      var ro = new ResizeObserver(later);
      ro.observe(host);
      var inner = host.querySelector('.hero__inner');
      if (inner) { ro.observe(inner); }       /* text reflow (e.g. web fonts) */
    } else {
      global.addEventListener('resize', later);
    }
    /* web fonts change the text's width without resizing its box: re-place then */
    if (doc.fonts) {
      if (doc.fonts.ready) { doc.fonts.ready.then(later); }
      if (doc.fonts.addEventListener) { doc.fonts.addEventListener('loadingdone', later); }
    }

    if ('IntersectionObserver' in global) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen) { start(); }
      }).observe(host);
    }
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { start(); } });
  }

  global.Scene = { init: init, resize: resize };
})(window);
