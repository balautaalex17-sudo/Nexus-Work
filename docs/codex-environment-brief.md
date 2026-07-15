# Codex brief: interview Alex, then adapt the Claude Code environment

**This file is meant to be handed to Codex** (`codex` from `C:\Users\cycla`, so it can write to `~/.claude` and `~/.codex`). It maps every piece of the Claude Code environment to its Codex equivalent as they actually exist on this machine (audited 2026-07-15, codex-cli 0.142.5).

**Codex: do not execute anything from this file directly. Your job is to INTERVIEW Alex first** (Part 3 protocol), record his answers into the Decision column, then execute only what he decided. The `Ref` column holds a prepared recommendation: **never state it, hint at it, or bias the question with it before Alex has answered**. Use it only when Alex explicitly says "you decide", "skip", or asks for a recommendation.

**Alex: just run** `codex "Read docs/codex-environment-brief.md in the nexus-work repo and follow its interview protocol."`

---

## Part 1 — Concept map: Claude Code vs Codex (ground truth on this machine)

| Concept | Claude Code | Codex | Parity |
|---|---|---|---|
| Global instructions | `~/.claude/CLAUDE.md` (preferences, token rules, learning loop) | `~/.codex/AGENTS.md` (already exists, teaching-mode persona, references the shared `~/.claude/learning.md`) | Full parity, both tuned |
| Workspace instructions | `Bussines/CLAUDE.md` | Codex fallback `project_doc_fallback_filenames = ["CLAUDE.md"]` picks this up | Parity via fallback |
| Project instructions | `nexus-work/.claude/CLAUDE.md` (the big lessons file) | **NOTHING.** No root `AGENTS.md`, and the fallback only finds root-level `CLAUDE.md`, which this repo does not have (it lives inside `.claude/`) | **GAP — the #1 fix** |
| Skills | `~/.claude/skills/` (33) + mirrors in `Bussines/.claude/skills/` (19) and `nexus-work/.claude/skills/` (23); mirrored ones load TWICE per Claude session | `~/.codex/skills/` (7: emil-design-eng, impeccable, motion-framer, gsap-scrolltrigger, lightweight-3d-effects, lottie-animations, modern-web-design). **Same SKILL.md format, so porting = copying the folder** | Same format; different inventories |
| Slash commands | `~/.claude/commands/*.md` (improve-system, self-improving-system-loop) | `~/.codex/prompts/*.md` (custom prompts, invoked as /name) | Equivalent mechanism |
| Subagents / fan-out | Agent tool + `~/.claude/agents/` types (code-reviewer, qa, research, design-*) + Workflow orchestration | None. Codex is a single agent | **Claude-only capability** |
| Hooks | `~/.claude/hooks/` (token_guard, cmd_wrap, cmd_summarize, read_budget, session_audit) wired in `~/.claude/settings.json` | No hooks system | **Claude-only capability** |
| Plugins | `~/.claude/settings.json` `enabledPlugins` (superpowers, vercel, firecrawl, skill-creator, exa, frontend-design, claude-code-setup) | `~/.codex/config.toml` `[plugins.*]` from OpenAI marketplaces: **vercel, github, supabase already enabled**, plus documents/spreadsheets/presentations/pdf/browser/template-creator | Both have plugin systems; Codex already covers Vercel+GitHub+Supabase |
| MCP servers | `~/.claude.json` per-project (github just added) + claude.ai connectors (Supabase, Vercel, Higgsfield, Canva; OAuth-bound to Claude, NOT portable) | `[mcp_servers.*]` in config.toml (only built-in node_repl) | Codex plugins substitute for most connectors |
| Memory | `~/.claude/projects/<slug>/memory/` + MEMORY.md index + the CLAUDE.md lessons-learned loop | `~/.codex/memories/` (sqlite-backed) + the shared `~/.claude/learning.md` both agents append to | Different systems; learning.md is the bridge |
| Permissions | permission modes + hook guards | sandbox modes (read-only / workspace-write / danger-full-access), `[windows] sandbox = "elevated"`, per-project `trust_level` (nexus-work already trusted) | Equivalent, different knobs |
| Model config | `/model`, effortLevel in settings.json | config.toml: `model = "gpt-5.6-terra"`, `model_reasoning_effort = "xhigh"`, `personality = "pragmatic"` | Equivalent |
| Headless | `claude -p "task"` | `codex exec "task"` | Equivalent |
| Web access | WebFetch/WebSearch + firecrawl plugin | browser plugin (enabled) + built-in web search | Equivalent |
| Session resume | `/resume`, checkpoints | `codex resume`, `~/.codex/sessions/` | Equivalent |

**Bottom line:** the real Claude-only capabilities are (1) subagent fan-out/workflows, (2) hooks, (3) the claude.ai OAuth connectors (Higgsfield, Canva), (4) the lessons-learned memory loop. Everything else has a Codex twin, and skills port by folder copy.

---

## Part 2 — Item inventory (Decision filled by the interview, never pre-answered)

Answer scale, explained to Alex ONCE at the start of the interview:
- **KEEP** = stays in Claude Code only, untouched
- **PORT** = also copied to `~/.codex/skills/` (Claude copy stays)
- **DELETE** = removed from Claude everywhere (global + both mirrors)
- **SKIP** = leave it alone, decide another day

`Ref` = prepared recommendation for the "you decide" case only. Do not reveal before Alex answers.

### A. Instruction files

| Item | Context for the question | Ref | Decision |
|---|---|---|---|
| Create `nexus-work/AGENTS.md` | Codex currently has ZERO nexus-specific instructions (no guardrails about master=prod, secrets, migrations) | yes, ~60 lines, guardrails only | PORT; do not add blanket animation-library bans |
| `~/.codex/AGENTS.md` | Already exists, tuned teaching persona | keep as is | KEEP |
| `Bussines/CLAUDE.md` | Codex reads it via fallback | keep | KEEP |
| `nexus-work/.claude/CLAUDE.md` | Claude's memory file; Codex must never edit it | keep, never touch | KEEP; NEVER EDIT |

### B. Global Claude skills (`~/.claude/skills/`, 33)

Group them in the interview as listed; do not go one-by-one unless Alex wants to.

**Group B1 — bound to Claude subagent fan-out (cannot work in Codex at all):** agent-chatrooms, stochastic-multi-agent-consensus, subagent-verification-loops, model-chat, multi-agent-chrome, loop-maker, cl, deep-research.
| Group | Ref | Decision |
|---|---|---|
| B1 (8 skills) | KEEP all | PORT + ADAPT: agent-chatrooms, stochastic-multi-agent-consensus, subagent-verification-loops, model-chat, multi-agent-chrome, loop-maker, deep-research; DELETE: cl |

**Group B2 — agent-agnostic, portable to Codex by folder copy:** design-taste-frontend, vibe-security, prompt, prompt-contracts, humanizer, reverse-prompting. (impeccable + emil-design-eng are already on the Codex side.)
| Group | Ref | Decision |
|---|---|---|
| B2 (6 skills) | PORT all | PORT: design-taste-frontend, vibe-security, prompt-contracts, humanizer, reverse-prompting; KEEP: prompt |

**Group B3 — suspected dead weight:** german-goethe, german-goethe-knowledge (loop completed, German shipped), ui-ux-pro-max (4th overlapping design skill), playwright-skill (unused), web-animations (unused), web-scraping (superseded by firecrawl), motion-framer (nexus bans Framer; a Codex copy already exists for other projects).
| Group | Ref | Decision |
|---|---|---|
| B3 (7 skills) | DELETE all | DELETE all from Claude; keep the existing Codex motion-framer copy for other projects |

**Group B4 — Claude-specific or other-project infrastructure:** fable, gpt-image-bridge, content-engine, content-engine-knowledge, improve-system pair, literature-research, design-website, add-webhook, modal-deploy, local-server, mp4-to-action, video-to-action.
| Group | Ref | Decision |
|---|---|---|
| B4 (12 skills) | KEEP all | KEEP all |

### C. Skill mirrors (Claude double-load fix)

| Item | Context for the question | Ref | Decision |
|---|---|---|---|
| `nexus-work/.claude/skills/` | 8 entries duplicate the global install and load twice per session; 15 are the marketing suite | delete the 8 dups, keep marketing suite in ONE place only | DELETE 8 duplicates; KEEP the 15-skill marketing suite in one place |
| `Bussines/.claude/skills/` | all 19 duplicate global | rename to `.claude/skills-mirror/` (stops registration, keeps backup) | RENAME to `.claude/skills-mirror/` |

### D. Codex-side

| Item | Context | Ref | Decision |
|---|---|---|---|
| Codex skills gsap-scrolltrigger, lightweight-3d-effects, lottie-animations, modern-web-design | used by other projects, not nexus | KEEP | KEEP |
| Codex plugins (vercel, github, supabase, browser, docs suite) | all enabled | KEEP | KEEP |

### E. Claude plugins, connectors, hooks, memory (Codex: report-only, never edit)

| Item | Context | Ref | Decision |
|---|---|---|---|
| superpowers plugin | biggest session-start injection, but SDD has shipped real features | KEEP, revisit later | KEEP; revisit later |
| vercel plugin (Claude) | ~25 skills, mostly unused, MCP does the real work | Alex toggles via /plugin | MANUAL: Alex toggles via `/plugin` |
| firecrawl plugin | heavily used | KEEP | KEEP |
| Canva connector | ~40 tools, never used once | disconnect (manual, claude.ai) | MANUAL: disconnect in claude.ai |
| Unauth connectors (Gmail/Calendar/Drive/exa) | print an auth nag every session | remove or auth (manual) | MANUAL: remove unused connectors or authenticate needed ones |
| Stripe connector | unauth, needed later for monetization | KEEP | KEEP |
| Hooks + settings.json | Claude-only guards | KEEP | KEEP |
| Claude memory + learning.md | shared learning log | KEEP, never edit | KEEP; NEVER EDIT during this migration |

---

## Part 3 — Interview protocol (for Codex)

1. **Open.** Tell Alex in 2 sentences what this session does (decide the fate of the Claude Code environment items, then execute) and explain the KEEP/PORT/DELETE/SKIP scale once. Romanian or English, match him.
2. **Interview order: A, then B1-B4, then C, D, E.** For each group: name the items, give ONLY the neutral "Context" from the table (one line), then ask for his decision. **Never mention the Ref column's content before he answers. Do not phrase questions in a leading way** ("these seem useless, delete?" is forbidden; "keep, port, delete, or skip?" is the form).
3. If he answers per-group, apply it to every item in the group. If he wants to split a group, go item by item within it.
4. If he says "you decide", "whatever you think", or asks what you recommend: THEN use the Ref value, say it in one line, and confirm.
5. **Write every answer into the Decision column of this file** as you go (edit the md in place).
6. After the interview, read back a 5-line summary (how many keep/port/delete/skip) and get one final yes before touching anything.
7. **Execute:**
   - Backup first: copy `~/.claude/skills/` to `~/.claude/skills-backup-<date>/` before any deletion; same for any mirror you modify.
   - PORT = copy `~/.claude/skills/<name>/` to `~/.codex/skills/<name>/` unchanged. Claude copy stays.
   - DELETE = remove the folder from `~/.claude/skills/` AND both mirrors if present.
   - AGENTS.md (if decided yes): distill ONLY these from `nexus-work/.claude/CLAUDE.md`: About/Tech stack/commands, Conventions, the "Never do" list, and the deploy guardrails (master = production, never push it without an explicit ask; secrets never committed; migrations must be applied to the live DB, files alone are not applied). Hard cap 80 lines. Do NOT copy any part of "Lessons learned".
   - Rows marked "(manual)" are Alex's browser tasks: list them at the end, do not attempt.
8. **Never touch:** `~/.codex/auth.json`, any `.env*` file, `~/.claude.json`, `~/.claude/settings.json`, anything under `~/.claude/projects/`, any `.claude/CLAUDE.md`.
9. **Nexas repo hygiene:** the only files you may change inside the repo are this brief (Decision column) and `AGENTS.md`. Do not commit; leave changes visible in `git status`.
10. **Final report:** every folder deleted, every folder ported, the AGENTS.md if written, skipped rows, and the manual task list for Alex.
