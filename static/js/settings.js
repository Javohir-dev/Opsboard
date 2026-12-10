const SRC_LABEL = { user: "set by you", auto: "detected", agent: "set by Claude", env: "env var", default: "default" };
function srcBadge(key) {
  const e = data.config?.[key] || {};
  const low = e.source === "auto" && e.confidence != null && e.confidence < 0.8;
  const title = [e.from ? "from: " + e.from : "", e.confidence != null ? "confidence " + e.confidence : ""].filter(Boolean).join(" · ");
  const s = low ? "low" : e.source || "default";
  const mark = s === "agent" ? icon("sparkle", 12) : '<span class="sdot"></span>';
  return `<span class="src src-${esc(s)}" title="${esc(title)}">${mark}<span class="sl">${low ? "please check" : SRC_LABEL[e.source] || e.source}</span>${low ? '<span class="sl2">— detected with low confidence</span>' : ""}</span>${low ? `<button class="linkbtn" data-confirm="${esc(key)}">Confirm</button>` : ""}${e.source === "user" && e.resettable ? `<button class="linkbtn" data-reset="${esc(key)}" title="Forget your value and use the detected or default one">Reset</button>` : ""}`;
}
const isLow = key => { const e = data.config?.[key] || {}; return e.source === "auto" && e.confidence != null && e.confidence < 0.8; };
const SEC_KEYS = {
  "sec-you": ["project.root", "ui.theme", "ui.language"],
  "sec-gitlab": ["review.host", "gitlab.url", "gitlab.project", "github.repo", "github.url"],
  "sec-jira": ["tasks.tracker", "jira.site", "jira.email", "jira.jql", "jira.projects", "jira.status_map"],
  "sec-workspace": ["project.profile", "project.worktrees", "db.container", "db.user"],
  "sec-claude": ["claude.bin", "claude.skills", "claude.fix_skill", "claude.permission_mode", "claude.reply_language"],
};
const sdot = () => '<span class="sdot"></span>';
const msep = '<span class="msep" aria-hidden="true"></span>';
function requiredList() {
  const host = conf("review.host") || "gitlab";
  return [
    ["project.root", "Project folder"],
    ...(host === "github"
      ? [["github.token", "GitHub access token"], ["github.repo", "GitHub repository"]]
      : [["gitlab.token", "GitLab access token"], ["gitlab.url", "GitLab server"], ["gitlab.project", "GitLab project"]]),
    ...(hasJira() ? [["jira.site", "Jira site"], ["jira.email", "Jira email"], ["jira.token", "Jira API token"]] : []),
  ];
}

const REJECTED = /\b(401|403)\b/;
function requiredState(key) {
  if (key.endsWith(".token")) {
    if (!data.config?._secrets?.[key]) return "missing";
    const err = key === "jira.token" ? data.jira?.error : key === "telegram.token" ? data.telegram?.error : data.review?.error;
    return err && REJECTED.test(err) ? "rejected" : "ok";
  }
  return conf(key) ? "ok" : "missing";
}
function setupMissing() {
  if (!data?.config) return [];
  return requiredList().filter(([k]) => requiredState(k) !== "ok").map(([k, label]) => ({ key: k, label, why: requiredState(k) }));
}
const req = key => requiredList().some(r => r[0] === key) ? '<span class="req" title="Required">*</span>' : "";
const SOUND_OPTS = [["Glass", "Glass"], ["Hero", "Hero"], ["Ping", "Ping"], ["Pop", "Pop"], ["Purr", "Purr"], ["Bottle", "Bottle"], ["Blow", "Blow"], ["Funk", "Funk"], ["Morse", "Morse"], ["Submarine", "Submarine"], ["Frog", "Frog"], ["Sosumi", "Sosumi"], ["Tink", "Tink"]];
function field(key, label, opts = {}) {
  const v = conf(key);
  const id = "f-" + key.replace(/\W/g, "-");
  label = label + req(key);
  const bad = requiredList().some(r => r[0] === key) && requiredState(key) !== "ok" ? "missing" : "";
  let input, extra = "";
  if (opts.type === "sound") {
    const open = ui.sndOpen === key;
    input = `<div class="sndpick" id="${id}"><button type="button" class="selbtn" data-snd-open="${esc(key)}" aria-haspopup="listbox" aria-expanded="${open}"><span>${esc(v)}</span>${icon("chevdown", 14)}</button><button type="button" class="setbtn quiet sndprev" data-sound-play="${esc(v)}" title="Listen to ${esc(v)}" aria-label="Listen to ${esc(v)}">${icon("playfill", 10)}</button>${open ? `<div class="sndmenu" role="listbox" aria-label="${esc(label)}">${opts.options.map(([val]) => { const on = String(v) === val; return `<div class="snd ${on ? "on" : ""}"><button type="button" class="sndname" role="option" aria-selected="${on}" data-sound-pick="${esc(key)}" data-v="${esc(val)}"><span class="chk">${on ? icon("check", 14) : ""}</span>${esc(val)}</button><button type="button" class="sndplay" data-sound-play="${esc(val)}" title="Listen to ${esc(val)}" aria-label="Listen to ${esc(val)}">${icon("playfill", 10)}</button></div>`; }).join("")}</div>` : ""}</div>`;
  }
  else if (opts.type === "seg") input = `<div class="seg" role="group" aria-label="${esc(label)}" id="${id}">${opts.options.map(([val, txt]) => { const on = String(v ?? "") === String(val); return `<button type="button" class="${on ? "on" : ""}" aria-pressed="${on}" data-seg-key="${esc(key)}" data-v="${esc(val)}">${esc(txt)}</button>`; }).join("")}</div>`;
  else if (opts.type === "select") input = `<span class="selwrap"><select id="${id}" data-set-key="${esc(key)}">${opts.options.map(([val, txt]) => `<option value="${esc(val)}" ${String(v) === String(val) ? "selected" : ""}>${esc(txt)}</option>`).join("")}</select>${icon("chevdown", 14)}</span>`;
  else if (opts.type === "toggle") input = `<label class="swt"><input type="checkbox" id="${id}" data-set-key="${esc(key)}" data-kind="bool" ${v ? "checked" : ""}><span class="tog"></span></label>`;
  else if (opts.readonly) input = `<div class="ro">${Array.isArray(v) ? (v.length ? v.map(x => `<span class="chip mono">${esc(x)}</span>`).join("") : "—") : esc(v || "—")}</div>`;
  else if (opts.type === "folder" || opts.type === "file") {
    const what = opts.type === "file" ? "file" : "folder";
    input = `<div class="pathpick"><span class="ifield">${icon(opts.type === "file" ? "sessions" : "folder", 14)}<input id="${id}" class="mono ${bad}" type="text" data-set-key="${esc(key)}" data-pick="${esc(key)}" data-pick-kind="${what}" value="${esc(v)}" placeholder="${esc(opts.placeholder || `Click to choose a ${what}`)}" spellcheck="false" readonly title="Click to choose a ${what}"></span><button class="setbtn" data-pick-btn="${esc(key)}" data-pick-kind="${what}" title="Choose a ${what}">Browse…</button></div>`;
    extra = `${msep}<button class="linkbtn" data-type-path="${esc(key)}">type path</button>`;
  }
  else {
    input = `<input id="${id}" class="${opts.mono ? "mono " : ""}${opts.unit ? "num " : ""}${bad}" type="${opts.type || "text"}" data-set-key="${esc(key)}" ${opts.type === "number" ? 'data-kind="int"' : ""} value="${esc(v)}" placeholder="${esc(opts.placeholder || "")}" spellcheck="false">`;
    if (opts.unit) input = `<div class="numline">${input}<span class="unit">${opts.unit}</span></div>`;
  }
  const lab = ["toggle", "select", "folder", "file", "number", "text", undefined].includes(opts.type) && !opts.readonly ? `<label for="${id}">${label}</label>` : `<div>${label}</div>`;
  return `<div class="frow ${opts.sub ? "sub" : ""}"><div class="flabel">${lab}${opts.help ? `<div class="fhelp">${opts.help}</div>` : ""}</div><div class="fctl">${input}<div class="fmeta">${opts.noSrc ? "" : srcBadge(key)}${opts.meta || ""}${extra}<span class="fmsg" id="msg-${id}"></span></div></div></div>`;
}
function secretRow(kind, label, help) {
  const masked = data.config?._secrets?.[kind + ".token"];
  const st = requiredState(kind + ".token");
  return `<div class="frow"><div class="flabel"><label for="tok-${kind}">${label}${req(kind + ".token")}</label><div class="fhelp">${help}</div>${st === "rejected" ? '<div class="fhelp err">The saved token was rejected — paste a new one.</div>' : ""}</div><div class="fctl">
    <div class="pathpick"><span class="ifield">${icon("key", 14)}<input id="tok-${kind}" class="${st !== "ok" ? "missing" : ""}" type="password" autocomplete="off" placeholder="${masked ? "saved " + esc(masked) + " — type to replace" : "paste token"}"></span><button class="setbtn" data-save-token="${kind}">Test &amp; save</button></div>
    <div class="fmeta"><span class="src">${icon("lock", 12)}<span class="sl">stored in ${esc(data.config?._secret_store || "config.json")}</span></span><span class="fmsg" id="msg-tok-${kind}"></span></div></div></div>`;
}
function checkAction(c) {
  const bad = c.ok === false, off = c.ok === null;
  const go = (section, focus, label) => ({ section, focus, label, attr: `data-goto-btn="${section}" ${focus ? `data-focus="${focus}"` : ""}` });
  switch (c.id) {
    case "project": return { section: "sec-you", label: bad ? "Choose folder" : "Change", attr: 'data-pick-btn="project.root"' };
    case "gitlab": return go("sec-gitlab", bad ? "tok-gitlab" : "", bad ? "Fix" : "Edit");
    case "github": return go("sec-gitlab", bad ? "tok-github" : "", bad ? "Fix" : "Edit");
    case "jira": return go("sec-jira", bad ? (conf("jira.site") ? "tok-jira" : "f-jira-site") : "", bad ? "Fix" : "Edit");
    case "docker": return bad || off ? { section: "sec-workspace", label: "Start Docker", attr: 'data-act="start-docker"' } : { section: "sec-workspace", label: "Show", attr: 'data-href="#/docker"' };
    case "postgres": return bad || off ? go("sec-workspace", "f-db-container", "Fix") : { section: "sec-workspace", label: "Show", attr: 'data-href="#/postgres"' };
    case "claude": return go("sec-claude", bad || off ? "f-claude-bin" : "", bad || off ? "Fix" : "Edit");
    default: return go("sec-claude", "", "View");
  }
}
function gotoSection(id, focus) {
  const sec = $(id); if (!sec) return;
  sec.scrollIntoView({ behavior: "smooth", block: "start" });
  sec.classList.remove("flash"); void sec.offsetWidth; sec.classList.add("flash");
  if (focus && $(focus)) setTimeout(() => { $(focus).focus({ preventScroll: true }); }, 450);
}
const CHECK_LABEL = { project: "Project", gitlab: "GitLab", github: "GitHub", jira: "Jira", docker: "Docker", postgres: "Postgres", claude: "Claude CLI", "fix-skill": "Fix skill" };
const SETUP_PROMPT = `Set up Opsboard (a local dashboard, CLI: opsboard) for this project. Work only through the opsboard CLI; do not edit its files by hand.

1. Run \`opsboard doctor --json\` and \`opsboard detect --json\` and read both.
2. If project.root is not this folder: \`opsboard config set project.root "$PWD" --source agent\`.
3. \`opsboard detect --apply\`, then check what is still missing in \`opsboard doctor\`.
4. Fill what detection could not, each with \`opsboard config set <key> <value> --source agent --from "<how you found it>"\`:
   review.host (gitlab or github, from the git remote), gitlab.url + gitlab.project or github.repo,
   tasks.tracker (jira if the team uses Jira — look for atlassian.net links in recent commits or merge request descriptions — otherwise none), jira.site, jira.email (ask me),
   project.profile (one of the file names in the profiles folder of \`opsboard home\` — pick the one that matches this repository's layout),
   db.container / db.user if the project runs Postgres in Docker.
5. Tokens: never ask me to paste a token into the chat. Tell me which ones are needed and to run, in my own terminal: \`opsboard secret set gitlab.token\` (or github.token, jira.token). Wait until I say it is done.
6. Fix skill: if \`opsboard config get claude.skills\` shows a skill that fixes review threads, set claude.fix_skill to it. Otherwise offer — do not do it unasked — to write one in .claude/skills/fix-review from examples/fix-skill/SKILL.md in \`opsboard home\`, filling in this project's test and lint commands, and check it with \`opsboard skill check fix-review\`.
7. Claude usage: never read Claude Code's own sign-in (the Keychain item "Claude Code-credentials" or ~/.claude/.credentials.json) and never change claude.live_usage yourself. If I want my plan limits in the sidebar, tell me to switch on Settings → Claude → Live Claude usage myself and choose Always Allow when macOS asks.
8. Finish with \`opsboard doctor\` and tell me in one short list what is set, what is still missing and why.`;
function setupBox(open) {
  return `<details class="panel setupclaude" ${open ? "open" : ""}><summary>${icon("sparkle", 14)}<b>Set up with Claude</b><span class="muted">Paste this into Claude Code in your project folder — it fills these settings for you.</span></summary>
    <pre class="prompt" translate="no">${esc(SETUP_PROMPT)}</pre>
    <div class="row"><button class="btn-primary" data-copy-setup="1">Copy prompt</button><span class="fmsg" id="msg-setup"></span></div></details>`;
}
const SET_SECTIONS = [["sec-you", "You"], ["sec-gitlab", "Code host"], ["sec-jira", "Tasks"], ["sec-workspace", "Workspace"], ["sec-claude", "Claude"], ["sec-telegram", "Telegram"], ["sec-keys", "Keyboard shortcuts"], ["sec-adv", "Advanced"]];
function statusSection(gate) {
  const doc = ui.doctor;
  const okN = doc ? doc.filter(c => c.ok === true).length : 0;
  const tone = !doc ? "" : doc.some(c => c.ok === false) ? "bad" : okN === doc.length ? "ok" : "warn";
  const cells = doc ? doc.map(c => {
    const a = checkAction(c), st = c.ok === true ? "ok" : c.ok === false ? "bad" : "skip";
    return `<div class="check ${st}" title="${esc(c.detail)}" data-goto="${a.section}" ${a.focus ? `data-focus="${a.focus}"` : ""} role="button" tabindex="0"><div class="chead"><span class="dot ${st === "skip" ? "" : st}"></span><b>${CHECK_LABEL[c.id] || c.id}</b><button class="checkact ${c.ok === false ? "bad" : ""}" ${a.attr}>${a.label}</button></div><span class="muted">${esc(c.detail)}</span></div>`;
  }).join("") : '<div class="check skip"><span class="muted">Checking…</span></div>';
  const setup = gate ? "" : `<div class="check setupcell"><div class="chead">${icon("sparkle", 14)}<b>Set up with Claude</b><button class="linkbtn" data-copy-setup="1">Copy prompt</button></div><span class="muted">Paste this into Claude Code in your project folder — it fills these settings for you.</span><span class="fmsg" id="msg-setup"></span></div>`;
  return `<section class="setstatus"><h2>Status${doc ? `<span class="stag ${tone}">${sdot()}${okN} of ${doc.length} ok</span>` : ""}<span class="h2-actions"><button class="setbtn quiet" data-act="detect">Re-detect</button><button class="setbtn" data-act="doctor">${icon("refresh", 14)}Run checks</button></span></h2>
      <div class="setcard"><div class="checks">${cells}${setup}</div></div>
      <div class="fmsg mt-2" id="msg-detect"></div></section>`;
}
function setNav() {
  const cur = ui.setSec || "sec-you";
  return `<nav class="setnav" aria-label="Settings sections">${SET_SECTIONS.map(([id, l]) => `<a href="#/settings" data-goto-btn="${id}" class="${id === cur ? "on" : ""}" ${id === cur ? 'aria-current="true"' : ""}>${l}${(SEC_KEYS[id] || []).some(isLow) ? '<span class="navwarn" title="A value to confirm"></span>' : ""}</a>`).join("")}</nav>`;
}
function pageSettings() {
  const first = !conf("project.root");
  const statuses = Object.entries(conf("jira.status_map") || {});
  const skills = conf("claude.skills") || [];
  const fix = conf("claude.fix_skill");
  const missing = setupMissing();
  return `<div class="setpage"><div class="pagehead"><h1>Settings</h1><span class="sub">${icon("lock", 14)}<span>Saved in ${esc(data.paths?.config || "config.json")} · tokens in ${esc(data.config?._secret_store || "config.json")}, sent only to your code host and Jira</span></span></div>
    ${missing.length ? `<section><div class="panel setup gate"><b>${first ? "Welcome to Opsboard. " : ""}Finish the required settings to open the dashboard.</b>
        <span class="muted">Fields marked <span class="req">*</span> are required. ${first ? "Start with your project folder — GitLab and the database are detected from it." : ""}</span>
        <ul>${missing.map(m => `<li><span class="req">*</span> ${esc(m.label)} — ${m.why === "rejected" ? "the saved token was rejected" : "not set"}</li>`).join("")}</ul></div>${setupBox(first)}</section>` : ""}
    ${statusSection(missing.length)}
    <div class="setgrid">${setNav()}<div class="setbody">
    <section id="sec-you"><h2>You</h2><div class="panel form">
      ${field("project.root", "Project folder", { type: "folder", placeholder: "Click to choose your project folder", help: "The checkout you work in. Everything else is detected from here." })}
      ${field("ui.theme", "Theme", { type: "seg", options: [["system", "System"], ["light", "Light"], ["dark", "Dark"]] })}
      ${field("ui.language", "Language", { type: "select", options: [["", "Browser default"], ["en", "English"], ["uz", "O'zbekcha"], ["ru", "Русский"]], help: "The page switches language right away." })}
    </div></section>
    <section id="sec-gitlab"><h2>Code host</h2><div class="panel form">
      ${field("review.host", "Host", { type: "seg", options: [["gitlab", "GitLab"], ["github", "GitHub"]], help: "Where your merge / pull requests live. Detected from the project's git remote." })}
      ${conf("review.host") === "github" ? `
      ${secretRow("github", "Access token", 'Fine-grained token with <i>Pull requests</i>, <i>Contents</i> (read) and <i>Checks</i> (read) — GitHub → Settings → Developer settings → Personal access tokens. Add <i>Pull requests: write</i> if your fix skill replies to reviews.')}
      ${field("github.repo", "Repository", { placeholder: "owner/name", mono: true })}
      ${field("github.url", "Server", { placeholder: "https://github.com", help: "Change only for GitHub Enterprise Server." })}
      ${signedIn("github.username")}` : `
      ${secretRow("gitlab", "Access token", 'Personal access token with the <code>read_api</code> scope (<code>api</code> if your fix skill replies to threads) — GitLab → Preferences → Access tokens.')}
      ${field("gitlab.url", "Server", { placeholder: "https://gitlab.example.com" })}
      ${field("gitlab.project", "Project", { placeholder: "group/project", mono: true })}
      ${signedIn("gitlab.username")}`}
    </div></section>
    <section id="sec-jira"><h2>Tasks</h2><div class="panel form">
      ${field("tasks.tracker", "Tracker", { type: "seg", options: [["", "Automatic"], ["jira", "Jira"], ["none", "None"]], help: "Task keys such as <code>ABC-123</code> in titles link merge / pull requests to tasks. <i>None</i>: tasks from merge / pull requests only." })}
      ${hasJira() ? `
      ${field("jira.site", "Site", { placeholder: "https://your-team.atlassian.net" })}
      ${field("jira.email", "Email", { placeholder: "you@company.com" })}
      ${secretRow("jira", "API token", 'Create one at <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank">id.atlassian.com → API tokens</a>.')}
      ${signedIn("jira.name")}
      ${field("jira.jql", "Which tasks", { mono: true, help: "JQL query. Default: tasks assigned to you." })}
      ${field("jira.projects", "Project keys", { readonly: true, help: "Used to link merge requests to tasks." })}
      ${statuses.length ? `<div class="frow wide"><div class="whead"><div class="flabel"><div>Status → column</div><div class="fhelp">Where each Jira status lands on the Tasks board.</div></div><div class="fmeta">${srcBadge("jira.status_map")}<span class="fmsg" id="msg-smap"></span></div></div><div class="smap">${statuses.map(([s, b]) => `<label><span>${esc(s)}</span>${icon("arrowr", 14)}<span class="selwrap"><select data-status="${esc(s)}">${BUCKETS.map(([k, l]) => `<option value="${k}" ${k === b ? "selected" : ""}>${l}</option>`).join("")}</select>${icon("chevdown", 14)}</span></label>`).join("")}</div></div>` : ""}` : ""}
    </div></section>
    <section id="sec-workspace"><h2>Workspace</h2><div class="panel form">
      ${field("project.profile", "Project profile", { type: "select", options: (data.profiles || ["generic"]).map(p => [p, p]), help: "Layout conventions: worktrees, QA containers and databases, Jira status names, task areas. Add your own overrides in <code>profile.local.json</code>." })}
      ${field("project.worktrees", "Worktrees folder", { type: "folder", help: "Leave empty to use <code>git worktree list</code>." })}
      ${field("db.container", "Postgres container", { placeholder: "project-db-1", mono: true })}
      ${field("db.user", "Postgres user", { placeholder: "odoo", mono: true })}
    </div></section>
    <section id="sec-claude"><h2>Claude</h2><div class="panel form">
      ${field("claude.bin", "Claude CLI", { type: "file", help: "The <code>claude</code> executable used for background runs.", meta: conf("claude.version") ? `${msep}<span>version ${esc(conf("claude.version"))}</span>` : "" })}
      <div class="frow"><div class="flabel"><div>Skills</div><div class="fhelp">Found in the project's and your own <code>.claude/skills</code>.</div></div><div class="fctl"><div class="ro">${skills.map(s => `<span class="chip mono ${s === fix ? "live" : ""}">${s === fix ? icon("check", 12) : ""}${esc(s)}</span>`).join("") || "—"}</div><div class="fmeta">${srcBadge("claude.skills")}${skills.length ? `${msep}<span>${plural(skills.length, "skill")}</span>` : ""}${fix && skills.includes(fix) ? `${msep}<span class="fixleg">${icon("check", 12)}fix skill</span>` : ""}</div></div></div>
      ${field("claude.fix_skill", "Fix skill", { type: "select", options: [["", "None"], ...skills.map(s => [s, s])], help: "Run by ⋯ → Run fix on your merge requests. Any skill that follows <a href=\"https://github.com/Javohir-dev/opsboard/blob/main/docs/fix-skill.md\" target=\"_blank\">the fix-skill contract</a>." })}
      ${field("notify.battery_low", "Low battery alert", { type: "number", unit: "%", help: "A notification (and a Telegram message) when the battery drops below this percentage while it discharges. 0 turns it off." })}
      ${field("notify.threads", "New review threads", { type: "toggle", help: "A notification (and a Telegram message) when someone opens a review thread on one of your open requests. Off: threads opened meanwhile are not announced later." })}
      ${field("notify.sound", "Notification sounds", { type: "toggle", help: "A short system sound with each notification. Low battery and failed or stopped fixes always use a warning sound." })}
      ${field("notify.sound_main", "Sound for merges", { type: "sound", sub: true, options: SOUND_OPTS, help: "A merge request was merged, or a fix finished. ▶ plays a sound, its name picks it." })}
      ${field("notify.sound_other", "Sound for everything else", { type: "sound", sub: true, options: SOUND_OPTS, help: "Review threads, agent questions, account switches and the rest. ▶ plays a sound, its name picks it." })}
      ${field("claude.background_runs", "Background runs", { type: "toggle", help: "Let the dashboard start the fix skill in the background." })}
      ${field("claude.permission_mode", "Permission mode", { type: "seg", options: [["auto", "auto"], ["acceptEdits", "acceptEdits"], ["manual", "manual"]], help: "Used by background runs." })}
      ${field("claude.reply_language", "Reply language", { type: "select", options: [["thread", "Same as the review thread"], ["uz", "Uzbek"], ["ru", "Russian"], ["en", "English"]], help: "Passed to the fix skill as <code>OPS_REPLY_LANGUAGE</code> for its thread replies." })}
      ${field("claude.live_usage", "Live Claude usage", { type: "toggle", help: "Your plan limits in the sidebar, asked from Anthropic every 10 minutes (less often if Anthropic asks to slow down) with Claude Code's own sign-in. Off: no limits at all — the sidebar shows CPU, RAM and swap instead, and Overview leaves out the machine tiles. The token is read from the Keychain (macOS asks once — choose <i>Always Allow</i>), kept in memory only and never renewed here." })}
    </div></section>
    ${telegramSection()}
    <section id="sec-keys"><h2>Keyboard shortcuts<span class="h2-actions"><span class="fmsg" id="msg-hk"></span><button class="setbtn quiet" data-hk-reset="1">Reset to defaults</button></span></h2><div class="panel form">
      <div class="hkintro">Click a field and press the keys. A sequence like <kbd>g</kbd> <kbd>t</kbd> means: press <kbd>g</kbd>, then <kbd>t</kbd>. Backspace clears. Plain keys are ignored while you type in a field; shortcuts with <kbd>alt</kbd> <kbd>ctrl</kbd> <kbd>cmd</kbd> work everywhere. Press <kbd>?</kbd> to see them all.</div>
      <div class="hkgrid">${hotkeys().map(h => `<div class="hkcell"><label for="hk-${esc(h.page)}">${esc(h.label)}</label><input type="text" id="hk-${esc(h.page)}" class="hkinput" readonly data-hk-record="${h.page}" value="${esc(h.combo)}" placeholder="not set" title="default: ${esc(h.def)}"></div>`).join("")}</div>
    </div></section>
    <section id="sec-adv"><h2>Advanced</h2><div class="panel form">
      ${field("refresh.tasks_seconds", "Jira / GitLab refresh", { type: "number", unit: "sec", help: "Seconds between automatic updates (30–3600)." })}
      ${field("server.port", "Port", { type: "number", help: "Takes effect after <code>opsboard restart</code>." })}
      <div class="frow"><div class="flabel"><div>Version</div><div class="fhelp">Start at login: <code>opsboard autostart on</code>.</div></div><div class="fctl"><div class="ro">${esc(data.version?.current || "")}${data.version?.update ? ` <span class="badge warn">${esc(data.version.latest)} available</span> — run <code>opsboard update</code>` : ""}</div></div></div>
    </div></section></div></div></div>`;
}
function signedIn(key) {
  const v = conf(key);
  return `<div class="frow"><div class="flabel"><div>Signed in as</div></div><div class="fctl"><div class="ro signed">${v ? `${icon("check", 14)}<span translate="no">${esc(v)}</span>` : '<span class="muted">—</span>'}</div></div></div>`;
}
async function loadDoctor() {
  try { ui.doctor = await (await fetch("/api/doctor")).json(); } catch (e) {}
  if (route().page === "settings") rerenderSettings();
}
function rerenderSettings() { render(); }
async function saveSetting(key, value, msgId) {
  const msg = $(msgId);
  if (msg) { msg.className = "fmsg muted"; msg.textContent = "Saving…"; }
  const r = await (await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, value }) })).json();
  if (!r.ok) { if (msg) { msg.className = "fmsg err"; msg.textContent = r.error; } return; }
  data.config[key] = r.entry;
  if (key === "ui.theme") applyTheme();
  if (key === "ui.language") return location.reload();
  if (msg) { msg.className = "fmsg okmsg"; msg.textContent = "Saved"; }
  setTimeout(async () => { data = await (await fetch("/api/state")).json(); rerenderSettings(); loadDoctor(); }, 900);
}
function applyTheme() {
  const t = conf("ui.theme");
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  else if (t === "system") delete document.documentElement.dataset.theme;
}

function telegramSection() {
  const tg = data.telegram || {};
  const masked = data.config?._secrets?.["telegram.token"] || "";
  const state = !tg.configured ? "" : tg.error ? `<span class="stag bad" title="${esc(tg.error)}">${sdot()}${esc(tg.error.slice(0, 60))}</span>` : tg.running ? `<span class="stag ok">${sdot()}connected</span>` : `<span class="stag">${sdot()}connecting…</span>`;
  const editing = !tg.configured || ui.tgEdit;
  const tokenRow = editing
    ? `<div class="frow"><div class="flabel"><label for="tok-telegram">Bot token</label><div class="fhelp">Create a bot with <a href="https://t.me/BotFather" target="_blank">@BotFather</a> (<code>/newbot</code>) and paste the token it gives you. It is kept in ${esc(data.config?._secret_store || "config.json")}; the bot runs inside Opsboard and needs no public address.</div></div>
        <div class="fctl tgtoken"><div class="pathpick"><span class="ifield">${icon("key", 14)}<input id="tok-telegram" type="password" autocomplete="off" spellcheck="false" placeholder="123456789:AA…"></span><button class="btn-primary" data-save-token="telegram">Save</button></div>
          <div class="fmeta">${tg.configured ? '<button class="linkbtn" data-tg-edit="0">Cancel</button>' : ""}<span class="fmsg" id="msg-tok-telegram"></span></div></div></div>`
    : `<div class="frow"><div class="flabel"><div>Bot</div><div class="fhelp">The token is saved and hidden.</div></div>
        <div class="fctl"><div class="tgline"><b translate="no">@${esc(tg.bot || "…")}</b><span class="muted mono">${esc(masked)}</span><span class="grow"></span><button class="setbtn" data-tg-edit="1">Change token</button><button class="setbtn danger" data-tg="forget">Forget the bot</button></div>
          <div class="fmeta"><span class="fmsg" id="msg-tok-telegram"></span></div></div></div>`;
  const link = !tg.configured || editing ? "" : tg.linked
    ? `<div class="frow"><div class="flabel"><div>Linked chat</div><div class="fhelp">Only this Telegram account can use the bot; everyone else is ignored.</div></div><div class="fctl"><div class="tgline"><b translate="no">${tg.user ? "@" + esc(tg.user) : "linked"}</b><span class="grow"></span><button class="setbtn" data-tg="test">${icon("send", 14)}Send a test message</button><button class="setbtn quiet" data-tg="unlink">Unlink</button></div><div class="fmeta"><span class="fmsg" id="msg-tg"></span></div></div></div>`
    : `<div class="frow tgstart"><div class="flabel"><div>Start the bot</div><div class="fhelp">Open the bot in Telegram and press <b>Start</b>. That sends a one-time code (valid 15 minutes) and links your Telegram account to this Opsboard.</div></div>
        <div class="fctl">${tg.link ? `<a class="btn-primary tglink" href="${esc(tg.link)}" target="_blank">${icon("play", 16)}Start @${esc(tg.bot)} in Telegram</a><div class="fmeta"><span class="muted fs-sm">or send <code>/start ${esc(tg.code)}</code> to @${esc(tg.bot)}</span></div>` : '<div class="ro muted">waiting for the bot to connect…</div>'}</div></div>`;
  const linked = tg.configured && !editing;
  const web = tg.webapp || {};
  return `<section id="sec-telegram"><h2>Telegram${state}</h2><div class="panel form">
      ${tokenRow}
      ${link}
      ${linked ? field("telegram.notify", "Notifications", { type: "toggle", help: "A message when someone opens a review thread on one of your open requests, and when one of your requests is merged." }) : ""}
      ${linked ? field("telegram.claude_wait", "Claude waiting alert", { type: "toggle", help: "When a Claude Code session on this Mac asks for permission or asks you a question, it comes to Telegram at once. In VS Code sessions you can answer there with buttons or a reply; the dialog on the Mac stays open and the first answer wins. Works in every project and every new session through hooks in <code>~/.claude/settings.json</code>." }) : ""}
      ${linked && conf("telegram.claude_wait") ? field("telegram.claude_wait_idle", "Also when Claude finished", { type: "toggle", sub: true, help: "Also send it when a session finished its work and waits for your next message." }) : ""}
      ${linked && conf("telegram.claude_wait") ? field("telegram.claude_wait_minutes", "Alert after", { type: "number", unit: "min", sub: true, help: "For “Also when Claude finished”: minutes without your next message before it is sent (1–60)." }) : ""}
      ${linked ? field("telegram.claude_chat", "Claude chat", { type: "toggle", help: "Messages that are not commands go to Claude Code on this Mac (in your project folder) and the answer comes back to Telegram. The conversation continues until you send /new." }) : ""}
      ${linked && conf("telegram.claude_chat") ? field("telegram.language", "Bot language", { type: "select", sub: true, options: [["auto", "Auto — the language of your message"], ["uz", "O'zbekcha"], ["ru", "Русский"], ["en", "English"]], help: "The language of the waiting messages while Claude works on an answer." }) : ""}
      ${linked && conf("telegram.claude_chat") ? field("telegram.chat_permission", "What Claude may do", { type: "select", sub: true, options: [["plan", "Read and answer only"], ["acceptEdits", "Also edit files"], ["auto", "Edit files and run commands (auto mode)"]], help: "Claude Code's permission mode for chat messages. <i>Read and answer only</i> lets it look at your code and answer, but not change anything." }) : ""}
      ${linked && tg.linked ? field("telegram.webapp", "Mini App", { type: "toggle", help: "Opens Opsboard inside Telegram from the bot's menu button. It goes through a Cloudflare quick tunnel, so Opsboard gets a public https address; only your linked Telegram account can sign in (Telegram signs every opening), tokens and settings cannot be changed from there, and the address changes on every start." }) : ""}
      ${linked && tg.linked && conf("telegram.webapp") ? `<div class="frow sub"><div class="flabel"><div>Mini App status</div><div class="fhelp">Open it with the <b>Opsboard</b> button next to the message field in the bot.</div></div><div class="fctl"><div class="tgline">${web.url ? `<span class="stag ok">${sdot()}open</span><a class="mono weburl" href="${esc(web.url)}" target="_blank" translate="no">${esc(web.url)}</a><button class="setbtn quiet icon" data-copy="${esc(web.url)}" title="Copy address" aria-label="Copy address">${icon("copy", 14)}</button>` : web.error ? `<span class="stag bad">${sdot()}${esc(web.error)}</span>` : `<span class="stag">${sdot()}starting…</span>`}</div></div></div>` : ""}
    </div></section>`;
}
document.addEventListener("click", e => {
  const ed = e.target.closest("[data-tg-edit]");
  if (!ed) return;
  ui.tgEdit = ed.dataset.tgEdit === "1";
  ui.forcePatch = true;
  rerenderSettings();
  if (ui.tgEdit) setTimeout(() => $("tok-telegram")?.focus(), 30);
});
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-tg]");
  if (!b) return;
  const action = b.dataset.tg, msg = $("msg-tg");
  if (action === "forget" && !confirm(t("Forget the Telegram bot and the linked chat?"))) return;
  b.disabled = true;
  try {
    const r = await (await fetch("/api/telegram", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) })).json();
    if (msg) { msg.className = r.ok ? "fmsg okmsg" : "fmsg err"; msg.textContent = r.ok ? (action === "test" ? t("Sent — check Telegram") : t("Done")) : r.error; }
    data = await (await fetch("/api/state")).json(); rerenderSettings();
  } finally { b.disabled = false; }
});
document.addEventListener("click", e => {
  const sg = e.target.closest("[data-seg-key]");
  if (sg) {
    if (sg.classList.contains("on")) return;
    const box = sg.closest(".seg");
    box.querySelectorAll("button").forEach(b => { const on = b === sg; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    saveSetting(sg.dataset.segKey, sg.dataset.v, "msg-" + box.id);
    return;
  }
  const op = e.target.closest("[data-snd-open]");
  if (op) { ui.sndOpen = ui.sndOpen === op.dataset.sndOpen ? null : op.dataset.sndOpen; render(); return; }
  const pick = e.target.closest("[data-sound-pick]");
  if (pick) {
    ui.sndOpen = null;
    const dd = pick.closest(".sndpick"), v = pick.dataset.v;
    setTimeout(() => {
      dd.querySelector(".sndmenu")?.remove();
      dd.querySelector(".selbtn > span").textContent = v;
      dd.querySelector(".selbtn").setAttribute("aria-expanded", "false");
      dd.querySelector(".sndprev").dataset.soundPlay = v;
    }, 0);
    return;
  }
  if (ui.sndOpen && !e.target.closest(".sndpick")) { ui.sndOpen = null; render(); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && ui.sndOpen) { const k = ui.sndOpen; ui.sndOpen = null; render(); document.querySelector(`[data-snd-open="${CSS.escape(k)}"]`)?.focus(); }
});
addEventListener("scroll", () => {
  if (route().page !== "settings") return;
  const secs = SET_SECTIONS.map(([id]) => $(id)).filter(Boolean);
  if (!secs.length) return;
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let cur = secs[0].id;
  for (const s of secs) if (s.getBoundingClientRect().top <= 140) cur = s.id;
  if (atEnd) cur = secs[secs.length - 1].id;
  if (cur === ui.setSec) return;
  ui.setSec = cur;
  document.querySelectorAll(".setnav a").forEach(a => { const on = a.dataset.gotoBtn === cur; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
}, { passive: true });
