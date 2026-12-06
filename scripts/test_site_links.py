"""Every internal link in the built site, resolved against the built tree.

    python3 scripts/build_site.py && python3 scripts/test_site_links.py

A broken link is invisible until someone taps it, and the site is assembled from four folders by a
script - so the links that break are the ones a build step was supposed to rewrite. This walks what
was actually built, not what is in the source.

Resolve relative to the page, not to the site root: every link inside /app/ is written relative to
the page that holds it, and resolving from the root reports 266 false breaks.
"""
from __future__ import annotations

import pathlib
import re
import sys

SITE = pathlib.Path("site")

SKIP = ("http", "mailto:", "tel:", "#", "javascript:", "data:")


def main() -> int:
    if not SITE.exists():
        print("  build the site first: python3 scripts/build_site.py")
        return 2

    site = SITE.resolve()
    broken: list[str] = []
    checked = 0

    for page in sorted(site.rglob("*.html")):
        rel = page.relative_to(site)

        for link in set(re.findall(r'(?:href|src)="([^"]+)"', page.read_text(encoding="utf-8"))):
            if link.startswith(SKIP):
                continue

            clean = link.split("#")[0].split("?")[0]
            if not clean:
                continue

            target = (site / clean.lstrip("/")) if clean.startswith("/") else (page.parent / clean)
            target = pathlib.Path(*target.parts)  # collapse ..

            candidates = [target] if target.suffix else [target / "index.html", target.with_suffix(".html")]

            checked += 1

            if not any(candidate.exists() for candidate in candidates):
                broken.append(f"{rel} -> {link}")

    print(f"  {checked} internal links checked")

    for line in broken[:20]:
        print(f"    broken: {line}")

    print(f"\n  {len(broken)} broken")
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main())
