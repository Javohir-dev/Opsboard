# Changelog

All notable changes. Versions follow [semantic versioning](https://semver.org/); `opsboard update` installs the newest tagged version.

## Unreleased

### Added
- Telegram `/help` is sectioned (commands, Claude chat, hashtags with what each means) and follows the bot's language (Uzbek, English, Russian). `EXTRA_COMMANDS` entries may carry localized descriptions as a third item.
- Every templated Telegram message ends with a hashtag, so one kind can be found by tapping it: `#merge`, `#thread`, `#fix`, `#savol` (Claude questions), `#claude`, `#batareya`; `telegram.tagged()` adds one to messages sent from local extensions. Messages edited with a status keep the tag last.
- Telegram merge messages always use the same header (*🥳 Congrats — !N got merged!*) instead of a random one.
- *Settings → Claude → New review threads* turns the new-thread notification (bell, sound, desktop and Telegram) off and on; on by default. Threads opened while it is off are not announced later.
- **Claude accounts — sign in with Claude:** an account can be signed in with Claude itself instead of a setup token (*Add account → Sign in with Claude*, or ⋯ → *Sign in with Claude…* on a token account; Claude Code opens the browser, in its own config folder). The account Claude Code is signed in to is listed by itself. Signed-in accounts show the Fable limit and their plan, and switching to one replaces Claude Code's own sign-in (the one it replaces is saved first, only the sign-in is swapped — MCP sign-ins stay), so every session follows within about half a minute and *Account & Usage* inside Claude Code keeps working. Setup-token accounts still work as before. Live usage is asked from Anthropic at most every 10–15 minutes per account, because Claude Code's own usage panel shares that limit.
- **Claude accounts** page in the sidebar, a compact table: each account with its session, weekly and Fable limits (bars mark the 60% target and the 80% switch point), its state (*In use*, *Next up*, *Excluded*, *Limit reached*, *Token expired*, *Just added*) and *Switch* or a ⋯ menu (switch, refresh usage, edit, copy name, include in auto-switch, remove). **Add account** walks through `claude setup-token`, checks the pasted token with Claude as you paste it, and can include it in auto-switch or switch to it at once. **Edit account**: label, replace the token (only with one of the same account), include in auto-switch and the order when several have room (*Use first*, *Normal*, *Last resort*). A manual switch asks first with *From → To* (can be turned off) and shows a toast with **Undo**. **Auto-switch rules**: ask first or switch without asking, trigger and target percentages, which limits to watch (session, weekly, Fable), where to ask (sidebar, Telegram, desktop) and what to do when no account is below the target. When the account in use passes the trigger, a banner on the page, the sidebar and Telegram offer the account with the most room (*Snooze 30m* / *Switch to …*). Limits are read through Claude Code itself (one tiny Haiku request, every 3 min for the account in use, 15 min for the rest); switching writes `CLAUDE_CODE_OAUTH_TOKEN` into `~/.claude/settings.json` for new sessions (VS Code included). The same subscription is never listed twice and Opsboard never deletes an account by itself.
- **Low battery alert:** when the battery drops below 15% while discharging, with how long it lasts at this rate (macOS's estimate, else the drop of the last half hour) — once, in the bell (with a sound) and in Telegram; *Settings → Claude → Low battery alert* sets the level (0 = off).
- Jira by sprint: the board shows the active sprint (pick another sprint, the backlog or all issues); the list is Jira's backlog — each open sprint with its dates and status counts, then the backlog without finished issues. The sprint field is found automatically.
- **Jira page like Jira:** a board with a column per Jira status and cards with type, key, priority, epic, labels, the linked request and its threads; a list view; quick filters (needs attention, Claude working, with a request, hide done, type, priority); an issue panel with details, the description and comments as Jira renders them.
- When a fix run ends, its request is reloaded from GitLab at once (and again 20 seconds later), so resolved threads stop showing as open.
- Unresolved threads on the request page show when the fix skill is working on the request (*mr-fix is on it · 6m*) and which threads it has replied to.
- Telegram fix buttons always push, reply and resolve: **⚡ ultra** (with tests) and **🚀 ultra-skip** (quick checks). Runs record where they were started (dashboard or Telegram).
- Requests assigned to you count as yours: listed with an *Assigned* chip, notified in Telegram (with the fix buttons), and open to the fix skill and `opsboard review`.
- A notification when one of your requests is merged — in the bell and as a Telegram message with who merged it, the branches, how long it was open, threads and approvals.
- Telegram thread notifications are one short message per request with **▶ fix** and **⚡ fix ultra** buttons; the message itself shows the run starting and its result. A request can have only one fix running at a time.
- Request threads like GitLab's: on *Overview* each thread shows the lines it was left on, and every open thread has a reply box and *Resolve thread* (⌘↵ sends). Replying needs a token with the `api` scope.
- **Worktrees → Clean up:** removes a worktree with its branch, server container and databases after showing what goes and warning about uncommitted changes, unpushed commits, an open merge request or a session still working there; a forced clean-up when you confirm anyway.
- **Telegram bot** (*Settings → Telegram*): runs inside Opsboard and links to one Telegram account with a one-time code. Notifies you of new review threads; `/mrs`, `/mr` and `/sessions` (working sessions with their agents); optional **Claude chat** that sends your messages to Claude Code on your Mac (read-only by default).
- **Fix run progress:** a fix tab on the request page with the steps of the run, the threads it handled and a live feed of Claude's messages, commands and edits; earlier runs can be picked. Background runs, the running badge and run notifications open it. Skills can name their steps with optional `OPS_STEP` lines (`docs/fix-skill.md`).
- Request *Overview* sidebar like GitLab's: assignees, reviewers with their review state, labels, milestone, tasks, time tracking and participants, with avatars.
- Request page header and tabs like GitLab: *Overview* (description rendered with marked + DOMPurify, Mermaid diagrams, pipeline, approvals, threads, reviewers, labels), *Commits*, *Pipelines* / *Checks* and *Changes*. The libraries are vendored; Mermaid loads only when a description has a diagram.
- Request page changes look like GitLab's: a file tree with search and list / tree views, syntax colouring (highlight.js, vendored), *Viewed* per file, copy path, file mode changes, expand / collapse all, and a toggle for the threads column.
- A notification for every new review thread on your open requests; it opens the request page at that thread.
- Request page threads look like GitLab's: who started it on which line and when, resolved ones folded into *N replies · Last reply by …*; a counter with ↑ ↓ steps through the unresolved ones. Plain comments are left out.
- **Merge / pull request page:** a title opens the request inside Opsboard — the diff file by file, and the threads on the right with their replies; resolved threads are folded. Markers link diff lines and threads both ways.
- A short system sound with each notification (a different one when a run failed or stopped); *Settings → Claude → Sound when a fix finishes*, on by default.
- *Settings → Claude → Claude usage in the sidebar* (on by default). Off: the sidebar shows CPU, RAM and swap, and Overview leaves out the machine tiles.
- **Notifications:** a bell next to the logo counts finished fix runs (pushed, committed, stopped, failed); click an entry to jump to its merge request on Overview, which lights up once. Optional browser alerts, and a system notification (macOS Notification Center, `notify-send` on Linux) when no dashboard tab is showing them.
- *Settings → Claude → Live Claude usage* (on by default; switching it takes effect at once): plan limits every minute with Claude Code's own sign-in, falling back to the cache when it is missing, expired or rejected. Off: no limits at all — the sidebar shows CPU, RAM and swap, and Overview leaves out the machine tiles.
- README section *Claude usage* with setup and troubleshooting; the sidebar tells you to run `/usage` when there is nothing saved yet.
- Agents cannot switch *Live Claude usage* on through `opsboard config` (`--source agent` is refused); the setup prompt tells Claude never to read Claude Code's sign-in.

### Fixed
- Images uploaded to GitLab show in descriptions and threads: Opsboard fetches them with your token (the browser could not, the project is private), and GitLab's `{width=… height=…}` sizes them instead of showing as text.
- Notifications carry their own title and text, so a tab opened before an update never shows *undefined*.
- Agents started by a Claude Code *Workflow* show up under their session (running, completed or failed, with the workflow phase); they were missing because they live in `subagents/workflows/`.
- A fix run stays *running* until its Claude process exits; a run with background jobs was marked done after its first turn, so only one of several runs showed as in progress.

### Changed
- ToDo lists the newest notes first: **+ New note** is at the top and adds there, Enter opens the new line above the current one, and a restored note comes back on top.
- The Warning tag is plain text like ToDo and Done, and Overview lists Warning notes next to ToDo.
- Overview leaves out the ToDo and open-requests blocks when they have nothing to show.
- Notes is called **ToDo**; on Overview the first five ToDo come right after the open requests (*show all* for every note, a link to the rest).
- The Tasks page is called **Jira** when Jira is the tracker, and the requests page is named after the host — **GitLab** or **GitHub** — in the menu, the page titles and the shortcuts list.
- Overview starts with the machine; task attention stays on the Tasks page. Expired limits are no longer shown as current.

## 0.10.0 — 2026-10-15

First public release.

### What it does
- **Sessions:** every running Claude Code session with its agents, background jobs, skills, MCP servers, containers, databases and worktrees, and your messages with how long each answer took.
- **Claude usage** in the sidebar: session (5 h), weekly and per-model limits with reset times and the account they belong to, read from Claude Code's own cache — no token.
- **Tasks:** Jira tasks (or just the task keys in your titles) joined with your merge / pull requests: status columns, kanban, review threads, conflicts, colour marks, minimize.
- **Merge / pull requests** from GitLab or GitHub, like the host's own list: labels, pipeline or checks, reviewers, approvals, threads.
- **Fix skills:** ⋯ → Run fix starts a Claude Code skill of your choice in the background, following a documented contract (`docs/fix-skill.md`, `examples/fix-skill/`). `opsboard review` gives skills one CLI for GitLab and GitHub that refuses requests you did not open; `opsboard skill check` checks a skill against the contract.
- **Docker, Postgres, Worktrees, Processes, machine metrics** and **Notes** (a checklist with live Jira status).
- **Project profiles** (`generic`, `odoo-docker-env`), a team file `.claude/opsboard.profile.json` in the project repository and a personal `profile.local.json`.
- English, Uzbek and Russian interface; light and dark themes; keyboard shortcuts; a sidebar that shrinks to icons and becomes a menu on phones.
- **Set up with Claude:** a prompt that lets Claude Code fill the settings through the CLI.

### Security
- Listens on `127.0.0.1` only, accepts only `localhost` Host headers (blocks DNS rebinding) and needs the page's own token for every change.
- Tokens live in the macOS Keychain or the Linux Secret Service; `config.json` only when neither exists. Redacted from everything the page shows.

### Upgrading from the internal "Claude Ops" builds
- The history was squashed for the public release, so `git pull` no longer works: re-clone (`git clone https://github.com/Javohir-dev/opsboard.git`), copy your `config.json`, `notes.json`, `marks.json` and `profile.local.json` into the new folder, then run `./install.sh`. The command is now `opsboard`; `ops-dash` stays as an alias.
- Tokens move to the Keychain entry `opsboard` automatically; autostart entries are renamed the next time you run `opsboard autostart on`.
- The bundled `mr-fix` skill is gone; `opsboard update` removes a leftover `~/.claude/skills/mr-fix` link. Pick your own in *Settings → Claude → Fix skill*.
- Reload open dashboard tabs once.
