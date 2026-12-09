#!/usr/bin/env python3
"""
build.py — renders data/site.json into static HTML inside index.html.

Everything a person (or a crawler, or a link preview) should see is written
into the page as real markup. The pixel-art UI then enhances what is already
there; it never creates the content.

Usage:
    python tools/build.py            # rewrite index.html blocks
    python tools/build.py --check    # exit 1 if index.html is out of date
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "site.json"
PAGE = ROOT / "index.html"

STATUS = {
    "cleared": ("CLEARED", ""),
    "wip": ("IN PROGRESS", " quest__status--wip"),
    "side": ("SIDE QUEST", " quest__status--side"),
    "epic": ("EPIC STORY", " quest__status--epic"),
}

GITHUB_RE = re.compile(r"^https?://github\.com/([^/]+)/([^/?#]+)/?$")


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


SPEC_RE = re.compile(r"\{([^{}]+)\}")


def inline(value: object) -> str:
    """Escape text, then render {braced} runs as a pixel-font spec tag.

    The body font draws 5 almost identically to S, so figures such as a GPU
    model read badly in prose. ``{RTX 4050}`` becomes a ``.spec`` span.
    """
    return SPEC_RE.sub(
        lambda m: f'<span class="spec">{m.group(1)}</span>',
        esc(value),
    )


def human_size(path: Path) -> str:
    try:
        n = path.stat().st_size
    except OSError:
        return ""
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.0f} {unit}"
        n /= 1024
    return ""


def link_text(label: str, url: str) -> str:
    """GitHub links show the repository path, so scans see where the code lives."""
    m = GITHUB_RE.match(url)
    if m:
        return f"◈ {m.group(1)}/{m.group(2)}"
    return label


# --------------------------------------------------------------------------
# blocks
# --------------------------------------------------------------------------
def render_stats(site: dict) -> str:
    rows = []
    for s in site.get("stats", []):
        value = max(0, min(100, int(s.get("value", 0))))
        rows.append(
            '      <li class="stat" style="--v:{v}%">'
            '<span class="stat__label">{label}</span>'
            '<span class="stat__bar"><i></i></span>'
            '<span class="stat__val">{v}</span>'
            "</li>".format(v=value, label=esc(str(s.get("label", "")).upper()))
        )
    return "\n".join(rows)


def render_projects(site: dict) -> str:
    cards = []
    for p in site.get("projects", []):
        label, modifier = STATUS.get(p.get("status", "cleared"), STATUS["cleared"])
        summary = p.get("summary") or []
        bullets = ""
        if summary:
            bullets = (
                '\n        <ul class="quest__summary">\n'
                + "".join(f"          <li>{inline(item)}</li>\n" for item in summary)
                + "        </ul>"
            )
        tags = p.get("tags") or []
        tags_html = ""
        if tags:
            tags_html = (
                '\n        <ul class="quest__tags">'
                + "".join(f"<li>{esc(t)}</li>" for t in tags)
                + "</ul>"
            )
        links = p.get("links") or []
        links_html = ""
        if links:
            links_html = (
                '\n        <div class="quest__links">'
                + "".join(
                    '<a class="px-btn px-btn--sm px-btn--repo" href="{u}"'
                    ' target="_blank" rel="noopener" title="{u}">{t}</a>'.format(
                        u=esc(l["url"]), t=esc(link_text(l.get("label", "Code"), l["url"]))
                    )
                    for l in links
                )
                + "</div>"
            )
        cards.append(
            '      <article class="quest" data-status="{status}">\n'
            '        <div class="quest__top">\n'
            '          <div class="quest__icon"><canvas data-sprite="{icon}" width="12" height="12"'
            ' role="img" aria-label="{icon} icon"></canvas></div>\n'
            "          <div class=\"quest__titles\">\n"
            '            <h3 class="quest__title">{title}</h3>\n'
            '            <span class="quest__status{mod}">{label}</span>\n'
            "          </div>\n"
            "        </div>{bullets}\n"
            '        <p class="quest__text">{writeup}</p>{tags}{links}\n'
            "      </article>".format(
                status=esc(p.get("status", "cleared")),
                icon=esc(p.get("icon", "scroll")),
                title=esc(p["title"]),
                mod=modifier,
                label=label,
                bullets=bullets,
                writeup=esc(p.get("writeup", "")),
                tags=tags_html,
                links=links_html,
            )
        )
    return "\n".join(cards)


def render_videos(site: dict) -> str:
    videos = site.get("videos", [])
    if not videos:
        return (
            '      <article class="cutscene"><div class="tv">'
            '<div class="tv__screen" style="cursor:default">'
            '<span class="tv__hint">NO TAPES IN THE LIBRARY</span></div></div></article>'
        )

    cards = []
    for v in videos:
        src = v.get("src")
        poster = v.get("poster")
        kind = v.get("kind", "file")
        duration = v.get("duration") or ""
        has = bool(src)

        poster_html = ""
        poster_file = ROOT / poster if poster else None
        if poster and poster_file and poster_file.exists():
            poster_html = (
                '\n        <img class="tv__poster" src="{p}" alt="" loading="lazy"'
                ' width="640" height="360">'.format(p=esc(poster))
            )

        if has:
            poster_attr = (
                ' data-poster="{p}"'.format(p=esc(poster))
                if poster_html
                else ""
            )
            play = (
                '<button class="tv__screen" type="button" data-play'
                ' data-kind="{kind}" data-src="{src}" data-title="{title}"{poster_attr}'
                ' aria-label="Play {title}">'
                '<span class="tv__play">▶</span>'
                '<span class="tv__hint">PRESS PLAY · {dur}</span>'
                "</button>".format(
                    kind=esc(kind), src=esc(src), title=esc(v["title"]), dur=esc(duration),
                    poster_attr=poster_attr,
                )
            )
            file_link = ""
            if kind == "file":
                size = human_size(ROOT / src)
                label = Path(src).name + (f" · {size}" if size else "")
                file_link = (
                    '\n          <p class="cutscene__file">'
                    '<a href="{u}">▤ {label}</a></p>'.format(u=esc(src), label=esc(label))
                )
            rec = '\n        <span class="tv__rec">REC</span>'
            tv_mod = " tv--poster" if poster_html else ""
            play_html = (
                "\n        <div class=\"tv{mod}\">".format(mod=tv_mod)
                + rec
                + poster_html
                + '\n        <div class="tv__media"></div>\n        '
                + play
                + '\n        <div class="tv__scan"></div>\n        </div>'
            )
        else:
            play_html = (
                '\n        <div class="tv">'
                '\n        <div class="tv__media"></div>'
                '\n        <button class="tv__screen" type="button" disabled aria-disabled="true">'
                '<span class="tv__play tv__play--empty"><canvas data-sprite="film" width="12" height="12"></canvas></span>'
                '<span class="tv__hint">INSERT TAPE</span>'
                "</button>"
                '\n        <div class="tv__scan"></div>\n        </div>'
            )
            file_link = ""

        cards.append(
            '      <article class="cutscene">'
            + play_html
            + '\n        <div class="cutscene__meta">'
            + '\n          <h3 class="cutscene__title">{t}</h3>'.format(t=esc(v["title"]))
            + '\n          <p class="cutscene__desc">{d}</p>'.format(d=esc(v.get("desc", "")))
            + file_link
            + "\n        </div>\n      </article>"
        )
    return "\n".join(cards)


def render_inventory(site: dict) -> str:
    rows = []
    for s in site.get("skills", []):
        rows.append(
            '      <li class="inv__item" tabindex="0" data-cat="{cat}">'
            '<canvas data-sprite="{icon}" width="12" height="12" role="img" aria-label="{icon} icon"></canvas>'
            '<span class="inv__name">{name}</span>'
            '<span class="tip"><b>{name}</b>{note}</span>'
            "</li>".format(
                cat=esc(s.get("cat", "code")),
                icon=esc(s.get("icon", "gem")),
                name=esc(str(s.get("name", "")).upper()),
                note=esc(s.get("note", "")),
            )
        )
    return "\n".join(rows)


def render_links(site: dict) -> str:
    rows = []
    for l in site.get("links", []):
        url = l["url"]
        external = bool(re.match(r"^https?:", url)) or l.get("external")
        rows.append(
            '      <li><a class="px-btn" href="{u}"{rel}>{label}</a></li>'.format(
                u=esc(url),
                rel=' target="_blank" rel="noopener"' if external else "",
                label=esc(l.get("label", url)),
            )
        )
    return "\n".join(rows)


def render_jsonld(site: dict) -> str:
    meta = site.get("meta", {})
    projects = site.get("projects", [])
    graph = {
        "@type": "Person",
        "name": meta.get("name", ""),
        "jobTitle": meta.get("role", ""),
        "url": meta.get("siteUrl", ""),
        "sameAs": [meta.get("github", "")] if meta.get("github") else [],
    }
    items = []
    langs = {"rust", "c++", "c", "python", "javascript", "typescript", "glsl", "hlsl", "wgsl"}
    for i, p in enumerate(projects, 1):
        repo = ""
        for l in p.get("links", []):
            if GITHUB_RE.match(l.get("url", "")):
                repo = l["url"]
                break
        tags = p.get("tags", [])
        item = {
            "@type": "SoftwareSourceCode",
            "name": p.get("title", ""),
            "description": p.get("writeup", ""),
            "keywords": ", ".join(tags),
        }
        code_langs = [t for t in tags if t.strip().lower() in langs]
        if code_langs:
            item["programmingLanguage"] = ", ".join(code_langs)
        if repo:
            item["codeRepository"] = repo
        items.append({"@type": "ListItem", "position": i, "item": item})

    payload = {
        "@context": "https://schema.org",
        "@graph": [
            graph,
            {"@type": "ItemList", "name": "Projects", "itemListElement": items},
        ],
    }
    return (
        '<script type="application/ld+json">\n'
        + json.dumps(payload, indent=2, ensure_ascii=False)
        + "\n</script>"
    )


BLOCKS = {
    "stats": render_stats,
    "quests": render_projects,
    "cutscenes": render_videos,
    "inventory": render_inventory,
    "links": render_links,
    "jsonld": render_jsonld,
}


# --------------------------------------------------------------------------
# injection
# --------------------------------------------------------------------------
def marker_pattern(name: str) -> re.Pattern[str]:
    return re.compile(
        r"(<!-- build:%s:start -->)(.*?)(<!-- build:%s:end -->)" % (name, name),
        re.S,
    )


def build_page(page: str, site: dict) -> str:
    out = page
    for name, fn in BLOCKS.items():
        pattern = marker_pattern(name)
        if not pattern.search(out):
            raise SystemExit(f"index.html is missing the build markers for '{name}'")
        body = fn(site)
        out = pattern.sub(lambda m, body=body: f"{m.group(1)}\n{body}\n      {m.group(3)}", out)
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if index.html is stale")
    args = parser.parse_args()

    site = json.loads(DATA.read_text(encoding="utf-8"))
    page = PAGE.read_text(encoding="utf-8")
    built = build_page(page, site)

    if args.check:
        if built != page:
            print("index.html is out of date — run: python tools/build.py", file=sys.stderr)
            return 1
        print("index.html is up to date.")
        return 0

    if built == page:
        print("index.html already up to date.")
        return 0

    PAGE.write_text(built, encoding="utf-8")
    print(f"rendered index.html from {DATA.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
