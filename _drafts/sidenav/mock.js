// Shared by the sidenav mockups. Throwaway.

/* which section you're reading: cb(section | null, all) on each change */
window.followSections = (cb) => {
  const all = [...document.querySelectorAll("main section[id] > h2[data-topic]")]
    .map(h => ({ id: h.parentElement.id, name: h.dataset.topic, el: h.parentElement }));
  let at;
  const run = () => {
    let now = null;
    for (const s of all) if (s.el.getBoundingClientRect().top <= 96) now = s;
    if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) now = all.at(-1);
    if (now === at) return;
    at = now;
    cb(now, all);
  };
  let queued = false;
  addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; run(); });
  }, { passive: true });
  addEventListener("resize", run);
  addEventListener("hashchange", () => requestAnimationFrame(run));
  run();
  if (at === undefined) cb(null, all);
  return all;
};

/* links to the real site's own pages: on a mockup, stay here */
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a) return;
  e.preventDefault();
  const [path, id] = a.getAttribute("href").split("#");
  if (id) document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  else if (path === "/") scrollTo({ top: 0, behavior: "smooth" });
  else {
    let f = document.querySelector(".flash");
    if (!f) { f = Object.assign(document.createElement("div"), { className: "flash" }); f.setAttribute("role", "status"); document.body.append(f); }
    f.textContent = `mockup: would open ${path}`;
    f.hidden = false;
    clearTimeout(f.t);
    f.t = setTimeout(() => { f.hidden = true; }, 1600);
  }
});

/* the position ladder: a tick for the top, then one a section; yours is
   long. Fills <ol class="ticks">; returns set(now) for followSections. */
window.makeLadder = (ol) => {
  const add = (id, name) => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.href = id ? `#${id}` : "#";
    a.title = name;
    a.dataset.sec = id;
    a.innerHTML = `<span class="visually-hidden">${name}</span>`;
    li.append(a);
    ol.append(li);
  };
  add("", "top");
  for (const h of document.querySelectorAll("main section[id] > h2[data-topic]")) add(h.parentElement.id, h.dataset.topic);
  /* the top tick: back to the top, as a mockup can't follow "#" */
  ol.querySelector('a[data-sec=""]').addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); });
  return (now) => {
    for (const a of ol.querySelectorAll("a")) {
      if (a.dataset.sec === (now ? now.id : "")) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  };
};
