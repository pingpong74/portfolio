# Arpan Bajpai — Pixel Portfolio

A pixel-art, fantasy/floral portfolio that behaves like a little RPG: a title screen, a quest log
for projects, a replay room for videos, an inventory for skills, and a save point for contact.

No build step, no frameworks, no npm. Just HTML, CSS and vanilla JS — so it deploys anywhere static.

---

## 1. Run it locally

From this folder:

```powershell
python -m http.server 8080
```

Then open <http://localhost:8080>. (You can also just double-click `index.html`, but a local
server is closer to the real thing.)

---

## 2. Editing your content — `js/content.js`

**This is the only file you need to touch for projects, videos, skills and links.**

### Projects (Quest Log)

```js
{
  title: 'Quest Title Here',
  status: 'cleared',            // cleared | wip | side | epic
  icon: 'scroll',               // sword potion book gem flower controller film envelope chest scroll
  writeup: 'Your paragraph goes here. Two or three sentences is plenty.',
  tags: ['React', 'Node.js'],
  links: [
    { label: '▶ Live', url: 'https://…' },
    { label: '◈ Code', url: 'https://github.com/…' }
  ]
}
```

Add or remove objects in the `projects: [ … ]` array. `links: []` hides the button row.

### Videos (Cutscenes)

Three flavours:

```js
// 1. A video file you host in this repo (put it in assets/)
{ title: 'Demo Reel', desc: '60 second walkthrough.', kind: 'file',
  src: 'assets/demo.mp4', poster: 'assets/demo-poster.png', duration: '1:00' }

// 2. YouTube — paste any normal watch / youtu.be / shorts URL
{ title: 'Live coding', desc: '…', kind: 'youtube',
  src: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', duration: '12:04' }

// 3. Vimeo
{ title: '…', desc: '…', kind: 'vimeo', src: 'https://vimeo.com/123456789' }
```

`src: null` renders a cute "INSERT TAPE" placeholder card, so it's fine to add a slot before the
video exists. Videos only load when the visitor presses play (no slow page loads).

### Skills (Inventory)

```js
{ name: 'TypeScript', icon: 'scroll', cat: 'code', note: 'Shown in the hover tooltip.' }
```

`cat` is `code`, `craft` or `gear` — those drive the bag tabs. Any icon name from the list above works.

### Attributes (bars) and Save Point (links)

```js
stats: [ { label: 'Frontend', value: 88 } ]     // value 0–100
links: [ { label: '✉ Email', url: 'mailto:you@example.com' } ]
```

### Prose that lives in `index.html`

The hero paragraph (`#heroText`), the character-sheet bio, the section subtitles and the footer are
written directly in `index.html` — search for the text and replace it.

---

## 3. Deploying for free

The site is fully static, so all of these work with zero configuration:

**GitHub Pages (recommended)**

1. Create a repo, then from this folder:
   ```powershell
   git init
   git add .
   git commit -m "pixel portfolio"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
2. Repo → **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick
   `main` / `/ (root)`, save.
3. Your site appears at `https://<you>.github.io/<repo>/` in about a minute.

The `.nojekyll` file in the repo root is already there so GitHub serves the files as-is.

**Custom domain:** add a file named `CNAME` containing just your domain, and point a CNAME record
at `<you>.github.io`.

**Netlify / Cloudflare Pages / Vercel:** drag-and-drop this folder into Netlify, or connect the repo
with build command *none* and publish directory `/`.

---

## 4. File map

```
index.html            structure + the prose paragraphs
css/style.css         all styling (4px pixel grid, tokens at the top)
js/content.js         ← your projects, videos, skills, links
js/pixelart.js        ASCII pixel sprites + the renderer
js/scene.js           procedural hero landscape (sky, moon, hills, meadow, hero)
js/main.js            nav, sound, typewriter, rendering, petals, reveals
assets/flower.svg     favicon + decorative corners
tools/validate_sprites.py   checks the ASCII sprite grids (python tools/validate_sprites.py)
```

### Tweaking the look

- Colours live in `:root` at the top of `css/style.css` (`--pink`, `--gold`, `--leaf`, …).
- The hero landscape colours are in `js/scene.js` (`SKY` ramp, `MB` meadow ramp).
- Sprites are editable ASCII art in `js/pixelart.js`; each character maps to a colour in `PAL`.
  Run `python tools/validate_sprites.py` after editing to confirm every row is the same width.

---

## 5. Nice-to-knows

- **Sound effects** are square-wave blips, off by default. Visitors opt in with the `♪ SFX` button;
  the choice is remembered in `localStorage`.
- **Motion**: everything respects `prefers-reduced-motion` (petals, twinkling, reveals and the
  title screen switch off).
- **Title screen** shows once per browser session, dismisses on click/key/scroll, and auto-closes.
- **Fonts** are loaded from Google Fonts (*Press Start 2P* + *Pixelify Sans*). Self-host them if you
  want the site to work fully offline.
- **Résumé**: drop your PDF at `assets/resume.pdf` (or edit the link in `content.js`).
- **Social preview**: add an `og:image` tag in `index.html` once you have a 1200×630 screenshot.
