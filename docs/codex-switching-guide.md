# Switching guide: OpenAI Codex alongside Claude Code

Based on ["Switch to OpenAI Codex from Claude Code ASAP"](https://medium.com/data-science-in-your-pocket/switch-to-openai-codex-from-claude-code-asap-37b8ca320824) (Mehul Gupta, May 2026), adapted to this repo and this machine. Written 2026-07-15.

## What the article actually says (honest summary)

It is an opinion piece, not a benchmark. Its core claims:

1. **Claude Code = thinking, Codex = execution.** Claude behaves like a senior engineer who discusses architecture; Codex behaves like a shipping-focused engineer that just keeps moving through migrations, test fixes, and repetitive edits without stopping to ask.
2. **Claude still writes better code.** The author concedes Claude wins on raw code quality, architecture planning, repo-wide reasoning, nuanced refactors, and documentation.
3. **Token limits change behavior.** The real switch driver was psychology: on Claude he optimized prompts and worried about usage caps; on Codex he experimented freely.
4. **The conclusion is not "switch". It is "use both."** His final workflow: Claude for planning and understanding, Codex for implementation and grinding. He never abandoned Claude Code.

Take the headline with salt. The useful takeaway for us is the hybrid split, which this workspace already half-uses (Codex runs the cross-model pass in code reviews precisely because it is an independent second opinion on a separate subscription).

## The split, mapped to actual Nexas Work

| Task type | Use | Why |
|---|---|---|
| Feature planning, specs, architecture decisions | Claude Code | Repo-wide reasoning + the CLAUDE.md lessons history lives here |
| New exam/language slices, schema + RLS work | Claude Code | Needs the documented seams (KTD8 prefix gates, migration discipline, Supabase MCP live-DB probes) |
| Mechanical migrations, bulk renames, dependency bumps | Codex | Momentum tasks, low context needed |
| "Run tests and patch failures" loops | Codex | Its strength per the article; note this repo has no test runner, so it is `tsc` + build loops here |
| Code review second opinion | Codex (`codex exec`) | Already the workspace pattern; independence is the point |
| Anything touching prod deploys, env vars, credits | Claude Code | The guardrails (never push master unprompted, secrets rules, budget gates) live in CLAUDE.md, which Codex does not read |
| When the Claude session cap hits mid-task | Codex | Separate subscription, unaffected by the Claude cap (proven during the 2026-07-06 review run) |

## Setup on this machine

Codex CLI is already installed and authenticated here (it powers the review cross-model pass and the gpt-image-bridge skill). Verify:

```powershell
codex --version
```

If it were ever missing:

```powershell
npm install -g @openai/codex
codex   # first run opens the ChatGPT sign-in flow
```

## Port your context: CLAUDE.md vs AGENTS.md

This is the single most important step. **Codex does not read CLAUDE.md.** It reads `AGENTS.md` (repo root, plus `~/.codex/AGENTS.md` for global rules).

Do NOT copy the whole CLAUDE.md over. The lessons-learned section is ~35k words of Claude-session memory; pasting it into AGENTS.md would recreate the exact context-bloat problem in Codex. Port only the safety rails and hard facts:

- Stack summary (Next.js 15, React 19, Supabase, OpenRouter, Azure Speech, Vercel)
- Build commands (`npm run build`, `npx tsc --noEmit`, `npm run lint`, `npm run i18n:check`)
- The guardrails: master = production, never push it without an explicit ask; secrets never committed; `.env.local` stays local; migrations are applied to the live shared DB, files alone mean nothing
- The "Never do" list items that are repo facts (no `"use client"` without reason, writing never goes through `submitAttemptAction`, audio lives in Storage not `history`, Zod on every server action)
- No test runner exists; verification = tsc + build + probes

Keep it under ~80 lines. Codex pays per-session context the same way Claude does.

## Command mapping

| Claude Code | Codex CLI |
|---|---|
| `claude` (interactive) | `codex` |
| `claude -p "task"` (headless) | `codex exec "task"` |
| `--model sonnet` | `-m <model>` or `/model` in-session |
| Permission modes / hooks | `-s read-only \| workspace-write \| danger-full-access` + `--ask-for-approval` |
| `claude mcp add ...` | `[mcp_servers.<name>]` blocks in `~/.codex/config.toml` |
| CLAUDE.md | AGENTS.md |
| Skills (`SKILL.md`) | `~/.codex/skills/` — SAME SKILL.md format, port by copying the folder (7 already installed) |
| `/resume` | `codex resume` |

## What you lose when a task runs in Codex

Be honest about this list before routing work there:

- **Some of the skills.** Codex has its own `~/.codex/skills/` in the same SKILL.md format (7 installed), so portable skills copy over as folders. What does NOT port: anything built on Claude subagent fan-out (chatrooms, consensus, verification loops, loop-maker, deep-research). See [codex-environment-brief.md](codex-environment-brief.md) for the full per-skill decision matrix and [claude-code-skills-audit.md](claude-code-skills-audit.md) for the worth-it audit.
- **Parts of the MCP fleet.** Codex already has vercel/github/supabase plugins enabled, but Higgsfield and Canva are claude.ai OAuth connectors and stay Claude-only.
- **The memory loop.** Lessons-learned, the auto-update rules, the per-project memory files: all Claude-side. Codex sessions learn nothing durable unless you hand-edit AGENTS.md.
- **The hooks.** Token guards, read budgets, command summarizers in `~/.claude/hooks/` do not run under Codex.

## Recommended workflow (matches the article's own conclusion)

1. Plan and spec in Claude Code (it has the repo history and the guardrails).
2. Hand mechanical execution chunks to Codex when they are self-contained and low-risk: `codex exec` with a tight brief, `-s workspace-write`, never full access.
3. Review the diff back in Claude Code before committing (or run the standing cross-model review, which already uses Codex as the reviewer in the other direction).
4. Keep prod-touching operations (push to master, env vars, migrations) in Claude Code where the guardrails live.

## Bottom line

The article's own ending is the guide: "Claude for thinking, Codex for execution." Nothing about this repo argues for a full switch. The concrete win available today is (a) an AGENTS.md so Codex sessions are safe here, and (b) routing grind-work to Codex when the Claude cap is the bottleneck.
