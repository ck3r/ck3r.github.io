// ck3r.dev — the long-form contact line.
// https://h:+1-743@ck3r.dev is a valid URL (h is the user, +1-743 the password).
// Pick a channel and its parts drop to a second line as a real mailto:, tel:/sms:
// or https:// link, with the fields that scheme understands. Nothing is sent from
// here: every link opens your own mail app, phone or browser, which waits for you.

(() => {
  const host = document.querySelector("[data-longform]");
  if (!host) return;

  const HOST_COL = 17; // columns on line 1: https 0-4, :// 5-7, h 8, : 9, +1-743 10-15, @ 16, ck3r.dev 17-24
  const KEYS = { C: "2", K: "5", 3: "3", R: "7", D: "3", E: "3", V: "8" };
  const MENU = [["1", "1 menu"], ["2", "2 clock"], ["3", "3 compliment"], ["0", "0 operator"]];
  const KEYPAD = "1234567890".split("").map((d) => [d, d]);
  const GROUPS = { ext: ["ext1"], pause: ["p1", "p2", "p3", "p4"], wait: ["w1", "w2", "w3", "w4"] };
  const NAME = { mail: "email", tel: "phone", web: "website" };

  const ICON = {
    mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7",
    tel: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
    web: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
  };

  const CH = {
    mail: {
      col: 8.5, addr: "h@ck3r.dev", uses: ["mail", "host"],
      fields: [
        ["subj", "?", "subject", [["hello", "hello"], ["work", "work"], ["question", "question"], ["bug report", "bug report"], ["found you on ck3r.dev", "found you"]]],
        ["body", "&", "body", [["Hi h,\n\n", "hi h,"], ["I found you through ck3r.dev. ", "found you"], ["I have a project you might like: ", "collab?"], ["Your number spells ck3rdev. Nice.", "nice number"]]],
        ["cc", "&", "cc", [["h+cc@ck3r.dev", "h+cc"], ["h+archive@ck3r.dev", "h+archive"]]],
        ["bcc", "&", "bcc", [["h+bcc@ck3r.dev", "h+bcc"], ["h+archive@ck3r.dev", "h+archive"]]]
      ]
    },
    tel: {
      col: 13, addr: "+1-743-CK3R-DEV", digits: true, uses: ["tel", "host"],
      fields: [
        ["ext1", ";", "ext", MENU],
        ["p1", ",", "pause", MENU],
        ["w1", ";", "wait", MENU],
        ["pctx", ";", "phone-context", [["+1-743", "+1-743"], ["ck3r.dev", "ck3r.dev"]]]
      ]
    },
    web: {
      col: 21, addr: "ck3r.dev", uses: ["host"],
      fields: [
        ["path", "/", "path", [["support/", "support"], ["privacy/", "privacy"]]],
        ["params", "?", "params", [["ref=contact", "ref=contact"], ["hello=world", "hello=world"], ["from=easter-egg", "from=easter-egg"]]],
        ["frag", "#", "fragment", [["contact", "contact"], ["index", "index"]]]
      ]
    }
  };

  const st = { chain: null, act: 0, hov: null };
  const v = (k) => st[k] || "";
  const seq = (g) => { const out = []; for (const k of GROUPS[g]) { if (!v(k)) break; out.push(v(k)); } return out; };

  function uris() {
    const enc = encodeURIComponent;
    const q = [];
    if (v("subj")) q.push("subject=" + enc(v("subj")));
    if (v("body")) q.push("body=" + enc(v("body")));
    if (v("cc")) q.push("cc=" + v("cc").replace(/\+/g, "%2B"));
    if (v("bcc")) q.push("bcc=" + v("bcc").replace(/\+/g, "%2B"));
    const ext = seq("ext"), pause = seq("pause"), wait = seq("wait");
    const after = (pause.length ? "," + pause.join(",") : "") +
      (wait.length ? ";" + wait.join(";") : "") +
      (ext.length ? ";ext=" + ext.join("") : "");
    // phone-context is display only: shown on the preview line, never dialled.
    // Phones drop it and dial the bare 7 digits, which fails or reaches a stranger.
    const tel = "tel:+1-743-253-7338" + after;
    const telShown = v("pctx") ? "tel:253-7338" + after + ";phone-context=" + v("pctx") : tel;
    const tail = "ck3r.dev/" + v("path") + (v("params") ? "?" + v("params") : "") + (v("frag") ? "#" + v("frag") : "");
    return {
      mail: [["Send", "mailto:h@ck3r.dev" + (q.length ? "?" + q.join("&") : ""), "mailto:"]],
      tel: [["Call", tel, "tel:", telShown], ["Text", "sms:+1-743-253-7338", "sms:"]],
      web: [["Browse", "https://" + tail, "https://"], ["Launch", "web+ckr://" + tail, "web+ckr://"]]
    };
  }

  // Which fields show, and which are greyed out, for the current choices.
  function fieldList() {
    const cfg = CH[st.chain];
    if (st.chain !== "tel") return cfg.fields.map((f) => f.concat([""]));
    const has = { ext: seq("ext").length > 0, pause: seq("pause").length > 0, wait: seq("wait").length > 0, ctx: !!v("pctx") };
    const why = (list) => { const on = list.filter(([k]) => has[k]).map(([, n]) => n); return on.length ? "can't combine with " + on.join(" or ") : ""; };
    const block = {
      ext: why([["pause", ",pause"], ["wait", ";wait"]]),
      pause: why([["ext", ";ext"], ["wait", ";wait"]]),
      wait: why([["ext", ";ext"], ["pause", ",pause"], ["ctx", ";phone-context"]]),
      pctx: why([["wait", ";wait"]])
    };
    const PRE = { pause: ",", wait: ";" };
    const out = [];
    for (const [key, pre, ph, list] of cfg.fields) {
      const g = key === "ext1" ? "ext" : key === "p1" ? "pause" : key === "w1" ? "wait" : null;
      out.push([key, pre, ph, list, g ? block[g] : block.pctx]);
      if (!g) continue;
      const ks = GROUPS[g];
      for (let n = 1; n < ks.length && v(ks[n - 1]); n++) out.push([ks[n], PRE[g], ph, KEYPAD, ""]);
    }
    return out;
  }

  /* ---------- build ---------- */

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const svgNS = "http://www.w3.org/2000/svg";

  host.textContent = "";
  host.classList.add("is-live");

  const icons = el("div", "lf-icons");
  icons.setAttribute("role", "group");
  icons.setAttribute("aria-label", "Pick a channel");
  const iconBtns = {};
  for (const k of ["mail", "tel", "web"]) {
    const b = el("button", "lf-icon");
    b.type = "button";
    b.style.setProperty("--c", CH[k].col);
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", ICON[k]);
    svg.append(path);
    b.append(svg);
    b.addEventListener("click", () => pick(k));
    b.addEventListener("mouseenter", () => hover(k));
    b.addEventListener("focus", () => hover(k));
    b.addEventListener("mouseleave", () => hover(null));
    b.addEventListener("blur", () => hover(null));
    icons.append(b);
    iconBtns[k] = b;
  }

  const line1 = el("div", "lf-line1");
  const SEGS = [["https", "web", "scheme"], ["://"], ["h", "mail", "mail"], [":"], ["+1-743", "tel", "tel"], ["@"], ["ck3r.dev", "web", "host"]];
  const segEls = SEGS.map(([t, ch, part]) => {
    if (!ch) { const s = el("span", "lf-seg", t); s.setAttribute("aria-hidden", "true"); line1.append(s); return { s }; }
    const s = el("span", "lf-seg is-pick", t);
    s.setAttribute("aria-hidden", "true");
    s.addEventListener("click", () => pick(ch));
    s.addEventListener("mouseenter", () => hover(ch));
    s.addEventListener("mouseleave", () => hover(null));
    line1.append(s);
    return { s, ch, part };
  });
  line1.setAttribute("aria-label", "https://h:+1-743@ck3r.dev");
  line1.setAttribute("role", "img");

  const line2 = el("div", "lf-line2");
  const acts = el("div", "lf-acts");
  const out = el("p", "lf-uri");
  out.setAttribute("aria-live", "polite");

  const box = el("div", "lf-box");
  box.append(icons, line1, line2, acts);
  host.append(box, out);

  /* ---------- behaviour ---------- */

  let timer;
  function pick(k) {
    clearTimeout(timer);
    if (st.chain === k) { st.chain = null; render(true); return; }
    st.chain = k;
    st.act = 0;
    render(true);
    host.classList.remove("is-in");
    timer = setTimeout(() => host.classList.add("is-in"), 30);
  }
  function hover(k) { st.hov = k; paint(); }

  function setField(key, val) {
    st[key] = val;
    for (const ks of Object.values(GROUPS)) {
      const n = ks.indexOf(key);
      if (n >= 0 && !val) ks.slice(n + 1).forEach((k) => { st[k] = ""; });
    }
    render(true, key);
  }

  // Cheap updates: colours, icon state, scheme, preview.
  function paint() {
    const { chain, hov } = st;
    const used = chain ? ["scheme"].concat(CH[chain].uses) : [];
    for (const { s, ch, part } of segEls) {
      s.classList.toggle("is-gone", !!part && used.includes(part));
      s.classList.toggle("is-hot", !!ch && hov === ch);
    }
    for (const k in iconBtns) {
      const b = iconBtns[k];
      b.classList.toggle("is-on", chain === k);
      b.classList.toggle("is-hot", hov === k);
      b.classList.toggle("is-dim", !!chain && chain !== k);
      b.setAttribute("aria-pressed", String(chain === k));
      b.setAttribute("aria-label", (chain === k ? "Put back " : "Build ") + NAME[k]);
    }
    if (!chain) { out.textContent = "pick an icon or a part of the address"; return; }
    const list = uris()[chain];
    const a = Math.min(st.act, list.length - 1);
    const scheme = list[a][2];
    const full = scheme + CH[chain].addr;
    line2.style.setProperty("--start", HOST_COL - (full.length - 8));
    const addr = line2.querySelector(".lf-addr");
    addr.textContent = "";
    const hostAt = full.length - 8;
    full.split("").forEach((c, i) => {
      const cell = el("span", i < scheme.length ? "lf-ch is-scheme" : "lf-ch", c);
      if (CH[chain].digits && i >= hostAt && KEYS[c]) cell.append(el("span", "lf-key", KEYS[c]));
      addr.append(cell);
    });
    addr.setAttribute("aria-label", chain === "tel" ? scheme + " +1 743 253 7338" : full);
    acts.querySelectorAll("a").forEach((link, i) => {
      link.href = list[i][1];
      link.classList.toggle("is-on", i === a);
    });
    out.textContent = list[a][3] || list[a][1];
  }

  // Full rebuild of line 2 and the actions when the channel or field list changes.
  function render(rebuild, focusKey) {
    host.classList.toggle("has-chain", !!st.chain);
    if (rebuild) {
      line2.textContent = "";
      acts.textContent = "";
      if (st.chain) {
        const addr = el("span", "lf-addr");
        addr.setAttribute("role", "img");
        line2.append(addr);
        fieldList().forEach(([key, pre, ph, list, blocked], i) => {
          const lab = el("label", "lf-field");
          lab.style.setProperty("--i", i);
          if (blocked) { lab.title = blocked; lab.classList.add("is-blocked"); }
          lab.append(el("span", "lf-pre", pre));
          const sel = el("select");
          sel.dataset.key = key;
          sel.setAttribute("aria-label", ph + (blocked ? ", " + blocked : ""));
          sel.disabled = !!blocked;
          const ph0 = el("option", null, ph); ph0.value = ""; ph0.hidden = true; sel.append(ph0);
          const none = el("option", null, "none"); none.value = ""; sel.append(none);
          for (const [ov, label] of list) { const o = el("option", null, label); o.value = ov; sel.append(o); }
          sel.value = v(key);
          if (!v(key)) ph0.selected = true;
          lab.classList.toggle("is-set", !!v(key));
          sel.addEventListener("change", () => setField(key, sel.value));
          lab.append(sel, el("span", "lf-caret", "▾"));
          line2.append(lab);
        });
        uris()[st.chain].forEach(([label], i) => {
          const a = el("a", "lf-act", label);
          a.style.setProperty("--i", i);
          if (st.chain === "web") { a.target = "_blank"; a.rel = "noopener"; }
          const on = () => { if (st.act !== i) { st.act = i; paint(); } };
          a.addEventListener("mouseenter", on);
          a.addEventListener("focus", on);
          acts.append(a);
        });
      }
      if (focusKey) { const s = line2.querySelector('select[data-key="' + focusKey + '"]'); if (s) s.focus(); }
    }
    paint();
  }

  render(true);
})();
