/*
 * Code blocks with a copy button. site.js loads this only on a page that has one.
 *
 * Write a block as plain, selectable code; it works as is with no script:
 *
 *   <pre class="code" data-lang="bash"><code>$ python _tools/site_pages.py
 *   updated: privacy/index.html</code></pre>
 *
 * Optional, on the <pre>:
 *   data-file="site.js"    a filename tab, and a download button
 *   data-lines="3-5,9"     lines to highlight
 *   data-prompt="$ "       lines that start with it are commands; copy takes only
 *                          those, without the prompt. Shell blocks (bash, sh,
 *                          shell, console) use "$ " unless told otherwise.
 *   data-wrap              start with long lines wrapped
 *   data-numbers="off"     no line numbers
 * A diff block (data-lang="diff") marks its + and - lines.
 * Past 30 lines a block folds, with a button to show the rest.
 *
 * No colours for syntax, by choice (see _drafts/roadmap.md, section 8).
 * Nothing here is sent anywhere; download builds the file in your browser.
 */

(() => {
  const FOLD = 30;
  const SHELLS = ["bash", "sh", "shell", "console", "zsh", "powershell", "ps"];

  const make = (tag, props = {}, text) => {
    const e = Object.assign(document.createElement(tag), props);
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /* "3-5,9" -> Set {3,4,5,9} */
  const lineSet = spec => {
    const out = new Set();
    for (const part of (spec || "").split(",")) {
      const [a, b] = part.split("-").map(n => parseInt(n, 10));
      if (!a) continue;
      for (let i = a; i <= (b || a); i++) out.add(i);
    }
    return out;
  };

  let n = 0;

  function dress(pre) {
    if (pre.dataset.dressed) return;
    pre.dataset.dressed = "1";
    const code = pre.querySelector("code") ?? pre;
    const lang = (pre.dataset.lang || "").toLowerCase();
    const file = pre.dataset.file || "";
    const prompt = pre.dataset.prompt ?? (SHELLS.includes(lang) ? "$ " : "");
    const marked = lineSet(pre.dataset.lines);
    const lines = code.textContent.replace(/\n$/, "").split("\n");
    const id = `code-${++n}`;

    /* the lines, each its own span: numbers and marks are CSS, never copied */
    code.textContent = "";
    lines.forEach((text, i) => {
      const ln = make("span", { className: "ln" });
      if (marked.has(i + 1)) ln.classList.add("hl");
      if (lang === "diff") {
        if (text.startsWith("+")) ln.classList.add("add");
        else if (text.startsWith("-")) ln.classList.add("del");
      }
      if (prompt && text.startsWith(prompt)) {
        ln.classList.add("cmd");
        ln.append(make("span", { className: "prompt" }, prompt), text.slice(prompt.length));
      } else {
        if (prompt) ln.classList.add("out");
        ln.textContent = text;
      }
      code.append(ln);   /* block lines: no newline between, or each would be followed by a blank one */
    });

    /* what copy and download take: the commands alone, if there are any */
    const cmds = prompt ? lines.filter(l => l.startsWith(prompt)).map(l => l.slice(prompt.length)) : [];
    const plain = (cmds.length ? cmds : lines).join("\n") + "\n";

    const box = make("figure", { className: "code-box" });
    if (pre.dataset.numbers === "off") box.classList.add("no-numbers");
    if (pre.hasAttribute("data-wrap")) box.classList.add("wrap");
    pre.replaceWith(box);

    const head = make("figcaption", { className: "code-head" });
    const name = make("span", { className: "code-name" }, file || lang || "code");
    if (file && lang) name.append(make("span", { className: "code-lang" }, ` · ${lang}`));
    const tools = make("span", { className: "code-tools" });
    const note = make("span", { className: "code-note" });
    note.setAttribute("aria-live", "polite");
    const say = text => { note.textContent = text; clearTimeout(note.back); note.back = setTimeout(() => { note.textContent = ""; }, 1600); };

    const button = (label, act, title) => {
      const b = make("button", { type: "button", title: title || "" }, label);
      b.setAttribute("aria-controls", id);
      b.addEventListener("click", act);
      tools.append(b);
      return b;
    };

    button("copy", async () => {
      try { await navigator.clipboard.writeText(plain); say(cmds.length ? `copied ${cmds.length === 1 ? "the command" : `${cmds.length} commands`}` : "copied"); }
      catch { say("couldn't copy"); }
    }, cmds.length ? "copy the commands, without the prompt or the output" : "copy the code");

    const wrapB = button("wrap", () => {
      const on = box.classList.toggle("wrap");
      wrapB.setAttribute("aria-pressed", String(on));
    }, "wrap long lines");
    wrapB.setAttribute("aria-pressed", String(box.classList.contains("wrap")));

    if (file) {
      button("download", () => {
        const url = URL.createObjectURL(new Blob([lines.join("\n") + "\n"], { type: "text/plain" }));
        const a = make("a", { href: url, download: file });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        say("saved");
      }, `save as ${file}`);
    }

    head.append(name, note, tools);

    /* a block wider than its box scrolls, and the keyboard can reach it */
    pre.id = id;
    pre.tabIndex = 0;
    pre.setAttribute("aria-label", `code${file ? `: ${file}` : lang ? `: ${lang}` : ""}`);
    box.append(head, pre);

    if (lines.length > FOLD) {
      box.classList.add("folded");
      const more = make("button", { type: "button", className: "code-more" }, `show all ${lines.length} lines`);
      more.setAttribute("aria-controls", id);
      more.setAttribute("aria-expanded", "false");
      more.addEventListener("click", () => {
        const open = box.classList.toggle("folded") === false;
        more.setAttribute("aria-expanded", String(open));
        more.textContent = open ? "show less" : `show all ${lines.length} lines`;
        if (!open) box.scrollIntoView({ block: "nearest" });
      });
      box.append(more);
    }
  }

  document.querySelectorAll("pre.code").forEach(dress);
})();
