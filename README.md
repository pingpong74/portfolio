# Arpan Bajpai — Portfolio

A pixel-art, fantasy-RPG portfolio. Plain HTML, CSS and JavaScript: no framework, no build
step required to deploy, no npm install. It works on GitHub Pages, Netlify, Cloudflare Pages
or any static host, and **the content is real HTML first** so search engines, link previews and
visitors with JavaScript off still see every project.

Live at <https://pingpong74.github.io/portfolio/>.

---

## How the page is put together

| File | What it does |
| --- | --- |
| `data/site.json` | **Single source of truth** for projects, videos, skills, stats and contact links. |
| `tools/build.py` | Renders `data/site.json` into `index.html` between `<!-- build:... -->` markers. Also writes the JSON-LD block. |
| `index.html` | The page. Prose (hero, character sheet, section headings) is edited here directly. Project/news content is generated between the markers. |
| `css/style.css` | All styling. Colours live in the `:root` custom properties. |
| `js/pixelart.js` | Palette + ASCII pixel sprites, mounted onto `<canvas data-sprite="...">`. |
| `js/scene.js` | The procedural hero landscape (sky, moon, mountains, castle, meadow, hero). |
| `js/main.js` | Progressive enhancement only: title screen, nav, sound, typewriter, petals, video players, inventory tooltips. It never builds content. |
| `assets/` | Sprites, favicon, résumé, video files and their poster frames, `og.png` for link previews. |

Nothing on the page is created by JavaScript. With JS disabled you get all six project cards,
their bullet summaries, repository links, the skill list and the contact links — just without
the title screen, petals and sound.

---

## Editing content

### Add or change a project

Edit the `projects` array in `data/site.json`:

```json
{
  "title": "Project name",
  "status": "cleared",            // cleared | wip | side | epic
  "icon": "scroll",               // book, sword, potion, book, gem, chest, film, scroll,
                                  // flower, controller, envelope, crystal
  "summary": [
    "One line a founder can scan",
    "What makes it interesting",
    "What it is built with"
  ],
  "writeup": "A sentence or two of detail.",
  "tags": ["Rust", "Vulkan"],
  "links": [
    { "label": "◈ Code", "url": "https://github.com/pingpong74/your-repo" }
  ]
}
```

GitHub links are rendered with the `owner/repo` path visible, so the code location can be read
without clicking. Then rebuild:

```powershell
python tools/build.py
```

`summary` is optional, but it is what makes the card scannable — three or four short lines is ideal.

Wrap a spec or model number in braces to set it in the pixel font, e.g.
`"1M+ particles at ~30 FPS on an {RTX 4050}"`. The body font draws `5` like an `S`,
so hardware names need the pixel face to read correctly.

### Add a video

Put the file in `assets/` and add an entry to `videos`:

```json
{
  "title": "Minceraft",
  "desc": "Minceraft demo",
  "kind": "file",                 // file | youtube | vimeo
  "src": "assets/minceraft.mp4",
  "poster": "assets/minceraft-poster.jpg",
  "duration": "0:23"
}
```

For `youtube` / `vimeo`, `src` is the normal watch URL; the player is embedded (privacy-friendly)
only after the visitor presses play. Videos are never downloaded up front.

Generate a poster from a file with:

```powershell
ffmpeg -y -ss 3 -i assets/clip.mp4 -frames:v 1 -vf "scale=960:-2" -q:v 5 assets/clip-poster.jpg
```

### Skills, stats, contact links

Same file, `skills`, `stats`, `links` arrays. `icon` values are listed above.

### Prose and look

- Hero sentence, character-sheet text, section titles: edit `index.html` directly.
- Colours and fonts: `:root` in `css/style.css`.
- If you change the hero sentence, update **both** the visible text of `#heroText` and its
  `data-text` attribute (the typing effect uses `data-text`).

---

## Before you push

```powershell
python tools/build.py --check   # fails if index.html is stale vs data/site.json
python tools/check_static.py    # fails if content vanished from the raw HTML
```

`check_static.py` asserts that every project title, summary bullet and repository link is present
in `index.html` itself, that no grid is empty, that the hero sentence is real text, that the
`<noscript>` block makes no promises of a JavaScript wall, that `og:image` exists and that the
JSON-LD parses.

Preview locally:

```powershell
python -m http.server 8080
# http://localhost:8080
```

---

## Deploying to GitHub Pages

The site is committed ready to serve — there is no CI and no build on the server.

```powershell
git add -A
git commit -m "Static content, previews and a11y pass"
git push origin main
```

Then in the repository: **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`**.

`.nojekyll` is present so files and folders starting with `_` are served as-is.

### If the URL changes

The canonical URL, `og:url`, `og:image`, Twitter tags and `sitemap.xml` assume
`https://pingpong74.github.io/portfolio/`. If the site ends up at a different address (for
example `.../portfolio-website/`), update those in `index.html`, `robots.txt` and `sitemap.xml`,
and refresh `assets/og.png`.

---

## Regenerating the social preview image

`assets/og.png` is a 1200×630 screenshot of the hero. Re-take it after a design change:

```powershell
python -m http.server 8080
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" `
  --headless=new --disable-gpu --hide-scrollbars --window-size=1200,630 `
  --virtual-time-budget=7000 `
  --screenshot="$PWD\assets\og.png" "http://localhost:8080/"
```

---

## Accessibility notes

- All content is visible without JavaScript. Nothing on the page is hidden waiting for a script:
  cards are plain HTML and have no reveal class, and `index.html` carries an inline
  `opacity:1 !important` guard so even a stale cached stylesheet cannot blank them.
- Stat bars use their real width by default; only the hero title, petals and boot title screen
  animate.
- Sound is opt-in and never auto-plays.
- Interactive sprites carry `role="img"` + labels; decorative canvases are `aria-hidden`.
