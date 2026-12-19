"""Write the site's page list into every page, the sitemap, and each page's description.

The bar's menu (assets/nav.js) is built from a hidden list of plain links
that every page carries between these two markers:

    <!-- site-pages ... -->
    <!-- /site-pages -->

SITE below is the one place that list is kept. After adding or renaming a
page, run from the repo root:

    python _tools/site_pages.py

Each page in the sitemap is also described by its lede: the first
<p class="lede"> inside <main> is copied into <meta name="description"> and
<meta property="og:description">, so the two never drift. Ledes name the
thing they're about in the first sentence and stay under ~155 characters,
so they read alone in a search result or a link preview.

Pass --check to only report pages whose list is out of date (exit 1).
Folders starting with "_" are not published by GitHub Pages.
"""

import pathlib
import re
import sys
from html import escape, unescape

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORIGIN = "https://ck3r.dev"

# (href, label, flags, children); None is a rule.
# flags: "aside" = a part of another page; "ext" = another site (opens with ↗)
SITE = [
    ("/", "INDEX", "", None),
    ("/#index", "APPS", "aside", [
        ("https://dot-da.sh/", "DOT-DA.SH", "ext", None),
        ("https://wxr.fm/", "WXR.FM", "ext", None),
        ("https://iamwork.ing/", "IAMWORK.ING", "ext", None),
    ]),
    ("/contact/", "CONTACT", "", None),
    None,
    ("/elements/", "ELEMENTS", "", None),
    None,
    ("/now/", "NOW", "", None),
    ("/uses/", "USES", "", None),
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


LEDE_MAX = 155
MAIN = re.compile(r"<main\b[^>]*>(.*?)</main>", re.S)
LEDE = re.compile(r'<p class="lede"[^>]*>(.*?)</p>', re.S)
META = {
    "description": re.compile(r'(<meta name="description" content=")[^"]*(">)'),
    "og:description": re.compile(r'(<meta property="og:description" content=")[^"]*(">)'),
}


def url_of(rel):
    """index.html -> /, privacy/index.html -> /privacy/"""
    parts = list(rel.parts)
    if parts[-1] == "index.html":
        parts = parts[:-1]
        return "/" + "".join(f"{p}/" for p in parts)
    return "/" + "/".join(parts)


def lede_of(text):
    main = MAIN.search(text)
    m = main and LEDE.search(main.group(1))
    if not m:
        return None
    plain = unescape(re.sub(r"<[^>]+>", "", m.group(1)))
    return " ".join(plain.split())


def describe(rel, text, warn):
    """the page's meta descriptions, written from its lede"""
    lede = lede_of(text)
    if lede is None:
        warn(f"{rel}: in the sitemap but has no lede")
        return text
    if len(lede) > LEDE_MAX:
        warn(f"{rel}: lede is {len(lede)} characters (keep it under ~{LEDE_MAX})")
    for name, rx in META.items():
        if not rx.search(text):
            warn(f"{rel}: no {name} meta tag to write the lede into")
            continue
        text = rx.sub(lambda m: m.group(1) + escape(lede, quote=False).replace('"', "&quot;") + m.group(2), text, count=1)
    return text


def sitemap():
    pages = [r[0] for r in SITE if r and not r[2]]
    urls = "\n".join(f"  <url><loc>{ORIGIN}{p}</loc></url>" for p in pages)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{urls}\n</urlset>\n")


def main():
    check = "--check" in sys.argv
    stale, warnings = [], []
    listed = {r[0] for r in SITE if r and not r[2]}
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT)
        if any(part.startswith(("_", ".")) for part in rel.parts[:-1]):
            continue
        text = path.read_text(encoding="utf-8")
        new = MARKED.sub(lambda m: block(m.group(1)), text)
        if url_of(rel) in listed:
            new = describe(rel.as_posix(), new, warnings.append)
        if new != text:
            stale.append(str(rel))
            if not check:
                path.write_text(new, encoding="utf-8", newline="\n")
    sm = ROOT / "sitemap.xml"
    if not sm.exists() or sm.read_text(encoding="utf-8") != sitemap():
        stale.append("sitemap.xml")
        if not check:
            sm.write_text(sitemap(), encoding="utf-8", newline="\n")
    for w in warnings:
        print(f"warning: {w}")
    verb = "out of date" if check else "updated"
    print(f"{verb}: {', '.join(stale)}" if stale else "all pages up to date")
    return 1 if check and stale else 0


if __name__ == "__main__":
    sys.exit(main())
