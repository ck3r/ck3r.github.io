# ck3r.dev roadmap

Brainstorm log. Sections 1, 2 and 8 are built (2026-12-17); the rest is ideas. Lives in `_drafts/` because Jekyll
doesn't publish `_` folders. A `roadmap.md` at the repo root would be served
publicly, the same way `/README.md` is.

**Status:** 💭 idea · 🔍 needs research · 🧪 prototype exists · 🛠 building · ✅ shipped · 🅿️ parked

---

## Big picture

Most of these ideas fit into three groups that share code:

1. **Page furniture**, shown on every page: TL;DR, read time, ladder.
2. **Signals**, things the browser tells a page: preferences dash and digital footprint.
   Both need the same thing, one module that reads `matchMedia`, `navigator.*`, `screen.*`
   and so on. The difference is framing. Prefs: "what you told your browser, and what we
   do with it." Footprint: "what any site can see."
3. **Toys**: a cabinet of small, self-contained experiments. The prefs dash should
   control them, for example by turning off animated favicons.

Constraint behind all of it: [/privacy](../privacy/index.html) promises *no analytics, no
cookies, nothing collected*, and lists every localStorage key (`theme`, `nav`). Each new
key has to be added there, and nothing may leave the device.

---

## 1. TL;DR per page ✅

**Shipped 2026-12-17.** The five approved ledes are on the pages, and
`_tools/site_pages.py` copies each sitemap page's first `<main>` lede into
`description` and `og:description` (`--check` warns on a missing lede, one over 155
characters, or a missing meta tag). Elements' federated sentence is a `.lede-more`
paragraph. `llms.txt` is still hand-written. Notes as they were:

One or two sentences above the fold. The same text becomes the page description.

- **One source, many outputs:** TL;DR → `<meta name="description">`, `og:description`,
  and maybe the `llms.txt` entries. Today these are written by hand in each page and
  already drift apart (privacy's `og:description` is shorter than its `description`).
- A tool like `_tools/site_pages.py` could sync them: read `<p class="tldr">`, write the
  meta tags, and `--check` for drift. (Now reads `.lede`, see below.) That keeps the no-build-step rule, since the tool
  edits the HTML in place.
- **Decided 2026-12-16: promote the `.lede`.** `.lede` is a CSS class on the intro
  paragraph under each page's heading (`<p class="lede">`, styled in `site.css`). "Lede"
  is the newspaper term for a story's opening line. It becomes the TL;DR and the source
  of the meta description. There's no separate TL;DR element. In the sync tool, read
  `<p class="lede">` instead of `.tldr`.
- **How the ledes compare with the meta descriptions today:**

  | Page | Lede | Meta description | Gap |
  |---|---|---|---|
  | index | "Small tools for signals, codes, and the odd corners of the web." | adds *who* (ck3r, independent developer) and *dot-da.sh, wxr.fm* | the lede loses the name and the app names |
  | elements | "Element number is launch order. Dashed tiles have decayed…" | "Social media services as a periodic table: …" | the lede assumes you've seen the table, so it doesn't stand alone |
  | privacy | "No accounts, no cookies, no tracking scripts, no ads. Nothing sold or shared." | "What ck3r.dev and ck3r's apps do with your data: …" | close. The lede is punchier but doesn't name the site. |
  | support | "Something broken, confusing, or missing? Write, and a person will read it." | "Get help with ck3r's apps: dot-da.sh and wxr.fm. …" | the lede doesn't say which apps |
  | contact | **two** ledes ("Say hi…" and "One valid address…") | the h@ / +1-743 link | which one counts? |
  | 404 | "Nothing at this address. Not lost, just not found." | none | fine, a 404 doesn't need one |
  | register, resolve | none | none | utility pages, maybe skip |

- **The problem:** ledes are written to sit under a heading, but a description is read
  alone (search results, link previews). Two ways to handle it:
  - **A. Ledes must stand alone.** Rewrite the ledes that lean on context (elements,
    support, maybe index). The voice stays; only the missing nouns get added.
  - **B. The tool builds the description from the page title plus the lede**, e.g.
    "The Periodic Table of Social Media: Element number is launch order…". No rewrites,
    but the result may read awkwardly. 🔍 Try it on the real pages.
  - **Decided 2026-12-16: A, rewrite the ledes.** No title prefix from the tool.
- **Final ledes, all approved ✔** (not applied to the pages yet; character counts in brackets):

  | Page | Draft lede |
  |---|---|
  | index ✔ | "ck3r makes small tools for signals, codes, and the odd corners of the web, like dot-da.sh and wxr.fm." [101] |
  | elements ✔ | "Social media services as a periodic table. Element number is launch order, and dashed tiles have decayed: the service shut down." [128]. The federated/lanthanides sentence moves to a second paragraph under the lede. |
  | privacy ✔ | "ck3r.dev and ck3r's apps have no accounts, no cookies, no tracking scripts and no ads. Nothing sold or shared." [110] |
  | support ✔ | "Something broken, confusing, or missing in dot-da.sh or wxr.fm? Write to h@ck3r.dev, and a person will read it." [111] |
  | contact ✔ | "Say hi to ck3r at h@ck3r.dev. A person reads everything that comes in." [70]. The link builder stays out of the description (decided). It lives in the second section's lede. |

- **Writing rule for future ledes:** name the thing (site, app or subject) in the first
  sentence, stay under ~155 characters, keep the voice. Put explanation in a second
  paragraph.
- **Rules for the tool's `--check`:**
  - Use the first `.lede` inside `<main>`. Contact's second lede belongs to a section
    and is ignored.
  - Warn when a lede is over ~155 characters or missing on a page listed in the sitemap.
  - Warn when the description and `og:description` don't match.
  - Pages can opt out (404, register, resolve).
- Length: about 155 characters before search snippets truncate it. robots.txt allows
  crawling, so this matters. Social cards allow a bit more.
- Open: always visible, or a small `tl;dr` label? Skip it on short pages?

## 2. Estimated read time ✅

**Shipped 2026-12-17** in `nav.js` (`readClock`). Counted in the browser from `<main>`
(230 wpm, +12 s per img/figure/pre), not precomputed: no drift, and `pages.json` can
add it for the shell later. Shows beside the ladder in all three layouts: `~4 min` at
the top, `~3 min left` while scrolling, `end` at the bottom; `4m` upright on the rain
rail. Hidden when the page doesn't scroll (rechecked on resize via `ResizeObserver`).
Each tick's tooltip gives its section's minutes. Only pages with a ladder (2+
sections) get it, so elements has none. Notes as they were:

Placed near the ladder (`nav.js` → `ladder()`).

- Count words in `<main>` at runtime (about 230 wpm, plus time for code and figures) or
  precompute with the same tool as the TL;DR.
- **Ladder ideas:**
  - Show "~6 min" on the `top` tick.
  - Each tick's tooltip gives that section's minutes.
  - Live **"~3 min left"** that updates through the existing `onReading` hook, which
    fits the ladder's "yours is long" voice.
- **Decided 2026-12-16: show it only when the page scrolls**, that is, when content
  sits below the fold. It'll appear more often on phones than on desktop.
  - The check depends on the screen size, so it runs in the browser:
    `scrollHeight > innerHeight`. Rerun it on resize and on phone rotation
    (`ResizeObserver` on `<main>`), so it appears and disappears as the window changes.
  - The word count can still be computed ahead of time by the tool (in `pages.json` or a
    `data-words` attribute). Only the show/hide decision is live.
  - Put it where the ladder is on each nav style. On a phone that's the bottom-positioned
    ladder in rain.
- Ties in with the animated favicon idea: a reading-progress ring in the favicon.

## 3. Preferences dashboard 💭

One page that connects browser and device preferences to site settings.

- **What the browser reports:** `prefers-color-scheme`, `prefers-reduced-motion`,
  `prefers-contrast`, `forced-colors`, `prefers-reduced-transparency`, `inverted-colors`,
  `prefers-reduced-data` / Save-Data, `pointer`/`hover` (touch vs mouse),
  `navigator.languages`, time zone, root font size and zoom, GPC
  (`navigator.globalPrivacyControl`).
- **What the site keeps:** `theme` (lights ON/OFF), `nav` (bar/tree/rain), and later
  toy switches.
- Each row shows three things: *your device says X* → *the site does Y* → a
  **follow device / force on / force off** control.
- A single master **"calm mode"** switch: no animation, no favicon or title tricks,
  no cursor effects.
- 🔍 Sharing across ck3r sites (dot-da.sh, wxr.fm): they are different origins, so
  localStorage can't be shared. Options: an export/import string, or a `#prefs=` URL
  fragment. A fragment never reaches the server, so it stays within the privacy promise.
- Every new key has to be listed on /privacy.

## 4. Digital footprint page 💭 (v1 sample data → v2 show mine)

Shows what a browser or webpage can collect.

- **Leaning (2026-12-16): sample data that cites its sources, with no probing.** The
  page shows a made-up specimen visitor, not your own values. For each item:
  - **Sample value**, e.g. `hardwareConcurrency: 8`, `Accept-Language: en-US,en;q=0.9`
  - **Source:** the API, header or technique it comes from, linked to MDN or the spec
  - **Who can see it:** any script / the server only / only after a permission prompt /
    only with a fingerprinting trick
  - **How to limit it:** browser setting, extension, or "you can't"
  - This avoids the static-hosting problem with headers, because a server-side item is
    just labelled "server sees this". It keeps /privacy simple, because nothing is read.
  - Layout idea: a specimen sheet or field guide, a cousin of the elements page's
    periodic table. Maybe even a periodic table of tracking signals.
- **Decided 2026-12-17: v1 is sample data only. "Show mine" comes later as v2.**
  - **v2 "show mine":** a button on each row (and maybe "show all") swaps the sample
    value for the visitor's real one, read in their browser. Nothing is stored or sent,
    and leaving the page forgets it.
  - Things that need a permission prompt (location, camera list…) stay sample-only, or
    say "this would ask you first" rather than triggering the prompt.
  - Server-only items (IP, request headers) stay sample-only, because the static host
    can't see them, unless the third-party echo option below is ever accepted (unlikely).
  - /privacy gains a line: "the footprint page can read your browser's values *on your
    device* when you press show mine; nothing is kept or sent." Add it with v2, not before.
  - Reuses the signals module from the prefs dash. The v2 dependency is back.
- *(Notes for v2 "show mine":)*
- **Opt-in for real:** nothing runs until you press the button, maybe per category.
  The page also says what it *didn't* do.
- **Limit of a static site:** GitHub Pages has no server code, so the page can't show
  the request headers it received (IP, Referer, Accept-Language, the full UA). Options:
  - Explain what a server *would* see, and fill it in from client-side guesses.
  - Use a third-party echo service. That breaks the privacy promise, so probably not,
    or only behind a second, clearly labelled opt-in.
- **Categories:** UA and client hints (`userAgentData.getHighEntropyValues`), screen and
  window size, DPR, color depth, time zone and locale, CPU cores, `deviceMemory`, GPU
  string via WebGL, canvas, audio and font fingerprints (shown as hashes), storage quota,
  connection type, permission states, number of media devices, `history.length`,
  referrer.
- Finish with a rough **"how unique are you"** entropy estimate, plus an explanation that
  turning things off can make you *more* unique.
- Reuse the recon checklist from `../ideas/bsides-and-vanity-phone.txt` (UA sniffing,
  headers).
- Same signals module as the prefs dash (see Big picture).

## 5. Browser toys page 💭

**Decided 2026-12-16: a "featured" index plus a details page for each toy.**
- `/toys/` is the index. A few featured toys get large cards (live preview where it's
  cheap, otherwise a still or a short loop), and every other toy is listed below in a
  compact list.
- `/toys/<name>/` is the details page: the toy itself, a short "how it works", the code
  (in the code displayer, section 8), browser support, its off switch and related toys.
  It also gets a TL;DR, read time and the shell like every other page.
- Featured is a hand-picked list kept in one place (the `SITE` list in
  `site_pages.py`, or a flag on each toy).
- Shell: `ls /toys` and `cd /toys/favicon` work for free.

Every toy gets a visible off
switch and respects reduced motion and the calm-mode switch. Some of these already
appear in `../ideas/ck3r-ideas.txt` under "animate", next to the cursor ideas.

### 5a. Animated favicon 🧪
- Prototype: `../drafts/prototypes/favicon-morse-blink.html` (Morse "Hello, World!").
- 🔍 **Constraint:** browsers throttle timers in background tabs to 1 Hz or less
  (Chrome throttles harder after about 5 minutes), and that is exactly when someone
  looks at a favicon. Design for slow changes. 🔍 Safari's support for changing
  favicons is limited, so check it.
- Ideas: Morse beacon (ties to dot-da.sh), reading-progress ring, clock, "new" badge,
  a tiny game played in 16×16 pixels.

### 5b. Animated page title and games 💭
- Marquee or typewriter titles. A "come back 👀" title on `visibilitychange`.
- Games in the title bar or the URL (`history.replaceState` on the hash). URL-bar games
  are an existing genre, so this needs an original twist rather than a copy.
- Same background-throttling constraint as the favicon.

### 5c. Fun with metadata 💭
- **GIF social previews:** 🔍 test which platforms animate a GIF `og:image` (Discord,
  Slack, Telegram, iMessage, X, Mastodon).
- **Per-platform customization:** a static host can't sniff crawler user agents, but
  platforms read different tags. X prefers `twitter:*`, most others read `og:*`, and
  Discord tints its embed with `theme-color`. That allows two or three variants without
  a server. The toy page could show a side-by-side "this link looks like this on X / on
  Discord" gallery.
- 🔍 Do preview crawlers respect `robots.txt`? The old site disallowed `/`, so check
  the current robots before relying on previews.

### 5d. Obscure browser features 💭
- Where the window is: `screenX/Y`, `screen.availLeft/Top`, and multi-screen layout via
  the Window Management API (`getScreenDetails`, which asks for permission).
- Several windows: `BroadcastChannel` plus window positions, for drawing lines or
  passing objects *between* windows on screen.
- Where popups land: OS-dependent. Could be a "guess where the notification appears"
  game.
- Tab position in the tab strip: no API for that as far as I know 🔍. Focus and
  visibility are detectable.

### 5e. Cursor fun 💭
- **Locator:** shake to grow, like macOS, or a crosshair or spotlight.
- **Animations:** trails and custom CSS cursors (size limit around 128 px, 32 px is safe).
- **Traps and alternatives:** Pointer Lock (needs a gesture, and Esc always exits), a
  fake cursor with the real one hidden, an inverted cursor that moves the opposite way.
  A rule for this section: every trap is escapable and says how.

### 5f. Keyboard fun 💭
- **Hotkeys** with a `?` overlay that lists them.
- **Alt-key quick nav:** `accesskey`. The modifier differs by browser (Alt on Chrome for
  Windows, Alt+Shift on Firefox, Ctrl+Opt on Mac). Show the right one per browser.
- **Keyboard navigation:** skip links, strong `:focus-visible`, a "tab through this
  page" visualizer that draws the focus order.
- The Konami code is already in the master ideas file.
- Watch for conflicts with screen reader shortcuts. Single-key hotkeys need a way to
  turn them off (WCAG 2.1.4).

### 5g. Screen reader exploration 💭
- A toggle that shows what a screen reader hears: render the accessibility tree visually
  and read it aloud with `speechSynthesis`.
- Easter eggs only screen reader users get, using `visually-hidden` (the site already
  uses it) and `aria-live` announcements.
- Hard rule: never make the real screen reader experience worse. Ask screen reader users
  to try it.

### 5h. Picture-in-Picture 💭
- **Document PiP** (Chromium) puts any HTML in an always-on-top window: a pop-out
  ladder or read-time card, a clock, a mini-game, a Morse key.
- **Video PiP** of a `<canvas>` stream works more widely, Safari included: animated
  content in a floating window.
- Curio: a game that spans the page and its PiP window.

### 5i. Bookmarklets 💭
- Bring ck3r features to *other* sites: TL;DR and read time for any page, a ladder for
  any page, a footprint inspector, "reveal hidden text", a focus-order visualizer.
- 🔍 Many sites' CSP blocks them. Say so on the page.
- The dragged link itself can be a toy (an animated label?).

### 5j. Extensions 🅿️
- A much bigger job: store review, updates, privacy disclosures. Possibly where the
  bookmarklets end up once they outgrow `javascript:` URLs.

---

## 6. Common UX/UI patterns (candidates) 🛠

Patterns many sites use, beyond toys. ✔ = the site already has it. ✅ = shipped
2026-12-17. → = belongs to a later step. ✋ = needs your content or a call.

**Reading and long-form**
- ✔ Copy-link `#` anchors on headings (`nav.js`)
- ✔ Scroll-spy position marker (the ladder)
- ✔ Table of contents / "jump to": the `#` crumb's section menu (and tree's "on this page")
- ✔ Reading progress: the ladder, plus read time's "min left"
- ✅ `<time datetime>` on privacy's "last changed" stamp. ✋ Dates on other pages, if wanted
- ✋ Footnotes or sidenotes: no page has notes yet. Build it with the first page that does
- → Hover previews for internal links: needs `pages.json` (shell, phase 2)
- ✅ Highlight-to-share: select text in `<main>`, open share, "copy link to quote"
  (`#:~:text=`, first and last four words for long quotes)
- ✔ Back to top: the ladder's top tick
- ✅ Print stylesheet: no nav or toys, white paper, link URLs after links, code unfolded
- ✅ Copy buttons on code blocks (section 8). ✅ `<kbd>` styling.

**Navigation and finding things**
- → Command palette and site search: section 7
- ✔ Breadcrumbs: the bar's trail
- ✋ Previous / next and "related" links: with five pages, worth it? Your call
- ✅ `/now` and `/uses` pages (2026-12-17), drafted from the project notes. Keep /now's
  date current; it's in the stamp and the `<time>`.
- ✅ The 404 suggests the closest page, as a "Nearest" line on its receipt (edit
  distance to each page in `#site-pages`; nothing shown when nothing is close)

**Preferences and comfort** (overlaps with the prefs dash)
- ✔ Light/dark toggle
- → Text size, line width, dyslexia-friendly font, reduce-motion override, reader mode:
  the prefs dash (section 3)

**Accessibility basics**
- ✅ Skip-to-content link on every page with a `<main>` (side columns are inserted after it)
- ✅ `:focus-visible` outline now covers inputs, selects, textareas, summaries and
  `[tabindex]`, not just links and buttons
- ✔ Alt text: the site has no `<img>`; SVGs are `aria-hidden` or labelled
- ✋ An "accessibility statement" page next to /privacy: needs your words

**Sharing and metadata**
- ✔ Copy-link row
- ✔ Web Share API: share menu's "share…" row where `navigator.share` exists
- ✋ Per-page social card images: a design job first
- 🅿️ QR code for the current page (ties to the parked QArt work)
- ✋ RSS/Atom feed: nothing to syndicate yet. ✔ `rel="me"` on the profile links (add
  Mastodon if you get one). ✋ `humans.txt`: your words
- ✔ `security.txt`, `llms.txt`

**Small delights**
- ✅ Status line in the footer: "this page: 14 KB, 0 trackers", read from the browser's
  own resource timing (counts requests to other origins; nothing stored or sent)
- ✔ Console greeting (`site.js`). ✔ Konami code, which goes to the resolver. Still open:
  ASCII art in `view-source:` ✋ (pick one from `../drafts/snippets/ascii-header.html`).
- ✋ Offline support (service worker): caches pages on the device, so /privacy would
  need a line, and a bad worker can pin a stale site. Your call
- ✅ Page-to-page cross-fade: `@view-transition { navigation: auto }`, only without
  reduced motion. Browsers without it just navigate

---

## 7. Command palette 💭

One box that reaches everything: pages, sections, settings, toys. Plain fuzzy search
for everyone, with a shell underneath for the curious.

### Opening and closing
- **Ctrl/⌘+K** (the common convention), and **`/`** when you aren't typing in a field.
- A visible button in the bar (a `⌘K` or `>_` chip). Touch users have no shortcut, and a
  palette nobody can find doesn't help.
- Esc closes it and returns focus to where you were.
- 🔍 Ctrl+K also focuses the browser's search box. Pages can take it over (GitHub and
  Slack do), but test each browser.

### What it can find
| Source | Where it comes from today | Example |
|---|---|---|
| Pages | `#site-pages` hidden list (every page has it, written by `site_pages.py`) | `priv` → Privacy |
| Sections on this page | `SECTIONS` in `nav.js` (the ladder already uses it) | `#footnotes` |
| Sections on *other* pages | needs an index (see below) | `elements › lanthanides` |
| Settings | `site.js` theme switch, `nav` choice | `lights off`, `nav rain` |
| Actions | copy link, copy section link, copy email, print, top/bottom | `copy email` |
| Apps / outside links | `data-ext` items in the list | `dot-da.sh ↗` |
| Toys and prefs (later) | the prefs dash's switches, calm mode | `calm mode on` |
| Help | the hotkeys list (keyboard toy) | `?` |

- **Search index:** `site_pages.py` could also write a small `pages.json` holding the
  title, TL;DR, section headings and read time for every page. The palette loads it on
  first open, from the same site, so the privacy promise holds. Results then show the
  TL;DR under each title, which reuses idea 1.
- **No script:** the hidden `#site-pages` list is already the fallback.

### Prefixes (like VS Code)
- *(none)*: everything, ranked
- `/`: pages · `#`: sections on this page · `>`: commands and settings · `?`: help and hotkeys
- Show the prefixes as hint text in an empty palette so people find them.

### Shell mode
The ck3r twist: the input reads as a prompt, `h@ck3r.dev:~$`. Plain words still
search, but shell-shaped input runs commands:
- `ls` lists pages · `cd /privacy` goes there · `cd ..` goes up · `pwd` shows the
  path, ladder position and read time left
- `man elements` shows that page's TL;DR without leaving
- `whoami` opens the digital footprint page (idea 4). Pun intended.
- `theme dark`, `nav tree`, `history` (this visit only, kept in memory, never stored),
  `clear`, `exit`
- `curl -u h:ck3r`, which echoes the 404 stage
- Easter eggs: `sudo` ("nice try"), `rm -rf /`, `ping`, `telnet`, the numeric routes
  from `ck3r-ideas.txt` (`cd /1337`, `/2600`, `/418`), and `morse <text>`, which sends
  to dot-da.sh
- An unknown command answers "command not found", then suggests close matches.

### Accessibility
- `<dialog>` + `showModal()` makes the rest of the page inert and handles Esc.
- The combobox pattern: an input with `role="combobox"` and `aria-activedescendant`
  pointing into a `listbox`. Arrow keys move, Enter opens, Shift+Enter or Ctrl+Enter
  opens in a new tab.
- A live region announces "5 results".
- Settings change on Enter only, never just because a result is highlighted.
- Opening animation follows reduced motion and calm mode.

### Privacy
- Searching happens in the browser and nothing is sent.
- **Recent items:** if remembered, that's a new localStorage key to list on /privacy.
  Better as off by default, or kept in memory for the current visit only.

### Fits with other ideas
- **Next to the nav, not one of its styles** (decided). The shell works the same
  whichever nav style is chosen (bar, tree or rain). Each style needs a place for the
  shell button.
- **Hotkeys toy:** the palette is where hotkeys are listed and discovered, and each
  result shows its shortcut.
- **Bookmarklet:** "ck3r palette on any page" that jumps between that page's headings.
- **Read time:** section results show minutes, for example `#setup · 2 min`.

### Phases
1. The shell prompt itself with core commands (`ls`, `cd`, `pwd`, `clear`, `exit`,
   `?`). Search for anything else across pages, this page's sections and theme/nav/copy
   actions. Fuzzy matching with simple scoring, no library.
2. `pages.json` index from `site_pages.py`: search every page, `man <page>` shows the
   TL;DR, Tab completion.
3. Easter-egg commands (`whoami`, `sudo`, `curl`, numeric routes, `morse`).
4. Toy and prefs commands, once those exist.

### Decided
- **2026-12-16: it opens as a shell prompt.** `h@ck3r.dev:~$` shows from the first
  keystroke. What that means:
  - Anything that isn't a known command is treated as a search, so nobody needs to know
    shell commands to use it. The prefixes still work.
  - The empty prompt shows ghost hints such as `try: ls · cd /privacy · ? for help`, so
    the first visit isn't a blank terminal.
  - Results show as an output block under the prompt, but they're still a real
    `listbox` for arrow keys and screen readers.
  - Up and Down move through the results. Ctrl+P and Ctrl+N, or Up on an empty prompt,
    recall earlier commands from this visit, the way a real shell does.
  - Tab completes page and section names.
  - On touch, the button opens the prompt with tappable chips for common commands,
    because typing `cd` on a phone keyboard is a chore.
- **2026-12-16: the shell sits next to the visual nav.** It isn't a fourth `nav`
  choice, and `nav shell` isn't a setting. The shell is always there, on every page and
  in every nav style.
  - Bar: a `>_` chip in the bar. Tree: in the side panel's header or footer. Rain: a
    fixed corner chip. Same keyboard shortcuts in all three.
  - `nav bar|tree|rain` stays a shell command for switching the visual nav.
- **2026-12-16: `/` opens the shell**, as well as Ctrl/⌘+K.
  - Only when focus isn't in an input, textarea or contenteditable element, and no
    modifier key is held.
  - 🔍 Firefox uses `/` for Quick Find. The page can take it over with `preventDefault`,
    but Ctrl+F still works, so that's an acceptable trade. Say so in the `?` help.
  - `/` typed *inside* the prompt is just text (`cd /privacy`).
  - **Opens empty** (decided 2026-12-16), the same as Ctrl/⌘+K. The `/` that opens
    it is not typed into the prompt. To search pages, type `/` again as a prefix.

### Search engine
The site has 5 URLs in the sitemap and 8 HTML files. Options compared:

| Option | Privacy promise | Weight | Verdict |
|---|---|---|---|
| **Own index, `pages.json` + own scoring** | ✅ same site, nothing sent | a few KB | **Use this.** It fits a site this size. |
| MiniSearch / Fuse.js (vendored copy) | ✅ | about 7–25 KB | Upgrade if scoring gets fiddly |
| Pagefind (run the CLI locally, commit its output) | ✅ | loads only the parts of the index it needs | Worth it past about 50 pages. Adds a tool to run. |
| Google dork (`site:ck3r.dev …`) | ❌ the query goes to Google and you leave the site | 0 | Only as a joke command (below) |
| Algolia | ❌ every keystroke goes to a third party | hosted | No. Too big, and breaks /privacy |
| LLM in the browser (WebLLM, transformers.js) | ✅ if it runs on the device | tens to hundreds of MB to download | No for search. Maybe as a toy (below). |

- **Recommended:** `site_pages.py` writes `pages.json` (title, URL, TL;DR, headings with
  ids, maybe the first ~50 words of each section, read time). The palette fetches it
  when first opened. Scoring: exact match > word-prefix > in-order letters, with titles
  weighted above headings above body text.
- **Fun side doors:**
  - `google <q>` prints the dork (`site:ck3r.dev <q>`) as a link and doesn't run it,
    with a note that following it means leaving the site. robots.txt allows crawling, so
    the link actually returns results.
  - `ask <question>` uses the browser's built-in on-device AI (Chrome's Prompt API /
    Gemini Nano) **only if it's already there**. The site never downloads a model, and
    nothing leaves the device. Otherwise it answers "no local model found" and falls
    back to search. `llms.txt` and the TL;DRs give it context. 🔍 Check that the API
    is stable and which browsers have it.
  - Later, maybe: semantic search with a small embeddings model (~20 MB) as an opt-in
    toy, never the default.

### Open questions
- *(none for the shell right now)*

---

## 8. Code displayer with copy ✅

**Shipped 2026-12-17:** `assets/code.js`, loaded by `site.js` only on a page with a
`<pre class="code">`. Has copy (commands only for shell blocks), filename tab and
download, line numbers, `data-lines` highlights, diff marks, wrap toggle, folding past
30 lines, keyboard-scrollable `<pre>`, print styles. Test bench:
`_drafts/code/index.html`. Not done: bookmarklet mode (waits for the toys). Notes as
they were:

A shared component for example code: toy details pages, bookmarklets, how-tos.

**Core**
- `<pre><code>` with a **copy** button. Reuse the `navigator.clipboard` pattern and
  "copied" / "couldn't copy" feedback that `nav.js` already has for anchors, and
  announce it in an `aria-live` region.
- **Language label and optional filename tab** (`site.js`, `bash`).
- **Light and dark** follow the site theme. Readable in print.
- **No script:** it's still a plain, selectable `<pre>`. The copy button only appears
  when JS runs.

**Nice to have**
- **Line numbers** with CSS counters, so they never end up in the copied text.
- **Highlighted lines** (`data-lines="3-5"`) and diff `+`/`-` styling.
- **Prompt-aware copy:** shell examples show `$ ` and output, but copying takes only the
  commands.
- **Wrap / no-wrap toggle**, and a horizontal scroll that keyboard users can reach
  (`tabindex="0"` on the `<pre>`).
- **Collapse long blocks** ("show all 84 lines").
- **Download as file** for longer snippets.
- **Bookmarklet mode:** the block shows the readable source, and next to it is a
  draggable "bookmark me" link built from the same code.

**Syntax highlighting: options**
- None. Monospace and good spacing only. Lightest, and honestly fine.
- Highlight once with a tool (like `site_pages.py`) that writes `<span>`s into the HTML.
  No library sent to visitors, and keeps the no-build-step rule.
- A small library at runtime (Prism, ~2–6 KB per language, a vendored copy, not a CDN,
  to keep /privacy clean).
- **Decided 2026-12-17: no colours for now.** Monospace, good spacing, and the line
  number, highlighted-line and diff styling still work, because they're layout rather
  than syntax colour. If it ever looks too plain, the tool approach comes first: it
  sends nothing extra to visitors.

**Fits with**
- **Shell:** `cat <file>` could show a snippet or a page's source in the same component.
- **Toys:** every details page has a "how it works" block.
- **Section 6** already lists copy buttons on code blocks. This section replaces that
  bullet.

---

## Other ideas to slot in (mine)

- `register.html` and `resolve.html` (the `web+ckr` protocol handler) already count as a
  browser toy and could move into the cabinet.
- `view-source:` easter eggs and ASCII art in the console. The ideas file has a comment
  block idea, and `../reference/browser-error-pages/` includes Kinsta's ASCII hiring note.
- `prefers-reduced-motion` and calm mode as the single kill switch for every toy (see 3).

## Suggested order

1. Signals module, then **prefs dash**. Everything after it has an off switch to hook into.
2. ~~**TL;DR + read time.**~~ ✅ 2026-12-17
3. ~~**Code displayer.**~~ ✅ 2026-12-17
4. **Shell (command palette)**, phases 1–2. Needs `pages.json`, which shares the tool with the TL;DR work.
5. **Toys:** the featured index and details-page template, then favicon (prototype
   exists) → title → cursor → keyboard.
6. **Footprint page v1** as sample data that cites its sources. It doesn't need the
   signals module, so it could move earlier. **v2 "show mine"** comes after the prefs
   dash, because it reuses the signals module.
7. Metadata, PiP, multi-window, bookmarklets. Research first.
8. Extensions, maybe never.

## Open questions

- The ✋ items in section 6: which of them do you want, and the words for the ones that
  need them (accessibility statement, humans.txt, view-source art)?

---

## Log

- **2026-12-16:** Started the roadmap. Added TL;DR, read time, prefs dash, footprint,
  and the toys list (favicon, title, metadata, obscure features, cursor, keyboard,
  screen reader, PiP, bookmarklets, extensions). Added notes on overlap with
  `ck3r-ideas.txt`, the favicon prototype, and the /privacy key list.
- **2026-12-16:** Added section 6, common UX/UI patterns. Checked which ones the site
  already has (anchors, ladder, theme, copy link, security.txt). No skip link or print
  styles found.
- **2026-12-16:** Added section 7, the command palette: triggers, what it finds, prefixes,
  shell mode, accessibility, privacy, phases. Noted the console greeting and Konami code
  already exist in `site.js`.
- **2026-12-16:** Decided the palette opens as a shell prompt. Plain words fall through
  to search. Added notes on hints, history, Tab completion and touch chips.
- **2026-12-16:** Compared search engines. Recommended our own `pages.json` index with
  simple scoring. Google dork and on-device AI as joke or toy commands (`google`, `ask`).
  Algolia rejected because of the privacy promise.
- **2026-12-16:** Decided the shell sits next to the visual nav rather than being a nav
  style, and that `/` opens it (outside text fields; this takes over Firefox Quick Find).
- **2026-12-16:** `/` opens the shell empty, the same as Ctrl/⌘+K.
- **2026-12-16:** Explained `.lede` (a CSS class on the intro paragraph, not a file
  extension). Decided read time shows only when the page scrolls, checked live.
  Footprint leaning: sample data with cited sources, no probing. Toys: featured index
  plus a details page each. Added section 8, the code displayer with copy. Updated the
  order and open questions.
- **2026-12-16:** Decided to promote the `.lede` as the TL;DR and description source.
  Compared each page's lede with its current meta description: elements, support and
  index ledes lean on context. Options: rewrite them to stand alone (A) or have the tool
  add the page title (B).
- **2026-12-16:** Chose A: rewrite ledes to stand alone. Drafted new ledes for index
  (two options), elements, privacy, support and contact, all under 155 characters, and
  added a writing rule for future ledes. Not applied to the pages.
- **2026-12-16:** Ledes settled. The first index draft is chosen and the contact lede
  leaves out the link builder. All five rewrites are approved and ready to apply when
  building starts.
- **2026-12-17:** Footprint: v1 is sample data with cited sources, and v2 adds a "show
  mine" button per row (read on the device, never stored or sent; permission and
  server-only items stay samples). /privacy gets a line when v2 ships.
- **2026-12-17:** Code displayer: no syntax colours for now. If added later, the tool
  approach first. No open questions left.
- **2026-12-17:** Built sections 1, 2 and 8. Applied the five ledes; `site_pages.py`
  now writes `description` and `og:description` from them and checks length. Read time
  beside the ladder in bar, tree and rain. `assets/code.js` code displayer with a test
  bench in `_drafts/code/`.
- **2026-12-17:** Worked through section 6: skip links, wider focus outlines, print
  stylesheet, View Transitions, `<kbd>`, `<time>` on privacy, quote links in share,
  the 404 receipt's "Nearest" line, and the footer's page-weight line. Marked what the
  site already had and what waits on a later step or on your words.
- **2026-12-17:** Added /now and /uses, in the site list between ELEMENTS and SUPPORT,
  with clock and wrench icons.
