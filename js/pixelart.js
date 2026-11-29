/* =========================================================
   pixelart.js — tiny pixel sprite kit
   - sprites are ASCII grids (one character = one art pixel)
   - the palette maps each character to a colour
   - '.' is transparent
   ========================================================= */
(function (global) {
  'use strict';

  var PAL = {
    '0': '#12091f', // outline
    '1': '#2a1f6b', // dark purple
    '2': '#4a3a94', // purple
    '3': '#7f6bd8', // light purple
    '4': '#f6ecff', // cream / paper / steel
    '5': '#ffd76e', // gold
    '6': '#ff8fc8', // pink
    '7': '#ff5f9e', // rose
    '8': '#7fd67f', // leaf light
    '9': '#3f9d5a', // leaf dark
    'a': '#7fd4ff', // sky / glass
    'b': '#3f7fd6', // blue
    'c': '#b0763f', // wood
    'd': '#7a4a24', // wood dark
    'e': '#ff6b6b', // red
    'f': '#eaffff', // sparkle / ice white
    'h': '#7c4a6e', // hair (plum)
    'H': '#55304f', // hair shadow
    'k': '#a8739a', // hair highlight
    'p': '#ff7fb6', // cloak pink
    'P': '#d94f8a', // cloak shade
    'q': '#a3386d', // cloak deep fold
    's': '#ffd9b8', // skin
    'S': '#eaa98c', // skin shade
    'm': '#c0455f', // mouth
    'x': '#3a2b1a'  // dirt
  };

  var SPRITES = {
    /* ---------------- 22 x 29 : the hero ---------------- */
    hero: [
      '.......000000......0..',
      '.....00hhhhhh00...0f0.',
      '....0hhkkhhhhhh0.0afa0',
      '...0hkkhhhhhhh6h00bab0',
      '...0hkhhhhhhh6560.0b0.',
      '..0hhhhhhhhhhh6hH0050.',
      '..0hhsshhhhhhsshH00c0.',
      '..0hhs0fssss0fshH00c0.',
      '..0hhs00ssss00shH00c0.',
      '..0hhs6ssmmss6shH00c0.',
      '..0hhSssssssssShH00c0.',
      '...0hh00000000hH0.0c0.',
      '....0pppppppppP0..0c0.',
      '...0ppP225522Ppp0.0c0.',
      '..0pppP322221Pppp00c0.',
      '..0ppPP322221PPpp00c00',
      '.0pPPP03222210Pppsscs0',
      '.0pPPP03222210PP0SScS0',
      '.0pPPP0dd55dd0PPp00c00',
      '.0pPPP02222110PPp00c0.',
      '0pPPPq02222110qPPp0c0.',
      '0pPPqq01111110qqP00c0.',
      '.000000111111000000c0.',
      '......02112110....0c0.',
      '......02100210....0c0.',
      '.....0ccd00ccd0...0c0.',
      '.....0cdd00cdd0...0d0.',
      '....0cddd00cddd0..0d0.',
      '....000000000000...0..'
    ],

    /* ---------------- 16 x 16 ---------------- */
    crystal: [
      '................',
      '................',
      '.......00.......',
      '......0aa0......',
      '..f..0afaa0.....',
      '....0aaaaaa0....',
      '....0aaaaaa0....',
      '....0aaaaaa0....',
      '....0aaaaaa0....',
      '.....0aaaa0..f..',
      '......0aa0......',
      '.......00.......',
      '............f...',
      '................',
      '................',
      '................'
    ],

    /* ---------------- 12 x 12 ---------------- */
    sword: [
      '.....00.....',
      '....0440....',
      '....0440....',
      '....0440....',
      '....0440....',
      '....0440....',
      '..00555500..',
      '....0cc0....',
      '....0cc0....',
      '....0cc0....',
      '....0550....',
      '.....00.....'
    ],
    potion: [
      '....0000....',
      '....0cc0....',
      '....0cc0....',
      '.....00.....',
      '...007700...',
      '..07777770..',
      '..07676770..',
      '..07777770..',
      '..07667770..',
      '..07777770..',
      '...077770...',
      '....0000....'
    ],
    book: [
      '..00000000..',
      '..01111110..',
      '..01444410..',
      '..01444410..',
      '..01555510..',
      '..01444410..',
      '..01455410..',
      '..01444410..',
      '..01444410..',
      '..01111110..',
      '..00000000..',
      '............'
    ],
    gem: [
      '............',
      '.....00.....',
      '....0660....',
      '...064460...',
      '..06466660..',
      '..06666660..',
      '..06666660..',
      '...066660...',
      '....0660....',
      '.....00.....',
      '............',
      '............'
    ],
    flower: [
      '............',
      '...pppppp...',
      '..pppppppp..',
      '..ppp44ppp..',
      '..ppp44ppp..',
      '..pppppppp..',
      '...pppppp...',
      '......9.....',
      '......9.....',
      '.....89.....',
      '......9.....',
      '............'
    ],
    controller: [
      '............',
      '..00....00..',
      '0ccc0000ccc0',
      '0c11111111c0',
      '0c11316611c0',
      '0c13336611c0',
      '0c11316611c0',
      '0c11111111c0',
      '0ccc0000ccc0',
      '.00......00.',
      '............',
      '............'
    ],
    film: [
      '............',
      '.0000000000.',
      '014414414410',
      '011777777110',
      '011766667110',
      '011766667110',
      '011777777110',
      '011111111110',
      '014414414410',
      '.0000000000.',
      '............',
      '............'
    ],
    envelope: [
      '............',
      '.0000000000.',
      '.0444444440.',
      '.0044444400.',
      '.0404444040.',
      '.0440000440.',
      '.0444444440.',
      '.0444444440.',
      '.0000000000.',
      '............',
      '............',
      '............'
    ],
    chest: [
      '............',
      '............',
      '..00000000..',
      '..0cccccc0..',
      '..0cccccc0..',
      '..05555550..',
      '..0dddddd0..',
      '..0dddddd0..',
      '..0dd55dd0..',
      '..0dddddd0..',
      '..00000000..',
      '............'
    ],
    scroll: [
      '............',
      '.0000000000.',
      '.0444444440.',
      '.0400000040.',
      '.0444444440.',
      '.0400004440.',
      '.0444444440.',
      '.0400000040.',
      '.0444444440.',
      '.0000000000.',
      '............',
      '............'
    ]
  };

  /* ---------- derived hero animation frames ----------
     breathe: everything above the hips sinks one pixel (drops cloak row 21)
     blink:   the eyes on row 7 close                                       */
  (function () {
    var h = SPRITES.hero;
    var blank = new Array(h[0].length + 1).join('.');
    SPRITES.hero_breathe = [blank].concat(h.slice(0, 21), h.slice(22));
    SPRITES.hero_blink = h.map(function (row, i) {
      return i === 7 ? row.replace(/0f/g, 'ss') : row;
    });
  })();

  /* ---------- validation: every row must be the same width ---------- */
  Object.keys(SPRITES).forEach(function (name) {
    var rows = SPRITES[name];
    var w = rows[0].length;
    rows.forEach(function (row, i) {
      if (row.length !== w) {
        console.warn('[pixelart] "' + name + '" row ' + i + ' is ' + row.length + 'px, expected ' + w);
      }
    });
  });

  /* ---------- drawing ---------- */
  function draw(ctx, name, ox, oy) {
    var rows = SPRITES[name];
    if (!rows) { console.warn('[pixelart] missing sprite: ' + name); return; }
    var w = rows[0].length;
    for (var y = 0; y < rows.length; y++) {
      var row = rows[y], x = 0;
      while (x < w) {
        var ch = row[x];
        if (ch === '.' || !PAL[ch]) { x++; continue; }
        // merge horizontal runs of the same colour
        var run = 1;
        while (x + run < w && row[x + run] === ch) { run++; }
        ctx.fillStyle = PAL[ch];
        ctx.fillRect(ox + x, oy + y, run, 1);
        x += run;
      }
    }
  }

  /** Paint a sprite into an existing <canvas> at 1 art-pixel = 1 canvas pixel. */
  function mount(canvas, name) {
    var rows = SPRITES[name];
    if (!canvas || !rows) { return canvas; }
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx, name, 0, 0);
    return canvas;
  }

  /** Create a fresh <canvas> sprite. */
  function create(name) {
    return mount(document.createElement('canvas'), name);
  }

  /** A shared, pre-rendered canvas per sprite — cheap to drawImage every frame. */
  var cache = {};
  function canvas(name) {
    return cache[name] || (cache[name] = create(name));
  }

  /** Which hero frame to show at time t (seconds): breathe every 0.6s, blink now and then. */
  function heroFrame(t) {
    var beat = Math.floor(t / 0.6);
    if (beat % 2) { return 'hero_breathe'; }
    if (beat % 12 === 0 && t - beat * 0.6 < 0.16) { return 'hero_blink'; }
    return 'hero';
  }

  global.PX = {
    PAL: PAL,
    SPRITES: SPRITES,
    draw: draw,
    mount: mount,
    create: create,
    canvas: canvas,
    heroFrame: heroFrame
  };
})(window);
