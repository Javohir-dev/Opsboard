const PALETTE = { open: false, q: "", sel: 0, items: [], sources: [], prevFocus: null };
const PAL_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const PAL_LIMIT = 8;
const PAL_TOP = 5;

function palToks(q) { return String(q || "").toLowerCase().replace(/^[!#]/, "").split(/\s+/).filter(Boolean); }
function palHl(text, toks) {
  const s = String(text || ""), low = s.toLowerCase(), marks = [];
  toks.forEach(tk => { const i = low.indexOf(tk); if (i >= 0) marks.push([i, i + tk.length]); });
  if (!marks.length) return esc(s);
  marks.sort((a, b) => a[0] - b[0]);
  let out = "", at = 0;
  for (const [a, b] of marks) { if (b <= at) continue; const from = Math.max(a, at); out += esc(s.slice(at, from)) + `<mark>${esc(s.slice(from, b))}</mark>`; at = b; }
  return out + esc(s.slice(at));
}
function palScore(it, toks) {
  const hay = (it.key + " " + it.title + " " + (it.hay || "")).toLowerCase();
  if (!toks.every(tk => hay.includes(tk))) return -1;
  const k = (it.key || "").toLowerCase().replace(/^!/, ""), q = toks.join(" ");
  if (k && k === q) return 0;
  if (k && (k.startsWith(q) || k.endsWith("-" + q))) return 1;
  return it.title.toLowerCase().startsWith(toks[0]) ? 2 : 3;
}

function palPages() {
  const combos = Object.fromEntries(hotkeys().map(h => [h.page, h.combo]));
  const out = [...document.querySelectorAll("#nav a.navi[href^='#/']")].map(a => ({
    group: "Pages", icon: a.querySelector("svg")?.outerHTML || icon("chevron", 16), key: "",
    title: (a.querySelector(".lbl")?.textContent || a.title || "").trim(), hay: a.getAttribute("href") + " " + (a.title || ""),
    go: a.getAttribute("href"), top: true, combo: combos[a.getAttribute("href").slice(2) || "overview"] || "",
  }));
  if (!out.some(x => x.go === "#/cockpit")) out.push({ group: "Pages", icon: icon("cockpit", 16), key: "", title: "Cockpit", hay: "#/cockpit chat", go: "#/cockpit", top: true });
  return out.filter(x => x.title).map(x => ({ ...x, run: () => { location.hash = x.go; } }));
}
function palSettings() {
  return (typeof SET_SECTIONS === "undefined" ? [] : SET_SECTIONS).map(([id, label]) => ({
    group: "Settings", icon: icon("settings", 16), key: "", title: label, hay: "settings " + id,
    run: () => {
      if (route().page !== "settings") { location.hash = "#/settings"; setTimeout(() => gotoSection(id), 350); } else gotoSection(id);
    },
  }));
}
function palJira() {
  if (!hasJira()) return [];
  const tone = { new: "wait", indeterminate: "run", done: "ok" };
  return (data.jira?.issues || []).map(j => ({
    group: "Jira", icon: icon("tasks", 16), key: j.key, title: j.summary || "", meta: j.status, tone: tone[j.category] || "skip", raw: true,
    hay: [j.status, j.type, (j.labels || []).join(" "), j.parent?.key].join(" "), at: j.updated || 0, top: j.category === "indeterminate",
    url: jiraBase() ? `${jiraBase()}/browse/${j.key}` : "",
    run: () => { ui.jiraOpen = j.key; if (route().page !== "tasks") location.hash = "#/tasks"; else render(); },
  }));
}
function palMrs() {
  const wf = m => ((m.labels || []).find(l => l.startsWith("workflow::")) || "").replace("workflow::", "");
  return (data.review?.mrs || []).map(m => ({
    group: hostName(), icon: icon("mrs", 16), key: "!" + m.iid, title: m.title, raw: true,
    meta: m.state === "opened" ? (m.draft ? "Draft" : wf(m) || "Open") : m.state === "merged" ? "Merged" : "Closed",
    tone: m.state === "merged" ? "ok" : m.state === "closed" ? "skip" : m.conflicts ? "bad" : m.draft ? "wait" : "run",
    hay: [m.iid, m.source, (m.keys || []).join(" "), m.module, m.state].join(" "), at: m.updated || 0, top: m.state === "opened",
    url: m.url, run: () => { location.hash = "#/mr/" + m.iid; },
  }));
}

function palCollect() {
  const toks = palToks(PALETTE.q), groups = new Map();
  const all = [palPages(), palSettings(), palJira(), palMrs(), ...PALETTE.sources.map(f => { try { return f() || []; } catch (e) { return []; } })].flat();
  for (const it of all) {
    if (!toks.length && !it.top) continue;
    const score = toks.length ? palScore(it, toks) : 0;
    if (score < 0) continue;
    if (!groups.has(it.group)) groups.set(it.group, []);
    groups.get(it.group).push({ ...it, score });
  }
  const out = [];
  for (const [g, list] of groups) {
    const nav = g === "Pages" || g === "Settings";
    if (!nav || toks.length) list.sort((a, b) => a.score - b.score || (b.at || 0) - (a.at || 0));
    const cap = nav ? (toks.length ? PAL_LIMIT : 99) : toks.length ? PAL_LIMIT : PAL_TOP;
    out.push(...list.slice(0, cap).map(x => ({ ...x, more: list.length > cap ? list.length - cap : 0 })));
  }
  return out;
}

function palRow(it, i, toks) {
  const title = palHl(it.title, toks);
  return `<div class="palitem ${i === PALETTE.sel ? "on" : ""}" data-pal="${i}" role="option" id="palopt-${i}" aria-selected="${i === PALETTE.sel}">
    <span class="palic">${it.icon}</span>
    ${it.key ? `<span class="palkey" translate="no">${palHl(it.key, toks)}</span>` : ""}
    <span class="paltitle"${it.raw ? ' translate="no"' : ""}>${title}</span>
    ${it.meta ? `<span class="palmeta t-${it.tone || "skip"}">${esc(it.meta)}</span>` : ""}
    ${it.combo ? `<span class="palcombo" title="Shortcut">${it.combo.split(" ").map(k => `<kbd>${esc(k)}</kbd>`).join("")}</span>` : `<span class="palgo">${icon("arrowr", 14)}</span>`}
  </div>`;
}
function palRender() {
  const box = $("palette"); if (!box) return;
  const toks = palToks(PALETTE.q);
  PALETTE.items = palCollect();
  PALETTE.sel = Math.max(0, Math.min(PALETTE.sel, PALETTE.items.length - 1));
  let html = "", last = "";
  PALETTE.items.forEach((it, i) => {
    if (it.group !== last) {
      if (last) { const prev = PALETTE.items[i - 1]; if (prev.more) html += `<div class="palmore">${esc(plural(prev.more, "more result"))}</div>`; }
      html += `<div class="palgroup" role="presentation">${esc(it.group)}</div>`; last = it.group;
    }
    html += palRow(it, i, toks);
  });
  const tail = PALETTE.items[PALETTE.items.length - 1];
  if (tail?.more) html += `<div class="palmore">${esc(plural(tail.more, "more result"))}</div>`;
  $("pallist").innerHTML = html || `<div class="palempty">${icon("search", 20)}<div>No results for <b translate="no">${esc(PALETTE.q)}</b></div></div>`;
  $("palinput").setAttribute("aria-activedescendant", PALETTE.items.length ? "palopt-" + PALETTE.sel : "");
  palScroll();
}
function palScroll() { $("pallist")?.querySelector(".palitem.on")?.scrollIntoView({ block: "nearest" }); }
function palMove(d) {
  const n = PALETTE.items.length; if (!n) return;
  PALETTE.sel = (PALETTE.sel + d + n) % n;
  $("pallist").querySelectorAll(".palitem").forEach((el, i) => { const on = i === PALETTE.sel; el.classList.toggle("on", on); el.setAttribute("aria-selected", on); });
  $("palinput").setAttribute("aria-activedescendant", "palopt-" + PALETTE.sel);
  palScroll();
}
function palRun(i, external) {
  const it = PALETTE.items[i]; if (!it) return;
  closePalette(false);
  if (external && it.url) { window.open(it.url, "_blank", "noopener"); return; }
  it.run();
}

function openPalette() {
  let box = $("palette");
  if (!box) {
    box = document.createElement("div");
    box.id = "palette"; box.className = "palwrap"; box.hidden = true;
    const mod = PAL_MAC ? "⌘" : "Ctrl";
    box.innerHTML = `<div class="pal" role="dialog" aria-modal="true" aria-label="Search">
      <label class="palin">${icon("search", 18)}<input id="palinput" type="text" placeholder="Search pages, issues and requests…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="pallist" aria-autocomplete="list"><kbd>esc</kbd></label>
      <div class="pallist" id="pallist" role="listbox"></div>
      <div class="palfoot"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span><span><kbd>${mod}</kbd><kbd>↵</kbd> to open on the site</span><span class="grow"></span><span><kbd>${mod}</kbd><kbd>K</kbd></span></div>
    </div>`;
    document.body.appendChild(box);
    box.addEventListener("mousedown", e => { if (e.target === box) { e.preventDefault(); closePalette(); } });
    const input = $("palinput");
    input.addEventListener("input", () => { PALETTE.q = input.value; PALETTE.sel = 0; palRender(); });
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) { e.preventDefault(); palMove(1); }
      else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) { e.preventDefault(); palMove(-1); }
      else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); palRun(PALETTE.sel, e.metaKey || e.ctrlKey); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePalette(); }
      else if (e.key === "Tab") { e.preventDefault(); palMove(e.shiftKey ? -1 : 1); }
    });
    $("pallist").addEventListener("mousemove", e => {
      const row = e.target.closest("[data-pal]"); if (!row || +row.dataset.pal === PALETTE.sel) return;
      PALETTE.sel = +row.dataset.pal; palMove(0);
    });
    $("pallist").addEventListener("click", e => { const row = e.target.closest("[data-pal]"); if (row) palRun(+row.dataset.pal, e.metaKey || e.ctrlKey); });
  }
  PALETTE.prevFocus = document.activeElement;
  PALETTE.open = true; PALETTE.q = ""; PALETTE.sel = 0;
  $("palinput").value = "";
  box.hidden = false;
  box.classList.remove("in"); void box.offsetWidth; box.classList.add("in");
  palRender();
  $("palinput").focus();
}
function closePalette(restore = true) {
  const box = $("palette"); if (!box || box.hidden) return;
  box.hidden = true; PALETTE.open = false;
  if (restore && PALETTE.prevFocus?.isConnected) PALETTE.prevFocus.focus?.({ preventScroll: true });
}
document.addEventListener("keydown", e => {
  if (e.code !== "KeyK" || e.altKey || e.shiftKey) return;
  if (PAL_MAC ? !(e.metaKey && !e.ctrlKey) : !(e.ctrlKey && !e.metaKey)) return;
  e.preventDefault(); e.stopPropagation();
  PALETTE.open ? closePalette() : openPalette();
}, true);
addEventListener("hashchange", () => closePalette(false));
