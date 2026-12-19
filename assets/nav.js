/*
 * The site's navigation, in three layouts. Which one is the reader's
 * choice, kept in local storage ("nav"), set on <html data-nav> by each
 * page's head before it paints, and picked in the footer:
 *
 *   bar   the address as a trail along the top (ported from dot-da.sh):
 *           CK3R.DEV / INDEX ⌄ / # contact ⌄   ╷╷│╷            share  ON
 *         the last crumb, where you are, opens the whole site; the # crumb
 *         follows the scroll and opens the page's sections; the ticks are
 *         where you are on the page.
 *   tree  a left column like a terminal's `tree`: the whole site, folders
 *         opening in place, this page's sections under it, .. to go up.
 *         On a phone it is the bar.
 *   rain  the trail falls down a 40px rail, one letter a line; a crumb
 *         opens its row sideways, past the rail.
 *
 * The page writes everything as plain links first, so it all works with
 * no script:
 *   - the trail:   header .crumbs ol (data-crumb="here" on where you are)
 *   - the site:    #site-pages, a hidden list of every page; a nested
 *                  <ul> makes a folder. data-aside marks a part of another
 *                  page (CONTACT is the home page's), data-ext a site of
 *                  its own (opens with ↗). Written by _tools/site_pages.py.
 * A page in sections (main section[id] > h2[data-topic]) gets them in
 * every layout; each heading gets a # on hover that copies a link to it.
 */

const svg = (cls, box, d) => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${d}</svg>`;
const STROKE = `fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
const CHEV = svg("crumb-chev", "0 0 12 8", `<path d="M1.5 1.8 6 6.2l4.5-4.4" ${STROKE}/>`);   /* ⌄ */
const SUB = svg("crumb-sub", "0 0 8 12", `<path d="M2 1.5 6.2 6 2 10.5" ${STROKE}/>`);         /* › */

/* every place has an icon; filled shapes, or a 1.5 line (fill="none") */
const ICON = {
  home: `<path d="M3 2h1v12H3zM5 2h2v12H5zM8 2h1v12H8zM11 2h2v12h-2z" fill="currentColor"/>`,
  INDEX: `<path d="M2 3h2v2H2zM6 3.5h8v1H6zM2 7h2v2H2zM6 7.5h8v1H6zM2 11h2v2H2zM6 11.5h8v1H6z" fill="currentColor"/>`,
  APPS: `<path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" fill="currentColor"/>`,
  "DOT-DA.SH": `<circle cx="4" cy="8" r="2" fill="currentColor"/><path d="M8 7h7v2H8z" fill="currentColor"/>`,
  "WXR.FM": `<path d="M1 8c2-4 3-4 5 0s3 4 5 0 3-4 4 0" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  "IAMWORK.ING": `<circle cx="8" cy="5.5" r="3.5" fill="currentColor"/><path d="M8 9v5M5 14h6" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  CONTACT: `<path d="M2 4h12v8H2z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m2 4 6 5 6-5" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  ELEMENTS: `<path d="M2 2h3v12H2zM11 2h3v12h-3zM6 8h4v6H6z" fill="currentColor"/>`,
  NOW: `<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  USES: `<path d="M2 12.5 8.5 6M10 2.5a3.5 3.5 0 1 0 3.5 3.5l-2 .5-1.5-1.5.5-2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`,
  SUPPORT: `<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  PRIVACY: `<path d="M3 7h10v7H3z" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  SOURCE: `<path d="M6 4 2 8l4 4M10 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  page: `<path d="M4 2h5.5L12 4.5V14H4z" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
};
ICON.ALL = ICON.APPS;
const ico = label => svg("ico", "0 0 16 16", ICON[label] ?? ICON.page);

const NARROW = matchMedia("(max-width: 399.98px)");   /* the bar: the name becomes the mark */
const WIDE = matchMedia("(min-width: 720px)");        /* room for the tree's column */
const LAYOUTS = ["bar", "tree", "rain"];
const root = document.documentElement;

const here = () => location.pathname.replace(/index\.html$/, "");
const page = href => href.split("#")[0];

/* props are properties, except role and aria-*, which are attributes */
function make(tag, props = {}, html = "") {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "role" || k.startsWith("aria-")) e.setAttribute(k, v); else e[k] = v;
  }
  if (html) e.innerHTML = html;
  return e;
}
const attrs = (el, a) => { for (const [k, v] of Object.entries(a)) el.setAttribute(k, v); return el; };
/* a side column goes first on the page, after the skip link */
const atStart = el => {
  const skip = document.querySelector("body > .skip");
  if (skip) skip.after(el); else document.body.prepend(el);
};
const nameOf = label => make("span", { className: "name", textContent: label });

/* ---------- the site, read from the page's own hidden list ---------- */

/* a row: { href, label, aside, ext, under: rows | null } ; null is a rule */
function readList(ul) {
  return [...ul.children].map(li => {
    if (li.classList.contains("rule")) return null;
    const a = li.querySelector(":scope > a");
    if (!a) return null;
    const sub = li.querySelector(":scope > ul");
    return {
      href: a.getAttribute("href"),
      label: a.textContent,
      aside: li.hasAttribute("data-aside"),
      ext: li.hasAttribute("data-ext"),
      under: sub ? readList(sub) : null,
    };
  });
}

const SITE = () => {
  const ul = document.getElementById("site-pages");
  return ul ? readList(ul) : [];
};

const isPage = (row, current) => !row.ext && !row.aside && page(row.href) === current;

/* a row is, or holds, the page you're on */
function holds(row, current) {
  if (isPage(row, current)) return true;
  return !!row.under?.some(r => r && holds(r, current));
}

/* a folder's own rows: ALL (its own page) first */
const inside = row => [{ href: row.href, label: "ALL", aside: row.aside }, ...row.under];

/* where you are, by name: the trail's last crumb */
const hereName = () => document.querySelector("header .crumbs li.here")?.textContent.trim() || "HERE";

/* ---------- sections, and which one you're reading ---------- */

function sectionsOf() {
  const list = [...document.querySelectorAll("main section[id] > h2[data-topic]")]
    .map(h => ({ id: h.parentElement.id, name: h.dataset.topic, el: h.parentElement, h }));
  return list.length >= 2 ? list : [];
}

const linkTo = id => location.href.replace(/#.*$/, "") + (id ? `#${id}` : "");
const SECTIONS = sectionsOf();
let reading;                       /* the section, or null above the first */
const readers = [];

/* cb(section | null) now and on each change */
function onReading(cb) { readers.push(cb); if (reading !== undefined) cb(reading); }

function follow() {
  const bar = document.querySelector("header.top");
  const line = Math.max(0, bar?.getBoundingClientRect().bottom ?? 0) + 24;
  let now = null;
  for (const s of SECTIONS) if (s.el.getBoundingClientRect().top <= line) now = s;
  if (scrollY > 0 && innerHeight + scrollY >= root.scrollHeight - 2) now = SECTIONS.at(-1);
  if (now === reading) return;
  reading = now;
  for (const cb of readers) cb(now);
}

function followSections() {
  if (!SECTIONS.length) return;
  let queued = false;
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; follow(); }); } }, { passive: true });
  addEventListener("hashchange", () => requestAnimationFrame(follow));
  addEventListener("resize", follow);
  follow();

  /* by each section's heading, on hover: a # that copies its link */
  for (const s of SECTIONS) {
    const a = make("a", { className: "anchor", href: `#${s.id}`, textContent: "#", title: "copy a link to this section" });
    a.setAttribute("aria-label", `copy a link to ${s.name}`);
    a.addEventListener("click", async e => {
      e.preventDefault();
      history.replaceState(null, "", `#${s.id}`);
      try { await navigator.clipboard.writeText(linkTo(s.id)); a.textContent = "copied"; } catch { a.textContent = "#"; }
      clearTimeout(a.back);
      a.back = setTimeout(() => { a.textContent = "#"; }, 1200);
    });
    s.h.prepend(a);
  }
}

/* ---------- read time: shown by the ladder, only on a page that scrolls ---------- */

const WPM = 230;
/* words at WPM, and a little longer for each picture or block of code */
const minutesIn = el => el
  ? (el.innerText || "").split(/\s+/).filter(Boolean).length / WPM + el.querySelectorAll("img, figure, pre").length * 0.2
  : 0;
let total;                          /* counted once, when a ladder first asks */
const clocks = [];                  /* one per ladder: bar, tree, rain */

function readLeft() {
  const room = root.scrollHeight - innerHeight;
  const scrolls = room > 1;
  const done = scrolls ? Math.min(1, Math.max(0, scrollY / room)) : 0;
  const left = total * (1 - done);
  let long, short;
  if (scrollY <= 0) { long = `~${Math.max(1, Math.round(total))} min`; short = `${Math.max(1, Math.round(total))}m`; }
  else if (done >= 0.995) { long = "end"; short = "end"; }
  else if (left < 1) { long = "<1 min left"; short = "<1m"; }
  else { long = `~${Math.ceil(left)} min left`; short = `${Math.ceil(left)}m`; }
  for (const c of clocks) {
    c.hidden = !scrolls;
    c.querySelector(".rt-long").textContent = long;
    c.querySelector(".rt-short").textContent = short;
  }
}

function readClock() {
  if (total === undefined) {
    total = minutesIn(document.querySelector("main"));
    let queued = false;
    const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; readLeft(); }); } };
    addEventListener("scroll", later, { passive: true });
    addEventListener("resize", later);
    new ResizeObserver(later).observe(document.body);   /* the page grows or the phone turns */
  }
  const p = make("p", { className: "readtime", title: "reading time, at about 230 words a minute" });
  p.append(make("span", { className: "rt-long" }), make("span", { className: "rt-short", "aria-hidden": "true" }));
  clocks.push(p);
  requestAnimationFrame(readLeft);
  return p;
}

/* the position ladder: a tick for the top, then one a section; yours is long */
function ladder() {
  const nav = make("nav", { className: "ladder" });
  nav.setAttribute("aria-label", "where you are on this page");
  const ol = make("ol", { className: "ticks" });
  const clock = readClock();
  for (const s of [{ id: "", name: "top" }, ...SECTIONS]) {
    const m = s.el ? Math.max(1, Math.round(minutesIn(s.el))) : 0;
    const a = make("a", { href: s.id ? `#${s.id}` : "#", title: s.id ? `${s.name} · ${m} min` : `top · ~${Math.max(1, Math.round(total))} min to read` });
    a.dataset.sec = s.id;
    a.append(make("span", { className: "visually-hidden", textContent: s.name }));
    if (!s.id) a.addEventListener("click", e => { e.preventDefault(); history.replaceState(null, "", location.pathname); scrollTo({ top: 0, behavior: "smooth" }); });
    ol.appendChild(make("li")).append(a);
  }
  nav.append(ol, clock);
  onReading(now => {
    for (const a of ol.querySelectorAll("a")) {
      if (a.dataset.sec === (now ? now.id : "")) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  });
  return nav;
}

/* ---------- one menu, for the bar's crumbs and for share ---------- */

let menu, opener;

function close({ focus = false } = {}) {
  if (!opener) return;
  opener.setAttribute("aria-expanded", "false");
  menu.hidden = true;
  delete opener.closest("header")?.dataset.open;
  if (focus) opener.focus();
  opener = null;
}

function open(button, fill) {
  if (opener === button) { close(); return; }
  close();
  menu.textContent = "";
  fill(menu);
  opener = button;
  button.setAttribute("aria-expanded", "true");
  place(button);
  (menu.querySelector("[aria-current]") ?? menu.querySelector("a, button"))?.focus({ preventScroll: true });
}

/* In the bar, the menu hangs from the bar's line: a crumb's menu with its
   name straight under the gap the crumb's name left, share's at the right.
   Opened from a side column, it floats beside the button. */
function place(button) {
  const bar = button.closest("header");
  menu.hidden = false;
  if (bar) {
    if (menu.parentElement !== bar) bar.append(menu);
    menu.classList.remove("float");
    bar.dataset.open = "";
    const b = bar.getBoundingClientRect();
    menu.style.top = `${Math.round(bar.offsetHeight - 1)}px`;
    menu.style.maxHeight = `${Math.round(innerHeight - b.bottom - 16)}px`;
    menu.style.left = "0px";
    let left;
    if (button.closest(".top-right")) left = button.getBoundingClientRect().right - b.left - menu.offsetWidth;
    else {
      const gap = (button.querySelector(".crumb-name:not(:empty):not([hidden])") ?? button).getBoundingClientRect();
      const to = (menu.querySelector("[aria-current] .name") ?? menu.querySelector(".name") ?? menu).getBoundingClientRect();
      left = gap.left - to.left;
    }
    menu.style.left = `${Math.round(Math.max(0, Math.min(left, b.width - menu.offsetWidth - 4)))}px`;
  } else {
    if (menu.parentElement !== document.body) document.body.append(menu);
    menu.classList.add("float");
    const r = button.getBoundingClientRect();
    menu.style.maxHeight = `${Math.round(innerHeight - 24)}px`;
    menu.style.left = `${Math.round(Math.min(r.right + 10, innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${Math.round(Math.max(8, Math.min(r.top, innerHeight - menu.offsetHeight - 12)))}px`;
  }
}

/* a list of pages with their icons; a folder opens in place */
function listOf(rows, current) {
  const ul = make("ul", { className: "crumb-list" });
  for (const row of rows) {
    if (!row) { ul.append(make("li", { className: "rule", role: "separator" })); continue; }
    const li = make("li");
    if (row.under) {
      const toggle = make("button", { type: "button", className: "sub-toggle" }, ico(row.label));
      toggle.append(nameOf(row.label));
      toggle.insertAdjacentHTML("beforeend", SUB);
      toggle.setAttribute("aria-expanded", "false");
      let sub = null;
      toggle.addEventListener("click", () => {
        sub ??= li.appendChild(Object.assign(listOf(inside(row), current), { hidden: true, className: "crumb-list sub" }));
        sub.hidden = !sub.hidden;
        toggle.setAttribute("aria-expanded", String(!sub.hidden));
      });
      li.append(toggle);
      if (holds(row, current)) toggle.click();
    } else {
      const a = make("a", { href: row.href }, ico(row.label));
      a.append(nameOf(row.label));
      if (row.ext) {
        a.append(make("span", { className: "peek", textContent: "↗" }));
        a.rel = "noopener";
      }
      if (isPage(row, current)) a.setAttribute("aria-current", "page");
      a.addEventListener("click", () => close());
      li.append(a);
    }
    ul.append(li);
  }
  return ul;
}

function crumbButton(label) {
  const b = make("button", { type: "button", className: "crumb" });
  attrs(b, { "aria-expanded": "false", "aria-haspopup": "true", "aria-controls": "crumb-menu" });
  b.append(...label);
  return b;
}

/* ---------- bar: the trail ---------- */

function wire(nav) {
  const list = nav.querySelector("ol");

  for (const el of [...list.querySelectorAll("[data-crumb]")]) {
    const kind = el.dataset.crumb;
    el.removeAttribute("data-crumb");
    if (kind === "here") {
      const name = el.textContent.trim();
      const b = crumbButton([...el.childNodes]);
      b.insertAdjacentHTML("beforeend", CHEV);
      b.setAttribute("aria-label", `${name}: all pages`);
      b.addEventListener("click", () => open(b, box => box.append(listOf(SITE(), here()))));
      el.append(b);
    } else {
      el.classList.add("crumb");
      el.dataset.href = el.getAttribute("href");
    }
  }
  sectionCrumb(list);

  const home = nav.querySelector(".home");
  if (home && !home.querySelector(".home-logo")) {
    home.insertAdjacentHTML("afterbegin", svg("home-logo", "0 0 16 16", ICON.home));
    home.setAttribute("aria-label", "ck3r.dev");
  }

  /* the fold: "…" after the name, holding the middle crumbs once they don't fit */
  const crumbs = [...list.children];
  const middle = crumbs.slice(1).filter(c => !c.classList.contains("here") && !c.classList.contains("section"));
  const fold = make("li", { className: "fold", hidden: true });
  if (middle.length) {
    const b = crumbButton(["…"]);
    b.setAttribute("aria-label", "more of the trail");
    b.addEventListener("click", () => open(b, box => box.append(listOf(
      crumbs.filter(c => c.classList.contains("folded")).map(c => {
        const x = c.querySelector(".crumb");
        return { href: x.dataset.href, label: x.textContent };
      }), null))));
    fold.append(b);
    crumbs[0].after(fold);
  }

  /* the ticks, in the bar's free space; they give way when the trail needs it */
  const ticks = SECTIONS.length ? ladder() : null;
  if (ticks) nav.after(ticks);

  /* fitted to the longest section name, so scrolling moves nothing */
  const cut = n => n && n.scrollWidth > n.clientWidth + 1;
  const heading = nav.querySelector("li.here .crumb-name"), section = nav.querySelector("li.section .crumb-name");
  const longest = SECTIONS.map(s => s.name).reduce((a, b) => (b.length > a.length ? b : a), "");
  const over = () => nav.scrollWidth > nav.clientWidth + 1;
  const short = () => over() || cut(heading) || cut(section);
  const fit = () => {
    if (!nav.offsetParent) return;   /* not showing: another layout */
    const showing = section && [section.textContent, section.hidden];
    if (section) { section.textContent = longest; section.hidden = false; }
    if (ticks) ticks.hidden = true;
    nav.classList.remove("tight", "squeezed");
    for (const c of middle) c.classList.remove("folded");
    fold.hidden = true;
    if (short()) {
      nav.classList.toggle("tight", NARROW.matches);
      for (const c of middle) {
        if (!short()) break;
        c.classList.add("folded");
        fold.hidden = false;
      }
      nav.classList.toggle("squeezed", over());
    }
    if (section) [section.textContent, section.hidden] = showing;
    if (ticks) { ticks.hidden = false; if (ticks.scrollWidth > ticks.clientWidth + 1) ticks.hidden = true; }
  };
  fit();
  new ResizeObserver(fit).observe(nav.closest("header"));
  document.fonts?.ready.then(fit);
}

function sectionCrumb(list) {
  if (!SECTIONS.length) return;
  const li = make("li", { className: "section" });
  const b = crumbButton([make("span", { className: "crumb-hash", textContent: "#" })]);
  const name = make("span", { className: "crumb-name" });
  b.append(name);
  b.insertAdjacentHTML("beforeend", CHEV);
  b.setAttribute("aria-label", "this page's sections");
  li.append(b);
  list.append(li);

  onReading(now => {
    name.textContent = now ? now.name : "";
    name.hidden = !now;
    b.setAttribute("aria-label", now ? `this page's sections: reading ${now.name}` : "this page's sections");
  });

  b.addEventListener("click", () => open(b, box => {
    box.append(make("p", { className: "crumb-menu-title", textContent: "on this page" }));
    const ul = make("ul", { className: "crumb-list" });
    for (const s of SECTIONS) {
      const a = make("a", { href: `#${s.id}`, className: "lower" });
      a.append(nameOf(s.name));
      if (s === reading) a.setAttribute("aria-current", "location");
      a.addEventListener("click", () => close());
      ul.appendChild(make("li")).append(a);
    }
    box.append(ul);
  }));
}

/* ---------- share: this page's link (or the section you're reading) ---------- */

/* text you selected on the page, as a link straight to it (#:~:text=) */
function quoted() {
  const sel = getSelection();
  const main = document.querySelector("main");
  if (!sel || sel.isCollapsed || !main?.contains(sel.anchorNode) || !main.contains(sel.focusNode)) return null;
  const text = sel.toString().replace(/\s+/g, " ").trim();
  if (text.length < 3) return null;
  const enc = s => encodeURIComponent(s).replace(/-/g, "%2D").replace(/,/g, "%2C");
  const words = text.split(" ");
  /* a long quote: its first and last few words, the browser finds what's between */
  const frag = words.length > 10 ? `${enc(words.slice(0, 4).join(" "))},${enc(words.slice(-4).join(" "))}` : enc(text);
  return { text, link: `${location.href.replace(/#.*$/, "")}#:~:text=${frag}` };
}

function addShare(right) {
  if (!right || right.querySelector(".share-toggle")) return;
  const b = make("button", { type: "button", className: "share-toggle", textContent: "share" });
  attrs(b, { "aria-expanded": "false", "aria-controls": "crumb-menu" });
  right.prepend(b);
  let quote = null;
  b.addEventListener("pointerdown", () => { quote = quoted(); });   /* before the click can move the selection */
  b.addEventListener("click", () => open(b, box => {
    quote ??= quoted();
    const link = linkTo(reading?.id);
    const ul = make("ul", { className: "crumb-list" });
    const note = make("p", { className: "crumb-note" });
    note.setAttribute("aria-live", "polite");
    const row = (label, peek, act) => {
      const x = make("button", { type: "button" });
      x.append(make("span", { textContent: label }));
      if (peek) x.append(make("span", { className: "peek", textContent: peek }));
      x.addEventListener("click", act);
      ul.appendChild(make("li")).append(x);
    };
    row("copy link", link.replace(/^https?:\/\//, ""), async () => {
      try { await navigator.clipboard.writeText(link); note.textContent = "copied"; } catch { note.textContent = "couldn't copy"; }
    });
    if (quote) {
      const q = quote;
      row("copy link to quote", `“${q.text.length > 28 ? q.text.slice(0, 27) + "…" : q.text}”`, async () => {
        try { await navigator.clipboard.writeText(q.link); note.textContent = "copied: opens at the quote"; } catch { note.textContent = "couldn't copy"; }
      });
    }
    if (navigator.share) row("share…", "", () => navigator.share({ title: document.title, url: link }).catch(() => { }));
    quote = null;
    box.append(ul, note);
  }));
}

/* ---------- tree: folder levels down a left column ---------- */

function buildTree() {
  const current = here(), site = SITE();
  const aside = attrs(make("aside", { className: "side tree-side" }), { "aria-label": "site" });
  let n = 0;
  const id = () => `tree-${++n}`;

  /* a button that shows and hides what it controls */
  const toggler = (b, target, open) => {
    attrs(b, { "aria-expanded": String(open), "aria-controls": target.id });
    target.hidden = !open;
    b.addEventListener("click", () => {
      const now = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(now));
      target.hidden = !now;
    });
  };

  const nav = attrs(make("nav", { className: "tree" }), { "aria-label": "all pages" });
  const top = make("ul", { id: id() });
  nav.append(top);

  const head = make("div", { className: "side-head" });
  head.append(make("a", { href: "/", className: "home", textContent: "CK3R.DEV" }));
  const rootTog = make("button", { type: "button", className: "tog root-tog" }, CHEV);
  rootTog.setAttribute("aria-label", "all pages");
  head.append(rootTog);

  /* this page's sections, under it: # and the one you're reading; open, a title */
  const sectionsRow = () => {
    const ul = make("ul"), li = make("li");
    const b = make("button", { type: "button", className: "row-btn" });
    b.innerHTML = `<span class="hash">#</span><span class="now lower"></span><span class="row-title">on this page</span>${SUB}<span class="visually-hidden">this page's sections</span>`;
    const secs = make("ul", { id: id() });
    for (const s of SECTIONS) {
      const a = make("a", { href: `#${s.id}`, className: "lower" });
      a.dataset.sec = s.id;
      a.append(nameOf(s.name));
      secs.appendChild(make("li")).append(a);
    }
    toggler(b, secs, false);
    li.append(b, secs);
    ul.append(li);
    onReading(now => {
      b.querySelector(".now").textContent = now ? now.name : "";
      for (const a of secs.querySelectorAll("a")) {
        if (now && a.dataset.sec === now.id) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    });
    return ul;
  };

  const link = (row, current) => {
    const a = make("a", { href: row.href }, ico(row.label));
    a.append(nameOf(row.label));
    if (row.ext) { a.rel = "noopener"; a.append(make("span", { className: "peek", textContent: "↗" })); }
    if (isPage(row, current)) a.setAttribute("aria-current", "page");
    return a;
  };

  const fill = (ul, rows) => {
    for (const row of rows) {
      if (!row) { ul.append(make("li", { className: "rule", role: "separator" })); continue; }
      const li = make("li");
      if (row.under) {
        const b = make("button", { type: "button", className: "row-btn" }, ico(row.label));
        b.append(nameOf(row.label));
        b.insertAdjacentHTML("beforeend", SUB);
        const sub = make("ul", { id: id() });
        fill(sub, inside(row));
        toggler(b, sub, holds(row, current));
        li.append(b, sub);
      } else {
        li.append(link(row, current));
        if (isPage(row, current) && SECTIONS.length) li.append(sectionsRow());
      }
      ul.append(li);
    }
  };

  /* a page the list doesn't name (the 404): where you are, first */
  if (!site.some(r => r && holds(r, current))) site.unshift({ href: current, label: hereName() });
  fill(top, site);

  /* .. : up a level, or nowhere at the top */
  const up = current.replace(/[^/]*\/?$/, "") || "/";
  const upLi = make("li");
  if (current === "/") upLi.append(make("span", { className: "up", title: "up a level: you're at the top", textContent: ".." }));
  else upLi.append(make("a", { href: up, className: "up", title: "up a level", textContent: ".." }));
  top.append(upLi);
  toggler(rootTog, top, true);

  aside.append(head, nav);
  if (SECTIONS.length) aside.append(ladder());
  aside.append(make("div", { className: "side-foot" }));
  atStart(aside);
  return aside;
}

/* ---------- rain: the trail falls down a rail ---------- */

function buildRain() {
  const current = here(), site = SITE();
  const side = attrs(make("aside", { className: "side rain-side" }), { "aria-label": "site" });
  const trail = attrs(make("nav", { className: "trail" }), { "aria-label": "where you are, and the rest of the site" });
  const slash = () => make("span", { className: "slash", "aria-hidden": "true" });
  const col = (tag, cls, label, extra = "") => {
    const el = make(tag, { className: `col ${cls}`.trim() }, (label ? ico(label) : "") + extra);
    return el;
  };
  const CHEV_R = svg("chev", "0 0 8 12", `<path d="M2 1.5 6.2 6 2 10.5" ${STROKE}/>`);    /* › closed, ‹ open */
  const CHEV_D = svg("chev down", "0 0 12 8", `<path d="M1.5 1.8 6 6.2l4.5-4.4" ${STROKE}/>`);   /* a folder opens downward: ⌄ */

  const home = col("a", "home", "home");
  home.href = "/";
  home.setAttribute("aria-label", "ck3r.dev");
  home.append(nameOf("CK3R.DEV"));
  trail.append(home, slash());

  /* the pages: closed, only where you are, and its › */
  const pages = make("div", { className: "crow r-pages" });
  pages.append(make("span", { className: "path", "aria-hidden": "true" }));
  const lvl = make("ul", { className: "lvl r-top", id: "rain-top" });
  pages.append(lvl);
  const bands = [];
  if (!site.some(r => r && holds(r, current))) site.unshift({ href: current, label: hereName() });
  for (const row of site) {
    if (!row) { lvl.append(make("li", { className: "gap", role: "separator" })); continue; }
    const li = make("li");
    if (row.under) {
      const band = attrs(make("div", { className: "band r-band", id: `rain-band-${bands.length}`, hidden: true }), { role: "group", "aria-label": row.label });
      const b = col("button", "folder", row.label);
      b.type = "button";
      b.append(nameOf(row.label));
      b.insertAdjacentHTML("beforeend", CHEV_D);
      attrs(b, { "aria-expanded": "false", "aria-controls": band.id });
      const nest = make("div", { className: "nest" });
      const shut = col("button", "nest-close", "", CHEV_R.replace('class="chev"', 'class="chev back"'));
      shut.type = "button";
      shut.setAttribute("aria-label", `close ${row.label}`);
      const sub = make("ul", { className: "lvl" });
      for (const r of inside(row)) if (r) sub.appendChild(make("li")).append(rainLink(r));
      nest.append(shut, sub);
      band.append(slash(), nest);
      bands.push({ b, band, shut });
      li.append(b);
    } else {
      li.append(rainLink(row));
      if (isPage(row, current)) {
        li.className = "on";
        const more = col("button", "more", "", CHEV_R + ico(row.label));
        more.type = "button";
        more.append(nameOf(row.label));
        attrs(more, { "aria-expanded": "false", "aria-controls": "rain-top", "aria-label": `${row.label}: all pages` });
        more.dataset.menu = "pages";
        li.append(more);
      }
    }
    lvl.append(li);
  }
  for (const { band } of bands) pages.append(band);
  trail.append(pages);

  function rainLink(row) {
    const a = col("a", "", row.label);
    a.href = row.href;
    a.append(nameOf(row.label));
    if (row.ext) { a.rel = "noopener"; a.append(make("span", { className: "peek", "aria-hidden": "true", textContent: "↗" })); }
    if (isPage(row, current)) attrs(a, { "aria-current": "page", "aria-label": row.label });
    return a;
  }

  /* the next level down: this page's sections */
  let secBtn = null;
  if (SECTIONS.length) {
    trail.append(slash());
    const band = make("div", { className: "crow band r-secs-band" });
    band.append(make("span", { className: "path", "aria-hidden": "true" }));
    secBtn = make("button", { type: "button", className: "col sec-btn" }, `<span class="hash">#</span><span class="now"></span>${CHEV_R}`);
    attrs(secBtn, { "aria-expanded": "false", "aria-controls": "rain-secs", "aria-label": "this page's sections" });
    secBtn.dataset.menu = "secs";
    const ul = make("ul", { className: "lvl r-secs", id: "rain-secs" });
    for (const s of SECTIONS) {
      const li = make("li");
      li.dataset.sec = s.id;
      const a = make("a", { href: `#${s.id}`, className: "col lower" });
      a.append(nameOf(s.name));
      ul.appendChild(li).append(a);
    }
    band.append(secBtn, make("span", { className: "row-title", "aria-hidden": "true", textContent: "on page" }), ul);
    trail.append(band);
    onReading(now => {
      secBtn.querySelector(".now").textContent = now ? now.name : "";
      secBtn.setAttribute("aria-label", now ? `this page's sections: reading ${now.name}` : "this page's sections");
      for (const li of ul.children) {
        const a = li.firstChild;
        if (now && li.dataset.sec === now.id) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      }
    });
  }

  side.append(trail);
  const ticks = SECTIONS.length ? ladder() : null;
  if (ticks) side.append(ticks);
  const foot = make("div", { className: "side-foot" });
  side.append(foot);
  atStart(side);

  /* ----- behaviour, as in the mockup ----- */
  let openRow = null, opened = null;

  /* the next level hangs under the column it belongs to */
  const hangUnder = (band, b) => {
    band.style.marginLeft = "0px";
    band.style.marginLeft = `${b.closest("li").offsetLeft - band.offsetLeft}px`;
  };

  /* the dotted path: beside the open folder, else beside where you are */
  const placePath = () => {
    if (!openRow) return;
    const at = openRow.querySelector('.col.folder[aria-expanded="true"]') || openRow.querySelector(".lvl .col[aria-current]");
    const line = openRow.querySelector(".path");
    line.hidden = !at;
    if (!at) return;
    const row = openRow.getBoundingClientRect();
    const extent = c => {
      const parts = [...c.children].filter(el => el.getClientRects().length);
      return { top: Math.min(...parts.map(el => el.getBoundingClientRect().top)), bottom: Math.max(...parts.map(el => el.getBoundingClientRect().bottom)) };
    };
    const name = at.querySelector(".name").getBoundingClientRect();
    let bottom = extent(at).bottom;
    const band = at.matches(".folder") && document.getElementById(at.getAttribute("aria-controls"));
    if (band && !band.hidden) for (const c of band.querySelectorAll(".lvl .col")) bottom = Math.max(bottom, extent(c).bottom);
    line.style.left = `${name.left - row.left - 4}px`;
    line.style.top = `${name.top - row.top}px`;
    line.style.height = `${bottom - name.top}px`;
  };

  const setFolder = (f, open) => {
    for (const x of bands) {
      const on = x === f && open;
      x.b.setAttribute("aria-expanded", String(on));
      x.band.hidden = !on;
      if (on) hangUnder(x.band, x.b);
    }
    placePath();
  };
  for (const f of bands) {
    f.b.addEventListener("click", () => setFolder(f, f.b.getAttribute("aria-expanded") !== "true"));
    f.shut.addEventListener("click", () => { setFolder(f, false); f.b.focus(); });
  }

  /* too long for the room above the ticks: a crumb folds to its icon, the
     section first, then the site, then the page. Names stay in the labels. */
  const foldable = [secBtn, home, side.querySelector(".more")].filter(Boolean);
  const shorten = () => {
    if (side.dataset.open) return;
    for (const el of foldable) { el.classList.remove("bare"); el.removeAttribute("title"); }
    if (!ticks) return;
    ticks.hidden = false;
    const clear = () => trail.getBoundingClientRect().bottom + side.scrollTop <= ticks.getBoundingClientRect().top - 14;
    for (const el of foldable) {
      if (clear()) break;
      el.classList.add("bare");
      el.title = el.getAttribute("aria-label");
    }
    ticks.hidden = !clear();   /* a screen too short even for that: no ticks */
  };
  const fit = () => {
    if (!side.offsetParent && getComputedStyle(side).position !== "fixed") return;
    if (getComputedStyle(side).display === "none") return;
    document.body.style.setProperty("--foot", `${foot.offsetHeight + 14}px`);
    shorten();
    if (!side.dataset.open) document.body.style.setProperty("--rail", `${side.offsetWidth}px`);
  };

  /* one row open at a time: INDEX › opens its row to the other pages, # › to the sections */
  const setRow = b => {
    if (opened) { opened.setAttribute("aria-expanded", "false"); opened.style.left = opened.style.top = ""; }
    if (openRow) openRow.classList.remove("open");
    opened = b;
    openRow = null;
    setFolder(null, false);
    if (!b) { delete side.dataset.open; fit(); return; }
    close();
    openRow = b.closest(".crow");
    /* the page's chevron stays exactly where it was */
    const pin = b.matches(".more") && b.querySelector(".chev").getBoundingClientRect();
    side.dataset.open = b.dataset.menu;
    b.setAttribute("aria-expanded", "true");
    openRow.classList.add("open");
    if (pin) {
      const now = b.querySelector(".chev").getBoundingClientRect(), cs = getComputedStyle(b);
      b.style.left = `${parseFloat(cs.left) + pin.left - now.left}px`;
      b.style.top = `${parseFloat(cs.top) + pin.top - now.top}px`;
    }
    placePath();
  };
  for (const b of side.querySelectorAll("[data-menu]")) b.addEventListener("click", () => setRow(opened === b ? null : b));
  document.addEventListener("pointerdown", e => { if (opened && !side.contains(e.target)) setRow(null); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && opened) { const b = opened; setRow(null); b.focus(); } });
  side.addEventListener("click", e => { if (e.target.closest("a")) setRow(null); });
  side.close = () => setRow(null);

  onReading(() => { placePath(); fit(); });
  addEventListener("resize", fit);
  new ResizeObserver(fit).observe(side);
  document.fonts?.ready.then(fit);
  side.fit = fit;
  return side;
}

/* ---------- the reader's choice of layout ---------- */

const built = {};
let controls;   /* .top-right: share and the switch, moved to whichever layout shows */

/* the layout that shows: the tree is the bar on a phone */
const showing = () => {
  const want = LAYOUTS.includes(root.dataset.nav) ? root.dataset.nav : "bar";
  return want === "tree" && !WIDE.matches ? "bar" : want;
};

function apply() {
  close();
  built.rain?.close?.();
  const now = showing();
  if (now === "tree") built.tree ??= buildTree();
  if (now === "rain") built.rain ??= buildRain();
  const home = now === "bar" ? document.querySelector("header.top") : built[now].querySelector(".side-foot");
  if (controls && controls.parentElement !== home) home.append(controls);
  requestAnimationFrame(() => { built.rain?.fit?.(); follow(); dispatchEvent(new Event("resize")); });
  for (const r of document.querySelectorAll(".nav-pick [role=radio]")) r.setAttribute("aria-checked", String(r.dataset.nav === root.dataset.nav));
}

function picker() {
  const fine = document.querySelector(".foot .fine");
  if (!fine) return;
  const span = attrs(make("span", { className: "nav-pick" }), { role: "radiogroup", "aria-label": "navigation layout" });
  span.append("nav: ");
  LAYOUTS.forEach((name, i) => {
    if (i) span.append(" · ");
    const b = attrs(make("button", { type: "button", textContent: name }), { role: "radio", "aria-checked": String(root.dataset.nav === name) });
    b.dataset.nav = name;
    b.addEventListener("click", () => {
      root.dataset.nav = name;
      try { localStorage.setItem("nav", name); } catch { }
      apply();
      b.focus();
    });
    span.append(b);
  });
  fine.append(span);
}

/* ---------- start ---------- */

function start() {
  const nav = document.querySelector("header .crumbs");
  if (!nav || nav.dataset.wired) return;
  nav.dataset.wired = "1";
  if (!LAYOUTS.includes(root.dataset.nav)) root.dataset.nav = "bar";
  const header = nav.closest("header");
  menu = make("div", { id: "crumb-menu", className: "crumb-menu", hidden: true });
  header.append(menu);
  controls = header.querySelector(".top-right");
  addShare(controls);
  followSections();
  wire(nav);
  picker();
  apply();
  WIDE.addEventListener("change", apply);

  document.addEventListener("pointerdown", e => { if (opener && !menu.contains(e.target) && !opener.contains(e.target)) close(); });
  document.addEventListener("keydown", e => { if (opener && e.key === "Escape") { e.stopPropagation(); close({ focus: true }); } }, true);
  document.addEventListener("focusout", e => { if (opener && e.relatedTarget && !menu.contains(e.relatedTarget) && !opener.contains(e.relatedTarget)) close(); });
  addEventListener("resize", () => opener && place(opener));
  addEventListener("scroll", () => { if (opener && !opener.closest("header")) close(); }, { passive: true });

  /* the bar stays; a rule under it once the page has moved */
  const stuck = () => header.classList.toggle("stuck", scrollY > 0);
  addEventListener("scroll", stuck, { passive: true });
  stuck();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
