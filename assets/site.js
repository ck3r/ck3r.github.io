// ck3r.dev — small, local-only page behaviour.
// Nothing here sends data anywhere. The only things stored are your theme and nav choices.

(() => {
  const root = document.documentElement;

  /* ---------- ON / OFF theme switch ---------- */
  const sw = document.querySelector(".switch");
  if (sw) {
    const sync = () => {
      const on = root.dataset.theme !== "dark"; // lights ON = light theme
      sw.setAttribute("aria-checked", String(on));
      sw.querySelector(".word").textContent = on ? "ON" : "OFF";
    };
    sw.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch {}
      sync();
    });
    sync();
  }

  /* ---------- Code 128 (set B) barcodes ---------- */
  // Widths for values 0..106: bar, space, bar, space, bar, space (stop has a 7th bar).
  const C128 = (
    "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 " +
    "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
    "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 " +
    "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
    "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 " +
    "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
    "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 " +
    "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
    "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
    "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
    "114131 311141 411131 211412 211214 211232 2331112"
  ).split(" ");

  function code128B(text) {
    const vals = [104]; // Start B
    for (const ch of text) {
      const v = ch.charCodeAt(0) - 32;
      if (ch.length !== 1 || v < 0 || v > 94) throw new Error("Code 128-B: unsupported character " + ch);
      vals.push(v);
    }
    let sum = vals[0];
    for (let i = 1; i < vals.length; i++) sum += i * vals[i];
    vals.push(sum % 103, 106); // checksum, Stop
    return vals.map((v) => C128[v]).join("");
  }

  function barcodeSVG(text) {
    const widths = code128B(text);
    const quiet = 10;
    let x = quiet, rects = "";
    for (let i = 0; i < widths.length; i++) {
      const w = +widths[i];
      if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="40"/>`;
      x += w;
    }
    const width = x + quiet;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 40" width="${width}" height="40" ` +
      `shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${rects}</svg>`;
  }

  window.ck3r = { code128B, barcodeSVG };

  for (const el of document.querySelectorAll("[data-barcode]")) {
    let text = el.dataset.barcode;
    if (text === "@path") text = (location.pathname + location.search).slice(0, 40);
    try {
      el.insertAdjacentHTML("afterbegin", barcodeSVG(text));
      const human = el.querySelector(".human");
      if (human && !human.textContent) human.textContent = text;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", "Barcode: " + text);
    } catch {}
  }

  /* ---------- time here (counted in this tab only) ---------- */
  const led = document.querySelector(".led");
  if (led) {
    const start = performance.now();
    const pad = (n) => String(n).padStart(2, "0");
    const tick = () => {
      const s = Math.floor((performance.now() - start) / 1000);
      led.textContent = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map(pad).join(":");
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- the name, keyed in Morse ----------
     Tap the wordmark: it keys itself, each letter lit as it sounds.
     The Morse tree and the keying come from dot-da.sh
     (js/core/morse.js and js/shared/play-marks.js), cut down: no
     station settings here, just its defaults at a quicker speed.
     A second tap stops it. */
  const TREE = [            // heap order: dot = left, dash = right
    "ET",
    "IANM",
    "SURWDKGO",
    "HVF*L*PJBXCYZQ**",
    "54*3***2&*+****16=/***(*7***8*90",
    "************?_****\"**.****@***'**-********;!*)*****,****:*******"
  ];
  const codeOf = (ch) => {
    for (let level = 0; level < TREE.length; level++) {
      const i = TREE[level].indexOf(ch);
      if (i >= 0) return i.toString(2).padStart(level + 1, "0").replace(/0/g, ".").replace(/1/g, "-");
    }
    return "";
  };

  const WPM = 15, HZ = 600, VOLUME = 0.5;
  let audio = null, now = null;

  const stopMarks = () => {
    if (!now) return;
    now.timers.forEach(clearTimeout);
    now.lights.forEach((l) => l.classList.remove("sounding"));
    const t = audio.currentTime;
    now.gain.gain.cancelScheduledValues(t);
    now.gain.gain.setTargetAtTime(0, t, 0.0015);     // soft, not a click
    try { now.osc.stop(t + 0.03); } catch {}
    now = null;
  };

  /* letters: [{ code, light }]; a letter gap between each */
  const playLetters = (letters) => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    audio.resume?.();
    stopMarks();
    const unit = 1.2 / WPM;                           // seconds (PARIS)
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = HZ;
    gain.gain.value = 0;
    osc.connect(gain).connect(audio.destination);
    const t0 = audio.currentTime + 0.05, timers = [];
    let at = 0;
    for (const { code, light } of letters) {
      const from = at;
      for (const m of code) {
        const len = m === "." ? 1 : 3;
        gain.gain.setTargetAtTime(VOLUME, t0 + at * unit, 0.0015);   // ~5 ms edges: no key clicks
        gain.gain.setTargetAtTime(0, t0 + (at + len) * unit, 0.0015);
        at += len + 1;
      }
      timers.push(setTimeout(() => light.classList.add("sounding"), (0.05 + from * unit) * 1000));
      timers.push(setTimeout(() => light.classList.remove("sounding"), (0.05 + (at - 1) * unit) * 1000));
      at += 2;                                        // 1 + 2 = a letter gap
    }
    const end = (at - 3) * unit;                      // the last mark's end
    osc.start(t0);
    osc.stop(t0 + end + 0.05);
    /* done when the last letter goes dark: a tap after that plays again */
    timers.push(setTimeout(() => { if (now?.osc === osc) now = null; }, (0.05 + end) * 1000));
    now = { osc, gain, timers, lights: letters.map((l) => l.light) };
  };

  const mark = document.querySelector(".wordmark");
  if (mark) {
    const text = mark.textContent.trim();
    const key = document.createElement("button");
    key.type = "button";
    key.className = "key";
    key.title = "Hear it in Morse";
    const letters = [...text].map((ch) => {
      const light = document.createElement("span");
      light.textContent = ch;
      key.append(light);
      return { code: codeOf(ch.toUpperCase()), light };
    }).filter((l) => l.code);
    mark.replaceChildren(key);
    key.addEventListener("click", () => (now ? stopMarks() : playLetters(letters)));
  }

  /* ---------- code blocks: assets/code.js, only where there are some ---------- */
  if (document.querySelector("pre.code")) {
    const s = document.createElement("script");
    s.src = "/assets/code.js";
    document.head.append(s);
  }

  /* ---------- the status line: what this page weighed, and where it came from ----------
     Read from the browser's own timing of this visit; nothing is sent. */
  const fine = document.querySelector(".foot .fine > span");
  if (fine && window.performance?.getEntriesByType) {
    const out = document.createElement("span");
    out.className = "weight";
    const weigh = () => {
      const all = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")];
      if (!all.length) return;
      const bytes = all.reduce((sum, e) => sum + (e.encodedBodySize || 0), 0);
      const elsewhere = all.filter((e) => !e.name.startsWith(location.origin) && /^https?:/.test(e.name)).length;
      const kb = Math.max(1, Math.round(bytes / 1024));
      out.textContent = `this page: ${kb} KB, ${elsewhere ? `${elsewhere} from elsewhere` : "0 trackers"}`;
      out.title = elsewhere ? "requests to other sites on this visit" : "every byte came from ck3r.dev";
      if (!out.isConnected) fine.append(" · ", out);
    };
    addEventListener("load", () => setTimeout(weigh, 0));
    if (window.PerformanceObserver) try { new PerformanceObserver(weigh).observe({ type: "resource" }); } catch {}
  }

  /* ---------- for the curious ---------- */
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let at = 0;
  addEventListener("keydown", (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    at = key === KONAMI[at] ? at + 1 : (key === KONAMI[0] ? 1 : 0);
    if (at === KONAMI.length) {
      location.href = "/resolve.html?uri=" + encodeURIComponent("web+ckr:⬆️⬆️⬇️⬇️⬅️➡️⬅️➡️🅱️🅰️");
    }
  });

  console.log(
    "%c\n  ck3r.dev\n%c\n  You opened the console. Good instinct.\n  Source: https://github.com/ck3r/ck3r.github.io\n  Say hi: h@ck3r.dev\n  The name has a voice: tap it.\n  (Old habits: ↑↑↓↓←→←→BA)\n",
    "font: 28px 'Times New Roman', serif;",
    "font: 12px monospace;"
  );
})();
