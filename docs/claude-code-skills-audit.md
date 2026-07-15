# Claude Code skills audit: worth it vs context pollution

Every installed skill's description rides in the system prompt of EVERY session in this workspace, whether the session uses it or not. Some plugins also inject full content blocks at session start (superpowers injects its entire "using-superpowers" skill body; the Vercel plugin injects a knowledge-update document). This audit names everything and gives an honest verdict. Written 2026-07-15.

Verdicts: **KEEP** (earns its ride), **SITUATIONAL** (real value, rare use), **REMOVE** (pollution, no realistic use here), **DEDUPE** (installed twice, riding twice).

Current counts: 33 skills in `~/.claude/skills/` (global, 23MB), 23 mirrored in `nexus-work/.claude/skills/`, 19 mirrored in `Bussines/.claude/skills/`. All three roots load in a nexus session, so mirrored skills appear TWICE in context. That duplication is the cheapest single fix in this whole document.

## 1. Superpowers plugin (the one you asked about)

14 skills + a session-start injection of the full using-superpowers skill wrapped in an EXTREMELY_IMPORTANT block that demands skill invocation before ANY response. This is the largest single session-start rider in the workspace.

| Skill | Verdict | Evidence |
|---|---|---|
| brainstorming | KEEP | Used before every big feature; forced real scoping questions |
| writing-plans | KEEP | The plan docs in docs/plans/ come from this discipline |
| subagent-driven-development | KEEP | Delivered vocab pipeline tier-1 (13 tasks), instant learn, walkthrough tours |
| systematic-debugging | KEEP | The /ce-debug wins (onboarding redirect loop, STT silence) followed it |
| executing-plans | SITUATIONAL | Used when a plan runs in a fresh session |
| verification-before-completion | SITUATIONAL | Good pressure, overlaps the built-in verify skill |
| requesting/receiving-code-review | SITUATIONAL | The custom review flow mostly replaced these |
| dispatching-parallel-agents | SITUATIONAL | Overlaps what the Agent tool guidance already says |
| test-driven-development | REMOVE for this repo | No test runner exists here; it never fires usefully |
| using-git-worktrees | SITUATIONAL | Worktree agents are documented in CLAUDE.md lessons already |
| finishing-a-development-branch | SITUATIONAL | Rarely fires; branch flow is documented locally |
| writing-skills | SITUATIONAL | Used when authoring new skills |
| using-superpowers | forced | Comes with the plugin, is the injection itself |

**Net: the plugin is NOT useless, it has shipped real work. But you pay its full injection every session including trivial ones. If session cost matters more than SDD, the surgical option is: disable the plugin and copy the 4 KEEP skills' SKILL.md folders into `~/.claude/skills/` as plain skills (no session-start injection, only descriptions ride).**

## 2. Vercel plugin

~25 skills + a session-start context block + a "CLI not installed" nag every session. Second-largest rider.

- Genuinely used: deployments-cicd concepts (via MCP not the skill), env-vars, nextjs, vercel-functions.
- Never used here: microfrontends, next-forge, chat-sdk, ai-gateway, ai-sdk, turbopack, shadcn, marketplace, workflow, sandbox, firewall, BotID, storage, verification, routing-middleware, runtime-cache, next-cache-components, react-best-practices, next-upgrade, vercel-agent.

**Verdict: SITUATIONAL, lean TRIM.** The actual Vercel work in this repo goes through the Vercel MCP tools and the REST API, not these skills. If the plugin allows it, keep only nextjs + env-vars + deployments-cicd. If it is all-or-nothing, it is a candidate to disable: the knowledge-update facts worth keeping could live in a 15-line note in CLAUDE.md.

## 3. Firecrawl plugin

scrape, search, map, crawl, interact, download, monitor, parse, agent, cli, skill-gen.

**Verdict: KEEP.** Scrape is one of the most-used tools in this workspace (gold exemplars, news probing, article pulls). map/search occasionally. The rest ride along cheaply as short descriptions. Worth its cost.

## 4. Workspace skills (global ~/.claude/skills + mirrors)

| Skill | Verdict | Notes |
|---|---|---|
| agent-chatrooms | KEEP | Used repeatedly for design debates (loader type-role fix, kangaroo strip) |
| stochastic-multi-agent-consensus | KEEP | Used repeatedly, paired with chatrooms |
| subagent-verification-loops | KEEP | The review-loop pattern that catches real bugs |
| prompt, prompt-contracts | KEEP | Used in /cl flows and prompt work |
| reverse-prompting | SITUATIONAL | Fires rarely but cheap |
| fable | SITUATIONAL | Only matters when tuning Fable prompts |
| loop-maker | KEEP | Built the german-goethe and gen-ratchet loops |
| improve-system, self-improving-system-loop | KEEP | System maintenance infrastructure |
| deep-research | KEEP | Real research harness |
| vibe-security | KEEP | Ran the full security audit that produced real fixes |
| impeccable | KEEP | Frontend polish, used across landing work |
| emil-design-eng | KEEP | Motion/polish philosophy, informed landing patterns |
| design-taste-frontend | KEEP | Anti-slop discipline, documented in lessons |
| ui-ux-pro-max | REMOVE | Fourth design skill; fully overlapped by the three above |
| motion-framer | REMOVE | This app deliberately bans Framer (CSS/IO-only motion); actively counterproductive |
| gpt-image-bridge | KEEP | Image gen via codex, used |
| humanizer | KEEP (dedupe) | Useful for marketing copy; installed twice |
| model-chat | SITUATIONAL | Multi-model debates; OpenRouter variant documented in lessons |
| multi-agent-chrome | SITUATIONAL | Used once for pricing scrape |
| playwright-skill | REMOVE | No description, unused; CDP probes replaced it entirely |
| web-animations | REMOVE | No description, unused; the app has its own motion system |
| web-scraping | REMOVE | Fully superseded by firecrawl |
| video-to-action, mp4-to-action | SITUATIONAL | Cheap descriptions, rare use |
| literature-research | REMOVE from this workspace | PubMed research; zero overlap with any project here |
| design-website | REMOVE from this workspace | Prospect mockup generator, not used by Nexus |
| add-webhook, modal-deploy, local-server | REMOVE from nexus mirror | Modal infra belongs to the Bussines workspace level, not this repo |
| german-goethe, german-goethe-knowledge | REMOVE | The loop completed; German shipped 2026-07-12. Pure residue now |
| content-engine, content-engine-knowledge | KEEP | Active marketing loop |

## 5. Marketing suite (Bussines mirror)

brand-dna, brand-voice-guidelines, cold-email-outreach, content-creator, copywriting-frameworks, cro-auditor, email-composer, icp-research, landing-page-optimizer, market-research, marketing-plan, marketing-plan-knowledge, pro-deck-builder, social-media-strategy, utm-attribution-strategy.

**Verdict: KEEP the suite, fix the duplication.** These serve the active #1 goal (profitability, marketing.md). But ~15 descriptions ride in every CODING session too. They live at the Bussines root so they load everywhere under it. Acceptable cost while the marketing push is live; revisit after InfoEducatie.

## 6. Built-in / harness skills

dataviz, artifact-design, update-config, keybindings-help, verify, code-review, simplify, fewer-permission-prompts, loop, schedule, claude-api, run, init, review, security-review, skill-creator, frontend-design, exa, claude-code-setup.

**Verdict: no action available.** These ship with the harness/plugins and are mostly short. code-review, verify, loop, schedule are actively used.

## 7. The bigger fish: MCP servers

Skills are not the heaviest riders. MCP servers are:

- **Higgsfield (~90 tools) and Canva (~40 tools)**: tool schemas are deferred (cheap), but their instruction blocks ride every session. Higgsfield is used (mascots, sprites); Canva has never been used in this workspace. **Disconnect Canva** in claude.ai connector settings unless you plan to use it.
- **Unauthenticated servers (Gmail, Calendar, Drive, Stripe, exa, vercel-cli)**: each prints an auth notice every session and contributes nothing. Authenticate the ones you want (Stripe will matter for monetization) and **remove the rest from the connector list**.
- **github (just added)**: keep, pending OAuth.

## Action list, ordered by tokens-saved per minute of effort

1. **Dedupe the mirrors.** The Bussines and nexus-work `.claude/skills/` mirrors double-load up to 23 skills per session. Keep global `~/.claude/skills/` as the only live copy; the mirrors exist for portability, so either delete the duplicated entries from the mirrors or accept the mirror as an offline backup outside `.claude/skills/` (e.g. `.claude/skills-mirror/`, which does not register).
2. **Delete the dead weight from global**: ui-ux-pro-max, motion-framer, playwright-skill, web-animations, web-scraping, german-goethe, german-goethe-knowledge. Seven folders, zero lost capability.
3. **Disconnect unused connectors**: Canva now; Gmail/Calendar/Drive/exa if you are not going to auth them.
4. **Decide on the Vercel plugin**: trim to 3 skills or disable and keep a note.
5. **Superpowers**: keep if SDD keeps paying (it has). If you want its cost down, extract the 4 KEEP skills as plain skills and disable the plugin.

Run `/context` before and after to measure the actual savings instead of trusting estimates.
