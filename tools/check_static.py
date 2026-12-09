#!/usr/bin/env python3
"""
check_static.py - guard the promise that the portfolio is readable with no JS.

Every project, repository link, bullet summary, skill and contact channel must
exist in index.html itself, before any script runs. Run this before pushing:

    python tools/check_static.py

Exit code 0 = all good. Any problem prints a FAIL line and exits 1.
"""

from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "index.html"
DATA = ROOT / "data" / "site.json"

problems: list[str] = []
notes: list[str] = []


def fail(msg: str) -> None:
    problems.append(msg)


def check(ok: bool, msg: str) -> None:
    if not ok:
        fail(msg)


def text_of(fragment: str) -> str:
    """Visible text of an HTML fragment (tags stripped, entities decoded)."""
    return html.unescape(re.sub(r"<[^>]+>", " ", fragment))


def main() -> int:
    if not PAGE.exists():
        print("FAIL: index.html is missing", file=sys.stderr)
        return 1

    page = PAGE.read_text(encoding="utf-8")
    try:
        site = json.loads(DATA.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"FAIL: could not read data/site.json: {exc}", file=sys.stderr)
        return 1

    projects = site.get("projects", [])

    # ---- 1. every project is a real card in the HTML -----------------------
    cards = re.findall(r'<article class="quest[^"]*"[^>]*>(.*?)</article>', page, re.S)
    check(
        len(cards) == len(projects),
        f"expected {len(projects)} quest cards in index.html, found {len(cards)}",
    )
    cards_text = re.sub(r"\s+", " ", text_of(" ".join(cards)))
    for p in projects:
        check(p["title"] in cards_text, f"project title missing from HTML: {p['title']}")

    # ---- 2. summaries are bullet lists, not JS-only data -------------------
    for p in projects:
        for bullet in p.get("summary", []):
            # {braced} runs become .spec spans; compare the visible text
            plain = bullet.replace("{", "").replace("}", "")
            check(
                plain in cards_text,
                f"summary bullet missing from HTML ({p['title']}): {plain[:60]}",
            )
    check(
        page.count('class="quest__summary"') == sum(
            1 for p in projects if p.get("summary")
        ),
        "quest summaries do not match data/site.json",
    )
    check(
        "{" not in cards_text and "}" not in cards_text,
        "a summary bullet contains an unmatched brace, which would show as literal text",
    )

    # ---- 3. repository links are anchors with readable text ----------------
    for p in projects:
        for link in p.get("links", []):
            url = link["url"]
            check(
                f'href="{url}"' in page,
                f"repository link missing from HTML: {url}",
            )
    repo_links = re.findall(r'<a[^>]+class="[^"]*px-btn--repo[^"]*"[^>]*href="([^"]+)"', page)
    check(
        len(repo_links) == sum(len(p.get("links", [])) for p in projects),
        f"expected {sum(len(p.get('links', [])) for p in projects)} repo buttons, found {len(repo_links)}",
    )
    for url in repo_links:
        check("github.com/" in url, f"repo button is not a GitHub URL: {url}")

    # ---- 4. no empty grids ------------------------------------------------
    for marker, name in (
        ("stats", "attributes"),
        ("quests", "quest log"),
        ("cutscenes", "cutscenes"),
        ("inventory", "inventory"),
        ("links", "contact links"),
    ):
        m = re.search(
            r"<!-- build:%s:start -->(.*?)<!-- build:%s:end -->" % (marker, marker),
            page,
            re.S,
        )
        check(m is not None, f"build block '{marker}' not found")
        if m:
            check(
                len(text_of(m.group(1)).strip()) > 0,
                f"#{marker} ({name}) is empty in the raw HTML",
            )

    # ---- 5. the hero sentence is text, not only a data attribute ----------
    m = re.search(r'<p[^>]+id="heroText"[^>]*>(.*?)</p>', page, re.S)
    check(m is not None, "hero paragraph #heroText missing")
    if m:
        check(
            len(text_of(m.group(1)).strip()) > 80,
            "hero paragraph is empty in the raw HTML (text only in data-text)",
        )

    # ---- 6. no "needs JavaScript" wall -----------------------------------
    check(
        "needs JavaScript" not in page,
        "<noscript> still tells visitors the content needs JavaScript",
    )

    # ---- 7. preview assets resolve ---------------------------------------
    og = re.search(r'<meta property="og:image" content="([^"]+)"', page)
    check(og is not None, "og:image meta tag missing")
    if og:
        rel = og.group(1).replace("https://pingpong74.github.io/portfolio/", "")
        check((ROOT / rel).exists(), f"og:image file does not exist: {rel}")
        notes.append(f"og:image -> {rel}")

    canonical = re.search(r'<link rel="canonical" href="([^"]+)"', page)
    check(canonical is not None, "canonical link missing")

    # ---- 8. JSON-LD parses and lists every project -----------------------
    m = re.search(
        r'<script type="application/ld\+json">(.*?)</script>', page, re.S
    )
    check(m is not None, "JSON-LD block missing")
    if m:
        try:
            ld = json.loads(m.group(1))
            listed = {
                item["item"]["name"]
                for item in ld["@graph"][1]["itemListElement"]
            }
            for p in projects:
                check(
                    p["title"] in listed,
                    f"project missing from JSON-LD ItemList: {p['title']}",
                )
            notes.append(f"JSON-LD lists {len(listed)} projects")
        except (json.JSONDecodeError, KeyError, IndexError) as exc:
            fail(f"JSON-LD is not valid/schema-shaped: {exc}")

    # ---- 9. build markers still present ---------------------------------
    for name in ("stats", "quests", "cutscenes", "inventory", "links", "jsonld"):
        check(
            f"<!-- build:{name}:start -->" in page
            and f"<!-- build:{name}:end -->" in page,
            f"build markers for '{name}' are missing (tools/build.py cannot run)",
        )

    # ---- 10. content must never be hidden waiting for JavaScript --------
    css = (ROOT / "css" / "style.css").read_text(encoding="utf-8")
    for bad in ("html.js .reveal{", "reveal--waiting"):
        check(
            bad not in css,
            f"css/style.css still hides content until JS runs ({bad}) — a stale "
            "cache or a script error would blank the quest log and cutscenes",
        )
    check(
        ".reveal{ opacity:1; transform:none; }" in css,
        "css/style.css has no visible-by-default .reveal rule",
    )
    # the inline guard in index.html outranks any stylesheet, cached or not
    check(
        ".inv__item, .reveal { opacity: 1 !important; transform: none !important; }" in page,
        "index.html is missing its inline visibility guard for quest/cutscene cards",
    )
    for cls in ("quest reveal", "cutscene reveal", "inv__item reveal"):
        check(
            cls not in page,
            f'content still carries the "{cls}" class pair — '
            "remove the reveal class from tools/build.py",
        )
    check(
        "stat.is-in" not in css,
        "css/style.css still zeroes stat bars until a reveal class arrives",
    )

    # ---- report ----------------------------------------------------------
    for n in notes:
        print(f"  - {n}")
    if problems:
        for p in problems:
            print(f"FAIL: {p}", file=sys.stderr)
        print(f"\n{len(problems)} problem(s).", file=sys.stderr)
        return 1

    print(
        f"STATIC_OK - {len(projects)} project cards, "
        f"{sum(len(p.get('summary', [])) for p in projects)} bullets, "
        f"{len(repo_links)} repo links, all in the raw HTML."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

