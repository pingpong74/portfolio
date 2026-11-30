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
    /* ---------------- 24 x 34 : the hero ----------------
       a mage: pointed hat with a flower, pink robe with gold
       trim, crystal staff held in the right hand            */
    hero: [
      '.....00.................',
      '....0320................',
      '.....0320...............',
      '......03220.............',
      '......032220.........0..',
      '......0322210.......0f0.',
      '.....033222610.....0afa0',
      '....05555567650....0bab0',
      '.003322222262222100.0b0.',
      '03332222222222211110050.',
      '.000HHHHHHHHHHHH000.0c0.',
      '...0hhkhhhhhhkhh0...0c0.',
      '...0hhshhsshhshh0...0c0.',
      '...0hss0ssss0ssh0...0c0.',
      '...0hss0ssss0ssh0...0c0.',
      '...0hs6ssmmss6sh0...0c0.',
      '....0SssssssssS0....0c0.',
      '.....0000000000.....0c0.',
      '.....0pp5225PP0.....0c0.',
      '...0pppp5225PPPP0...0c0.',
      '..0pp0pp5215PP0PP0..0c0.',
      '..0pp0pp5215PP0PPP0.0c0.',
      '..0pp0pp5215PP0PP44sscs0',
      '..0pp0ddd55ddd0PP44SScS0',
      '..0440pp5215PP0000000c00',
      '..0ss0pp5215PP0.....0c0.',
      '...00ppp5215PPq0....0c0.',
      '....0pqp5215PqP0....0c0.',
      '....000000000000....0c0.',
      '......02100210......0d0.',
      '.....0ccd00ccd0.....0d0.',
      '....0cccd00cccd0....0d0.',
      '....0dddd00dddd0....0d0.',
      '....000000000000.....0..'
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
     breathe: everything above the belt sinks one pixel (drops torso row 21)
     blink:   the eyes (row 13, columns 7 and 12) close to a single line   */
  var HERO = { gem: { x: 21, y: 6 }, eyeRow: 13, eyes: [7, 12], breatheRow: 21 };
  (function () {
    var h = SPRITES.hero;
    var blank = new Array(h[0].length + 1).join('.');
    SPRITES.hero_breathe = [blank].concat(h.slice(0, HERO.breatheRow), h.slice(HERO.breatheRow + 1));
    SPRITES.hero_blink = h.map(function (row, i) {
      if (i !== HERO.eyeRow) { return row; }
      var r = row.split('');
      HERO.eyes.forEach(function (x) { r[x] = 's'; });
      return r.join('');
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
    heroFrame: heroFrame,
    HERO: HERO
  };
})(window);
