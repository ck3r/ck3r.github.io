"""Write the site's page list into every page, and the sitemap.

The bar's menu (assets/nav.js) is built from a hidden list of plain links
that every page carries between these two markers:

    <!-- site-pages ... -->
    <!-- /site-pages -->

SITE below is the one place that list is kept. After adding or renaming a
page, run from the repo root:

    python _tools/site_pages.py

Pass --check to only report pages whose list is out of date (exit 1).
Folders starting with "_" are not published by GitHub Pages.
"""

import pathlib
import re
import sys
from html import escape

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORIGIN = "https://ck3r.dev"

# (href, label, flags, children); None is a rule.
# flags: "aside" = a part of another page; "ext" = another site (opens with ↗)
SITE = [
    ("/", "INDEX", "", None),
    ("/#index", "APPS", "aside", [
        ("https://dot-da.sh/", "DOT-DA.SH", "ext", None),
        ("https://wxr.fm/", "WXR.FM", "ext", None),
    ]),
    ("/contact/", "CONTACT", "", None),
    None,
    ("/elements/", "ELEMENTS", "", None),
    None,
    ("/support/", "SUPPORT", "", None),
    ("/privacy/", "PRIVACY", "", None),
    None,
    ("https://github.com/ck3r/ck3r.github.io", "SOURCE", "ext", None),
]


def item(row):
    if row is None:
        return '<li class="rule" role="separator"></li>'
    href, label, flags, children = row
    attrs = "".join(f" data-{f}" for f in flags.split())
    inner = f'<a href="{escape(href)}">{escape(label)}</a>'
    if children:
        inner += "<ul>" + "".join(item(c) for c in children) + "</ul>"
    return f"<li{attrs}>{inner}</li>"


def block(indent):
    lines = [
        f"{indent}<!-- site-pages: every page as a plain link, for readers with no script and for search engines. "
        "The bar's menu opens this list (assets/nav.js). Written by _tools/site_pages.py: don't edit by hand -->",
        f'{indent}<ul id="site-pages" hidden>',
        *(f"{indent}  {item(r)}" for r in SITE),
        f"{indent}</ul>",
        f"{indent}<!-- /site-pages -->",
    ]
    return "\n".join(lines)


MARKED = re.compile(r"^([ \t]*)<!-- site-pages\b.*?<!-- /site-pages -->", re.S | re.M)


def sitemap():
    pages = [r[0] for r in SITE if r and not r[2]]
    urls = "\n".join(f"  <url><loc>{ORIGIN}{p}</loc></url>" for p in pages)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{urls}\n</urlset>\n")


def main():
    check = "--check" in sys.argv
    stale = []
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT)
        if any(part.startswith(("_", ".")) for part in rel.parts[:-1]):
            continue
        text = path.read_text(encoding="utf-8")
        new = MARKED.sub(lambda m: block(m.group(1)), text)
        if new != text:
            stale.append(str(rel))
            if not check:
                path.write_text(new, encoding="utf-8", newline="\n")
    sm = ROOT / "sitemap.xml"
    if not sm.exists() or sm.read_text(encoding="utf-8") != sitemap():
        stale.append("sitemap.xml")
        if not check:
            sm.write_text(sitemap(), encoding="utf-8", newline="\n")
    verb = "out of date" if check else "updated"
    print(f"{verb}: {', '.join(stale)}" if stale else "all pages up to date")
    return 1 if check and stale else 0


if __name__ == "__main__":
    sys.exit(main())
