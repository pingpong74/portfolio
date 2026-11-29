"""Validate the ASCII sprite grids in js/pixelart.js (row widths + preview)."""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = root.joinpath("js", "pixelart.js").read_text(encoding="utf-8")

block = src.split("var SPRITES = {", 1)[1].split("};", 1)[0]
pairs = re.findall(r"(\w+)\s*:\s*\[(.*?)\]", block, re.S)

ok = True
for name, body in pairs:
    rows = re.findall(r"'([^']*)'", body)
    if not rows:
        continue
    widths = {len(r) for r in rows}
    status = "ok " if len(widths) == 1 else "BAD"
    if len(widths) != 1:
        ok = False
        print(f"[{status}] {name}: widths={sorted(widths)}")
        for i, r in enumerate(rows):
            if len(r) != max(widths):
                print(f"      row {i:2d} ({len(r):2d}): {r}")
    else:
        print(f"[{status}] {name}: {len(rows[0])}x{len(rows)}")

# pretty preview of each sprite
print("\n---- preview ----")
for name, body in pairs:
    rows = re.findall(r"'([^']*)'", body)
    if not rows:
        continue
    w = max(len(r) for r in rows)
    print(f"\n{name} ({w}x{len(rows)})")
    print("+" + "-" * w + "+")
    for r in rows:
        print("|" + r.ljust(w) + "|")
    print("+" + "-" * w + "+")

sys.exit(0 if ok else 1)
